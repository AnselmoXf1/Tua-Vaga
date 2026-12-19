import { useEffect, useState } from 'react';
import { Menu, X } from 'lucide-react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import { api } from '../lib/api.ts';
import type { SiteSettings } from '../types/index.ts';
import { Logo } from './Logo.tsx';
import { PushNotificationPopup } from './PushNotificationBar.tsx';
import { CookieConsent } from './CookieConsent.tsx';

export function PublicLayout() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [settings, setSettings] = useState<SiteSettings | null>(null);

  useEffect(() => {
    let mounted = true;
    api
      .get<{ success: boolean; data: SiteSettings }>('/settings')
      .then((res) => {
        if (mounted && res.data?.data) {
          setSettings(res.data.data);
        }
      })
      .catch(() => {
        // Keep defaults quietly
      });
    return () => {
      mounted = false;
    };
  }, []);

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `text-sm font-medium whitespace-nowrap shrink-0 transition-colors py-1 border-b-2 ${
      isActive
        ? 'text-[#1769D2] border-[#1769D2]'
        : 'text-[#64748B] border-transparent hover:text-[#12345A] hover:border-slate-300'
    }`;

  return (
    <div className="min-h-screen flex flex-col bg-white text-[#12345A]">
      <PushNotificationPopup />
      <CookieConsent />
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-200">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          <Link to="/" className="focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1769D2] rounded-md">
            <Logo variant="dark" />
          </Link>

          <nav className="hidden md:flex items-center gap-7" aria-label="Navegação principal">
            <NavLink to="/" end className={navLinkClass}>
              Início
            </NavLink>
            <NavLink to="/vagas" className={navLinkClass}>
              Vagas
            </NavLink>
            <NavLink to="/sobre" className={navLinkClass}>
              Sobre
            </NavLink>
            <NavLink to="/contactos" className={navLinkClass}>
              Contactos
            </NavLink>
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <Link
              to="/vagas"
              className="hidden sm:inline-flex items-center justify-center rounded-lg bg-[#1769D2] px-4 py-2 text-sm font-semibold text-white hover:bg-[#12345A] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1769D2]"
            >
              Explorar vagas
            </Link>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              className="md:hidden inline-flex items-center justify-center h-11 w-11 rounded-lg border border-slate-200 text-[#12345A] hover:bg-[#EAF3FF] transition-colors"
              aria-label={mobileMenuOpen ? 'Fechar menu' : 'Abrir menu'}
              aria-expanded={mobileMenuOpen}
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="md:hidden border-t border-slate-200 bg-white px-4 py-4 space-y-2">
            <Link
              to="/"
              onClick={() => setMobileMenuOpen(false)}
              className="block rounded-lg px-3 py-2.5 text-sm font-medium text-[#12345A] hover:bg-[#EAF3FF]"
            >
              Início
            </Link>
            <Link
              to="/vagas"
              onClick={() => setMobileMenuOpen(false)}
              className="block rounded-lg px-3 py-2.5 text-sm font-medium text-[#12345A] hover:bg-[#EAF3FF]"
            >
              Explorar vagas
            </Link>
            <Link
              to="/sobre"
              onClick={() => setMobileMenuOpen(false)}
              className="block rounded-lg px-3 py-2.5 text-sm font-medium text-[#12345A] hover:bg-[#EAF3FF]"
            >
              Sobre
            </Link>
            <Link
              to="/contactos"
              onClick={() => setMobileMenuOpen(false)}
              className="block rounded-lg px-3 py-2.5 text-sm font-medium text-[#12345A] hover:bg-[#EAF3FF]"
            >
              Contactos
            </Link>
          </div>
        )}
      </header>

      <main className="flex-1">
        <Outlet context={{ settings }} />
      </main>

      <footer className="bg-[#12345A] text-white mt-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 py-12 grid grid-cols-1 md:grid-cols-12 gap-10">
          <div className="md:col-span-5 space-y-4">
            <Logo variant="light" />
            <p className="text-sm text-slate-300 leading-relaxed max-w-sm">
              Portal institucional de divulgação de oportunidades de emprego, estágios, bolsas e consultorias em Moçambique. Acesso aberto e gratuito para todos os candidatos.
            </p>
          </div>

          <div className="md:col-span-3 space-y-3">
            <h4 className="text-sm font-semibold text-white">Portal</h4>
            <ul className="space-y-2 text-sm text-slate-300">
              <li>
                <Link to="/vagas" className="hover:text-white transition-colors">
                  Explorar oportunidades
                </Link>
              </li>
              <li>
                <Link to="/sobre" className="hover:text-white transition-colors">
                  Sobre o Tuavaga.site
                </Link>
              </li>
              <li>
                <Link to="/contactos" className="hover:text-white transition-colors">
                  Contactos
                </Link>
              </li>
              <li>
                <Link to="/admin/login" className="hover:text-white transition-colors">
                  Área administrativa
                </Link>
              </li>
            </ul>
          </div>

          <div className="md:col-span-4 space-y-3">
            <h4 className="text-sm font-semibold text-white">Informação e Legal</h4>
            <ul className="space-y-2 text-sm text-slate-300">
              <li>
                <Link to="/politica-de-privacidade" className="hover:text-white transition-colors">
                  Política de Privacidade
                </Link>
              </li>
              <li>
                <Link to="/termos-de-utilizacao" className="hover:text-white transition-colors">
                  Termos de Utilização
                </Link>
              </li>
              <li className="pt-2 text-xs text-slate-300">
                Email: {settings?.contactEmail || 'Info.bluevisionsolutions@gmail.com'}
              </li>
              <li className="text-xs text-slate-300 tabular-nums">
                Contacto: {settings?.whatsapp || '878157366'}
              </li>
            </ul>
          </div>
        </div>

        <div className="border-t border-white/10">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 py-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-300">
            <span>© {new Date().getFullYear()} {settings?.siteName || 'Tuavaga.site'}. Todos os direitos reservados.</span>
            <span>
              Desenvolvido por{' '}
              <a
                href="https://bluevisiontech.site"
                target="_blank"
                rel="noopener noreferrer"
                className="text-white font-medium hover:underline"
              >
                bluevisiontech.site
              </a>
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}
