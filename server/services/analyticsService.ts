import { getDb, type DbClient } from '../db/database.ts';
import type { JobStatus } from '../../src/shared/constants.ts';

/** Executa uma query; em caso de erro devolve o valor por omissão para que
 *  uma falha isolada não derrube o dashboard inteiro (evita 500 global). */
async function safeQueryOne<T>(
  db: DbClient,
  sql: string,
  params: unknown[],
  fallback: T
): Promise<T> {
  try {
    const row = await db.queryOne<T>(sql, params);
    return row ?? fallback;
  } catch {
    return fallback;
  }
}

async function safeQueryAll<T>(
  db: DbClient,
  sql: string,
  params: unknown[] = []
): Promise<T[]> {
  try {
    return await db.queryAll<T>(sql, params);
  } catch {
    return [];
  }
}

export async function getDashboardAnalytics() {
  const db = await getDb();

  // ── Totais gerais ──────────────────────────────────────────────────────────
  const summary = await safeQueryOne<{
    totalJobs: number | string;
    publishedJobs: number | string | null;
    draftJobs: number | string | null;
    closedJobs: number | string | null;
    archivedJobs: number | string | null;
  }>(
    db,
    `
    SELECT
      COUNT(*) as "totalJobs",
      SUM(CASE WHEN status = 'PUBLISHED' THEN 1 ELSE 0 END) as "publishedJobs",
      SUM(CASE WHEN status = 'DRAFT'     THEN 1 ELSE 0 END) as "draftJobs",
      SUM(CASE WHEN status = 'CLOSED'    THEN 1 ELSE 0 END) as "closedJobs",
      SUM(CASE WHEN status = 'ARCHIVED'  THEN 1 ELSE 0 END) as "archivedJobs"
    FROM jobs
  `,
    [],
    {
      totalJobs: 0,
      publishedJobs: 0,
      draftJobs: 0,
      closedJobs: 0,
      archivedJobs: 0,
    }
  );

  const viewsRow = await safeQueryOne<{ totalViews: number | string }>(
    db,
    'SELECT COUNT(*) as "totalViews" FROM job_views',
    [],
    { totalViews: 0 }
  );

  // ── Visualizações hoje vs ontem ────────────────────────────────────────────
  const todayStart    = new Date(); todayStart.setHours(0,0,0,0);
  const yesterdayStart = new Date(todayStart); yesterdayStart.setDate(yesterdayStart.getDate() - 1);
  const weekStart     = new Date(todayStart); weekStart.setDate(weekStart.getDate() - 7);
  const prevWeekStart = new Date(weekStart);  prevWeekStart.setDate(prevWeekStart.getDate() - 7);

  const viewsToday = await safeQueryOne<{ n: number | string }>(
    db,
    `SELECT COUNT(*) as n FROM job_views WHERE viewed_at >= ?`,
    [todayStart.toISOString()],
    { n: 0 }
  );

  const viewsYesterday = await safeQueryOne<{ n: number | string }>(
    db,
    `SELECT COUNT(*) as n FROM job_views WHERE viewed_at >= ? AND viewed_at < ?`,
    [yesterdayStart.toISOString(), todayStart.toISOString()],
    { n: 0 }
  );

  const viewsThisWeek = await safeQueryOne<{ n: number | string }>(
    db,
    `SELECT COUNT(*) as n FROM job_views WHERE viewed_at >= ?`,
    [weekStart.toISOString()],
    { n: 0 }
  );

  const viewsLastWeek = await safeQueryOne<{ n: number | string }>(
    db,
    `SELECT COUNT(*) as n FROM job_views WHERE viewed_at >= ? AND viewed_at < ?`,
    [prevWeekStart.toISOString(), weekStart.toISOString()],
    { n: 0 }
  );

  // ── Vagas prestes a expirar (prazo nos próximos 3 dias) ───────────────────
  const in3Days = new Date(todayStart); in3Days.setDate(in3Days.getDate() + 3);
  const expiringRaw = await safeQueryAll<{
    id: string; title: string; slug: string; organization: string;
    application_deadline: string; province: string;
  }>(
    db,
    `
    SELECT id, title, slug, organization, application_deadline, province
    FROM jobs
    WHERE status = 'PUBLISHED'
      AND application_deadline IS NOT NULL
      AND application_deadline >= ?
      AND application_deadline <= ?
    ORDER BY application_deadline ASC
  `,
    [todayStart.toISOString().slice(0,10), in3Days.toISOString().slice(0,10)]
  );

  // ── Vagas expiradas sem encerrar ───────────────────────────────────────────
  const expiredCount = await safeQueryOne<{ n: number | string }>(
    db,
    `
    SELECT COUNT(*) as n FROM jobs
    WHERE status = 'PUBLISHED'
      AND application_deadline IS NOT NULL
      AND application_deadline < ?
  `,
    [todayStart.toISOString().slice(0,10)],
    { n: 0 }
  );

  // ── Tempo médio no ar (dias entre published_at e updated_at para CLOSED) ──
  // Calculado em JS: `julianday` só existe em SQLite e rebenta em PostgreSQL.
  const closedJobsRaw = await safeQueryAll<{ published_at: string | null; updated_at: string | null }>(db, `
    SELECT published_at, updated_at
    FROM jobs
    WHERE status = 'CLOSED' AND published_at IS NOT NULL
  `);
  let avgDaysOnAir: number | null = null;
  if (closedJobsRaw.length > 0) {
    let totalDays = 0;
    let counted = 0;
    for (const r of closedJobsRaw) {
      const start = Date.parse(r.published_at || '');
      const end = Date.parse(r.updated_at || '');
      if (!Number.isNaN(start) && !Number.isNaN(end) && end >= start) {
        totalDays += (end - start) / 86_400_000;
        counted += 1;
      }
    }
    if (counted > 0) avgDaysOnAir = Math.round(totalDays / counted);
  }

  // ── Subscrições push activas ───────────────────────────────────────────────
  let pushCount: { n: number | string } = { n: 0 };
  try {
    const result = await db.queryOne<{ n: number | string }>(
      'SELECT COUNT(*) as n FROM push_subscriptions'
    );
    if (result) pushCount = result;
  } catch {
    // Tabela pode não existir ainda - mantém valor padrão
  }

  // ── Por tipo de oportunidade ───────────────────────────────────────────────
  const byTypeRaw = await safeQueryAll<{ label: string; count: number | string }>(
    db,
    `
    SELECT opportunity_type as label, COUNT(*) as count
    FROM jobs
    GROUP BY opportunity_type
    ORDER BY COUNT(*) DESC
  `
  );

  // ── Recentes (5) ──────────────────────────────────────────────────────────
  const recentJobsRaw = await safeQueryAll<{
    id: string; title: string; slug: string; organization: string;
    province: string; status: JobStatus; publishedAt: string | null;
    createdAt: string; categoryName: string; viewsCount: number | string;
    applicationDeadline: string | null;
  }>(
    db,
    `
    SELECT
      j.id, j.title, j.slug, j.organization, j.province, j.status,
      j.published_at as "publishedAt", j.created_at as "createdAt",
      j.application_deadline as "applicationDeadline",
      c.name as "categoryName",
      COUNT(v.id) as "viewsCount"
    FROM jobs j
    INNER JOIN categories c ON c.id = j.category_id
    LEFT JOIN job_views v ON v.job_id = j.id
    GROUP BY j.id, c.id
    ORDER BY j.created_at DESC
    LIMIT 5
  `);

  // ── Mais visualizadas (5) ─────────────────────────────────────────────────
  const topViewedRaw = await safeQueryAll<{
    id: string; title: string; slug: string; organization: string;
    status: JobStatus; categoryName: string; viewsCount: number | string;
  }>(
    db,
    `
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

  // ── Por categoria ─────────────────────────────────────────────────────────
  const byCategoryRaw = await safeQueryAll<{ label: string; count: number | string }>(
    db,
    `
    SELECT c.name as label, COUNT(j.id) as count
    FROM categories c
    INNER JOIN jobs j ON j.category_id = c.id
    GROUP BY c.id ORDER BY COUNT(j.id) DESC LIMIT 8
  `
  );

  // ── Por província ─────────────────────────────────────────────────────────
  const byProvinceRaw = await safeQueryAll<{ label: string; count: number | string }>(
    db,
    `
    SELECT province as label, COUNT(*) as count
    FROM jobs GROUP BY province ORDER BY COUNT(*) DESC LIMIT 8
  `
  );

  // ── Timeline de visualizações (14 dias) ───────────────────────────────────
  const fourteenDaysAgo = new Date(todayStart);
  fourteenDaysAgo.setDate(fourteenDaysAgo.getDate() - 14);
  const viewsTimelineRaw = await safeQueryAll<{ date: string; views: number | string }>(
    db,
    `SELECT substr(viewed_at, 1, 10) as date, COUNT(*) as views
     FROM job_views WHERE viewed_at >= ?
     GROUP BY substr(viewed_at, 1, 10)
     ORDER BY date ASC`,
    [fourteenDaysAgo.toISOString()]
  );

  return {
    totals: {
      totalJobs:     Number(summary?.totalJobs     || 0),
      publishedJobs: Number(summary?.publishedJobs || 0),
      draftJobs:     Number(summary?.draftJobs     || 0),
      closedJobs:    Number(summary?.closedJobs    || 0),
      archivedJobs:  Number(summary?.archivedJobs  || 0),
      totalViews:    Number(viewsRow?.totalViews   || 0),
    },
    trends: {
      viewsToday:     Number(viewsToday?.n     || 0),
      viewsYesterday: Number(viewsYesterday?.n  || 0),
      viewsThisWeek:  Number(viewsThisWeek?.n   || 0),
      viewsLastWeek:  Number(viewsLastWeek?.n   || 0),
    },
    expiring: expiringRaw.map((r) => ({
      id: r.id, title: r.title, slug: r.slug,
      organization: r.organization, province: r.province,
      applicationDeadline: r.application_deadline,
    })),
    expiredWithoutClose: Number(expiredCount?.n || 0),
    avgDaysOnAir,
    pushSubscriptions: Number(pushCount?.n || 0),
    recentJobs: recentJobsRaw.map((r) => ({
      ...r,
      viewsCount: Number(r.viewsCount || 0),
    })),
    topViewedJobs: topViewedRaw.map((r) => ({
      ...r,
      viewsCount: Number(r.viewsCount || 0),
    })),
    charts: {
      byCategory:    byCategoryRaw.map((r)    => ({ label: r.label, count: Number(r.count || 0) })),
      byProvince:    byProvinceRaw.map((r)    => ({ label: r.label, count: Number(r.count || 0) })),
      byType:        byTypeRaw.map((r)        => ({ label: r.label, count: Number(r.count || 0) })),
      viewsTimeline: viewsTimelineRaw.map((r) => ({ date: r.date,  views: Number(r.views || 0) })),
    },
  };
}

/** Devolve todas as vagas publicadas em formato CSV para exportação. */
export async function getJobsCsv(): Promise<string> {
  const db = await getDb();
  const rows = await db.queryAll<{
    title: string; organization: string; province: string; location: string;
    opportunity_type: string; work_mode: string; status: string;
    published_at: string | null; application_deadline: string | null;
    category_name: string; views: number | string;
  }>(`
    SELECT
      j.title, j.organization, j.province, j.location,
      j.opportunity_type, j.work_mode, j.status,
      j.published_at, j.application_deadline,
      c.name as category_name,
      COUNT(v.id) as views
    FROM jobs j
    INNER JOIN categories c ON c.id = j.category_id
    LEFT JOIN job_views v ON v.job_id = j.id
    GROUP BY j.id, c.id
    ORDER BY j.published_at DESC NULLS LAST
  `);

  const headers = ['Título','Organização','Província','Localização','Tipo','Regime','Status','Publicado','Prazo','Categoria','Visualizações'];
  const escape = (v: string | null | undefined) => `"${String(v ?? '').replace(/"/g, '""')}"`;

  const lines = [
    headers.map(escape).join(','),
    ...rows.map((r) => [
      r.title, r.organization, r.province, r.location,
      r.opportunity_type, r.work_mode, r.status,
      r.published_at?.slice(0,10) ?? '',
      r.application_deadline ?? '',
      r.category_name,
      String(r.views || 0),
    ].map(escape).join(',')),
  ];
  return lines.join('\r\n');
}
