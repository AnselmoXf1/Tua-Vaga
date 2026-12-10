import { useEffect } from 'react';
import { resolveApiUrl } from '../lib/api.ts';

interface SeoHeadProps {
  title: string;
  description: string;
  image?: string | null;
  type?: 'website' | 'article';
  jsonLd?: Record<string, unknown> | null;
}

function upsertMeta(selector: string, attrName: 'name' | 'property', attrValue: string, content: string) {
  let el = document.querySelector<HTMLMetaElement>(selector);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attrName, attrValue);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function upsertLink(rel: string, href: string) {
  let el = document.querySelector<HTMLLinkElement>(`link[rel="${rel}"]`);
  if (!el) {
    el = document.createElement('link');
    el.setAttribute('rel', rel);
    document.head.appendChild(el);
  }
  el.setAttribute('href', href);
}

export function SeoHead({
  title,
  description,
  image,
  type = 'website',
  jsonLd = null,
}: SeoHeadProps) {
  useEffect(() => {
    const origin = window.location.origin;
    const fullUrl = `${origin}${window.location.pathname}`;

    // Resolve a URL da imagem para absoluta:
    // 1. Se for URL Cloudinary ou outro https:// — usa directamente.
    // 2. Se for caminho relativo do backend — prefixa com API URL.
    // 3. Fallback: imagem OG genérica do site.
    const resolved = resolveApiUrl(image);
    const absoluteImage = resolved
      ? (/^https?:\/\//i.test(resolved) ? resolved : `${origin}${resolved}`)
      : `${origin}/og-default.jpg`;

    document.title = title;

    // Meta básicos
    upsertMeta('meta[name="description"]', 'name', 'description', description);
    upsertLink('canonical', fullUrl);

    // Open Graph
    upsertMeta('meta[property="og:type"]',        'property', 'og:type',        type);
    upsertMeta('meta[property="og:site_name"]',   'property', 'og:site_name',   'Tuavaga.site');
    upsertMeta('meta[property="og:locale"]',      'property', 'og:locale',      'pt_MZ');
    upsertMeta('meta[property="og:url"]',         'property', 'og:url',         fullUrl);
    upsertMeta('meta[property="og:title"]',       'property', 'og:title',       title);
    upsertMeta('meta[property="og:description"]', 'property', 'og:description', description);
    upsertMeta('meta[property="og:image"]',       'property', 'og:image',       absoluteImage);
    upsertMeta('meta[property="og:image:width"]', 'property', 'og:image:width', '1200');
    upsertMeta('meta[property="og:image:height"]','property', 'og:image:height','630');

    // Twitter / X
    upsertMeta('meta[name="twitter:card"]',        'name', 'twitter:card',        'summary_large_image');
    upsertMeta('meta[name="twitter:title"]',       'name', 'twitter:title',       title);
    upsertMeta('meta[name="twitter:description"]', 'name', 'twitter:description', description);
    upsertMeta('meta[name="twitter:image"]',       'name', 'twitter:image',       absoluteImage);

    // JSON-LD
    const scriptId = 'tuavaga-jsonld';
    document.getElementById(scriptId)?.remove();
    if (jsonLd) {
      const script = document.createElement('script');
      script.id = scriptId;
      script.type = 'application/ld+json';
      script.text = JSON.stringify(jsonLd);
      document.head.appendChild(script);
    }

    return () => {
      document.getElementById(scriptId)?.remove();
    };
  }, [title, description, image, type, jsonLd]);

  return null;
}
