import { createContext, ReactNode, useCallback, useContext, useEffect, useState } from 'react';
import { api, setInMemoryAuthToken } from '../lib/api.ts';
import type { AdminProfile } from '../types/index.ts';

interface AdminAuthContextValue {
  admin: AdminProfile | null;
  loading: boolean;
  needsSetup: boolean;
  envManaged: boolean;
  refreshSession: () => Promise<void>;
  login: (email: string, password: string) => Promise<void>;
  setupFirstAdmin: (name: string, email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AdminAuthContext = createContext<AdminAuthContextValue | null>(null);

// Flag local (não sensível) para sabermos se já houve login nesta máquina e
// valer a pena sondar /auth/me. Evita um 401 em todas as visitas anónimas.
const ADMIN_SESSION_FLAG = 'tuavaga_admin_had_session';

export function hasSessionFlag(): boolean {
  try {
    return window.localStorage.getItem(ADMIN_SESSION_FLAG) === '1';
  } catch {
    return false;
  }
}

export function AdminAuthProvider({ children }: { children: ReactNode }) {
  const [admin, setAdmin] = useState<AdminProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [needsSetup, setNeedsSetup] = useState(false);
  const [envManaged, setEnvManaged] = useState(false);

  const refreshSession = useCallback(async () => {
    setLoading(true);
    try {
      const statusRes = await api.get<{
        success: boolean;
        data: { needsSetup: boolean; envManaged: boolean };
      }>('/auth/status');
      setNeedsSetup(statusRes.data.data.needsSetup);
      setEnvManaged(statusRes.data.data.envManaged);

      try {
        if (hasSessionFlag()) {
          const meRes = await api.get<{ success: boolean; data: { admin: AdminProfile } }>('/auth/me');
          setAdmin(meRes.data.data.admin);
        } else {
          setAdmin(null);
        }
      } catch {
        // Sessão expirada/inválida — limpa a flag para não repetir a sonda.
        try {
          window.localStorage.removeItem('tuavaga_admin_had_session');
        } catch {}
        setAdmin(null);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshSession();
  }, [refreshSession]);

  const login = useCallback(async (email: string, password: string) => {
    const res = await api.post<{
      success: boolean;
      data: { admin: AdminProfile; token: string };
    }>('/auth/login', { email, password });
    setInMemoryAuthToken(res.data.data.token);
    try {
      window.localStorage.setItem('tuavaga_admin_had_session', '1');
    } catch {}
    setAdmin(res.data.data.admin);
    setNeedsSetup(false);
  }, []);

  const setupFirstAdmin = useCallback(async (name: string, email: string, password: string) => {
    const res = await api.post<{
      success: boolean;
      data: { admin: AdminProfile; token: string };
    }>('/auth/setup', { name, email, password });
    setInMemoryAuthToken(res.data.data.token);
    try {
      window.localStorage.setItem('tuavaga_admin_had_session', '1');
    } catch {}
    setAdmin(res.data.data.admin);
    setNeedsSetup(false);
  }, []);

  const logout = useCallback(async () => {
    try {
      await api.post('/auth/logout');
    } finally {
      setInMemoryAuthToken(null);
      try {
        window.localStorage.removeItem('tuavaga_admin_had_session');
      } catch {}
      setAdmin(null);
    }
  }, []);

  return (
    <AdminAuthContext.Provider
      value={{
        admin,
        loading,
        needsSetup,
        envManaged,
        refreshSession,
        login,
        setupFirstAdmin,
        logout,
      }}
    >
      {children}
    </AdminAuthContext.Provider>
  );
}

export function useAdminAuth() {
  const ctx = useContext(AdminAuthContext);
  if (!ctx) {
    throw new Error('useAdminAuth deve ser usado dentro de AdminAuthProvider');
  }
  return ctx;
}
