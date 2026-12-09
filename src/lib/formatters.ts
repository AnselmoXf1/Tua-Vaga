export function formatDatePt(dateValue: string | null | undefined): string {
  if (!dateValue) return '—';
  const parsed = new Date(dateValue);
  if (Number.isNaN(parsed.getTime())) return '—';
  return new Intl.DateTimeFormat('pt-MZ', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(parsed);
}

export function formatRelativeDatePt(dateValue: string | null | undefined): string {
  if (!dateValue) return 'Recentemente';
  const parsed = new Date(dateValue);
  if (Number.isNaN(parsed.getTime())) return 'Recentemente';

  const diffMs = Date.now() - parsed.getTime();
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  if (diffDays <= 0) return 'Hoje';
  if (diffDays === 1) return 'Ontem';
  if (diffDays < 7) return `Há ${diffDays} dias`;
  return formatDatePt(dateValue);
}

export function toDateInputValue(dateValue: string | null | undefined): string {
  if (!dateValue) return '';
  if (/^\d{4}-\d{2}-\d{2}$/.test(dateValue)) return dateValue;
  const parsed = new Date(dateValue);
  if (Number.isNaN(parsed.getTime())) return '';
  return parsed.toISOString().slice(0, 10);
}

export function buildWhatsappShareUrl(title: string, organization: string, url: string): string {
  const text = `Vaga em Moçambique: ${title} (${organization}) no Tuavaga.site — ${url}`;
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}

export function buildFacebookShareUrl(url: string): string {
  return `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`;
}
