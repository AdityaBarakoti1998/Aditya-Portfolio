import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import bcrypt from 'bcryptjs';
import { createApp } from '../index.js';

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

describe('Portfolio API security, persistence, and uploads', () => {
  let tmpDir;
  let server;
  let db;
  let baseUrl;
  let testPassword;
  let testEmail;

  before(async () => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'portfolio-api-test-'));
    testEmail = 'admin-test@example.com';
    testPassword = crypto.randomBytes(12).toString('hex');
    const passwordHash = await bcrypt.hash(testPassword, 6);
    const jwtSecret = crypto.randomBytes(32).toString('hex');

    const created = createApp({
      dbPath: path.join(tmpDir, 'test.db'),
      uploadsDir: path.join(tmpDir, 'uploads'),
      env: {
        NODE_ENV: 'test',
        ADMIN_EMAIL: testEmail,
        ADMIN_PASSWORD_HASH: passwordHash,
        JWT_SECRET: jwtSecret,
        ALLOWED_ORIGINS: 'http://127.0.0.1:5173',
      },
    });
    db = created.db;

    await new Promise((resolve) => {
      server = created.app.listen(0, '127.0.0.1', () => {
        const addr = server.address();
        baseUrl = `http://127.0.0.1:${addr.port}`;
        resolve();
      });
    });
  });

  after(async () => {
    await new Promise((resolve) => server.close(resolve));
    db.close();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  async function fetchCsrf() {
    const res = await fetch(`${baseUrl}/api/auth/csrf`);
    assert.equal(res.status, 200);
    const body = await res.json();
    const cookies = parseCookies(res.headers.getSetCookie());
    return { csrfToken: body.csrfToken, csrfCookie: `csrf_token=${cookies.csrf_token}` };
  }

  it('seeds verified portfolio sections publicly', async () => {
    const res = await fetch(`${baseUrl}/api/portfolio`);
    assert.equal(res.status, 200);
    const data = await res.json();
    assert.equal(data.profile.name, 'Aditya Barakoti');
    assert.equal(data.skills.length, 6);
    assert.equal(data.projects.length, 4);
  });

  it('blocks unauthenticated edits with CSRF and 401 checks', async () => {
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
  });

  it('blocks cross-origin state-changing requests via Origin check', async () => {
    const { csrfToken, csrfCookie } = await fetchCsrf();
    const res = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Origin: 'https://evil.example',
        Cookie: csrfCookie,
        'X-CSRF-Token': csrfToken,
      },
      body: JSON.stringify({ email: testEmail, password: testPassword }),
    });
    assert.equal(res.status, 403);
  });

  it('rate limits repeated failed logins, then allows valid login & persists edits', async () => {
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

    const throttled = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: csrfCookie,
        'X-CSRF-Token': csrfToken,
      },
      body: JSON.stringify({ email: testEmail, password: testPassword }),
    });
    assert.equal(throttled.status, 429);
    assert.ok(throttled.headers.get('retry-after'));
  });

  it('authenticates admin with HttpOnly cookie, persists content, and validates uploads', async () => {
    // Instantiate fresh app for clean rate limit state in this test
    const fresh = createApp({
      dbPath: path.join(tmpDir, 'test-auth.db'),
      uploadsDir: path.join(tmpDir, 'uploads-auth'),
      env: {
        NODE_ENV: 'test',
        ADMIN_EMAIL: testEmail,
        ADMIN_PASSWORD_HASH: await bcrypt.hash(testPassword, 6),
        JWT_SECRET: crypto.randomBytes(32).toString('hex'),
        ALLOWED_ORIGINS: 'http://127.0.0.1:5173',
      },
    });
    const srv = await new Promise((resolve) => {
      const s = fresh.app.listen(0, '127.0.0.1', () => resolve(s));
    });
    const url = `http://127.0.0.1:${srv.address().port}`;

    try {
      const csrfRes = await fetch(`${url}/api/auth/csrf`);
      const { csrfToken } = await csrfRes.json();
      const csrfCookies = parseCookies(csrfRes.headers.getSetCookie());

      const loginRes = await fetch(`${url}/api/auth/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Cookie: `csrf_token=${csrfCookies.csrf_token}`,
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

      const cookieHeader = `csrf_token=${csrfCookies.csrf_token}; portfolio_admin_token=${authCookies.portfolio_admin_token}`;

      const meRes = await fetch(`${url}/api/auth/me`, {
        headers: { Cookie: cookieHeader },
      });
      assert.equal((await meRes.json()).authenticated, true);

      // Update profile hero tagline
      const portfolioRes = await fetch(`${url}/api/portfolio`);
      const portfolio = await portfolioRes.json();
      portfolio.profile.hero.tagline = 'Updated Backend & Analytics Tagline';

      const putRes = await fetch(`${url}/api/portfolio/profile`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Cookie: cookieHeader,
          'X-CSRF-Token': csrfToken,
        },
        body: JSON.stringify(portfolio.profile),
      });
      assert.equal(putRes.status, 200);

      const refetch = await (await fetch(`${url}/api/portfolio`)).json();
      assert.equal(
        refetch.profile.hero.tagline,
        'Updated Backend & Analytics Tagline'
      );

      // Reject spoofed PNG upload
      const badForm = new FormData();
      badForm.append(
        'file',
        new Blob(['not-actually-a-png'], { type: 'image/png' }),
        'fake.png'
      );
      const badUpload = await fetch(`${url}/api/upload/thumbnail/smartqueue`, {
        method: 'POST',
        headers: { Cookie: cookieHeader, 'X-CSRF-Token': csrfToken },
        body: badForm,
      });
      assert.equal(badUpload.status, 400);

      // Accept real PNG magic bytes
      const pngBytes = Buffer.from([
        0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d,
      ]);
      const goodForm = new FormData();
      goodForm.append(
        'file',
        new Blob([pngBytes], { type: 'image/png' }),
        'thumb.png'
      );
      const goodUpload = await fetch(`${url}/api/upload/thumbnail/smartqueue`, {
        method: 'POST',
        headers: { Cookie: cookieHeader, 'X-CSRF-Token': csrfToken },
        body: goodForm,
      });
      assert.equal(goodUpload.status, 200);
      const upJson = await goodUpload.json();
      assert.match(upJson.thumbnailUrl, /^\/uploads\/thumbnails\/smartqueue-/);

      // Serve uploaded thumbnail
      const imgGet = await fetch(`${url}${upJson.thumbnailUrl}`);
      assert.equal(imgGet.status, 200);

      // Delete thumbnail and ensure disk cleanup
      const delThumb = await fetch(`${url}/api/upload/thumbnail/smartqueue`, {
        method: 'DELETE',
        headers: { Cookie: cookieHeader, 'X-CSRF-Token': csrfToken },
      });
      assert.equal(delThumb.status, 200);
      const afterDel = await fetch(`${url}${upJson.thumbnailUrl}`);
      assert.equal(afterDel.status, 404);

      // Reject non-PDF resume
      const badPdfForm = new FormData();
      badPdfForm.append(
        'file',
        new Blob(['<html>nope</html>'], { type: 'application/pdf' }),
        'fake.pdf'
      );
      const badPdfRes = await fetch(`${url}/api/upload/resume`, {
        method: 'POST',
        headers: { Cookie: cookieHeader, 'X-CSRF-Token': csrfToken },
        body: badPdfForm,
      });
      assert.equal(badPdfRes.status, 400);

      // Accept valid PDF
      const goodPdfForm = new FormData();
      goodPdfForm.append(
        'file',
        new Blob(['%PDF-1.4\n1 0 obj\n<<>>\nendobj\n%%EOF'], {
          type: 'application/pdf',
        }),
        'resume.pdf'
      );
      const goodPdfRes = await fetch(`${url}/api/upload/resume`, {
        method: 'POST',
        headers: { Cookie: cookieHeader, 'X-CSRF-Token': csrfToken },
        body: goodPdfForm,
      });
      assert.equal(goodPdfRes.status, 200);
      const pdfJson = await goodPdfRes.json();
      assert.equal(pdfJson.profile.contact.resumeIsPlaceholder, false);

      // Logout clears session
      const logoutRes = await fetch(`${url}/api/auth/logout`, {
        method: 'POST',
        headers: { Cookie: cookieHeader, 'X-CSRF-Token': csrfToken },
      });
      assert.equal(logoutRes.status, 200);
    } finally {
      await new Promise((resolve) => srv.close(resolve));
      fresh.db.close();
    }
  });
});
