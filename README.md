# Aditya Barakoti — Personal Portfolio

A modern, minimalist developer and data analytics portfolio built with **React, TypeScript, Vite, Tailwind CSS, Lucide Icons, Framer Motion**, and an **Express + Supabase PostgreSQL + Supabase Storage** backend for secure admin inline content editing and persistent media management.

## Architecture

- **Frontend:** React 19 + TypeScript + Vite 8 + Tailwind CSS v4
- **Backend & Static Host (Single Origin):** Express 5 serving `/api/*` and the built `dist/` SPA from `0.0.0.0:$PORT`
- **Database:** Supabase PostgreSQL (`public.portfolio_sections`) via `pg`
- **Media Storage:** Supabase Storage public buckets (`portfolio-thumbnails`, `portfolio-screenshots`, `portfolio-resume`)

---

## Local Development

### Prerequisites
- Node.js 24+ (tested on Node `v24.18.0`)
- npm 10+

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Environment Variables (`.env`)
Copy [.env.example](.env.example) to `.env` (never commit `.env` to Git):
```bash
cp .env.example .env
```
Set:
- `DATABASE_URL` — Supabase PostgreSQL connection string
- `SUPABASE_URL` — Supabase project URL (`https://<project-ref>.supabase.co`)
- `SUPABASE_SERVICE_ROLE_KEY` — Supabase server-side service-role key (never expose to frontend)
- `ADMIN_EMAIL` — Administrator sign-in email
- `ADMIN_PASSWORD_HASH` — Generate via `npm run hash-password`
- `JWT_SECRET` — Generate via:
  ```bash
  node -e "console.log('JWT_SECRET=' + require('crypto').randomBytes(48).toString('hex'))"
  ```

### 3. Migrate Existing Local Uploads (One-Time)
Once `DATABASE_URL`, `SUPABASE_URL`, and `SUPABASE_SERVICE_ROLE_KEY` are set in `.env`:
```bash
npm run migrate:supabase
```
This safely uploads existing files from `server/uploads/` into your Supabase Storage buckets, updates matching references in `public.portfolio_sections`, and verifies every public URL returns `200 OK` without modifying your original SQLite backup or local files.

### 4. Run Locally
- Development (Vite + Express): `npm run dev:full`
- Production single-origin preview locally:
  ```bash
  npm run build
  npm start
  ```

### Scripts
- `npm run dev:full` — Starts Express API (`5000`) and Vite dev server (`5173`)
- `npm run build` — Compiles TypeScript and builds `dist/`
- `npm start` — Serves API + built `dist/` SPA on `0.0.0.0:$PORT`
- `npm run migrate:supabase` — Migrates local uploads & missing sections to Supabase
- `npm run hash-password` — Interactive bcrypt hash generator for `.env`
- `npm run test:api` — Runs API security, persistence, and storage tests
- `npm run lint` — Runs `oxlint`

---

## Render Deployment (Single Origin Free Web Service)

A starter Blueprint is included in [render.yaml](render.yaml). Configure a new **Render Web Service** (separate from any existing services):

- **Branch:** `feature/supabase-migration` (or `main` once merged)
- **Build Command:** `npm ci && npm run build`
- **Start Command:** `npm start`
- **Health Check Path:** `/api/health`
- **Environment Variables:**
  - `NODE_ENV=production`
  - `DATABASE_URL`
  - `SUPABASE_URL`
  - `SUPABASE_SERVICE_ROLE_KEY`
  - `ADMIN_EMAIL`
  - `ADMIN_PASSWORD_HASH`
  - `JWT_SECRET`
  - `ALLOWED_ORIGINS` (your Render URL, e.g. `https://your-service.onrender.com`)
