import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import express from 'express';
import cookieParser from 'cookie-parser';
import { createDatabase } from './db.js';
import { createAuthHandlers } from './auth.js';
import { createUploadManager, isValidSlug } from './upload.js';

dotenv.config({ quiet: true });

function validateSectionPayload(section, payload) {
  if (section === 'profile') {
    if (
      !payload ||
      typeof payload !== 'object' ||
      !payload.hero ||
      !payload.about ||
      !payload.contact ||
      !Array.isArray(payload.education) ||
      !Array.isArray(payload.experience) ||
      !Array.isArray(payload.certifications)
    ) {
      return 'Invalid profile payload structure';
    }
    return null;
  }

  if (section === 'skills') {
    if (
      !Array.isArray(payload) ||
      payload.some(
        (c) =>
          !c ||
          typeof c.id !== 'string' ||
          typeof c.title !== 'string' ||
          !Array.isArray(c.skills)
      )
    ) {
      return 'Invalid skills payload structure';
    }
    return null;
  }

  if (section === 'projects') {
    if (
      !Array.isArray(payload) ||
      payload.some(
        (p) =>
          !p ||
          typeof p.slug !== 'string' ||
          typeof p.title !== 'string' ||
          !Array.isArray(p.techStack)
      )
    ) {
      return 'Invalid projects payload structure';
    }
    return null;
  }

  return 'Unknown portfolio section';
}

export function createApp(options = {}) {
  const env = options.env || process.env;
  const db = options.db || createDatabase(options.databaseUrl || env.DATABASE_URL);
  const auth = createAuthHandlers(env);
  const uploads =
    options.uploads ||
    createUploadManager({
      env,
      supabaseClient: options.supabaseClient,
      supabaseUrl: options.supabaseUrl,
      serviceRoleKey: options.serviceRoleKey,
    });

  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Referrer-Policy', 'same-origin');
    next();
  });

  app.use(cookieParser());
  app.use(express.json({ limit: '1mb' }));

  // Health & Auth
  app.get('/api/health', async (_req, res, next) => {
    try {
      await db.ready;
      res.json({ ok: true, storageConfigured: uploads.isConfigured });
    } catch (err) {
      next(err);
    }
  });

  app.get('/api/auth/csrf', auth.issueCsrfToken);
  app.get('/api/auth/me', auth.getSession);
  app.post('/api/auth/login', auth.verifyCsrf, auth.login);
  app.post('/api/auth/logout', auth.verifyCsrf, auth.logout);

  // Public Portfolio Read
  app.get('/api/portfolio', async (_req, res, next) => {
    try {
      const sections = await db.getAllSections();
      res.json(sections);
    } catch (err) {
      next(err);
    }
  });

  // Admin Content Update
  app.put(
    '/api/portfolio/:section',
    auth.verifyCsrf,
    auth.requireAdmin,
    async (req, res, next) => {
      try {
        const { section } = req.params;
        if (!db.isValidSection(section)) {
          return res.status(404).json({ error: 'Unknown section' });
        }
        const validationError = validateSectionPayload(section, req.body);
        if (validationError) {
          return res.status(400).json({ error: validationError });
        }
        const saved = await db.saveSection(section, req.body);
        return res.json({ section, data: saved });
      } catch (err) {
        return next(err);
      }
    }
  );

  // Project Thumbnail Upload / Replace / Remove
  app.post(
    '/api/upload/thumbnail/:slug',
    auth.verifyCsrf,
    auth.requireAdmin,
    uploads.imageUpload.single('file'),
    async (req, res, next) => {
      try {
        const { slug } = req.params;
        if (!isValidSlug(slug)) {
          return res.status(400).json({ error: 'Invalid project slug' });
        }
        const projects = (await db.getSection('projects')) || [];
        const index = projects.findIndex((p) => p.slug === slug);
        if (index === -1) {
          return res.status(404).json({ error: 'Project not found' });
        }

        const newUrl = await uploads.saveValidatedImage(
          req.file,
          'thumbnails',
          slug
        );
        const oldUrl = projects[index].thumbnailUrl;
        projects[index] = { ...projects[index], thumbnailUrl: newUrl };
        await db.saveSection('projects', projects);
        if (oldUrl && oldUrl !== newUrl) {
          await uploads.deleteUploadedUrlIfManaged(oldUrl);
        }
        return res.json({ thumbnailUrl: newUrl, projects });
      } catch (err) {
        return next(err);
      }
    }
  );

  app.delete(
    '/api/upload/thumbnail/:slug',
    auth.verifyCsrf,
    auth.requireAdmin,
    async (req, res, next) => {
      try {
        const { slug } = req.params;
        if (!isValidSlug(slug)) {
          return res.status(400).json({ error: 'Invalid project slug' });
        }
        const projects = (await db.getSection('projects')) || [];
        const index = projects.findIndex((p) => p.slug === slug);
        if (index === -1) {
          return res.status(404).json({ error: 'Project not found' });
        }

        const oldUrl = projects[index].thumbnailUrl;
        const updatedProject = { ...projects[index] };
        delete updatedProject.thumbnailUrl;
        projects[index] = updatedProject;
        await db.saveSection('projects', projects);
        if (oldUrl) {
          await uploads.deleteUploadedUrlIfManaged(oldUrl);
        }
        return res.json({ projects });
      } catch (err) {
        return next(err);
      }
    }
  );

  // Project Screenshot Slot Upload / Remove
  app.post(
    '/api/upload/screenshot/:slug/:slotIndex',
    auth.verifyCsrf,
    auth.requireAdmin,
    uploads.imageUpload.single('file'),
    async (req, res, next) => {
      try {
        const { slug, slotIndex } = req.params;
        const idx = Number.parseInt(slotIndex, 10);
        if (!isValidSlug(slug) || Number.isNaN(idx) || idx < 0) {
          return res.status(400).json({ error: 'Invalid project or slot index' });
        }
        const projects = (await db.getSection('projects')) || [];
        const pIdx = projects.findIndex((p) => p.slug === slug);
        if (pIdx === -1) {
          return res.status(404).json({ error: 'Project not found' });
        }
        const shots = [...(projects[pIdx].screenshots || [])];
        if (idx >= shots.length) {
          return res.status(404).json({ error: 'Screenshot slot not found' });
        }

        const newUrl = await uploads.saveValidatedImage(
          req.file,
          'screenshots',
          `${slug}-shot-${idx}`
        );
        const oldUrl = shots[idx].imageUrl;
        shots[idx] = { ...shots[idx], imageUrl: newUrl };
        projects[pIdx] = { ...projects[pIdx], screenshots: shots };
        await db.saveSection('projects', projects);
        if (oldUrl && oldUrl !== newUrl) {
          await uploads.deleteUploadedUrlIfManaged(oldUrl);
        }
        return res.json({ imageUrl: newUrl, projects });
      } catch (err) {
        return next(err);
      }
    }
  );

  app.delete(
    '/api/upload/screenshot/:slug/:slotIndex',
    auth.verifyCsrf,
    auth.requireAdmin,
    async (req, res, next) => {
      try {
        const { slug, slotIndex } = req.params;
        const idx = Number.parseInt(slotIndex, 10);
        if (!isValidSlug(slug) || Number.isNaN(idx) || idx < 0) {
          return res.status(400).json({ error: 'Invalid project or slot index' });
        }
        const projects = (await db.getSection('projects')) || [];
        const pIdx = projects.findIndex((p) => p.slug === slug);
        if (pIdx === -1) {
          return res.status(404).json({ error: 'Project not found' });
        }
        const shots = [...(projects[pIdx].screenshots || [])];
        if (idx >= shots.length) {
          return res.status(404).json({ error: 'Screenshot slot not found' });
        }

        const oldUrl = shots[idx].imageUrl;
        const cleanedShot = { ...shots[idx] };
        delete cleanedShot.imageUrl;
        shots[idx] = cleanedShot;
        projects[pIdx] = { ...projects[pIdx], screenshots: shots };
        await db.saveSection('projects', projects);
        if (oldUrl) {
          await uploads.deleteUploadedUrlIfManaged(oldUrl);
        }
        return res.json({ projects });
      } catch (err) {
        return next(err);
      }
    }
  );

  // Resume PDF Upload / Remove
  app.post(
    '/api/upload/resume',
    auth.verifyCsrf,
    auth.requireAdmin,
    uploads.pdfUpload.single('file'),
    async (req, res, next) => {
      try {
        const profile = await db.getSection('profile');
        if (!profile) {
          return res.status(404).json({ error: 'Profile not initialized' });
        }
        const newUrl = await uploads.saveValidatedPdf(req.file);
        const oldUrl = profile.contact?.resumePath;
        const updated = {
          ...profile,
          contact: {
            ...profile.contact,
            resumePath: newUrl,
            resumeIsPlaceholder: false,
          },
        };
        await db.saveSection('profile', updated);
        if (oldUrl && oldUrl !== newUrl) {
          await uploads.deleteUploadedUrlIfManaged(oldUrl);
        }
        return res.json({ resumePath: newUrl, profile: updated });
      } catch (err) {
        return next(err);
      }
    }
  );

  app.delete(
    '/api/upload/resume',
    auth.verifyCsrf,
    auth.requireAdmin,
    async (_req, res, next) => {
      try {
        const profile = await db.getSection('profile');
        if (!profile) {
          return res.status(404).json({ error: 'Profile not initialized' });
        }
        const oldUrl = profile.contact?.resumePath;
        const updated = {
          ...profile,
          contact: {
            ...profile.contact,
            resumePath: '/Aditya_Barakoti_Resume.pdf',
            resumeIsPlaceholder: true,
          },
        };
        await db.saveSection('profile', updated);
        if (oldUrl) {
          await uploads.deleteUploadedUrlIfManaged(oldUrl);
        }
        return res.json({ profile: updated });
      } catch (err) {
        return next(err);
      }
    }
  );

  // Ensure unknown /api routes always return JSON 404
  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API route not found' });
  });

  // Serve built Vite SPA on the same origin when dist/ is present
  const distDir = path.resolve(
    options.distDir || path.resolve(process.cwd(), 'dist')
  );
  const indexHtmlPath = path.join(distDir, 'index.html');
  if (fs.existsSync(indexHtmlPath)) {
    app.use(
      express.static(distDir, {
        index: false,
        maxAge: env.NODE_ENV === 'production' ? '1d' : 0,
      })
    );
    app.get(/^(?!\/api(?:\/|$)).*/, (_req, res) => {
      res.sendFile(indexHtmlPath);
    });
  }

  // Centralized error handler (including Multer file size errors)
  app.use((err, _req, res, _next) => {
    if (err?.code === 'LIMIT_FILE_SIZE') {
      return res.status(413).json({ error: 'Uploaded file exceeds size limit' });
    }
    const status = err?.status || 500;
    const message = status < 500 ? err.message : 'Internal server error';
    return res.status(status).json({ error: message });
  });

  return { app, db };
}

const isMain =
  process.argv[1] &&
  path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));

if (isMain) {
  const port = Number.parseInt(process.env.PORT || '5000', 10);
  const { app, db } = createApp();
  const server = app.listen(port, '0.0.0.0', () => {
    console.log(`Portfolio server listening on http://0.0.0.0:${port}`);
  });

  const shutdown = async () => {
    server.close(async () => {
      await db.close();
      process.exit(0);
    });
  };
  process.on('SIGINT', () => void shutdown());
  process.on('SIGTERM', () => void shutdown());
}
