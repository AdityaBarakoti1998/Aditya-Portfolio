import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import bcrypt from 'bcryptjs';
import { createApp } from '../index.js';
import { PROFILE } from '../../src/data/profile.ts';
import { SKILL_CATEGORIES } from '../../src/data/skills.ts';
import { PROJECTS } from '../../src/data/projects.ts';

function parseCookies(setCookieHeaders = []) {
  const jar = {};
  for (const raw of setCookieHeaders) {
    const [pair] = raw.split(';');
    const eq = pair.indexOf('=');
    if (eq > 0) {
      jar[pair.slice(0, eq).trim()] = pair.slice(eq + 1).trim();
    }
  }
  return jar;
}

function createMemoryDb() {
  const store = new Map([
    ['profile', structuredClone(PROFILE)],
    ['skills', structuredClone(SKILL_CATEGORIES)],
    ['projects', structuredClone(PROJECTS)],
  ]);

  return {
    ready: Promise.resolve(),
    isValidSection(section) {
      return store.has(section);
    },
    async getSection(section) {
      return store.has(section) ? structuredClone(store.get(section)) : null;
    },
    async getAllSections() {
      const out = {};
      for (const [k, v] of store.entries()) {
        out[k] = structuredClone(v);
      }
      return out;
    },
    async saveSection(section, data) {
      store.set(section, structuredClone(data));
      return structuredClone(data);
    },
    async close() {},
  };
}

function createMockSupabaseClient(baseOrigin = 'https://mock-project.supabase.co') {
  const objects = new Map();

  return {
    objects,
    storage: {
      from(bucket) {
        return {
          async upload(objectKey, buffer, opts) {
            objects.set(`${bucket}/${objectKey}`, {
              buffer: Buffer.from(buffer),
              contentType: opts?.contentType,
            });
            return { error: null };
          },
          getPublicUrl(objectKey) {
            return {
              data: {
                publicUrl: `${baseOrigin}/storage/v1/object/public/${bucket}/${objectKey}`,
              },
            };
          },
          async remove(keys) {
            for (const key of keys) {
              objects.delete(`${bucket}/${key}`);
            }
            return { error: null };
          },
        };
      },
    },
  };
}

describe('Portfolio API (PostgreSQL + Supabase Storage + SPA serving)', () => {
  let tmpDist;
  let server;
  let baseUrl;
  let testPassword;
  let testEmail;
  let mockSupabase;

  before(async () => {
    tmpDist = fs.mkdtempSync(path.join(os.tmpdir(), 'portfolio-dist-test-'));
    fs.writeFileSync(
      path.join(tmpDist, 'index.html'),
      '<!doctype html><html><body><div id="root">SPA</div></body></html>'
    );

    testEmail = 'admin-test@example.com';
    testPassword = crypto.randomBytes(12).toString('hex');
    const passwordHash = await bcrypt.hash(testPassword, 6);
    const jwtSecret = crypto.randomBytes(32).toString('hex');
    mockSupabase = createMockSupabaseClient();

    const created = createApp({
      db: createMemoryDb(),
      supabaseClient: mockSupabase,
      supabaseUrl: 'https://mock-project.supabase.co',
      distDir: tmpDist,
      env: {
        NODE_ENV: 'test',
        ADMIN_EMAIL: testEmail,
        ADMIN_PASSWORD_HASH: passwordHash,
        JWT_SECRET: jwtSecret,
        ALLOWED_ORIGINS: 'http://127.0.0.1:5173',
      },
    });

    await new Promise((resolve) => {
      server = created.app.listen(0, '127.0.0.1', () => {
        baseUrl = `http://127.0.0.1:${server.address().port}`;
        resolve();
      });
    });
  });

  after(async () => {
    await new Promise((resolve) => server.close(resolve));
    fs.rmSync(tmpDist, { recursive: true, force: true });
  });

  async function fetchCsrf() {
    const res = await fetch(`${baseUrl}/api/auth/csrf`);
    assert.equal(res.status, 200);
    const body = await res.json();
    const cookies = parseCookies(res.headers.getSetCookie());
    return { csrfToken: body.csrfToken, csrfCookie: `csrf_token=${cookies.csrf_token}` };
  }

  it('serves portfolio data, health check, and built SPA fallback on same origin', async () => {
    const health = await fetch(`${baseUrl}/api/health`);
    assert.equal(health.status, 200);
    assert.deepEqual(await health.json(), { ok: true, storageConfigured: true });

    const portfolio = await fetch(`${baseUrl}/api/portfolio`);
    assert.equal(portfolio.status, 200);
    const data = await portfolio.json();
    assert.equal(data.profile.name, 'Aditya Barakoti');
    assert.equal(data.skills.length, 6);
    assert.equal(data.projects.length, 4);

    const spaRoute = await fetch(`${baseUrl}/projects/smartqueue`);
    assert.equal(spaRoute.status, 200);
    assert.match(await spaRoute.text(), /<div id="root">SPA<\/div>/);

    const missingApi = await fetch(`${baseUrl}/api/non-existent`);
    assert.equal(missingApi.status, 404);
  });

  it('blocks unauthenticated edits and cross-origin requests', async () => {
    const noCsrf = await fetch(`${baseUrl}/api/portfolio/skills`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify([]),
    });
    assert.equal(noCsrf.status, 403);

    const { csrfToken, csrfCookie } = await fetchCsrf();
    const noAuth = await fetch(`${baseUrl}/api/portfolio/skills`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Cookie: csrfCookie,
        'X-CSRF-Token': csrfToken,
      },
      body: JSON.stringify([]),
    });
    assert.equal(noAuth.status, 401);

    const crossOrigin = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Origin: 'https://evil.example',
        Cookie: csrfCookie,
        'X-CSRF-Token': csrfToken,
      },
      body: JSON.stringify({ email: testEmail, password: testPassword }),
    });
    assert.equal(crossOrigin.status, 403);
  });

  it('authenticates admin, persists section edits, and manages Supabase Storage uploads', async () => {
    const { csrfToken, csrfCookie } = await fetchCsrf();

    const loginRes = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: csrfCookie,
        'X-CSRF-Token': csrfToken,
      },
      body: JSON.stringify({ email: testEmail, password: testPassword }),
    });
    assert.equal(loginRes.status, 200);
    const authCookies = parseCookies(loginRes.headers.getSetCookie());
    assert.ok(authCookies.portfolio_admin_token);
    const setCookieRaw = loginRes.headers.getSetCookie().join('; ');
    assert.match(setCookieRaw, /HttpOnly/i);
    assert.match(setCookieRaw, /SameSite=Lax/i);

    const cookieHeader = `${csrfCookie}; portfolio_admin_token=${authCookies.portfolio_admin_token}`;

    // Save edited profile
    const portfolio = await (await fetch(`${baseUrl}/api/portfolio`)).json();
    portfolio.profile.hero.tagline = 'Updated Production Tagline';
    const putRes = await fetch(`${baseUrl}/api/portfolio/profile`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Cookie: cookieHeader,
        'X-CSRF-Token': csrfToken,
      },
      body: JSON.stringify(portfolio.profile),
    });
    assert.equal(putRes.status, 200);
    const refetch = await (await fetch(`${baseUrl}/api/portfolio`)).json();
    assert.equal(refetch.profile.hero.tagline, 'Updated Production Tagline');

    // Reject spoofed PNG
    const badForm = new FormData();
    badForm.append(
      'file',
      new Blob(['not-png'], { type: 'image/png' }),
      'fake.png'
    );
    const badThumb = await fetch(`${baseUrl}/api/upload/thumbnail/smartqueue`, {
      method: 'POST',
      headers: { Cookie: cookieHeader, 'X-CSRF-Token': csrfToken },
      body: badForm,
    });
    assert.equal(badThumb.status, 400);

    // Upload valid PNG thumbnail -> Supabase Storage mock bucket
    const pngBytes = Buffer.from([
      0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d,
    ]);
    const goodForm = new FormData();
    goodForm.append(
      'file',
      new Blob([pngBytes], { type: 'image/png' }),
      'thumb.png'
    );
    const upRes = await fetch(`${baseUrl}/api/upload/thumbnail/smartqueue`, {
      method: 'POST',
      headers: { Cookie: cookieHeader, 'X-CSRF-Token': csrfToken },
      body: goodForm,
    });
    assert.equal(upRes.status, 200);
    const upJson = await upRes.json();
    assert.match(
      upJson.thumbnailUrl,
      /^https:\/\/mock-project\.supabase\.co\/storage\/v1\/object\/public\/portfolio-thumbnails\/smartqueue-/
    );
    assert.equal(mockSupabase.objects.size, 1);

    // Delete thumbnail removes object from bucket & clears project URL
    const delRes = await fetch(`${baseUrl}/api/upload/thumbnail/smartqueue`, {
      method: 'DELETE',
      headers: { Cookie: cookieHeader, 'X-CSRF-Token': csrfToken },
    });
    assert.equal(delRes.status, 200);
    assert.equal(mockSupabase.objects.size, 0);

    // Upload valid PDF resume -> portfolio-resume bucket
    const pdfForm = new FormData();
    pdfForm.append(
      'file',
      new Blob(['%PDF-1.4\n%%EOF'], { type: 'application/pdf' }),
      'resume.pdf'
    );
    const pdfRes = await fetch(`${baseUrl}/api/upload/resume`, {
      method: 'POST',
      headers: { Cookie: cookieHeader, 'X-CSRF-Token': csrfToken },
      body: pdfForm,
    });
    assert.equal(pdfRes.status, 200);
    const pdfJson = await pdfRes.json();
    assert.match(
      pdfJson.resumePath,
      /^https:\/\/mock-project\.supabase\.co\/storage\/v1\/object\/public\/portfolio-resume\//
    );
    assert.equal(pdfJson.profile.contact.resumeIsPlaceholder, false);
  });

  it('rate limits repeated failed login attempts', async () => {
    const { csrfToken, csrfCookie } = await fetchCsrf();
    for (let i = 0; i < 5; i += 1) {
      const fail = await fetch(`${baseUrl}/api/auth/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Cookie: csrfCookie,
          'X-CSRF-Token': csrfToken,
        },
        body: JSON.stringify({ email: testEmail, password: 'wrong-password' }),
      });
      assert.equal(fail.status, 401);
    }

    const blocked = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: csrfCookie,
        'X-CSRF-Token': csrfToken,
      },
      body: JSON.stringify({ email: testEmail, password: testPassword }),
    });
    assert.equal(blocked.status, 429);
    assert.ok(blocked.headers.get('retry-after'));
  });
});
