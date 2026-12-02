import pg from 'pg';
import { PROFILE } from '../src/data/profile.ts';
import { SKILL_CATEGORIES } from '../src/data/skills.ts';
import { PROJECTS } from '../src/data/projects.ts';

const { Pool } = pg;

const VALID_SECTIONS = new Set(['profile', 'skills', 'projects']);

function getInitialSeeds() {
  return {
    profile: structuredClone(PROFILE),
    skills: structuredClone(SKILL_CATEGORIES),
    projects: structuredClone(PROJECTS),
  };
}

function shouldUseSsl(connectionString) {
  try {
    const parsed = new URL(connectionString);
    return (
      parsed.hostname !== 'localhost' &&
      parsed.hostname !== '127.0.0.1'
    );
  } catch {
    return true;
  }
}

export function createDatabase(connectionString = process.env.DATABASE_URL) {
  if (!connectionString) {
    throw new Error('DATABASE_URL is not configured.');
  }

  const pool = new Pool({
    connectionString,
    ssl: shouldUseSsl(connectionString)
      ? { rejectUnauthorized: false }
      : false,
    max: 5,
    connectionTimeoutMillis: 10000,
  });

  const ready = (async () => {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS public.portfolio_sections (
        section_key TEXT PRIMARY KEY
          CHECK (section_key IN ('profile', 'skills', 'projects')),
        data JSONB NOT NULL,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `);

    const seeds = getInitialSeeds();
    for (const [key, value] of Object.entries(seeds)) {
      await pool.query(
        `INSERT INTO public.portfolio_sections (section_key, data, updated_at)
         VALUES ($1, $2::jsonb, NOW())
         ON CONFLICT (section_key) DO NOTHING`,
        [key, JSON.stringify(value)]
      );
    }
  })();

  return {
    ready,

    isValidSection(section) {
      return VALID_SECTIONS.has(section);
    },

    async getSection(section) {
      if (!VALID_SECTIONS.has(section)) return null;
      await ready;
      const result = await pool.query(
        'SELECT data FROM public.portfolio_sections WHERE section_key = $1',
        [section]
      );
      return result.rows[0]?.data ?? null;
    },

    async getAllSections() {
      await ready;
      const result = await pool.query(
        'SELECT section_key, data FROM public.portfolio_sections'
      );
      const sections = {};
      for (const row of result.rows) {
        sections[row.section_key] = row.data;
      }
      return sections;
    },

    async saveSection(section, data) {
      if (!VALID_SECTIONS.has(section)) {
        throw new Error(`Invalid section: ${section}`);
      }
      await ready;
      await pool.query(
        `INSERT INTO public.portfolio_sections (section_key, data, updated_at)
         VALUES ($1, $2::jsonb, NOW())
         ON CONFLICT (section_key)
         DO UPDATE SET
           data = EXCLUDED.data,
           updated_at = NOW()`,
        [section, JSON.stringify(data)]
      );
      return data;
    },

    async close() {
      await pool.end();
    },
  };
}
