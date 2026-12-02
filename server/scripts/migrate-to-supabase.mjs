import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import dotenv from 'dotenv';
import { createClient } from '@supabase/supabase-js';
import { createDatabase } from '../db.js';
import {
  STORAGE_BUCKETS,
  detectImageMagic,
  isPdfMagic,
} from '../upload.js';

dotenv.config({ quiet: true });

const MIME_BY_EXT = new Map([
  ['.jpg', 'image/jpeg'],
  ['.jpeg', 'image/jpeg'],
  ['.png', 'image/png'],
  ['.webp', 'image/webp'],
  ['.pdf', 'application/pdf'],
]);

function getRequiredEnv(name) {
  const value = (process.env[name] || '').trim();
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

async function uploadExistingDirectory(supabase, dirPath, bucket, urlPrefix, urlMap) {
  if (!fs.existsSync(dirPath)) return;
  const entries = fs.readdirSync(dirPath, { withFileTypes: true });
  for (const entry of entries) {
    if (!entry.isFile()) continue;
    const ext = path.extname(entry.name).toLowerCase();
    const contentType = MIME_BY_EXT.get(ext);
    if (!contentType) continue;

    const fullPath = path.join(dirPath, entry.name);
    const buffer = fs.readFileSync(fullPath);

    if (contentType === 'application/pdf') {
      if (!isPdfMagic(buffer)) {
        throw new Error(`Invalid PDF magic header: ${fullPath}`);
      }
    } else if (!detectImageMagic(buffer)) {
      throw new Error(`Invalid image magic header: ${fullPath}`);
    }

    const { error } = await supabase.storage
      .from(bucket)
      .upload(entry.name, buffer, {
        contentType,
        upsert: true,
        cacheControl: '3600',
      });
    if (error) {
      throw new Error(
        `Failed uploading ${entry.name} to ${bucket}: ${error.message}`
      );
    }

    const { data } = supabase.storage.from(bucket).getPublicUrl(entry.name);
    const oldUrl = `${urlPrefix}/${entry.name}`;
    urlMap.set(oldUrl, data.publicUrl);
    console.log(`Uploaded: ${oldUrl} -> ${data.publicUrl}`);
  }
}

async function verifyPublicUrl(url) {
  const res = await fetch(url, { method: 'HEAD' });
  if (!res.ok) {
    throw new Error(`Verification failed (${res.status}) for ${url}`);
  }
  console.log(`Verified (${res.status}): ${url}`);
}

async function main() {
  const databaseUrl = getRequiredEnv('DATABASE_URL');
  const supabaseUrl = getRequiredEnv('SUPABASE_URL').replace(/\/+$/, '');
  const serviceRoleKey = getRequiredEnv('SUPABASE_SERVICE_ROLE_KEY');

  const supabase = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const db = createDatabase(databaseUrl);
  await db.ready;

  try {
    // 1. Seed any missing sections from local SQLite (never overwrites existing Postgres rows)
    const sqlitePath = path.resolve(process.cwd(), 'server/data/portfolio.db');
    if (fs.existsSync(sqlitePath)) {
      const sqliteDb = new DatabaseSync(sqlitePath, { readOnly: true });
      const sqliteRows = sqliteDb
        .prepare('SELECT section_key, data FROM portfolio_sections')
        .all();
      for (const row of sqliteRows) {
        const existing = await db.getSection(row.section_key);
        if (!existing) {
          await db.saveSection(row.section_key, JSON.parse(row.data));
          console.log(`Migrated missing section from SQLite: ${row.section_key}`);
        }
      }
      sqliteDb.close();
    }

    // 2. Upload local server/uploads/* files to Supabase Storage buckets preserving filenames
    const uploadsRoot = path.resolve(process.cwd(), 'server/uploads');
    const urlMap = new Map();

    await uploadExistingDirectory(
      supabase,
      path.join(uploadsRoot, 'thumbnails'),
      STORAGE_BUCKETS.thumbnails,
      '/uploads/thumbnails',
      urlMap
    );
    await uploadExistingDirectory(
      supabase,
      path.join(uploadsRoot, 'screenshots'),
      STORAGE_BUCKETS.screenshots,
      '/uploads/screenshots',
      urlMap
    );
    await uploadExistingDirectory(
      supabase,
      path.join(uploadsRoot, 'resume'),
      STORAGE_BUCKETS.resume,
      '/uploads/resume',
      urlMap
    );

    // 3. Rewrite matching /uploads/... references in PostgreSQL JSONB idempotently
    const profile = await db.getSection('profile');
    if (profile?.contact?.resumePath && urlMap.has(profile.contact.resumePath)) {
      const nextUrl = urlMap.get(profile.contact.resumePath);
      const updatedProfile = {
        ...profile,
        contact: {
          ...profile.contact,
          resumePath: nextUrl,
          resumeIsPlaceholder: false,
        },
      };
      await db.saveSection('profile', updatedProfile);
      console.log(`Updated profile.contact.resumePath -> ${nextUrl}`);
    }

    const projects = await db.getSection('projects');
    if (Array.isArray(projects)) {
      let projectsChanged = false;
      const updatedProjects = projects.map((proj) => {
        let nextProj = { ...proj };
        if (proj.thumbnailUrl && urlMap.has(proj.thumbnailUrl)) {
          nextProj.thumbnailUrl = urlMap.get(proj.thumbnailUrl);
          projectsChanged = true;
        }
        if (Array.isArray(proj.screenshots)) {
          nextProj.screenshots = proj.screenshots.map((shot) => {
            if (shot.imageUrl && urlMap.has(shot.imageUrl)) {
              projectsChanged = true;
              return { ...shot, imageUrl: urlMap.get(shot.imageUrl) };
            }
            return shot;
          });
        }
        return nextProj;
      });
      if (projectsChanged) {
        await db.saveSection('projects', updatedProjects);
        console.log('Updated projects thumbnail/screenshot URLs in PostgreSQL.');
      }
    }

    // 4. Verify every migrated public URL responds 200 OK
    for (const publicUrl of urlMap.values()) {
      await verifyPublicUrl(publicUrl);
    }

    console.log(
      `Migration complete. ${urlMap.size} asset(s) uploaded and verified.`
    );
  } finally {
    await db.close();
  }
}

main().catch((err) => {
  console.error('Migration failed:', err.message);
  process.exit(1);
});
