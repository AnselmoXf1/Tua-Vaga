import rateLimit from 'express-rate-limit';

export const publicApiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 300,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: 'Demasiados pedidos. Aguarda alguns minutos e tenta novamente.',
    code: 'RATE_LIMITED',
  },
});

export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: 'Demasiadas tentativas de autenticação. Aguarda 15 minutos.',
    code: 'AUTH_RATE_LIMITED',
  },
});

export const uploadLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 40,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: 'Limite de carregamentos atingido. Tenta novamente dentro de alguns minutos.',
    code: 'UPLOAD_RATE_LIMITED',
  },
});
