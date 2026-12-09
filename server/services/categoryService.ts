import crypto from 'node:crypto';
import { getDb } from '../db/database.ts';
import { AppError } from '../middlewares/errorHandler.ts';
import { sanitizePlainText } from '../utils/sanitize.ts';
import { generateUniqueSlug } from '../utils/slug.ts';

export interface CategoryDTO {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  isActive: boolean;
  jobCount: number;
}

interface CategoryRow {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  is_active: number;
  job_count: number | string;
}

function mapCategory(row: CategoryRow): CategoryDTO {
  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
    description: row.description,
    isActive: Number(row.is_active) === 1,
    jobCount: Number(row.job_count || 0),
  };
}

export async function listPublicCategories(): Promise<CategoryDTO[]> {
  const db = await getDb();
  const nowIso = new Date().toISOString();
  const rows = await db.queryAll<CategoryRow>(
    `SELECT
       c.id,
       c.name,
       c.slug,
       c.description,
       c.is_active,
       COUNT(CASE WHEN j.status = 'PUBLISHED' AND (j.application_deadline IS NULL OR j.application_deadline >= ?) THEN 1 END) as job_count
     FROM categories c
     LEFT JOIN jobs j ON j.category_id = c.id
     WHERE c.is_active = 1
     GROUP BY c.id
     ORDER BY c.name ASC`,
    [nowIso.slice(0, 10)]
  );

  return rows.map(mapCategory);
}

export async function listAdminCategories(): Promise<CategoryDTO[]> {
  const db = await getDb();
  const rows = await db.queryAll<CategoryRow>(
    `SELECT
       c.id,
       c.name,
       c.slug,
       c.description,
       c.is_active,
       COUNT(j.id) as job_count
     FROM categories c
     LEFT JOIN jobs j ON j.category_id = c.id
     GROUP BY c.id
     ORDER BY c.name ASC`
  );

  return rows.map(mapCategory);
}

export async function createCategory(input: {
  name: string;
  description?: string | null;
  isActive?: boolean;
}): Promise<CategoryDTO> {
  const db = await getDb();
  const name = sanitizePlainText(input.name);
  const existing = await db.queryOne<{ id: string }>(
    'SELECT id FROM categories WHERE lower(name) = lower(?)',
    [name]
  );

  if (existing) {
    throw new AppError('Já existe uma categoria com este nome.', 409, 'CATEGORY_EXISTS');
  }

  const id = crypto.randomUUID();
  const slug = await generateUniqueSlug(db, 'categories', name);
  const description = input.description ? sanitizePlainText(input.description) : null;
  const isActive = input.isActive === false ? 0 : 1;

  await db.execute(
    `INSERT INTO categories (id, name, slug, description, is_active)
     VALUES (?, ?, ?, ?, ?)`,
    [id, name, slug, description, isActive]
  );

  return {
    id,
    name,
    slug,
    description,
    isActive: isActive === 1,
    jobCount: 0,
  };
}

export async function updateCategory(
  id: string,
  input: {
    name: string;
    description?: string | null;
    isActive?: boolean;
  }
): Promise<CategoryDTO> {
  const db = await getDb();
  const existing = await db.queryOne<{ id: string }>('SELECT id FROM categories WHERE id = ?', [id]);
  if (!existing) {
    throw new AppError('Categoria não encontrada.', 404, 'CATEGORY_NOT_FOUND');
  }

  const name = sanitizePlainText(input.name);
  const duplicate = await db.queryOne<{ id: string }>(
    'SELECT id FROM categories WHERE lower(name) = lower(?) AND id != ?',
    [name, id]
  );

  if (duplicate) {
    throw new AppError('Já existe outra categoria com este nome.', 409, 'CATEGORY_EXISTS');
  }

  const slug = await generateUniqueSlug(db, 'categories', name, id);
  const description = input.description ? sanitizePlainText(input.description) : null;
  const isActive = input.isActive === false ? 0 : 1;

  await db.execute(
    `UPDATE categories
     SET name = ?, slug = ?, description = ?, is_active = ?
     WHERE id = ?`,
    [name, slug, description, isActive, id]
  );

  const updated = await db.queryOne<CategoryRow>(
    `SELECT c.id, c.name, c.slug, c.description, c.is_active, COUNT(j.id) as job_count
     FROM categories c
     LEFT JOIN jobs j ON j.category_id = c.id
     WHERE c.id = ?
     GROUP BY c.id`,
    [id]
  );

  if (!updated) {
    throw new AppError('Categoria não encontrada.', 404, 'CATEGORY_NOT_FOUND');
  }

  return mapCategory(updated);
}

export async function deleteCategory(id: string): Promise<void> {
  const db = await getDb();
  const existing = await db.queryOne<{ id: string }>('SELECT id FROM categories WHERE id = ?', [id]);
  if (!existing) {
    throw new AppError('Categoria não encontrada.', 404, 'CATEGORY_NOT_FOUND');
  }

  const linked = await db.queryOne<{ count: number | string }>(
    'SELECT COUNT(*) as count FROM jobs WHERE category_id = ?',
    [id]
  );
  const linkedCount = Number(linked?.count || 0);

  if (linkedCount > 0) {
    throw new AppError(
      `Não é possível eliminar esta categoria porque está associada a ${linkedCount} oportunidade(s). Reatribui ou remove as oportunidades associadas primeiro.`,
      409,
      'CATEGORY_IN_USE'
    );
  }

  await db.execute('DELETE FROM categories WHERE id = ?', [id]);
}
