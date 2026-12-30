import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type { DatabaseSync } from 'node:sqlite';
import bcrypt from 'bcryptjs';
import { Pool } from 'pg';
import { INITIAL_CATEGORIES } from '../../src/shared/constants.ts';
import { env } from '../config/env.ts';

export interface DbClient {
  dialect: 'postgres' | 'sqlite';
  queryAll<T = Record<string, unknown>>(sql: string, params?: unknown[]): Promise<T[]>;
  queryOne<T = Record<string, unknown>>(sql: string, params?: unknown[]): Promise<T | undefined>;
  execute(sql: string, params?: unknown[]): Promise<void>;
}

let cachedClient: DbClient | null = null;
let cachedModeKey: string | null = null;
let initPromise: Promise<DbClient> | null = null;
let sqliteRawInstance: DatabaseSync | null = null;
let pgPoolInstance: Pool | null = null;

function convertPlaceholdersToPg(sql: string): string {
  let index = 0;
  return sql.replace(/\?/g, () => {
    index += 1;
    return `$${index}`;
  });
}

function resolveSqlitePath(): string {
  const custom = process.env.TUAVAGA_DB_PATH?.trim();
  if (custom) {
    return custom;
  }
  // Na Vercel o sistema de ficheiros da função é apenas de leitura: usar /tmp.
  const baseDir = process.env.VERCEL ? '/tmp' : process.cwd();
  const dataDir = path.join(baseDir, 'data');
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }
  return path.join(dataDir, 'tuavaga.sqlite');
}

function getCurrentModeKey(): string {
  const customSqlite = process.env.TUAVAGA_DB_PATH?.trim();
  if (customSqlite) {
    return `sqlite:${customSqlite}`;
  }
  if (env.databaseUrl) {
    return `pg:${env.databaseUrl}`;
  }
  // Na Vercel não existe disco persistente: o SQLite apagaria os dados entre
  // invocações. Exigir PostgreSQL (Neon) em produção serverless.
  if (process.env.VERCEL) {
    throw new Error(
      'DATABASE_URL (PostgreSQL/Neon) é obrigatório na Vercel — o SQLite local não persiste em funções serverless.'
    );
  }
  return `sqlite:${resolveSqlitePath()}`;
}

export async function getDb(): Promise<DbClient> {
  const modeKey = getCurrentModeKey();
  if (cachedClient && cachedModeKey === modeKey) {
    return cachedClient;
  }
  if (initPromise && cachedModeKey === modeKey) {
    return initPromise;
  }

  cachedModeKey = modeKey;
  initPromise = initializeClient(modeKey);
  try {
    cachedClient = await initPromise;
    return cachedClient;
  } catch (err) {
    initPromise = null;
    cachedModeKey = null;
    throw err;
  }
}

export async function resetDbForTests(): Promise<void> {
  initPromise = null;
  cachedClient = null;
  cachedModeKey = null;
  if (sqliteRawInstance) {
    try {
      sqliteRawInstance.close();
    } catch {
      // Ignore
    }
    sqliteRawInstance = null;
  }
  if (pgPoolInstance) {
    try {
      await pgPoolInstance.end();
    } catch {
      // Ignore
    }
    pgPoolInstance = null;
  }
}

async function initializeClient(modeKey: string): Promise<DbClient> {
  if (modeKey.startsWith('pg:')) {
    const connectionString = modeKey.slice(3);
    const pool = new Pool({
      connectionString,
      ssl: { rejectUnauthorized: false },
      max: 10,
      connectionTimeoutMillis: 15000,
    });
    pool.on('error', (err) => {
      console.error('Erro inesperado na ligação PostgreSQL (Neon):', err);
    });
    pgPoolInstance = pool;

    const client: DbClient = {
      dialect: 'postgres',
      async queryAll<T>(sql: string, params: unknown[] = []): Promise<T[]> {
        const res = await pool.query(convertPlaceholdersToPg(sql), params);
        return res.rows as T[];
      },
      async queryOne<T>(sql: string, params: unknown[] = []): Promise<T | undefined> {
        const res = await pool.query(convertPlaceholdersToPg(sql), params);
        return res.rows[0] as T | undefined;
      },
      async execute(sql: string, params: unknown[] = []): Promise<void> {
        await pool.query(convertPlaceholdersToPg(sql), params);
      },
    };

    await initPostgresSchema(pool);
    await seedDefaults(client);
    return client;
  }

  const targetPath = modeKey.slice(7);
  if (targetPath !== ':memory:') {
    const dir = path.dirname(targetPath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
  }

  // Import dinâmico: evita falhar no arranque em runtimes sem `node:sqlite`
  // (funções serverless da Vercel) quando o PostgreSQL está em uso.
  const { DatabaseSync } = await import('node:sqlite');
  const db = new DatabaseSync(targetPath);
  db.exec('PRAGMA foreign_keys = ON;');
  if (targetPath !== ':memory:') {
    db.exec('PRAGMA journal_mode = WAL;');
  }
  sqliteRawInstance = db;

  const client: DbClient = {
    dialect: 'sqlite',
    async queryAll<T>(sql: string, params: unknown[] = []): Promise<T[]> {
      return db.prepare(sql).all(...(params as any[])) as unknown as T[];
    },
    async queryOne<T>(sql: string, params: unknown[] = []): Promise<T | undefined> {
      return db.prepare(sql).get(...(params as any[])) as unknown as T | undefined;
    },
    async execute(sql: string, params: unknown[] = []): Promise<void> {
      db.prepare(sql).run(...(params as any[]));
    },
  };

  initSqliteSchema(db);
  await seedDefaults(client);
  return client;
}

async function initPostgresSchema(pool: Pool): Promise<void> {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS admin_users (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'ADMIN' CHECK (role IN ('ADMIN', 'SUPER_ADMIN')),
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS categories (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL UNIQUE,
      slug TEXT NOT NULL UNIQUE,
      description TEXT,
      is_active INTEGER NOT NULL DEFAULT 1
    );

    CREATE INDEX IF NOT EXISTS idx_categories_active ON categories(is_active);

    CREATE TABLE IF NOT EXISTS jobs (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      slug TEXT NOT NULL UNIQUE,
      organization TEXT NOT NULL,
      description TEXT NOT NULL,
      image_url TEXT,
      application_url TEXT NOT NULL,
      category_id TEXT NOT NULL REFERENCES categories(id) ON DELETE RESTRICT ON UPDATE CASCADE,
      province TEXT NOT NULL,
      location TEXT NOT NULL,
      opportunity_type TEXT NOT NULL DEFAULT 'EMPREGO' CHECK (opportunity_type IN ('EMPREGO', 'ESTAGIO', 'BOLSA', 'CONSULTORIA', 'VOLUNTARIADO')),
      work_mode TEXT NOT NULL DEFAULT 'PRESENCIAL' CHECK (work_mode IN ('PRESENCIAL', 'REMOTO', 'HIBRIDO')),
      salary TEXT,
      requirements TEXT NOT NULL,
      responsibilities TEXT NOT NULL,
      required_documents TEXT,
      application_deadline TEXT,
      is_featured INTEGER NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'DRAFT' CHECK (status IN ('DRAFT', 'PUBLISHED', 'CLOSED', 'ARCHIVED')),
      published_at TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_jobs_status_published ON jobs(status, published_at);
    CREATE INDEX IF NOT EXISTS idx_jobs_category ON jobs(category_id);
    CREATE INDEX IF NOT EXISTS idx_jobs_province ON jobs(province);
    CREATE INDEX IF NOT EXISTS idx_jobs_type ON jobs(opportunity_type);
    CREATE INDEX IF NOT EXISTS idx_jobs_featured ON jobs(is_featured);

    CREATE TABLE IF NOT EXISTS job_views (
      id TEXT PRIMARY KEY,
      job_id TEXT NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,
      viewed_at TEXT NOT NULL,
      session_hash TEXT NOT NULL,
      UNIQUE (job_id, session_hash)
    );

    CREATE INDEX IF NOT EXISTS idx_job_views_job_date ON job_views(job_id, viewed_at);

    CREATE TABLE IF NOT EXISTS site_settings (
      id TEXT PRIMARY KEY,
      site_name TEXT NOT NULL DEFAULT 'Tuavaga.site',
      logo_url TEXT,
      contact_email TEXT NOT NULL DEFAULT 'Info.bluevisionsolutions@gmail.com',
      whatsapp TEXT NOT NULL DEFAULT '878157366',
      social_links TEXT NOT NULL DEFAULT '{}',
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS contact_messages (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT NOT NULL,
      subject TEXT NOT NULL,
      message TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS push_subscriptions (
      id TEXT PRIMARY KEY,
      endpoint TEXT NOT NULL UNIQUE,
      p256dh TEXT NOT NULL,
      auth TEXT NOT NULL,
      created_at TEXT NOT NULL
    );
  `);
}

function initSqliteSchema(db: DatabaseSync): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS admin_users (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'ADMIN' CHECK (role IN ('ADMIN', 'SUPER_ADMIN')),
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS categories (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL UNIQUE,
      slug TEXT NOT NULL UNIQUE,
      description TEXT,
      is_active INTEGER NOT NULL DEFAULT 1
    );

    CREATE INDEX IF NOT EXISTS idx_categories_active ON categories(is_active);

    CREATE TABLE IF NOT EXISTS jobs (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      slug TEXT NOT NULL UNIQUE,
      organization TEXT NOT NULL,
      description TEXT NOT NULL,
      image_url TEXT,
      application_url TEXT NOT NULL,
      category_id TEXT NOT NULL,
      province TEXT NOT NULL,
      location TEXT NOT NULL,
      opportunity_type TEXT NOT NULL DEFAULT 'EMPREGO' CHECK (opportunity_type IN ('EMPREGO', 'ESTAGIO', 'BOLSA', 'CONSULTORIA', 'VOLUNTARIADO')),
      work_mode TEXT NOT NULL DEFAULT 'PRESENCIAL' CHECK (work_mode IN ('PRESENCIAL', 'REMOTO', 'HIBRIDO')),
      salary TEXT,
      requirements TEXT NOT NULL,
      responsibilities TEXT NOT NULL,
      required_documents TEXT,
      application_deadline TEXT,
      is_featured INTEGER NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'DRAFT' CHECK (status IN ('DRAFT', 'PUBLISHED', 'CLOSED', 'ARCHIVED')),
      published_at TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE RESTRICT ON UPDATE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_jobs_status_published ON jobs(status, published_at);
    CREATE INDEX IF NOT EXISTS idx_jobs_category ON jobs(category_id);
    CREATE INDEX IF NOT EXISTS idx_jobs_province ON jobs(province);
    CREATE INDEX IF NOT EXISTS idx_jobs_type ON jobs(opportunity_type);
    CREATE INDEX IF NOT EXISTS idx_jobs_featured ON jobs(is_featured);

    CREATE TABLE IF NOT EXISTS job_views (
      id TEXT PRIMARY KEY,
      job_id TEXT NOT NULL,
      viewed_at TEXT NOT NULL,
      session_hash TEXT NOT NULL,
      FOREIGN KEY (job_id) REFERENCES jobs(id) ON DELETE CASCADE,
      UNIQUE (job_id, session_hash)
    );

    CREATE INDEX IF NOT EXISTS idx_job_views_job_date ON job_views(job_id, viewed_at);

    CREATE TABLE IF NOT EXISTS site_settings (
      id TEXT PRIMARY KEY,
      site_name TEXT NOT NULL DEFAULT 'Tuavaga.site',
      logo_url TEXT,
      contact_email TEXT NOT NULL DEFAULT 'Info.bluevisionsolutions@gmail.com',
      whatsapp TEXT NOT NULL DEFAULT '878157366',
      social_links TEXT NOT NULL DEFAULT '{}',
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS contact_messages (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT NOT NULL,
      subject TEXT NOT NULL,
      message TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS push_subscriptions (
      id TEXT PRIMARY KEY,
      endpoint TEXT NOT NULL UNIQUE,
      p256dh TEXT NOT NULL,
      auth TEXT NOT NULL,
      created_at TEXT NOT NULL
    );
  `);
}

async function seedDefaults(db: DbClient): Promise<void> {
  const nowIso = new Date().toISOString();

  for (const cat of INITIAL_CATEGORIES) {
    await db.execute(
      `INSERT INTO categories (id, name, slug, description, is_active)
       VALUES (?, ?, ?, ?, 1)
       ON CONFLICT (slug) DO NOTHING`,
      [crypto.randomUUID(), cat.name, cat.slug, cat.description]
    );
  }

  await db.execute(
    `INSERT INTO site_settings (id, site_name, logo_url, contact_email, whatsapp, social_links, updated_at)
     VALUES ('default', 'Tuavaga.site', NULL, 'Info.bluevisionsolutions@gmail.com', '878157366', ?, ?)
     ON CONFLICT (id) DO NOTHING`,
    [
      JSON.stringify({
        facebook: 'https://facebook.com',
        linkedin: 'https://linkedin.com',
        instagram: 'https://instagram.com',
      }),
      nowIso,
    ]
  );

  await db.execute(
    `UPDATE site_settings
     SET contact_email = 'Info.bluevisionsolutions@gmail.com',
         whatsapp = '878157366',
         updated_at = ?
     WHERE id = 'default'
       AND contact_email = 'contacto@tuavaga.site'
       AND whatsapp = '+258 84 000 0000'`,
    [nowIso]
  );

  if (env.adminBootstrap.email && env.adminBootstrap.password) {
    const existing = await db.queryOne<{ id: string }>(
      'SELECT id FROM admin_users WHERE email = ?',
      [env.adminBootstrap.email]
    );
    const passwordHash = bcrypt.hashSync(env.adminBootstrap.password, 12);
    if (!existing) {
      await db.execute(
        `INSERT INTO admin_users (id, name, email, password_hash, role, created_at, updated_at)
         VALUES (?, ?, ?, ?, 'SUPER_ADMIN', ?, ?)`,
        [
          crypto.randomUUID(),
          env.adminBootstrap.name,
          env.adminBootstrap.email,
          passwordHash,
          nowIso,
          nowIso,
        ]
      );
    } else {
      await db.execute(
        `UPDATE admin_users
         SET name = ?, password_hash = ?, updated_at = ?
         WHERE id = ?`,
        [env.adminBootstrap.name, passwordHash, nowIso, existing.id]
      );
    }
  }
}
