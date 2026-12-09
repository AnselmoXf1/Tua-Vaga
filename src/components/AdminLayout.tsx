import { useState } from 'react';
import {
  Briefcase,
  ExternalLink,
  FolderKanban,
  LayoutDashboard,
  LogOut,
  Menu,
  Plus,
  Settings,
  X,
} from 'lucide-react';
import { Link, NavLink, Navigate, Outlet, useNavigate } from 'react-router-dom';
import { useAdminAuth } from '../context/AdminAuthContext.tsx';
import { Logo } from './Logo.tsx';

export function AdminLayout() {
  const { admin, loading, logout } = useAdminAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const navigate = useNavigate();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 text-sm text-[#64748B]">
        A verificar sessão administrativa...
      </div>
    );
  }

  if (!admin) {
    return <Navigate to="/admin/login" replace />;
  }

  async function handleLogout() {
    await logout();
    navigate('/admin/login', { replace: true });
  }

  const navItemClass = ({ isActive }: { isActive: boolean }) =>
    `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors whitespace-nowrap ${
      isActive
        ? 'bg-[#EAF3FF] text-[#1769D2] font-semibold'
        : 'text-slate-600 hover:bg-slate-100 hover:text-[#12345A]'
    }`;

  return (
    <div className="min-h-screen flex bg-slate-50 text-[#12345A]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 border-r border-slate-200 bg-white">
        <div className="h-16 px-5 flex items-center border-b border-slate-200">
          <Link to="/admin/dashboard">
            <Logo variant="dark" size="sm" />
          </Link>
        </div>

        <nav className="flex-1 p-4 space-y-1" aria-label="Menu administrativo">
          <NavLink to="/admin/dashboard" className={navItemClass}>
            <LayoutDashboard className="h-4 w-4 shrink-0" aria-hidden="true" />
            Dashboard
          </NavLink>
          <NavLink to="/admin/vagas" end className={navItemClass}>
            <Briefcase className="h-4 w-4 shrink-0" aria-hidden="true" />
            Oportunidades
          </NavLink>
          <NavLink to="/admin/vagas/nova" className={navItemClass}>
            <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
            Nova oportunidade
          </NavLink>
          <NavLink to="/admin/categorias" className={navItemClass}>
            <FolderKanban className="h-4 w-4 shrink-0" aria-hidden="true" />
            Categorias
          </NavLink>
          <NavLink to="/admin/configuracoes" className={navItemClass}>
            <Settings className="h-4 w-4 shrink-0" aria-hidden="true" />
            Configurações
          </NavLink>
        </nav>

        <div className="p-4 border-t border-slate-200 space-y-3">
          <div className="px-2">
            <p className="text-xs font-semibold text-[#12345A] truncate">{admin.name}</p>
            <p className="text-xs text-[#64748B] truncate">{admin.email}</p>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-red-700 hover:bg-red-50 transition-colors cursor-pointer"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
            Terminar sessão
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="relative z-10 w-64 max-w-full bg-white flex flex-col border-r border-slate-200">
            <div className="h-16 px-4 flex items-center justify-between border-b border-slate-200">
              <Logo variant="dark" size="sm" />
              <button
                type="button"
                onClick={() => setSidebarOpen(false)}
                className="p-2 rounded-lg text-slate-600 hover:bg-slate-100"
                aria-label="Fechar menu"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav className="flex-1 p-4 space-y-1">
              <NavLink to="/admin/dashboard" onClick={() => setSidebarOpen(false)} className={navItemClass}>
                <LayoutDashboard className="h-4 w-4" />
                Dashboard
              </NavLink>
              <NavLink to="/admin/vagas" end onClick={() => setSidebarOpen(false)} className={navItemClass}>
                <Briefcase className="h-4 w-4" />
                Oportunidades
              </NavLink>
              <NavLink to="/admin/vagas/nova" onClick={() => setSidebarOpen(false)} className={navItemClass}>
                <Plus className="h-4 w-4" />
                Nova oportunidade
              </NavLink>
              <NavLink to="/admin/categorias" onClick={() => setSidebarOpen(false)} className={navItemClass}>
                <FolderKanban className="h-4 w-4" />
                Categorias
              </NavLink>
              <NavLink to="/admin/configuracoes" onClick={() => setSidebarOpen(false)} className={navItemClass}>
                <Settings className="h-4 w-4" />
                Configurações
              </NavLink>
            </nav>
            <div className="p-4 border-t border-slate-200">
              <button
                type="button"
                onClick={handleLogout}
                className="w-full flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-red-700 hover:bg-red-50"
              >
                <LogOut className="h-4 w-4" />
                Terminar sessão
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 h-16 bg-white border-b border-slate-200 px-4 sm:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden inline-flex items-center justify-center h-10 w-10 rounded-lg border border-slate-200 text-[#12345A]"
              aria-label="Abrir menu administrativo"
            >
              <Menu className="h-5 w-5" />
            </button>
            <span className="text-sm font-semibold text-[#64748B] truncate">
              Painel Administrativo · Tuavaga.site
            </span>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <Link
              to="/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-[#12345A] hover:bg-slate-50 whitespace-nowrap shrink-0"
            >
              Portal público
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
            <Link
              to="/admin/vagas/nova"
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#1769D2] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#12345A] transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              Publicar vaga
            </Link>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-8 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
