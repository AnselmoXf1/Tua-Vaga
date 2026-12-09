import type { DbClient } from '../db/database.ts';

export function slugify(input: string): string {
  const normalized = input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);

  return normalized || 'oportunidade';
}

export async function generateUniqueSlug(
  db: DbClient,
  table: 'jobs' | 'categories',
  baseText: string,
  excludeId?: string
): Promise<string> {
  const base = slugify(baseText);
  let candidate = base;
  let counter = 2;

  const sql =
    table === 'jobs'
      ? excludeId
        ? 'SELECT id FROM jobs WHERE slug = ? AND id != ?'
        : 'SELECT id FROM jobs WHERE slug = ?'
      : excludeId
        ? 'SELECT id FROM categories WHERE slug = ? AND id != ?'
        : 'SELECT id FROM categories WHERE slug = ?';

  while (true) {
    const row = excludeId
      ? await db.queryOne(sql, [candidate, excludeId])
      : await db.queryOne(sql, [candidate]);
    if (!row) {
      return candidate;
    }
    candidate = `${base}-${counter}`;
    counter += 1;
  }
}
