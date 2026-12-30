/**
 * Ponto de entrada serverless da Vercel.
 *
 * Todas as rotas são reescritas para esta função (ver `vercel.json`), que por
 * sua vez delega na aplicação Express existente (`server/app.ts`) — assim o
 * backend mantém uma única base de código para o servidor local/Render e para
 * a Vercel.
 */
import type { IncomingMessage, ServerResponse } from 'node:http';
import { createApp } from '../server/app.ts';

type VercelGlobal = typeof globalThis & {
  __tuavagaApp?: Promise<import('express').Express>;
};

const g = globalThis as VercelGlobal;

function getApp(): Promise<import('express').Express> {
  if (!g.__tuavagaApp) {
    g.__tuavagaApp = createApp();
  }
  return g.__tuavagaApp;
}

export default async function handler(
  req: IncomingMessage,
  res: ServerResponse
): Promise<void> {
  try {
    const app = await getApp();
    app(req as never, res as never);
  } catch (err) {
    console.error('[vercel] Falha ao inicializar a aplicação:', err);
    res.statusCode = 500;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.end(JSON.stringify({ success: false, error: 'Erro interno do servidor.' }));
  }
}
