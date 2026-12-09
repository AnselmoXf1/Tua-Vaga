import crypto from 'node:crypto';
import dotenv from 'dotenv';

dotenv.config();

const globalForSecret = globalThis as unknown as {
  __tuavagaJwtSecret?: string;
};

function resolveJwtSecret(): string {
  const fromEnv = process.env.JWT_SECRET?.trim();
  if (fromEnv && fromEnv.length >= 16) {
    return fromEnv;
  }
  if (!globalForSecret.__tuavagaJwtSecret) {
    globalForSecret.__tuavagaJwtSecret = crypto.randomBytes(32).toString('hex');
  }
  return globalForSecret.__tuavagaJwtSecret;
}

function resolveDatabaseUrl(): string {
  const raw = process.env.DATABASE_URL?.trim() || '';
  if (!raw || raw.includes('****************') || raw.includes('user:password@')) {
    return '';
  }
  return raw;
}

export const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  isProduction: process.env.NODE_ENV === 'production',
  port: Number(process.env.PORT || 3000),
  appUrl: (process.env.APP_URL || process.env.FRONTEND_URL || 'http://localhost:3000').replace(/\/+$/, ''),
  frontendUrl: (process.env.FRONTEND_URL || process.env.APP_URL || 'http://localhost:3000').replace(/\/+$/, ''),
  backendUrl: (process.env.BACKEND_URL || process.env.APP_URL || 'http://localhost:3000').replace(/\/+$/, ''),
  cookieDomain: process.env.COOKIE_DOMAIN?.trim() || '',
  jwtSecret: resolveJwtSecret(),
  get databaseUrl(): string {
    return resolveDatabaseUrl();
  },
  get s3() {
    return {
      endpoint: process.env.AWS_ENDPOINT_URL_S3?.trim() || '',
      accessKeyId: process.env.AWS_ACCESS_KEY_ID?.trim() || '',
      secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY?.trim() || '',
      region: process.env.AWS_REGION?.trim() || 'us-east-2',
      bucket: process.env.AWS_S3_BUCKET?.trim() || 'tuavaga-media',
      publicUrl: (process.env.AWS_S3_PUBLIC_URL?.trim() || '').replace(/\/+$/, ''),
    };
  },
  get isS3Configured(): boolean {
    const s3 = this.s3;
    return Boolean(s3.endpoint && s3.accessKeyId && s3.secretAccessKey && s3.bucket);
  },
  adminBootstrap: {
    name: process.env.ADMIN_NAME?.trim() || 'Administrador Tuavaga',
    email: process.env.ADMIN_EMAIL?.trim().toLowerCase() || '',
    password: process.env.ADMIN_PASSWORD || '',
  },
};
