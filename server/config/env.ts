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
  get cloudinary() {
    const url = process.env.CLOUDINARY_URL?.trim() || '';
    if (url.startsWith('cloudinary://')) {
      try {
        const parsed = new URL(url.replace(/^cloudinary:\/\//, 'https://'));
        const cloudName = parsed.hostname;
        const apiKey = decodeURIComponent(parsed.username || '');
        const apiSecret = decodeURIComponent(parsed.password || '');
        if (cloudName && apiKey && apiSecret) {
          return { cloudName, apiKey, apiSecret };
        }
      } catch {
        // URL malformada — cai nas variáveis discretas abaixo.
      }
    }
    return {
      cloudName: process.env.CLOUDINARY_CLOUD_NAME?.trim() || '',
      apiKey: process.env.CLOUDINARY_API_KEY?.trim() || '',
      apiSecret: process.env.CLOUDINARY_API_SECRET?.trim() || '',
    };
  },
  get isCloudinaryConfigured(): boolean {
    const c = this.cloudinary;
    return Boolean(c.cloudName && c.apiKey && c.apiSecret);
  },
  adminBootstrap: {
    name: process.env.ADMIN_NAME?.trim() || 'Administrador Tuavaga',
    email: process.env.ADMIN_EMAIL?.trim().toLowerCase() || '',
    password: process.env.ADMIN_PASSWORD || '',
  },
  // Token de verificação do Google Search Console
  // Ex.: para <meta name="google-site-verification" content="XXXXX" />
  googleVerificationToken: process.env.GOOGLE_SITE_VERIFICATION?.trim() || '',
  // VAPID para Web Push Notifications
  vapidPublicKey: process.env.VAPID_PUBLIC_KEY?.trim() || '',
  vapidPrivateKeyPem: (process.env.VAPID_PRIVATE_KEY_PEM?.trim() || '').replace(/\\n/g, '\n'),
};
