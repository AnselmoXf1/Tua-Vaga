import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import { CookieOptions, Request } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.ts';
import { getDb } from '../db/database.ts';
import { AppError } from '../middlewares/errorHandler.ts';
import { sanitizePlainText } from '../utils/sanitize.ts';

interface AdminUserRow {
  id: string;
  name: string;
  email: string;
  password_hash: string;
  role: 'ADMIN' | 'SUPER_ADMIN';
  created_at: string;
  updated_at: string;
}

export interface AdminProfile {
  id: string;
  name: string;
  email: string;
  role: 'ADMIN' | 'SUPER_ADMIN';
}

export async function getAuthStatus(): Promise<{ needsSetup: boolean; envManaged: boolean }> {
  const db = await getDb();
  const countRow = await db.queryOne<{ count: number | string }>(
    'SELECT COUNT(*) as count FROM admin_users'
  );
  const envManaged = Boolean(env.adminBootstrap.email && env.adminBootstrap.password);
  return {
    needsSetup: Number(countRow?.count || 0) === 0 && !envManaged,
    envManaged,
  };
}

export async function setupFirstAdmin(input: {
  name: string;
  email: string;
  password: string;
}): Promise<{ admin: AdminProfile; token: string }> {
  const db = await getDb();
  const envManaged = Boolean(env.adminBootstrap.email && env.adminBootstrap.password);
  if (envManaged) {
    throw new AppError(
      'O administrador principal já está configurado através das variáveis de ambiente.',
      403,
      'SETUP_LOCKED'
    );
  }

  const countRow = await db.queryOne<{ count: number | string }>(
    'SELECT COUNT(*) as count FROM admin_users'
  );
  if (Number(countRow?.count || 0) > 0) {
    throw new AppError(
      'O registo público de administradores não é permitido. Inicia sessão com a conta existente.',
      403,
      'REGISTRATION_DISABLED'
    );
  }

  const id = crypto.randomUUID();
  const name = sanitizePlainText(input.name);
  const email = input.email.trim().toLowerCase();
  const passwordHash = bcrypt.hashSync(input.password, 12);
  const nowIso = new Date().toISOString();

  await db.execute(
    `INSERT INTO admin_users (id, name, email, password_hash, role, created_at, updated_at)
     VALUES (?, ?, ?, ?, 'SUPER_ADMIN', ?, ?)`,
    [id, name, email, passwordHash, nowIso, nowIso]
  );

  const admin: AdminProfile = {
    id,
    name,
    email,
    role: 'SUPER_ADMIN',
  };
  return { admin, token: issueAdminToken(admin) };
}

export async function loginAdmin(input: {
  email: string;
  password: string;
}): Promise<{ admin: AdminProfile; token: string }> {
  const db = await getDb();
  const email = input.email.trim().toLowerCase();

  const row = await db.queryOne<AdminUserRow>(
    'SELECT id, name, email, password_hash, role, created_at, updated_at FROM admin_users WHERE email = ?',
    [email]
  );

  if (!row) {
    throw new AppError('Email ou palavra-passe incorrectos.', 401, 'INVALID_CREDENTIALS');
  }

  const matches = bcrypt.compareSync(input.password, row.password_hash);
  if (!matches) {
    throw new AppError('Email ou palavra-passe incorrectos.', 401, 'INVALID_CREDENTIALS');
  }

  const admin: AdminProfile = {
    id: row.id,
    name: row.name,
    email: row.email,
    role: row.role,
  };

  return { admin, token: issueAdminToken(admin) };
}

export function issueAdminToken(admin: AdminProfile): string {
  return jwt.sign(
    {
      sub: admin.id,
      email: admin.email,
      role: admin.role,
    },
    env.jwtSecret,
    { expiresIn: '12h' }
  );
}

export function getAuthCookieOptions(req: Request): CookieOptions {
  const isHttps =
    req.secure ||
    req.get('x-forwarded-proto') === 'https' ||
    env.isProduction;

  if (isHttps) {
    const opts: CookieOptions = {
      httpOnly: true,
      secure: true,
      sameSite: 'none',
      partitioned: true,
      maxAge: 12 * 60 * 60 * 1000,
      path: '/',
    };
    const host = req.get('x-forwarded-host') || req.get('host') || '';
    if (env.cookieDomain && host.endsWith('tuavaga.site')) {
      opts.domain = env.cookieDomain;
    }
    return opts;
  }

  return {
    httpOnly: true,
    secure: false,
    sameSite: 'lax',
    maxAge: 12 * 60 * 60 * 1000,
    path: '/',
  };
}
