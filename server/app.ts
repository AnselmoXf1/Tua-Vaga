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
<html lang="pt">
<head>
  <meta charset="UTF-8"/>
  <meta name="viewport" content="width=device-width,initial-scale=1"/>
  <meta name="robots" content="noindex,nofollow"/>
  <title>Tuavaga API · Blue Vision Solutions</title>
  <style>
    *,*::before,*::after{box-sizing:border-box;margin:0;padding:0}
    html,body{width:100%;height:100%;overflow:hidden}

    body{
      background:#03070f;
      font-family:'Segoe UI',system-ui,-apple-system,sans-serif;
      color:#e2e8f0;
      display:flex;align-items:center;justify-content:center;
    }

    /* ── canvas de partículas ── */
    #bg{position:fixed;inset:0;z-index:0;pointer-events:none}

    /* ── blob que segue o rato ── */
    #blob{
      position:fixed;width:520px;height:520px;
      border-radius:50%;
      background:radial-gradient(circle,rgba(99,102,241,.18) 0%,transparent 70%);
      pointer-events:none;z-index:1;
      transform:translate(-50%,-50%);
      transition:left .08s linear,top .08s linear;
      filter:blur(2px);
    }

    /* ── card central ── */
    .card{
      position:relative;z-index:2;
      text-align:center;
      padding:2.75rem 3.25rem;
      background:rgba(255,255,255,0.03);
      border:1px solid rgba(255,255,255,0.07);
      border-radius:1.5rem;
      backdrop-filter:blur(20px);
      max-width:460px;width:90%;
      box-shadow:0 0 60px rgba(99,102,241,.08),0 2px 2px rgba(0,0,0,.4);
      animation:fadeUp .6s cubic-bezier(.16,1,.3,1) both;
    }
    @keyframes fadeUp{from{opacity:0;transform:translateY(28px)}to{opacity:1;transform:translateY(0)}}

    /* ── status badge ── */
    .badge{
      display:inline-flex;align-items:center;gap:.45rem;
      font-size:.68rem;font-weight:700;letter-spacing:.13em;text-transform:uppercase;
      color:#818cf8;border:1px solid rgba(129,140,248,.25);
      border-radius:99px;padding:.28rem .9rem;margin-bottom:1.4rem;
    }
    .dot{
      width:.45rem;height:.45rem;border-radius:50%;
      background:#4ade80;
      box-shadow:0 0 6px #4ade80;
      animation:pulse 2.2s ease-in-out infinite;
      flex-shrink:0;
    }
    @keyframes pulse{0%,100%{opacity:1;transform:scale(1)}50%{opacity:.5;transform:scale(.8)}}

    /* ── logótipo ── */
    .logo{
      font-size:2rem;font-weight:900;letter-spacing:-.02em;
      color:#f8fafc;margin-bottom:.35rem;
      background:linear-gradient(135deg,#c7d2fe,#818cf8,#6366f1);
      -webkit-background-clip:text;-webkit-text-fill-color:transparent;
    }
    .logo span{-webkit-text-fill-color:#f8fafc;font-weight:400;font-size:1.5rem}

    .tagline{font-size:.82rem;color:#64748b;margin-bottom:1.9rem;line-height:1.6}
    .tagline a{color:#818cf8;text-decoration:none}
    .tagline a:hover{text-decoration:underline}

    /* ── chip de endpoint ── */
    .endpoint{
      display:inline-flex;align-items:center;gap:.6rem;
      background:#080d1a;border:1px solid #1e2d45;
      border-radius:.6rem;padding:.55rem 1rem;
      font-family:'Courier New',monospace;font-size:.78rem;
      color:#38bdf8;margin-bottom:2rem;cursor:pointer;
      transition:border-color .2s,box-shadow .2s;
      position:relative;user-select:all;
    }
    .endpoint:hover{border-color:#38bdf8;box-shadow:0 0 14px rgba(56,189,248,.15)}
    .copy-hint{font-size:.6rem;color:#334155;font-family:sans-serif;font-style:italic}

    /* ── divisor ── */
    .divider{border:none;border-top:1px solid #0f1c2e;margin-bottom:1.6rem}

    /* ── redes sociais ── */
    .socials{display:flex;justify-content:center;gap:.75rem;margin-bottom:1.6rem;flex-wrap:wrap}
    .social-btn{
      display:inline-flex;align-items:center;justify-content:center;
      width:2.4rem;height:2.4rem;border-radius:.6rem;
      border:1px solid rgba(255,255,255,.07);
      background:rgba(255,255,255,.04);
      color:#94a3b8;text-decoration:none;
      transition:transform .2s,background .2s,border-color .2s,color .2s,box-shadow .2s;
    }
    .social-btn:hover{transform:translateY(-3px) scale(1.08)}
    .social-btn.gh:hover{background:#24292e;border-color:#6e7681;color:#f0f6fc;box-shadow:0 4px 16px rgba(0,0,0,.4)}
    .social-btn.li:hover{background:#0a66c2;border-color:#0a66c2;color:#fff;box-shadow:0 4px 16px rgba(10,102,194,.35)}
    .social-btn.ig:hover{background:linear-gradient(135deg,#f09433,#e6683c,#dc2743,#cc2366,#bc1888);border-color:#e1306c;color:#fff;box-shadow:0 4px 16px rgba(225,48,108,.35)}
    .social-btn.wa:hover{background:#25d366;border-color:#25d366;color:#fff;box-shadow:0 4px 16px rgba(37,211,102,.35)}
    .social-btn.fb:hover{background:#1877f2;border-color:#1877f2;color:#fff;box-shadow:0 4px 16px rgba(24,119,242,.35)}
    .social-btn.em:hover{background:#6366f1;border-color:#6366f1;color:#fff;box-shadow:0 4px 16px rgba(99,102,241,.35)}
    .social-btn svg{width:1.1rem;height:1.1rem;fill:currentColor}

    /* ── créditos ── */
    .credits{font-size:.7rem;color:#1e3a5f}
    .credits strong{color:#334155}
  </style>
</head>
<body>
  <canvas id="bg"></canvas>
  <div id="blob"></div>

  <div class="card">
    <div class="badge"><span class="dot"></span>online &amp; operacional</div>

    <div class="logo">Tuavaga <span>API</span></div>
    <p class="tagline">
      Backend REST do portal de empregos<br>
      <a href="https://tuavaga.site" target="_blank" rel="noopener">tuavaga.site</a>
    </p>

    <div class="endpoint" id="ep" title="Clica para copiar">
      <span>GET /api/v1/health</span>
      <span class="copy-hint">copiar</span>
    </div>

    <hr class="divider"/>

    <div class="socials">
      <!-- GitHub -->
      <a class="social-btn gh" href="https://github.com/AnselmoXf1" target="_blank" rel="noopener" title="GitHub">
        <svg viewBox="0 0 24 24"><path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12"/></svg>
      </a>
      <!-- LinkedIn -->
      <a class="social-btn li" href="https://linkedin.com/in/anselmo-bistiro" target="_blank" rel="noopener" title="LinkedIn">
        <svg viewBox="0 0 24 24"><path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 01-2.063-2.065 2.064 2.064 0 112.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/></svg>
      </a>
      <!-- Instagram -->
      <a class="social-btn ig" href="https://www.instagram.com/anselmo.oficial_/" target="_blank" rel="noopener" title="Instagram">
        <svg viewBox="0 0 24 24"><path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.052.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98C8.333 23.986 8.741 24 12 24c3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 100 12.324 6.162 6.162 0 000-12.324zM12 16a4 4 0 110-8 4 4 0 010 8zm6.406-11.845a1.44 1.44 0 100 2.881 1.44 1.44 0 000-2.881z"/></svg>
      </a>
      <!-- WhatsApp -->
      <a class="social-btn wa" href="https://wa.me/258845462448" target="_blank" rel="noopener" title="WhatsApp">
        <svg viewBox="0 0 24 24"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51a12.8 12.8 0 00-.57-.01c-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/></svg>
      </a>
      <!-- Facebook -->
      <a class="social-btn fb" href="https://www.facebook.com/share/1AFxee83AE/" target="_blank" rel="noopener" title="Facebook">
        <svg viewBox="0 0 24 24"><path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/></svg>
      </a>
      <!-- Email -->
      <a class="social-btn em" href="mailto:anselmotrade3@gmail.com" title="Email">
        <svg viewBox="0 0 24 24"><path d="M20 4H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 4l-8 5-8-5V6l8 5 8-5v2z"/></svg>
      </a>
    </div>

    <hr class="divider"/>
    <p class="credits">Desenvolvido por <strong>Anselmo D. Bistiro</strong> · Blue Vision Solutions</p>
  </div>

  <script>
    /* ── blob segue o rato ── */
    const blob = document.getElementById('blob');
    document.addEventListener('mousemove', e => {
      blob.style.left = e.clientX + 'px';
      blob.style.top  = e.clientY + 'px';
    });

    /* ── copiar endpoint ── */
    document.getElementById('ep').addEventListener('click', function() {
      navigator.clipboard?.writeText('GET /api/v1/health').then(() => {
        const hint = this.querySelector('.copy-hint');
        hint.textContent = '✓ copiado';
        setTimeout(() => hint.textContent = 'copiar', 1600);
      });
    });

    /* ── canvas de partículas ── */
    (function(){
      const canvas = document.getElementById('bg');
      const ctx = canvas.getContext('2d');
      let W, H, particles = [];

      function resize(){
        W = canvas.width  = window.innerWidth;
        H = canvas.height = window.innerHeight;
      }
      resize();
      window.addEventListener('resize', resize);

      function rand(a,b){return a + Math.random()*(b-a)}

      for(let i=0;i<90;i++){
        particles.push({
          x: rand(0,window.innerWidth),
          y: rand(0,window.innerHeight),
          r: rand(.4,1.4),
          dx: rand(-.25,.25),
          dy: rand(-.18,.18),
          o: rand(.15,.55)
        });
      }

      function draw(){
        ctx.clearRect(0,0,W,H);
        for(const p of particles){
          ctx.beginPath();
          ctx.arc(p.x,p.y,p.r,0,Math.PI*2);
          ctx.fillStyle = 'rgba(129,140,248,'+p.o+')';
          ctx.fill();
          p.x += p.dx; p.y += p.dy;
          if(p.x<0)p.x=W; if(p.x>W)p.x=0;
          if(p.y<0)p.y=H; if(p.y>H)p.y=0;
        }
        requestAnimationFrame(draw);
      }
      draw();
    })();
  </script>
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
