/**
 * Netlify Edge Function — Prerender para crawlers/bots.
 *
 * Quando um bot (Google, WhatsApp, Facebook, Telegram, etc.) pede
 * uma página de vaga, esta função redireciona para o backend Express
 * que serve HTML estático com Open Graph e JSON-LD corretos.
 *
 * Humanos com browser normal recebem a SPA React do Netlify.
 */

const BOT_PATTERNS = [
  'googlebot',
  'google-inspectiontool',
  'apis-google',
  'adsbot-google',
  'mediapartners-google',
  'facebookexternalhit',
  'facebookcatalog',
  'whatsapp',
  'twitterbot',
  'linkedinbot',
  'telegrambot',
  'slackbot',
  'discordbot',
  'bingbot',
  'yandexbot',
  'applebot',
  'pinterestbot',
  'embedly',
  'redditbot',
  'outbrain',
  'w3c_validator',
  'rogerbot',
  'semrushbot',
  'ahrefsbot',
  'mj12bot',
  'ia_archiver',
  'screaming frog',
];

const BACKEND = 'https://api.tuavaga.site';

export default async function prerender(request: Request): Promise<Response | void> {
  const ua = (request.headers.get('user-agent') || '').toLowerCase();
  const isBot = BOT_PATTERNS.some((p) => ua.includes(p));

  if (!isBot) {
    // Humano — deixa o Netlify servir a SPA normalmente
    return;
  }

  const url = new URL(request.url);
  const backendUrl = `${BACKEND}${url.pathname}${url.search}`;

  try {
    const res = await fetch(backendUrl, {
      headers: {
        'User-Agent': request.headers.get('user-agent') || '',
        'X-Forwarded-For': request.headers.get('x-forwarded-for') || '',
        'Accept': 'text/html',
      },
      // Sem seguir redirects — devolvemos directamente ao bot
      redirect: 'manual',
    });

    if (res.status === 404) {
      return new Response('Vaga não encontrada.', { status: 404 });
    }

    const html = await res.text();

    return new Response(html, {
      status: res.status,
      headers: {
        'Content-Type': 'text/html; charset=utf-8',
        'Cache-Control': 'public, max-age=300, stale-while-revalidate=3600',
        'X-Prerendered-By': 'tuavaga-edge',
      },
    });
  } catch {
    // Se o backend falhar, deixa a SPA tentar
    return;
  }
}

export const config = {
  path: '/vagas/:slug',
};
