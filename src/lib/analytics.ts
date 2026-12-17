/**
 * Eventos personalizados para o Google Tag Manager / GA4.
 * Usa window.dataLayer directamente — sem dependência de SDK.
 */

declare global {
  interface Window {
    dataLayer: Record<string, unknown>[];
  }
}

function push(event: string, params: Record<string, unknown> = {}) {
  if (typeof window === 'undefined') return;
  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push({ event, ...params });
}

/** Visualização de vaga (page_view enriquecido) */
export function trackJobView(job: {
  slug: string;
  title: string;
  organization: string;
  category: string;
  province: string;
}) {
  push('job_view', {
    job_slug: job.slug,
    job_title: job.title,
    job_organization: job.organization,
    job_category: job.category,
    job_province: job.province,
  });
}

/** Clique em "Candidatar-se agora" */
export function trackApplyClick(job: {
  slug: string;
  title: string;
  organization: string;
}) {
  push('apply_click', {
    job_slug: job.slug,
    job_title: job.title,
    job_organization: job.organization,
  });
}

/** Partilha de vaga (WhatsApp, Facebook, copiar link) */
export function trackShare(job: { slug: string; title: string }, method: 'whatsapp' | 'facebook' | 'copy') {
  push('share', {
    method,
    content_type: 'job',
    item_id: job.slug,
    item_title: job.title,
  });
}

/** Pesquisa de vagas */
export function trackSearch(term: string) {
  push('search', { search_term: term });
}

/** Subscrição de notificações push */
export function trackPushSubscribe() {
  push('push_subscribe');
}
