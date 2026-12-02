# Aditya Barakoti — Personal Portfolio

A modern, minimalist developer and data analytics portfolio built with **React, TypeScript, Vite, Tailwind CSS, Lucide Icons, Framer Motion**, and an optional lightweight **Node.js + Express + `node:sqlite`** backend for secure admin inline content editing and media management.

## Overview

Showcases Aditya Barakoti's profile and four verified core projects across two complementary domains:

- **Backend & Software Development**
  1. **SmartQueue** — Spring Boot, MySQL pessimistic locking (`HTTP 201` vs `HTTP 409 Conflict`), JWT RBAC, walk-in priority token queue, and React frontend (`/projects/smartqueue`).
  2. **CDAC Hub** — Backend contributions in Spring Boot, MySQL, 5 JUnit 5 + Mockito unit tests (`ProjectServiceTest`), and bounded `@Async` `JavaMailSender` / `MimeMessageHelper` email notifications (`/projects/cdac-hub`).
- **Data Analytics**
  3. **Financial Analytics** — Python ETL (`yfinance`, `fredapi`, `pandas`), normalized 5-table MySQL schema (`findb`), 8 SQL window-function queries, and a 5-page Power BI dashboard with 12 DAX measures (`/projects/financial-analytics`).
  4. **Skill Radar** — Indian IT job-market intelligence pipeline (`Adzuna API`, `pytrends`, `PostgreSQL`, `dbt` staging/intermediate/mart layers, and SQL saturation/trajectory analytics) (`/projects/skill-radar`).

---

## Local Development

### Prerequisites
- Node.js 24+ (tested on Node `v24.18.0`, required for built-in `node:sqlite`)
- npm 10+

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Admin Credentials Securely (`.env`)
Copy `.env.example` to `.env` (never commit `.env` to Git):
```bash
cp .env.example .env
```
Generate your bcrypt password hash interactively (never stored in plain text):
```bash
npm run hash-password
```
Generate a strong random `JWT_SECRET`:
```bash
node -e "console.log('JWT_SECRET=' + require('crypto').randomBytes(48).toString('hex'))"
```
Paste both values and your `ADMIN_EMAIL` into `.env`.

### 3. Run Locally (Frontend + Backend API)
```bash
npm run dev:full
```
- Frontend: `http://localhost:5173` (proxies `/api` and `/uploads` to `http://127.0.0.1:5000`)
- Admin Login: `http://localhost:5173/admin` (or click the **Admin** link in the footer)

### Scripts
- `npm run dev:full` — Starts both Express API (`server/index.js`) and Vite dev server (`5173`)
- `npm run dev` — Starts Vite frontend only (falls back to static defaults in `src/data/*`)
- `npm run server` — Starts Express + SQLite API only
- `npm run hash-password` — Interactive bcrypt hash generator for `.env`
- `npm run test:api` — Runs backend security, persistence, and upload validation tests
- `npm run lint` — Runs `oxlint`
- `npm run build` — Runs `tsc -b && vite build`
- `npm run preview` — Previews production frontend bundle

---

## Inline Content & Media Editing Features

- **Admin-Only Cookie Authentication:** Email + bcrypt password verification with `HttpOnly` JWT cookies, double-submit CSRF tokens (`X-CSRF-Token` + Origin verification), and login rate limiting (5 failures / 15 min). No public registration exists.
- **Persistent SQLite Storage (`server/data/portfolio.db`):** Automatically seeds your verified portfolio content on first startup and persists inline edits to Hero, About, Skills, Projects, Education, Experience, Certifications, and Contact.
- **Project Thumbnails & Screenshots:** Upload, preview, replace, and remove JPG/PNG/WebP images per project. Large images are automatically resized/optimized in-browser before upload and verified by magic bytes on the server.
- **Resume PDF Management:** Upload, preview, replace, or remove your Resume PDF from the Contact & Resume editor.

---

## Deployment Notes

- Static SPA routing files are included (`vercel.json` for Vercel, `public/_redirects` for Netlify).
- Because the editing feature persists data in SQLite (`server/data/portfolio.db`) and uploaded files under `server/uploads/`, deploy the `server/` Node service on a persistent Node host (e.g. Render/Railway with a persistent volume, or migrate `server/db.js` / uploads to managed storage) when publishing live.
