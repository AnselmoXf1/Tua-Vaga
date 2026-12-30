import crypto from 'node:crypto';
import { getDb } from '../db/database.ts';
import { AppError } from '../middlewares/errorHandler.ts';
import { sanitizeMultilineText, sanitizePlainText } from '../utils/sanitize.ts';
import { generateUniqueSlug } from '../utils/slug.ts';
import { broadcastPushNotification } from './pushService.ts';
import type { JobStatus, OpportunityType, WorkMode } from '../../src/shared/constants.ts';

export interface PublicJobDTO {
  id: string;
  title: string;
  slug: string;
  organization: string;
  description: string;
  imageUrl: string | null;
  applicationUrl: string;
  category: {
    id: string;
    name: string;
    slug: string;
  };
  province: string;
  location: string;
  opportunityType: OpportunityType;
  workMode: WorkMode;
  salary: string | null;
  requirements: string;
  responsibilities: string;
  requiredDocuments: string | null;
  applicationDeadline: string | null;
  isFeatured: boolean;
  isClosed: boolean;
  isExpired: boolean;
  canApply: boolean;
  publishedAt: string | null;
}

export interface AdminJobDTO extends PublicJobDTO {
  status: JobStatus;
  viewsCount: number;
  createdAt: string;
  updatedAt: string;
}

interface RawJobRow {
  id: string;
  title: string;
  slug: string;
  organization: string;
  description: string;
  image_url: string | null;
  application_url: string;
  category_id: string;
  category_name: string;
  category_slug: string;
  province: string;
  location: string;
  opportunity_type: OpportunityType;
  work_mode: WorkMode;
  salary: string | null;
  requirements: string;
  responsibilities: string;
  required_documents: string | null;
  application_deadline: string | null;
  is_featured: number;
  status: JobStatus;
  published_at: string | null;
  created_at: string;
  updated_at: string;
  views_count?: number | string;
}

function computeDeadlineExpired(deadline: string | null): boolean {
  if (!deadline) return false;
  const parsed = Date.parse(deadline);
  if (Number.isNaN(parsed)) return false;
  const isDateOnly = /^\d{4}-\d{2}-\d{2}$/.test(deadline.trim());
  const cutoff = isDateOnly ? parsed + 24 * 60 * 60 * 1000 - 1 : parsed;
  return Date.now() > cutoff;
}

function mapPublicJob(row: RawJobRow): PublicJobDTO {
  const isClosed = row.status === 'CLOSED';
  const isExpired = computeDeadlineExpired(row.application_deadline);
  const canApply = row.status === 'PUBLISHED' && !isClosed && !isExpired;

  return {
    id: row.id,
    title: row.title,
    slug: row.slug,
    organization: row.organization,
    description: row.description,
    imageUrl: row.image_url,
    applicationUrl: canApply ? row.application_url : '',
    category: {
      id: row.category_id,
      name: row.category_name,
      slug: row.category_slug,
    },
    province: row.province,
    location: row.location,
    opportunityType: row.opportunity_type,
    workMode: row.work_mode,
    salary: row.salary,
    requirements: row.requirements,
    responsibilities: row.responsibilities,
    requiredDocuments: row.required_documents,
    applicationDeadline: row.application_deadline,
    isFeatured: Number(row.is_featured) === 1,
    isClosed,
    isExpired,
    canApply,
    publishedAt: row.published_at,
  };
}

function mapAdminJob(row: RawJobRow): AdminJobDTO {
  const base = mapPublicJob(row);
  return {
    ...base,
    applicationUrl: row.application_url,
    status: row.status,
    viewsCount: Number(row.views_count || 0),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export interface PublicJobFilters {
  search?: string;
  province?: string;
  category?: string;
  opportunityType?: string;
  workMode?: string;
  featured?: boolean;
  sort?: 'recentes' | 'antigas' | 'prazo';
  page?: number;
  limit?: number;
}

export async function listPublicJobs(filters: PublicJobFilters) {
  const db = await getDb();
  const page = Math.max(1, Number(filters.page || 1));
  const limit = Math.min(50, Math.max(1, Number(filters.limit || 12)));
  const offset = (page - 1) * limit;

  const conditions: string[] = ["j.status IN ('PUBLISHED', 'CLOSED')"];
  const params: (string | number)[] = [];

  if (filters.search?.trim()) {
    const term = `%${filters.search.trim().toLowerCase()}%`;
    conditions.push('(lower(j.title) LIKE ? OR lower(j.organization) LIKE ? OR lower(j.location) LIKE ?)');
    params.push(term, term, term);
  }

  if (filters.province?.trim()) {
    conditions.push('j.province = ?');
    params.push(filters.province.trim());
  }

  if (filters.category?.trim()) {
    conditions.push('(c.slug = ? OR c.id = ?)');
    params.push(filters.category.trim(), filters.category.trim());
  }

  if (filters.opportunityType?.trim()) {
    conditions.push('j.opportunity_type = ?');
    params.push(filters.opportunityType.trim());
  }

  if (filters.workMode?.trim()) {
    conditions.push('j.work_mode = ?');
    params.push(filters.workMode.trim());
  }

  if (filters.featured) {
    conditions.push("j.is_featured = 1 AND j.status = 'PUBLISHED'");
  }

  const whereClause = conditions.join(' AND ');

  let orderBy = 'j.is_featured DESC, COALESCE(j.published_at, j.created_at) DESC';
  if (filters.sort === 'antigas') {
    orderBy = 'COALESCE(j.published_at, j.created_at) ASC';
  } else if (filters.sort === 'prazo') {
    orderBy = 'CASE WHEN j.application_deadline IS NULL THEN 1 ELSE 0 END, j.application_deadline ASC';
  }

  const countRow = await db.queryOne<{ total: number | string }>(
    `SELECT COUNT(*) as total
     FROM jobs j
     INNER JOIN categories c ON c.id = j.category_id
     WHERE ${whereClause}`,
    params
  );

  const rows = await db.queryAll<RawJobRow>(
    `SELECT
       j.*,
       c.name as category_name,
       c.slug as category_slug
     FROM jobs j
     INNER JOIN categories c ON c.id = j.category_id
     WHERE ${whereClause}
     ORDER BY ${orderBy}
     LIMIT ? OFFSET ?`,
    [...params, limit, offset]
  );

  const total = Number(countRow?.total || 0);
  return {
    items: rows.map(mapPublicJob),
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
}

export async function getPublicJobBySlug(slug: string, sessionFingerprint?: string) {
  const db = await getDb();
  const row = await db.queryOne<RawJobRow>(
    `SELECT
       j.*,
       c.name as category_name,
       c.slug as category_slug
     FROM jobs j
     INNER JOIN categories c ON c.id = j.category_id
     WHERE j.slug = ? AND j.status IN ('PUBLISHED', 'CLOSED')`,
    [slug]
  );

  if (!row) {
    throw new AppError('Oportunidade não encontrada.', 404, 'JOB_NOT_FOUND');
  }

  if (sessionFingerprint) {
    const nowIso = new Date().toISOString();
    const today = nowIso.slice(0, 10);
    const sessionHash = crypto
      .createHash('sha256')
      .update(`${sessionFingerprint}:${today}`)
      .digest('hex');

    await db.execute(
      `INSERT INTO job_views (id, job_id, viewed_at, session_hash)
       VALUES (?, ?, ?, ?)
       ON CONFLICT (job_id, session_hash) DO NOTHING`,
      [crypto.randomUUID(), row.id, nowIso, sessionHash]
    );
  }

  const relatedRows = await db.queryAll<RawJobRow>(
    `SELECT
       j.*,
       c.name as category_name,
       c.slug as category_slug
     FROM jobs j
     INNER JOIN categories c ON c.id = j.category_id
     WHERE j.status = 'PUBLISHED'
       AND j.id != ?
       AND (j.category_id = ? OR j.province = ?)
     ORDER BY (CASE WHEN j.category_id = ? THEN 0 ELSE 1 END), COALESCE(j.published_at, j.created_at) DESC
     LIMIT 3`,
    [row.id, row.category_id, row.province, row.category_id]
  );

  return {
    job: mapPublicJob(row),
    related: relatedRows.map(mapPublicJob),
  };
}

export async function listAdminJobs(filters: {
  search?: string;
  status?: string;
  categoryId?: string;
  page?: number;
  limit?: number;
}) {
  const db = await getDb();
  const page = Math.max(1, Number(filters.page || 1));
  const limit = Math.min(100, Math.max(1, Number(filters.limit || 20)));
  const offset = (page - 1) * limit;

  const conditions: string[] = ['1=1'];
  const params: (string | number)[] = [];

  if (filters.search?.trim()) {
    const term = `%${filters.search.trim().toLowerCase()}%`;
    conditions.push('(lower(j.title) LIKE ? OR lower(j.organization) LIKE ? OR lower(j.location) LIKE ?)');
    params.push(term, term, term);
  }

  if (filters.status?.trim()) {
    conditions.push('j.status = ?');
    params.push(filters.status.trim());
  }

  if (filters.categoryId?.trim()) {
    conditions.push('j.category_id = ?');
    params.push(filters.categoryId.trim());
  }

  const whereClause = conditions.join(' AND ');

  const countRow = await db.queryOne<{ total: number | string }>(
    `SELECT COUNT(*) as total FROM jobs j WHERE ${whereClause}`,
    params
  );

  const rows = await db.queryAll<RawJobRow>(
    `SELECT
       j.*,
       c.name as category_name,
       c.slug as category_slug,
       COUNT(v.id) as views_count
     FROM jobs j
     INNER JOIN categories c ON c.id = j.category_id
     LEFT JOIN job_views v ON v.job_id = j.id
     WHERE ${whereClause}
     GROUP BY j.id, c.id
     ORDER BY j.updated_at DESC, j.created_at DESC
     LIMIT ? OFFSET ?`,
    [...params, limit, offset]
  );

  const total = Number(countRow?.total || 0);
  return {
    items: rows.map(mapAdminJob),
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
}

export async function getAdminJobById(id: string): Promise<AdminJobDTO> {
  const db = await getDb();
  const row = await db.queryOne<RawJobRow>(
    `SELECT
       j.*,
       c.name as category_name,
       c.slug as category_slug,
       COUNT(v.id) as views_count
     FROM jobs j
     INNER JOIN categories c ON c.id = j.category_id
     LEFT JOIN job_views v ON v.job_id = j.id
     WHERE j.id = ?
     GROUP BY j.id, c.id`,
    [id]
  );

  if (!row) {
    throw new AppError('Oportunidade não encontrada.', 404, 'JOB_NOT_FOUND');
  }

  return mapAdminJob(row);
}

export interface JobInputData {
  title: string;
  organization: string;
  description: string;
  imageUrl?: string | null;
  applicationUrl: string;
  categoryId: string;
  province: string;
  location: string;
  opportunityType: OpportunityType;
  workMode: WorkMode;
  salary?: string | null;
  requirements: string;
  responsibilities: string;
  requiredDocuments?: string | null;
  applicationDeadline?: string | null;
  isFeatured: boolean;
  status: JobStatus;
}

export async function createJob(input: JobInputData): Promise<AdminJobDTO> {
  const db = await getDb();
  const cat = await db.queryOne<{ id: string }>('SELECT id FROM categories WHERE id = ?', [
    input.categoryId,
  ]);
  if (!cat) {
    throw new AppError('A categoria seleccionada não existe.', 400, 'INVALID_CATEGORY');
  }

  const id = crypto.randomUUID();
  const title = sanitizePlainText(input.title);
  const organization = sanitizePlainText(input.organization);
  const slug = await generateUniqueSlug(db, 'jobs', `${title}-${organization}`);
  const nowIso = new Date().toISOString();
  const publishedAt = input.status === 'PUBLISHED' ? nowIso : null;

  await db.execute(
    `INSERT INTO jobs (
       id, title, slug, organization, description, image_url, application_url,
       category_id, province, location, opportunity_type, work_mode, salary,
       requirements, responsibilities, required_documents, application_deadline,
       is_featured, status, published_at, created_at, updated_at
     ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      id,
      title,
      slug,
      organization,
      sanitizeMultilineText(input.description),
      input.imageUrl?.trim() || null,
      input.applicationUrl.trim(),
      input.categoryId,
      input.province,
      sanitizePlainText(input.location),
      input.opportunityType,
      input.workMode,
      input.salary ? sanitizePlainText(input.salary) : null,
      sanitizeMultilineText(input.requirements),
      sanitizeMultilineText(input.responsibilities),
      input.requiredDocuments ? sanitizeMultilineText(input.requiredDocuments) : null,
      input.applicationDeadline?.trim() || null,
      input.isFeatured ? 1 : 0,
      input.status,
      publishedAt,
      nowIso,
      nowIso,
    ]
  );

  const created = await getAdminJobById(id);

  // Notifica subscritores quando a vaga é publicada directamente.
  // Await garantido: em serverless (Vercel) o trabalho pós-resposta é cortado.
  if (input.status === 'PUBLISHED') {
    await broadcastPushNotification({
      title: `Nova vaga: ${created.title}`,
      body: `${created.organization} · ${created.location}, ${created.province}`,
      url: `https://tuavaga.site/vagas/${created.slug}`,
    }).catch((e) => console.error('[push] createJob:', e));
  }

  return created;
}

export async function updateJob(id: string, input: JobInputData): Promise<AdminJobDTO> {
  const db = await getDb();
  const existing = await db.queryOne<{
    id: string;
    title: string;
    organization: string;
    published_at: string | null;
  }>('SELECT id, title, organization, published_at FROM jobs WHERE id = ?', [id]);

  if (!existing) {
    throw new AppError('Oportunidade não encontrada.', 404, 'JOB_NOT_FOUND');
  }

  const cat = await db.queryOne<{ id: string }>('SELECT id FROM categories WHERE id = ?', [
    input.categoryId,
  ]);
  if (!cat) {
    throw new AppError('A categoria seleccionada não existe.', 400, 'INVALID_CATEGORY');
  }

  const title = sanitizePlainText(input.title);
  const organization = sanitizePlainText(input.organization);
  const slug =
    title !== existing.title || organization !== existing.organization
      ? await generateUniqueSlug(db, 'jobs', `${title}-${organization}`, id)
      : undefined;

  const nowIso = new Date().toISOString();
  const publishedAt =
    input.status === 'PUBLISHED' && !existing.published_at ? nowIso : existing.published_at;
  // Detecta se esta acção publica a vaga pela primeira vez
  const isFirstPublish = input.status === 'PUBLISHED' && !existing.published_at;

  if (slug) {
    await db.execute(
      `UPDATE jobs SET
         title = ?, slug = ?, organization = ?, description = ?, image_url = ?, application_url = ?,
         category_id = ?, province = ?, location = ?, opportunity_type = ?, work_mode = ?, salary = ?,
         requirements = ?, responsibilities = ?, required_documents = ?, application_deadline = ?,
         is_featured = ?, status = ?, published_at = ?, updated_at = ?
       WHERE id = ?`,
      [
        title,
        slug,
        organization,
        sanitizeMultilineText(input.description),
        input.imageUrl?.trim() || null,
        input.applicationUrl.trim(),
        input.categoryId,
        input.province,
        sanitizePlainText(input.location),
        input.opportunityType,
        input.workMode,
        input.salary ? sanitizePlainText(input.salary) : null,
        sanitizeMultilineText(input.requirements),
        sanitizeMultilineText(input.responsibilities),
        input.requiredDocuments ? sanitizeMultilineText(input.requiredDocuments) : null,
        input.applicationDeadline?.trim() || null,
        input.isFeatured ? 1 : 0,
        input.status,
        publishedAt,
        nowIso,
        id,
      ]
    );
  } else {
    await db.execute(
      `UPDATE jobs SET
         title = ?, organization = ?, description = ?, image_url = ?, application_url = ?,
         category_id = ?, province = ?, location = ?, opportunity_type = ?, work_mode = ?, salary = ?,
         requirements = ?, responsibilities = ?, required_documents = ?, application_deadline = ?,
         is_featured = ?, status = ?, published_at = ?, updated_at = ?
       WHERE id = ?`,
      [
        title,
        organization,
        sanitizeMultilineText(input.description),
        input.imageUrl?.trim() || null,
        input.applicationUrl.trim(),
        input.categoryId,
        input.province,
        sanitizePlainText(input.location),
        input.opportunityType,
        input.workMode,
        input.salary ? sanitizePlainText(input.salary) : null,
        sanitizeMultilineText(input.requirements),
        sanitizeMultilineText(input.responsibilities),
        input.requiredDocuments ? sanitizeMultilineText(input.requiredDocuments) : null,
        input.applicationDeadline?.trim() || null,
        input.isFeatured ? 1 : 0,
        input.status,
        publishedAt,
        nowIso,
        id,
      ]
    );
  }

  const updated = await getAdminJobById(id);
  if (isFirstPublish) {
    await broadcastPushNotification({
      title: `Nova vaga: ${updated.title}`,
      body: `${updated.organization} · ${updated.location}, ${updated.province}`,
      url: `https://tuavaga.site/vagas/${updated.slug}`,
    }).catch((e) => console.error('[push] updateJob:', e));
  }
  return updated;
}

export async function updateJobStatus(id: string, status: JobStatus): Promise<AdminJobDTO> {
  const db = await getDb();
  const existing = await db.queryOne<{ id: string; published_at: string | null }>(
    'SELECT id, published_at FROM jobs WHERE id = ?',
    [id]
  );

  if (!existing) {
    throw new AppError('Oportunidade não encontrada.', 404, 'JOB_NOT_FOUND');
  }

  const nowIso = new Date().toISOString();
  const publishedAt =
    status === 'PUBLISHED' && !existing.published_at ? nowIso : existing.published_at;

  await db.execute(
    `UPDATE jobs SET status = ?, published_at = ?, updated_at = ?
     WHERE id = ?`,
    [status, publishedAt, nowIso, id]
  );

  const updated = await getAdminJobById(id);
  if (status === 'PUBLISHED' && !existing.published_at) {
    await broadcastPushNotification({
      title: `Nova vaga: ${updated.title}`,
      body: `${updated.organization} · ${updated.location}, ${updated.province}`,
      url: `https://tuavaga.site/vagas/${updated.slug}`,
    }).catch((e) => console.error('[push] updateJobStatus:', e));
  }
  return updated;
}

export async function deleteJob(id: string): Promise<void> {
  const db = await getDb();
  const existing = await db.queryOne<{ id: string }>('SELECT id FROM jobs WHERE id = ?', [id]);
  if (!existing) {
    throw new AppError('Oportunidade não encontrada.', 404, 'JOB_NOT_FOUND');
  }

  await db.execute('DELETE FROM jobs WHERE id = ?', [id]);
}
