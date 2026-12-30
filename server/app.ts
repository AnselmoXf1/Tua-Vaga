import cookieParser from 'cookie-parser';
import cors from 'cors';
import express, { Express } from 'express';
import helmet from 'helmet';
import { env } from './config/env.ts';
import { getDb } from './db/database.ts';
import { errorHandler } from './middlewares/errorHandler.ts';
import v1Router from './routes/v1/index.ts';
import { generateGoogleVerificationHtml, generateJobPrerenderHtml, generateRobotsTxt, generateSitemapXml, generateWebsiteJsonLd } from './services/seoService.ts';
import { getUploadsDirectory } from './services/uploadService.ts';

export async function createApp(): Promise<Express> {
  const app = express();
  app.set('trust proxy', 1);

  // Inicializar schema da base de dados (Neon PostgreSQL ou SQLite local) e categorias iniciais
  await getDb();

  // Segurança HTTP com Helmet (permitindo iframe da pré-visualização e imagens locais/Cloudinary)
  app.use(
    helmet({
      frameguard: false,
      contentSecurityPolicy: false,
      crossOriginEmbedderPolicy: false,
    })
  );

  // CORS restrito aos domínios autorizados
  const allowedOrigins = new Set(
    [
      env.appUrl,
      env.frontendUrl,
      env.backendUrl,
      'https://tuavaga.site',
      'https://www.tuavaga.site',
      'https://api.tuavaga.site',
      'http://localhost:3000',
      'http://127.0.0.1:3000',
    ].filter(Boolean)
  );

  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin || allowedOrigins.has(origin) || origin.endsWith('.run.app') || origin.endsWith('.vercel.app')) {
          callback(null, true);
          return;
        }
        callback(new Error('Origem não autorizada pela política CORS.'));
      },
      credentials: true,
    })
  );

  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: true, limit: '1mb' }));
  app.use(cookieParser());

  // Servir ficheiros carregados localmente com cabeçalhos seguros
  app.use(
    '/uploads',
    express.static(getUploadsDirectory(), {
      index: false,
      dotfiles: 'ignore',
      maxAge: '7d',
      setHeaders: (res) => {
        res.setHeader('X-Content-Type-Options', 'nosniff');
      },
    })
  );

  // Endpoints SEO
  app.get('/sitemap.xml', async (req, res, next) => {
    try {
      const reqBase = `${req.protocol}://${req.get('x-forwarded-host') || req.get('host') || 'localhost:3000'}`;
      const baseUrl = process.env.FRONTEND_URL?.trim() ? env.frontendUrl : reqBase;
      const xml = await generateSitemapXml(baseUrl);
      res.header('Content-Type', 'application/xml; charset=utf-8');
      res.send(xml);
    } catch (err) {
      next(err);
    }
  });

  app.get('/robots.txt', (req, res) => {
    const reqBase = `${req.protocol}://${req.get('x-forwarded-host') || req.get('host') || 'localhost:3000'}`;
    const baseUrl = process.env.FRONTEND_URL?.trim() ? env.frontendUrl : reqBase;
    res.header('Content-Type', 'text/plain; charset=utf-8');
    res.send(generateRobotsTxt(baseUrl));
  });

  // JSON-LD do site (WebSite + SearchAction) — consumido pelo index.html via fetch
  app.get('/api/v1/website-jsonld', (_req, res) => {
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=86400');
    res.send(generateWebsiteJsonLd(env.frontendUrl));
  });

  // Ficheiro de verificação do Google Search Console
  // Configura GOOGLE_SITE_VERIFICATION no Render com o token que o Google te dá.
  if (env.googleVerificationToken) {
    app.get(`/google${env.googleVerificationToken}.html`, (_req, res) => {
      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      res.send(generateGoogleVerificationHtml(env.googleVerificationToken));
    });
  }

  // Prerender para crawlers/bots (WhatsApp, Facebook, Google, Telegram, etc.)
  // O Netlify redireciona bots para cá via _redirects. Humanos recebem a SPA normal.
  app.get('/vagas/:slug', async (req, res, next) => {
    try {
      const slug = String(req.params.slug || '').trim();
      if (!slug || slug.length > 300) return next();
      const html = await generateJobPrerenderHtml(slug);
      if (!html) {
        res.status(404).send('Vaga não encontrada.');
        return;
      }
      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      res.setHeader('Cache-Control', 'public, max-age=300, stale-while-revalidate=3600');
      res.send(html);
    } catch (err) {
      next(err);
    }
  });

  // REST API v1
  app.use('/api/v1', v1Router);

  // Tratamento centralizado de erros da API
  app.use('/api', errorHandler);

  return app;
}
