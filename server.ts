import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import { createServer as createViteServer } from 'vite';
import { env } from './server/config/env.ts';
import { createApp } from './server/app.ts';

async function startServer() {
  const app = await createApp();

  // No Render (produção) nunca usamos o servidor de dev do Vite: ele bloqueia
  // hosts que não sejam localhost, causando "Blocked request" no api.tuavaga.site.
  const useViteDev =
    process.env.NODE_ENV !== 'production' &&
    process.env.RENDER !== 'true' &&
    process.env.RENDER_EXTERNAL_URL === undefined;

  if (useViteDev) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexHtml = path.join(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build de produção não encontrada.');
      }
    });
  }

  app.listen(env.port, '0.0.0.0', () => {
    console.log(`Tuavaga.site a executar na porta ${env.port} (${env.nodeEnv})`);
  });
}

startServer();
