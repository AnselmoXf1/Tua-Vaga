import { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.ts';
import { getDb } from '../db/database.ts';
import { AppError } from './errorHandler.ts';

export const AUTH_COOKIE_NAME = 'tuavaga_admin_token';

export interface AdminJwtPayload {
  sub: string;
  email: string;
  role: 'ADMIN' | 'SUPER_ADMIN';
}

export interface AuthenticatedRequest extends Request {
  admin?: {
    id: string;
    name: string;
    email: string;
    role: 'ADMIN' | 'SUPER_ADMIN';
  };
}

function isMutatingMethod(method: string): boolean {
  return ['POST', 'PUT', 'PATCH', 'DELETE'].includes(method.toUpperCase());
}

function verifyCsrfForCookieAuth(req: Request): boolean {
  const customHeader = req.get('x-requested-with');
  if (customHeader === 'XMLHttpRequest' || customHeader === 'TuavagaApp') {
    return true;
  }

  const origin = req.get('origin');
  const host = req.get('x-forwarded-host') || req.get('host');
  if (origin) {
    try {
      const originHost = new URL(origin).host;
      if (
        (host && originHost === host) ||
        originHost === 'tuavaga.site' ||
        originHost === 'www.tuavaga.site' ||
        originHost === new URL(env.frontendUrl).host
      ) {
        return true;
      }
    } catch {
      return false;
    }
  }

  if (!origin && !req.get('referer')) {
    return true;
  }

  return false;
}

export async function requireAdmin(
  req: AuthenticatedRequest,
  _res: Response,
  next: NextFunction
): Promise<void> {
  const authHeader = req.headers.authorization;
  const bearerToken =
    authHeader && authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : null;
  const cookieToken = req.cookies?.[AUTH_COOKIE_NAME] as string | undefined;

  const token = bearerToken || cookieToken;
  if (!token) {
    return next(new AppError('Autenticação administrativa necessária.', 401, 'UNAUTHORIZED'));
  }

  if (!bearerToken && cookieToken && isMutatingMethod(req.method)) {
    if (!verifyCsrfForCookieAuth(req)) {
      return next(new AppError('Pedido bloqueado pela verificação CSRF.', 403, 'CSRF_FAILED'));
    }
  }

  try {
    const decoded = jwt.verify(token, env.jwtSecret) as AdminJwtPayload;
    const db = await getDb();
    const adminRow = await db.queryOne<{
      id: string;
      name: string;
      email: string;
      role: 'ADMIN' | 'SUPER_ADMIN';
    }>('SELECT id, name, email, role FROM admin_users WHERE id = ?', [decoded.sub]);

    if (!adminRow) {
      return next(new AppError('Sessão administrativa inválida ou expirada.', 401, 'INVALID_SESSION'));
    }

    req.admin = adminRow;
    next();
  } catch {
    return next(new AppError('Sessão administrativa inválida ou expirada.', 401, 'INVALID_TOKEN'));
  }
}
