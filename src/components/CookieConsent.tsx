import { Cookie, ExternalLink, Settings2, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

const CONSENT_KEY = 'tuavaga_consent';

type ConsentValue = 'granted' | 'denied' | null;

declare global {
  interface Window {
    dataLayer: Record<string, unknown>[];
  }
}

function gtag(...args: unknown[]) {
  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push(args);
}

function applyConsent(value: 'granted' | 'denied') {
  gtag('consent', 'update', {
    analytics_storage: value,
    ad_storage: value,
    ad_user_data: value,
    ad_personalization: value,
  });
  try {
    localStorage.setItem(CONSENT_KEY, value);
  } catch {
    // localStorage indisponível
  }
}

export function CookieConsent() {
  const [status, setStatus] = useState<ConsentValue>(null);
  const [visible, setVisible] = useState(false);
  const [exiting, setExiting] = useState(false);
  const [showDetails, setShowDetails] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(CONSENT_KEY) as ConsentValue;
      if (saved === 'granted' || saved === 'denied') {
        setStatus(saved);
        return; // já escolheu — não mostra banner
      }
    } catch {
      // sem localStorage
    }
    // Primeira visita — mostra após 1s (não na hora)
    const t = setTimeout(() => setVisible(true), 1000);
    return () => clearTimeout(t);
  }, []);

  function accept() {
    applyConsent('granted');
    setStatus('granted');
    dismiss();
  }

  function reject() {
    applyConsent('denied');
    setStatus('denied');
    dismiss();
  }

  function dismiss() {
    setExiting(true);
    setTimeout(() => setVisible(false), 300);
  }

  if (!visible || status !== null) return null;

  return (
    <>
      {/* Banner fixo em baixo */}
      <div
        role="dialog"
        aria-modal="false"
        aria-label="Preferências de cookies"
        className="fixed bottom-0 left-0 right-0 z-[60] p-3 sm:p-4"
        style={{
          animation: exiting
            ? 'cookieSlideOut 0.3s ease forwards'
            : 'cookieSlideIn 0.4s cubic-bezier(0.16,1,0.3,1) forwards',
        }}
      >
        <div className="mx-auto max-w-4xl rounded-2xl bg-white shadow-2xl ring-1 ring-slate-200 overflow-hidden">

          {/* Linha principal */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-4 px-5 py-4">
            <div className="flex items-start gap-3 flex-1 min-w-0">
              <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#EAF3FF]">
                <Cookie className="h-4 w-4 text-[#1769D2]" aria-hidden="true" />
              </div>
              <div>
                <p className="text-sm font-semibold text-[#12345A]">
                  Este site usa cookies
                </p>
                <p className="mt-0.5 text-xs text-slate-500 leading-relaxed">
                  Usamos cookies do Google Analytics para perceber como os visitantes usam o site e melhorar a experiência.
                  {' '}
                  <button
                    type="button"
                    onClick={() => setShowDetails((v) => !v)}
                    className="inline-flex items-center gap-0.5 text-[#1769D2] hover:underline font-medium"
                  >
                    <Settings2 className="h-3 w-3" aria-hidden="true" />
                    {showDetails ? 'Ocultar detalhes' : 'Ver detalhes'}
                  </button>
                  {' · '}
                  <Link
                    to="/politica-de-privacidade"
                    className="text-[#1769D2] hover:underline font-medium inline-flex items-center gap-0.5"
                    onClick={dismiss}
                  >
                    Política de Privacidade
                    <ExternalLink className="h-3 w-3" aria-hidden="true" />
                  </Link>
                </p>
              </div>
            </div>

            {/* Botões */}
            <div className="flex items-center gap-2 shrink-0 pl-12 sm:pl-0">
              <button
                type="button"
                onClick={reject}
                className="rounded-lg border border-slate-200 hover:bg-slate-50 px-4 py-2 text-xs font-semibold text-slate-600 transition-colors whitespace-nowrap"
              >
                Recusar
              </button>
              <button
                type="button"
                onClick={accept}
                className="rounded-lg bg-[#1769D2] hover:bg-[#12345A] px-4 py-2 text-xs font-semibold text-white transition-colors whitespace-nowrap"
              >
                Aceitar todos
              </button>
              <button
                type="button"
                onClick={reject}
                aria-label="Fechar"
                className="rounded-lg p-2 hover:bg-slate-100 transition-colors text-slate-400"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Painel de detalhes (expansível) */}
          {showDetails && (
            <div className="border-t border-slate-100 px-5 py-4 bg-slate-50/60">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">

                <div className="rounded-xl border border-slate-200 bg-white p-3 space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-[#12345A]">Essenciais</span>
                    <span className="rounded-full bg-[#EAF3FF] text-[#1769D2] px-2 py-0.5 text-[10px] font-semibold">
                      Sempre activos
                    </span>
                  </div>
                  <p className="text-slate-500 leading-relaxed">
                    Necessários para o funcionamento do site (sessão de administrador, preferências).
                    Não recolhem dados pessoais.
                  </p>
                </div>

                <div className="rounded-xl border border-slate-200 bg-white p-3 space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-[#12345A]">Analíticos</span>
                    <span className="rounded-full bg-amber-50 text-amber-700 px-2 py-0.5 text-[10px] font-semibold">
                      Requer consentimento
                    </span>
                  </div>
                  <p className="text-slate-500 leading-relaxed">
                    Google Analytics 4 — conta visitas, páginas vistas e eventos de interacção.
                    Dados anónimos e agregados.
                  </p>
                </div>

                <div className="rounded-xl border border-slate-200 bg-white p-3 space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-[#12345A]">Publicidade</span>
                    <span className="rounded-full bg-amber-50 text-amber-700 px-2 py-0.5 text-[10px] font-semibold">
                      Requer consentimento
                    </span>
                  </div>
                  <p className="text-slate-500 leading-relaxed">
                    Futuros parceiros de anúncios (Google AdSense). Apenas activados com o teu consentimento.
                  </p>
                </div>

              </div>
            </div>
          )}
        </div>
      </div>

      <style>{`
        @keyframes cookieSlideIn {
          from { opacity: 0; transform: translateY(100%); }
          to   { opacity: 1; transform: translateY(0); }
        }
        @keyframes cookieSlideOut {
          from { opacity: 1; transform: translateY(0); }
          to   { opacity: 0; transform: translateY(100%); }
        }
      `}</style>
    </>
  );
}
