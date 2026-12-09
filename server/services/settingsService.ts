import crypto from 'node:crypto';
import { getDb } from '../db/database.ts';
import { sanitizeMultilineText, sanitizePlainText } from '../utils/sanitize.ts';

export interface SiteSettingsDTO {
  siteName: string;
  logoUrl: string | null;
  contactEmail: string;
  whatsapp: string;
  socialLinks: {
    facebook?: string;
    linkedin?: string;
    instagram?: string;
  };
  updatedAt: string;
}

export async function getSiteSettings(): Promise<SiteSettingsDTO> {
  const db = await getDb();
  const row = await db.queryOne<{
    site_name: string;
    logo_url: string | null;
    contact_email: string;
    whatsapp: string;
    social_links: string;
    updated_at: string;
  }>('SELECT site_name, logo_url, contact_email, whatsapp, social_links, updated_at FROM site_settings WHERE id = ?', [
    'default',
  ]);

  if (!row) {
    return {
      siteName: 'Tuavaga.site',
      logoUrl: null,
      contactEmail: 'Info.bluevisionsolutions@gmail.com',
      whatsapp: '878157366',
      socialLinks: {},
      updatedAt: new Date().toISOString(),
    };
  }

  let parsedSocial: Record<string, string> = {};
  try {
    parsedSocial = JSON.parse(row.social_links || '{}');
  } catch {
    parsedSocial = {};
  }

  return {
    siteName: row.site_name,
    logoUrl: row.logo_url,
    contactEmail: row.contact_email,
    whatsapp: row.whatsapp,
    socialLinks: parsedSocial,
    updatedAt: row.updated_at,
  };
}

export async function updateSiteSettings(input: {
  siteName: string;
  logoUrl?: string | null;
  contactEmail: string;
  whatsapp: string;
  socialLinks: {
    facebook?: string;
    linkedin?: string;
    instagram?: string;
  };
}): Promise<SiteSettingsDTO> {
  const db = await getDb();
  const siteName = sanitizePlainText(input.siteName);
  const logoUrl = input.logoUrl?.trim() || null;
  const contactEmail = input.contactEmail.trim().toLowerCase();
  const whatsapp = sanitizePlainText(input.whatsapp);
  const socialLinks = JSON.stringify({
    facebook: input.socialLinks.facebook?.trim() || '',
    linkedin: input.socialLinks.linkedin?.trim() || '',
    instagram: input.socialLinks.instagram?.trim() || '',
  });
  const nowIso = new Date().toISOString();

  await db.execute(
    `UPDATE site_settings
     SET site_name = ?, logo_url = ?, contact_email = ?, whatsapp = ?, social_links = ?, updated_at = ?
     WHERE id = 'default'`,
    [siteName, logoUrl, contactEmail, whatsapp, socialLinks, nowIso]
  );

  return getSiteSettings();
}

export async function saveContactMessage(input: {
  name: string;
  email: string;
  subject: string;
  message: string;
}) {
  const db = await getDb();
  const id = crypto.randomUUID();
  const nowIso = new Date().toISOString();

  await db.execute(
    `INSERT INTO contact_messages (id, name, email, subject, message, created_at)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [
      id,
      sanitizePlainText(input.name),
      input.email.trim().toLowerCase(),
      sanitizePlainText(input.subject),
      sanitizeMultilineText(input.message),
      nowIso,
    ]
  );
  return { id };
}
