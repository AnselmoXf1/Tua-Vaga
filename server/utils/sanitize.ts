export function sanitizePlainText(input: string): string {
  return input
    .replace(/\u0000/g, '')
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
    .replace(/<\/?[^>]+(>|$)/g, '')
    .trim();
}

export function sanitizeMultilineText(input: string): string {
  return input
    .replace(/\u0000/g, '')
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
    .replace(/<\/?[^>]+(>|$)/g, '')
    .replace(/\r\n/g, '\n')
    .trim();
}

export function isValidHttpUrl(value: string): boolean {
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function isValidImageReference(value: string): boolean {
  if (!value) return true;
  if (
    value.startsWith('/uploads/') ||
    value.startsWith('/api/v1/uploads/media/') ||
    value.startsWith('/src/assets/') ||
    value.startsWith('/assets/')
  ) {
    return !value.includes('..');
  }
  return isValidHttpUrl(value);
}
