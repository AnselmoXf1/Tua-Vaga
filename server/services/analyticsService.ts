import { getDb } from '../db/database.ts';
import type { JobStatus } from '../../src/shared/constants.ts';

export async function getDashboardAnalytics() {
  const db = await getDb();

  const summary = await db.queryOne<{
    totalJobs: number | string;
    publishedJobs: number | string | null;
    draftJobs: number | string | null;
    closedJobs: number | string | null;
    archivedJobs: number | string | null;
  }>(`
    SELECT
      COUNT(*) as "totalJobs",
      SUM(CASE WHEN status = 'PUBLISHED' THEN 1 ELSE 0 END) as "publishedJobs",
      SUM(CASE WHEN status = 'DRAFT' THEN 1 ELSE 0 END) as "draftJobs",
      SUM(CASE WHEN status = 'CLOSED' THEN 1 ELSE 0 END) as "closedJobs",
      SUM(CASE WHEN status = 'ARCHIVED' THEN 1 ELSE 0 END) as "archivedJobs"
    FROM jobs
  `);

  const viewsRow = await db.queryOne<{ totalViews: number | string }>(
    'SELECT COUNT(*) as "totalViews" FROM job_views'
  );

  const recentJobsRaw = await db.queryAll<{
    id: string;
    title: string;
    slug: string;
    organization: string;
    province: string;
    status: JobStatus;
    publishedAt: string | null;
    createdAt: string;
    categoryName: string;
    viewsCount: number | string;
  }>(`
    SELECT
      j.id, j.title, j.slug, j.organization, j.province, j.status,
      j.published_at as "publishedAt", j.created_at as "createdAt",
      c.name as "categoryName",
      COUNT(v.id) as "viewsCount"
    FROM jobs j
    INNER JOIN categories c ON c.id = j.category_id
    LEFT JOIN job_views v ON v.job_id = j.id
    GROUP BY j.id, c.id
    ORDER BY j.created_at DESC
    LIMIT 5
  `);

  const topViewedRaw = await db.queryAll<{
    id: string;
    title: string;
    slug: string;
    organization: string;
    status: JobStatus;
    categoryName: string;
    viewsCount: number | string;
  }>(`
    SELECT
      j.id, j.title, j.slug, j.organization, j.status,
      c.name as "categoryName",
      COUNT(v.id) as "viewsCount"
    FROM jobs j
    INNER JOIN categories c ON c.id = j.category_id
    LEFT JOIN job_views v ON v.job_id = j.id
    GROUP BY j.id, c.id
    HAVING COUNT(v.id) > 0
    ORDER BY COUNT(v.id) DESC, j.created_at DESC
    LIMIT 5
  `);

  const byCategoryRaw = await db.queryAll<{ label: string; count: number | string }>(`
    SELECT c.name as label, COUNT(j.id) as count
    FROM categories c
    INNER JOIN jobs j ON j.category_id = c.id
    GROUP BY c.id
    ORDER BY COUNT(j.id) DESC
    LIMIT 8
  `);

  const byProvinceRaw = await db.queryAll<{ label: string; count: number | string }>(`
    SELECT province as label, COUNT(*) as count
    FROM jobs
    GROUP BY province
    ORDER BY COUNT(*) DESC
    LIMIT 8
  `);

  const fourteenDaysAgoIso = new Date(Date.now() - 14 * 24 * 60 * 60 * 1000).toISOString();
  const viewsTimelineRaw = await db.queryAll<{ date: string; views: number | string }>(
    `SELECT substr(CAST(viewed_at AS TEXT), 1, 10) as date, COUNT(*) as views
     FROM job_views
     WHERE viewed_at >= ?
     GROUP BY substr(CAST(viewed_at AS TEXT), 1, 10)
     ORDER BY date ASC`,
    [fourteenDaysAgoIso]
  );

  return {
    totals: {
      totalJobs: Number(summary?.totalJobs || 0),
      publishedJobs: Number(summary?.publishedJobs || 0),
      draftJobs: Number(summary?.draftJobs || 0),
      closedJobs: Number(summary?.closedJobs || 0),
      archivedJobs: Number(summary?.archivedJobs || 0),
      totalViews: Number(viewsRow?.totalViews || 0),
    },
    recentJobs: recentJobsRaw.map((r) => ({ ...r, viewsCount: Number(r.viewsCount || 0) })),
    topViewedJobs: topViewedRaw.map((r) => ({ ...r, viewsCount: Number(r.viewsCount || 0) })),
    charts: {
      byCategory: byCategoryRaw.map((r) => ({ label: r.label, count: Number(r.count || 0) })),
      byProvince: byProvinceRaw.map((r) => ({ label: r.label, count: Number(r.count || 0) })),
      viewsTimeline: viewsTimelineRaw.map((r) => ({ date: r.date, views: Number(r.views || 0) })),
    },
  };
}
