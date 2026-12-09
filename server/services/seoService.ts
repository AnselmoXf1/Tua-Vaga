import { getDb } from '../db/database.ts';

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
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

  const publishedJobs = await db.queryAll<{ slug: string; updated_at: string }>(`
    SELECT slug, updated_at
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
      return `  <url>
    <loc>${escapeXml(`${cleanBase}/vagas/${job.slug}`)}</loc>
    <lastmod>${lastmod}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.8</priority>
  </url>`;
    }),
  ];

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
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
