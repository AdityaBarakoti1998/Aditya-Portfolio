import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { PROFILE } from '../src/data/profile.ts';
import { SKILL_CATEGORIES } from '../src/data/skills.ts';
import { PROJECTS } from '../src/data/projects.ts';

const VALID_SECTIONS = new Set(['profile', 'skills', 'projects']);

function getInitialSeeds() {
  return {
    profile: structuredClone(PROFILE),
    skills: structuredClone(SKILL_CATEGORIES),
    projects: structuredClone(PROJECTS),
  };
}

export function createDatabase(dbPath) {
  const resolvedPath =
    dbPath || path.resolve(process.cwd(), 'server/data/portfolio.db');

  if (resolvedPath !== ':memory:') {
    fs.mkdirSync(path.dirname(resolvedPath), { recursive: true });
  }

  const db = new DatabaseSync(resolvedPath);
  db.exec('PRAGMA journal_mode = WAL;');

  db.exec(`
    CREATE TABLE IF NOT EXISTS portfolio_sections (
      section_key TEXT PRIMARY KEY,
      data TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
  `);

  const seeds = getInitialSeeds();
  const checkStmt = db.prepare(
    'SELECT section_key FROM portfolio_sections WHERE section_key = ?'
  );
  const insertStmt = db.prepare(
    'INSERT INTO portfolio_sections (section_key, data, updated_at) VALUES (?, ?, ?)'
  );

  const now = new Date().toISOString();
  for (const [key, value] of Object.entries(seeds)) {
    const existing = checkStmt.get(key);
    if (!existing) {
      insertStmt.run(key, JSON.stringify(value), now);
    }
  }

  const getSectionStmt = db.prepare(
    'SELECT data, updated_at FROM portfolio_sections WHERE section_key = ?'
  );
  const getAllStmt = db.prepare(
    'SELECT section_key, data, updated_at FROM portfolio_sections'
  );
  const upsertStmt = db.prepare(`
    INSERT INTO portfolio_sections (section_key, data, updated_at)
    VALUES (?, ?, ?)
    ON CONFLICT(section_key) DO UPDATE SET
      data = excluded.data,
      updated_at = excluded.updated_at
  `);

  return {
    isValidSection(section) {
      return VALID_SECTIONS.has(section);
    },

    getSection(section) {
      if (!VALID_SECTIONS.has(section)) return null;
      const row = getSectionStmt.get(section);
      return row ? JSON.parse(row.data) : null;
    },

    getAllSections() {
      const rows = getAllStmt.all();
      const result = {};
      for (const row of rows) {
        result[row.section_key] = JSON.parse(row.data);
      }
      return result;
    },

    saveSection(section, data) {
      if (!VALID_SECTIONS.has(section)) {
        throw new Error(`Invalid section: ${section}`);
      }
      const timestamp = new Date().toISOString();
      upsertStmt.run(section, JSON.stringify(data), timestamp);
      return data;
    },

    close() {
      db.close();
    },
  };
}
