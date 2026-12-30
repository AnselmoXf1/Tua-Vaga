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

function getApiLandingHtml(): string {
  return `<!DOCTYPE html>
<html lang="pt" style="height:100%">
<head>
  <meta charset="UTF-8"/>
  <meta name="viewport" content="width=device-width,initial-scale=1"/>
  <meta name="robots" content="noindex,nofollow"/>
  <title>Tuavaga API</title>
  <style>
    *,*::before,*::after{box-sizing:border-box;margin:0;padding:0}
    html,body{height:100%;overflow:hidden}
    body{
      display:flex;align-items:center;justify-content:center;
      background:#0a0f1e;
      font-family:'Segoe UI',system-ui,sans-serif;
      color:#e2e8f0;
    }
    .card{
      text-align:center;
      padding:2.5rem 3rem;
      background:rgba(255,255,255,0.04);
      border:1px solid rgba(255,255,255,0.08);
      border-radius:1.25rem;
      backdrop-filter:blur(12px);
      max-width:420px;width:90%;
    }
    .badge{
      display:inline-block;
      font-size:.7rem;font-weight:700;letter-spacing:.12em;
      text-transform:uppercase;color:#60a5fa;
      border:1px solid #60a5fa44;
      border-radius:99px;padding:.25rem .75rem;
      margin-bottom:1.25rem;
    }
    h1{font-size:1.75rem;font-weight:800;color:#f8fafc;line-height:1.2;margin-bottom:.5rem}
    .sub{font-size:.875rem;color:#94a3b8;margin-bottom:2rem;line-height:1.6}
    .endpoint{
      background:#0f172a;border:1px solid #1e293b;
      border-radius:.625rem;padding:.6rem 1rem;
      font-family:'JetBrains Mono','Courier New',monospace;
      font-size:.8rem;color:#38bdf8;
      margin-bottom:1.75rem;word-break:break-all;
    }
    .divider{border:none;border-top:1px solid #1e293b;margin-bottom:1.5rem}
    .dev{font-size:.75rem;color:#475569}
    .dev strong{color:#94a3b8}
    .dot{
      display:inline-block;width:.5rem;height:.5rem;
      background:#22c55e;border-radius:50%;
      margin-right:.4rem;vertical-align:middle;
      animation:pulse 2s infinite;
    }
    @keyframes pulse{0%,100%{opacity:1}50%{opacity:.4}}
    a{color:#60a5fa;text-decoration:none}
    a:hover{text-decoration:underline}
  </style>
</head>
<body>
  <div class="card">
    <div class="badge"><span class="dot"></span>online</div>
    <h1>Tuavaga API</h1>
    <p class="sub">Backend REST para o portal de empregos<br><a href="https://tuavaga.site" target="_blank" rel="noopener">tuavaga.site</a></p>
    <div class="endpoint">GET /api/v1/health</div>
    <hr class="divider"/>
    <p class="dev">
      Desenvolvido por <strong>Blue Vision Solutions</strong><br/>
      <a href="https://tuavaga.site" target="_blank" rel="noopener">tuavaga.site</a>
      &nbsp;·&nbsp;
      <a href="mailto:Info.bluevisionsolutions@gmail.com">Info.bluevisionsolutions@gmail.com</a>
    </p>
  </div>
</body>
</html>`;
}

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

  // Landing page da API — visível em api.tuavaga.site
  app.get('/', (_req, res) => {
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.send(getApiLandingHtml());
  });

  // REST API v1
  app.use('/api/v1', v1Router);

  // Tratamento centralizado de erros da API
  app.use('/api', errorHandler);

  return app;
}
