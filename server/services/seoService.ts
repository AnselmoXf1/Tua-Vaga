import { getDb } from '../db/database.ts';
import { env } from '../config/env.ts';

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/** Remove markdown-like symbols e trunca para meta description */
function buildDescription(text: string, maxLen = 160): string {
  const clean = text
    .replace(/[*_~`#>]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  return clean.length > maxLen ? clean.slice(0, maxLen - 1) + '…' : clean;
}

export async function generateSitemapXml(baseUrl: string): Promise<string> {
  const db = await getDb();
  const cleanBase = baseUrl.replace(/\/+$/, '');

  const staticPaths = [
    { path: '/', priority: '1.0', changefreq: 'daily' },
    { path: '/vagas', priority: '0.9', changefreq: 'hourly' },
    { path: '/sobre', priority: '0.6', changefreq: 'monthly' },
    { path: '/contactos', priority: '0.6', changefreq: 'monthly' },
    { path: '/politica-de-privacidade', priority: '0.4', changefreq: 'yearly' },
    { path: '/termos-de-utilizacao', priority: '0.4', changefreq: 'yearly' },
  ];

  const publishedJobs = await db.queryAll<{
    slug: string;
    title: string;
    organization: string;
    image_url: string | null;
    updated_at: string;
  }>(`
    SELECT slug, title, organization, image_url, updated_at
    FROM jobs
    WHERE status = 'PUBLISHED'
    ORDER BY COALESCE(published_at, created_at) DESC
  `);

  const urls = [
    ...staticPaths.map(
      (item) => `  <url>
    <loc>${escapeXml(`${cleanBase}${item.path}`)}</loc>
    <changefreq>${item.changefreq}</changefreq>
    <priority>${item.priority}</priority>
  </url>`
    ),
    ...publishedJobs.map((job) => {
      const lastmod = new Date(job.updated_at).toISOString().slice(0, 10);
      const imageTag = job.image_url
        ? `\n    <image:image>
      <image:loc>${escapeXml(job.image_url)}</image:loc>
      <image:title>${escapeXml(`${job.title} — ${job.organization}`)}</image:title>
    </image:image>`
        : '';
      return `  <url>
    <loc>${escapeXml(`${cleanBase}/vagas/${job.slug}`)}</loc>
    <lastmod>${lastmod}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.8</priority>${imageTag}
  </url>`;
    }),
  ];

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset
  xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
  xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${urls.join('\n')}
</urlset>`;
}

export function generateRobotsTxt(baseUrl: string): string {
  const cleanBase = baseUrl.replace(/\/+$/, '');
  return `User-agent: *
Allow: /
Disallow: /admin/
Disallow: /api/

Sitemap: ${cleanBase}/sitemap.xml
`;
}

/**
 * JSON-LD para o site inteiro (homepage).
 * Inclui WebSite + SearchAction — faz o Google entender
 * o campo de pesquisa e mostrar o "Sitelinks Search Box".
 */
export function generateWebsiteJsonLd(baseUrl: string): string {
  const cleanBase = baseUrl.replace(/\/+$/, '');
  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebSite',
        '@id': `${cleanBase}/#website`,
        url: cleanBase,
        name: 'Tuavaga.site',
        description: 'Portal de oportunidades de emprego, estágios e bolsas em Moçambique.',
        inLanguage: 'pt-MZ',
        potentialAction: {
          '@type': 'SearchAction',
          target: {
            '@type': 'EntryPoint',
            urlTemplate: `${cleanBase}/vagas?q={search_term_string}`,
          },
          'query-input': 'required name=search_term_string',
        },
      },
      {
        '@type': 'Organization',
        '@id': `${cleanBase}/#organization`,
        name: 'Tuavaga.site',
        url: cleanBase,
        logo: {
          '@type': 'ImageObject',
          url: `${cleanBase}/assets/aistudio/file_000000002bec821090b1e6f99562a6ed_cc938852.webp`,
        },
        sameAs: [
          'https://facebook.com/tuavaga',
        ],
      },
    ],
  };
  return JSON.stringify(jsonLd);
}

/**
 * Gera o conteúdo do ficheiro HTML de verificação do Google Search Console.
 * O Google pede um ficheiro como "googleXXXXXXXX.html" na raiz do site.
 */
export function generateGoogleVerificationHtml(token: string): string {
  return `google-site-verification: google${token}.html`;
}

interface JobForPrerender {
  title: string;
  slug: string;
  organization: string;
  description: string;
  image_url: string | null;
  province: string;
  location: string;
  application_deadline: string | null;
  published_at: string | null;
  updated_at: string;
  category_name: string;
  opportunity_type: string;
}

/**
 * Gera um HTML mínimo com todos os meta tags Open Graph, Twitter Card e
 * JSON-LD para uma vaga específica. Usado como resposta para crawlers/bots
 * (WhatsApp, Facebook, Google, Telegram, etc.) que não executam JavaScript.
 *
 * O HTML inclui um redirect imediato para a SPA em produção via
 * <meta http-equiv="refresh"> — humanos com JS são servidos pelo Netlify.
 */
export async function generateJobPrerenderHtml(slug: string): Promise<string | null> {
  const db = await getDb();

  const row = await db.queryOne<JobForPrerender>(`
    SELECT
      j.title, j.slug, j.organization, j.description,
      j.image_url, j.province, j.location,
      j.application_deadline, j.published_at, j.updated_at,
      c.name AS category_name,
      j.opportunity_type
    FROM jobs j
    JOIN categories c ON c.id = j.category_id
    WHERE j.slug = ? AND j.status = 'PUBLISHED'
    LIMIT 1
  `, [slug]);

  if (!row) return null;

  const frontendBase = env.frontendUrl.replace(/\/+$/, '');
  const backendBase  = env.backendUrl.replace(/\/+$/, '');
  const pageUrl      = `${frontendBase}/vagas/${row.slug}`;

  // Resolve a URL da imagem para absoluta
  const imageUrl = row.image_url
    ? (/^https?:\/\//i.test(row.image_url)
        ? row.image_url
        : `${backendBase}${row.image_url}`)
    : `${frontendBase}/og-default.jpg`;

  const title       = escapeHtml(`${row.title} — ${row.organization} | Tuavaga.site`);
  const description = escapeHtml(buildDescription(
    `${row.title} na ${row.organization} em ${row.location}, ${row.province}. ` +
    row.description
  ));
  const imageAlt    = escapeHtml(`${row.title} — ${row.organization}`);

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'JobPosting',
    title: row.title,
    description: buildDescription(row.description, 500),
    identifier: { '@type': 'PropertyValue', name: row.organization, value: row.slug },
    url: pageUrl,
    datePosted: row.published_at || row.updated_at,
    ...(row.application_deadline ? { validThrough: row.application_deadline } : {}),
    employmentType: row.opportunity_type,
    image: imageUrl,
    hiringOrganization: { '@type': 'Organization', name: row.organization },
    jobLocation: {
      '@type': 'Place',
      address: {
        '@type': 'PostalAddress',
        addressLocality: row.location,
        addressRegion: row.province,
        addressCountry: 'MZ',
      },
    },
  };

  return `<!doctype html>
<html lang="pt-MZ" prefix="og: https://ogp.me/ns#">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${title}</title>

  <!-- SEO básico -->
  <meta name="description" content="${description}" />
  <link rel="canonical" href="${escapeHtml(pageUrl)}" />
  <meta name="robots" content="index, follow" />

  <!-- Open Graph (Facebook, WhatsApp, LinkedIn, Telegram) -->
  <meta property="og:type"        content="article" />
  <meta property="og:site_name"   content="Tuavaga.site" />
  <meta property="og:locale"      content="pt_MZ" />
  <meta property="og:url"         content="${escapeHtml(pageUrl)}" />
  <meta property="og:title"       content="${title}" />
  <meta property="og:description" content="${description}" />
  <meta property="og:image"       content="${escapeHtml(imageUrl)}" />
  <meta property="og:image:alt"   content="${imageAlt}" />
  <meta property="og:image:width"  content="1200" />
  <meta property="og:image:height" content="630" />

  <!-- Twitter / X Card -->
  <meta name="twitter:card"        content="summary_large_image" />
  <meta name="twitter:title"       content="${title}" />
  <meta name="twitter:description" content="${description}" />
  <meta name="twitter:image"       content="${escapeHtml(imageUrl)}" />
  <meta name="twitter:image:alt"   content="${imageAlt}" />

  <!-- JSON-LD: JobPosting (indexação rica Google) -->
  <script type="application/ld+json">${JSON.stringify(jsonLd)}</script>

  <!-- Redirecionar humanos para a SPA via JavaScript (crawlers ignoram JS) -->
  <script>
    if (typeof window !== 'undefined' && navigator.userAgent && !/(googlebot|bingbot|yandex|facebookexternalhit|whatsapp|telegrambot|twitterbot|linkedinbot|slackbot|discordbot)/i.test(navigator.userAgent)) {
      window.location.replace("${escapeHtml(pageUrl)}");
    }
  </script>
</head>
<body>
  <main>
    <h1>${escapeHtml(row.title)}</h1>
    <p><strong>Organização:</strong> ${escapeHtml(row.organization)}</p>
    <p><strong>Localização:</strong> ${escapeHtml(row.location)}, ${escapeHtml(row.province)}</p>
    <p><strong>Tipo:</strong> ${escapeHtml(row.opportunity_type)}</p>
    ${row.application_deadline ? `<p><strong>Prazo:</strong> ${escapeHtml(row.application_deadline)}</p>` : ''}
    <p>${escapeHtml(buildDescription(row.description, 500))}</p>
    <a href="${escapeHtml(pageUrl)}">Ver vaga completa em Tuavaga.site</a>
  </main>
</body>
</html>`;
}
