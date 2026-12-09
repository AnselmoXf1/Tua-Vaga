import axios from 'axios';

let inMemoryAuthToken: string | null = null;

export function setInMemoryAuthToken(token: string | null): void {
  inMemoryAuthToken = token;
}

const configuredApiBase = (import.meta.env.VITE_API_URL as string | undefined)?.trim().replace(/\/+$/, '');

export const api = axios.create({
  baseURL: configuredApiBase ? `${configuredApiBase}/api/v1` : '/api/v1',
  withCredentials: true,
  headers: {
    'X-Requested-With': 'TuavagaApp',
  },
});

api.interceptors.request.use((config) => {
  if (inMemoryAuthToken) {
    config.headers = config.headers || {};
    config.headers.Authorization = `Bearer ${inMemoryAuthToken}`;
  }
  return config;
});

export function extractApiError(error: unknown, fallback = 'Ocorreu um erro inesperado.'): string {
  if (axios.isAxiosError(error)) {
    const serverMsg = (error.response?.data as { error?: string } | undefined)?.error;
    if (serverMsg) return serverMsg;
    if (error.message) return error.message;
  }
  if (error instanceof Error && error.message) {
    return error.message;
  }
  return fallback;
}

/**
 * Resolve URLs relativas de media (ex.: "/api/v1/uploads/media/x.jpg" ou
 * "/uploads/x.jpg") contra a base da API, para funcionarem tanto no
 * frontend (tuavaga.site) como em desenvolvimento local.
 */
export function resolveApiUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  if (/^https?:\/\//i.test(url)) return url;
  if (!url.startsWith('/')) return url;
  const base = (import.meta.env.VITE_API_URL as string | undefined)?.trim().replace(/\/+$/, '');
  return base ? `${base}${url}` : url;
}
