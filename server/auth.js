import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

const AUTH_COOKIE = 'portfolio_admin_token';
const CSRF_COOKIE = 'csrf_token';
const TOKEN_TTL_MS = 2 * 60 * 60 * 1000;
const RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000;
const MAX_LOGIN_FAILURES = 5;

function safeEqualString(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || !a || !b) {
    return false;
  }
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function getAllowedOrigins(env) {
  const raw =
    env.ALLOWED_ORIGINS ||
    'http://localhost:5173,http://127.0.0.1:5173,http://localhost:4173';
  return new Set(
    raw
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
  );
}

function isOriginPermitted(candidateOrigin, req, allowedOrigins) {
  if (allowedOrigins.has(candidateOrigin)) return true;
  const host = req.get('host');
  if (!host) return false;
  try {
    return new URL(candidateOrigin).host === host;
  } catch {
    return false;
  }
}

export function createAuthHandlers(env = process.env) {
  const loginFailures = new Map();
  const isProd = env.NODE_ENV === 'production';
  const allowedOrigins = getAllowedOrigins(env);

  function getConfig() {
    const adminEmail = (env.ADMIN_EMAIL || '').trim().toLowerCase();
    const adminPasswordHash = (env.ADMIN_PASSWORD_HASH || '').trim();
    const jwtSecret = (env.JWT_SECRET || '').trim();
    return { adminEmail, adminPasswordHash, jwtSecret };
  }

  function getClientIp(req) {
    return req.ip || req.socket?.remoteAddress || 'unknown';
  }

  function checkRateLimit(ip) {
    const now = Date.now();
    const entry = loginFailures.get(ip);
    if (!entry) return { allowed: true };
    if (now - entry.windowStart > RATE_LIMIT_WINDOW_MS) {
      loginFailures.delete(ip);
      return { allowed: true };
    }
    if (entry.count >= MAX_LOGIN_FAILURES) {
      const retryAfterSec = Math.ceil(
        (RATE_LIMIT_WINDOW_MS - (now - entry.windowStart)) / 1000
      );
      return { allowed: false, retryAfterSec };
    }
    return { allowed: true };
  }

  function recordFailure(ip) {
    const now = Date.now();
    const entry = loginFailures.get(ip);
    if (!entry || now - entry.windowStart > RATE_LIMIT_WINDOW_MS) {
      loginFailures.set(ip, { count: 1, windowStart: now });
    } else {
      entry.count += 1;
    }
  }

  function clearFailures(ip) {
    loginFailures.delete(ip);
  }

  function issueCsrfToken(req, res) {
    let token = req.cookies?.[CSRF_COOKIE];
    if (!token || typeof token !== 'string' || token.length < 32) {
      token = crypto.randomBytes(32).toString('hex');
    }
    res.cookie(CSRF_COOKIE, token, {
      httpOnly: false,
      sameSite: 'lax',
      secure: isProd,
      path: '/',
    });
    return res.json({ csrfToken: token });
  }

  function verifyCsrf(req, res, next) {
    const origin = req.get('origin');
    if (origin && !isOriginPermitted(origin, req, allowedOrigins)) {
      return res.status(403).json({ error: 'Blocked cross-origin request' });
    }

    const referer = req.get('referer');
    if (!origin && referer) {
      try {
        const refOrigin = new URL(referer).origin;
        if (!isOriginPermitted(refOrigin, req, allowedOrigins)) {
          return res.status(403).json({ error: 'Blocked cross-origin referer' });
        }
      } catch {
        return res.status(403).json({ error: 'Invalid referer header' });
      }
    }

    const cookieToken = req.cookies?.[CSRF_COOKIE];
    const headerToken = req.get('x-csrf-token');
    if (!safeEqualString(cookieToken, headerToken)) {
      return res.status(403).json({ error: 'Invalid or missing CSRF token' });
    }

    return next();
  }

  function verifyTokenFromRequest(req) {
    const { adminEmail, jwtSecret } = getConfig();
    if (!adminEmail || !jwtSecret) return null;

    const token = req.cookies?.[AUTH_COOKIE];
    if (!token) return null;

    try {
      const payload = jwt.verify(token, jwtSecret, { algorithms: ['HS256'] });
      if (
        payload &&
        payload.role === 'admin' &&
        typeof payload.sub === 'string' &&
        payload.sub.toLowerCase() === adminEmail
      ) {
        return payload;
      }
      return null;
    } catch {
      return null;
    }
  }

  function requireAdmin(req, res, next) {
    const payload = verifyTokenFromRequest(req);
    if (!payload) {
      return res.status(401).json({ error: 'Admin authentication required' });
    }
    req.admin = payload;
    return next();
  }

  function getSession(req, res) {
    const { adminEmail, adminPasswordHash, jwtSecret } = getConfig();
    const configured = Boolean(adminEmail && adminPasswordHash && jwtSecret);
    const payload = verifyTokenFromRequest(req);
    if (!payload) {
      return res.json({ authenticated: false, configured });
    }
    return res.json({
      authenticated: true,
      configured,
      email: payload.sub,
    });
  }

  async function login(req, res) {
    const { adminEmail, adminPasswordHash, jwtSecret } = getConfig();
    if (!adminEmail || !adminPasswordHash || !jwtSecret) {
      return res.status(503).json({
        error:
          'Admin credentials are not configured. Set ADMIN_EMAIL, ADMIN_PASSWORD_HASH, and JWT_SECRET.',
      });
    }

    const ip = getClientIp(req);
    const rateCheck = checkRateLimit(ip);
    if (!rateCheck.allowed) {
      res.set('Retry-After', String(rateCheck.retryAfterSec));
      return res.status(429).json({
        error: `Too many failed login attempts. Try again in ${rateCheck.retryAfterSec}s.`,
      });
    }

    const email =
      typeof req.body?.email === 'string'
        ? req.body.email.trim().toLowerCase()
        : '';
    const password =
      typeof req.body?.password === 'string' ? req.body.password : '';

    if (!email || !password) {
      recordFailure(ip);
      return res.status(400).json({ error: 'Email and password are required' });
    }

    const emailMatches = email === adminEmail;
    const passwordMatches = await bcrypt.compare(password, adminPasswordHash);

    if (!emailMatches || !passwordMatches) {
      recordFailure(ip);
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    clearFailures(ip);

    const token = jwt.sign({ sub: adminEmail, role: 'admin' }, jwtSecret, {
      algorithm: 'HS256',
      expiresIn: '2h',
    });

    res.cookie(AUTH_COOKIE, token, {
      httpOnly: true,
      sameSite: 'lax',
      secure: isProd,
      path: '/',
      maxAge: TOKEN_TTL_MS,
    });

    return res.json({ authenticated: true, email: adminEmail });
  }

  function logout(_req, res) {
    res.clearCookie(AUTH_COOKIE, {
      httpOnly: true,
      sameSite: 'lax',
      secure: isProd,
      path: '/',
    });
    return res.json({ authenticated: false });
  }

  return {
    issueCsrfToken,
    verifyCsrf,
    requireAdmin,
    getSession,
    login,
    logout,
  };
}
