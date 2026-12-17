import { Bell, BellOff, Sparkles, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { usePushNotifications } from '../lib/usePushNotifications.ts';

const DISMISSED_KEY = 'tuavaga_push_dismissed';
const DELAY_MS = 3000; // aparece após 3 segundos de interacção

// ─── Pop-up principal ─────────────────────────────────────────────────────────

export function PushNotificationPopup() {
  const { permission, subscribe, isSubscribed, isLoading } = usePushNotifications();
  const [visible, setVisible] = useState(false);
  const [exiting, setExiting] = useState(false);

  useEffect(() => {
    // Não mostra se: não suportado, já subscrito, permissão negada, já dispensado
    if (
      permission === 'unsupported' ||
      permission === 'denied' ||
      isSubscribed ||
      localStorage.getItem(DISMISSED_KEY)
    ) {
      return;
    }

    // Se já tem permissão granted mas ainda não subscreveu — subscreve silenciosamente
    if (permission === 'granted') {
      subscribe();
      return;
    }

    // Aguarda 3 segundos antes de mostrar
    const timer = setTimeout(() => setVisible(true), DELAY_MS);
    return () => clearTimeout(timer);
  }, [permission, isSubscribed, subscribe]);

  function dismiss() {
    setExiting(true);
    setTimeout(() => {
      setVisible(false);
      setExiting(false);
      localStorage.setItem(DISMISSED_KEY, '1');
    }, 250);
  }

  async function handleSubscribe() {
    await subscribe();
    dismiss();
  }

  if (!visible) return null;

  return (
    <>
      {/* Overlay semi-transparente */}
      <div
        className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm"
        onClick={dismiss}
        aria-hidden="true"
        style={{
          animation: exiting ? 'fadeOut 0.25s ease forwards' : 'fadeIn 0.25s ease forwards',
        }}
      />

      {/* Pop-up centrado */}
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="push-popup-title"
        aria-describedby="push-popup-desc"
        className="fixed z-50 left-1/2 bottom-6 sm:bottom-auto sm:top-1/2 -translate-x-1/2 sm:-translate-y-1/2 w-[calc(100vw-2rem)] max-w-sm"
        style={{
          animation: exiting
            ? 'slideDown 0.25s ease forwards'
            : 'slideUp 0.3s cubic-bezier(0.34,1.56,0.64,1) forwards',
        }}
      >
        <div className="rounded-2xl bg-white shadow-2xl ring-1 ring-slate-200 overflow-hidden">
          {/* Cabeçalho com gradiente */}
          <div className="bg-gradient-to-br from-[#12345A] to-[#1769D2] px-6 pt-6 pb-5 text-white">
            <button
              type="button"
              onClick={dismiss}
              aria-label="Fechar"
              className="absolute top-4 right-4 rounded-full p-1.5 hover:bg-white/20 transition-colors"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="flex items-center gap-3 mb-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-full bg-white/15 ring-1 ring-white/30 shrink-0">
                <Bell className="h-5 w-5 text-white" aria-hidden="true" />
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  <Sparkles className="h-3.5 w-3.5 text-yellow-300" aria-hidden="true" />
                  <span className="text-xs font-semibold text-white/80 uppercase tracking-wide">
                    Alertas de vagas
                  </span>
                </div>
                <h2 id="push-popup-title" className="text-lg font-bold leading-snug mt-0.5">
                  Nunca percas uma oportunidade
                </h2>
              </div>
            </div>

            <p id="push-popup-desc" className="text-sm text-white/85 leading-relaxed">
              Recebe uma notificação no teu browser sempre que publicarmos uma nova vaga —
              {' '}<strong className="text-white">grátis, sem registo e sem spam</strong>.
            </p>
          </div>

          {/* Rodapé com botões */}
          <div className="px-6 py-4 space-y-2.5">
            <button
              type="button"
              onClick={handleSubscribe}
              disabled={isLoading}
              className="w-full rounded-xl bg-[#1769D2] hover:bg-[#12345A] text-white py-3 text-sm font-semibold transition-colors disabled:opacity-60 flex items-center justify-center gap-2"
            >
              <Bell className="h-4 w-4" aria-hidden="true" />
              {isLoading ? 'A activar…' : 'Sim, quero receber alertas'}
            </button>

            <button
              type="button"
              onClick={dismiss}
              className="w-full rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-500 py-2.5 text-sm font-medium transition-colors"
            >
              Agora não
            </button>

            <p className="text-center text-xs text-slate-400 pt-0.5">
              Podes cancelar a qualquer momento nas definições do browser.
            </p>
          </div>
        </div>
      </div>

      {/* Animações CSS inline (sem dependência de framer-motion) */}
      <style>{`
        @keyframes fadeIn  { from { opacity: 0 } to { opacity: 1 } }
        @keyframes fadeOut { from { opacity: 1 } to { opacity: 0 } }
        @keyframes slideUp {
          from { opacity: 0; transform: translateX(-50%) translateY(32px); }
          to   { opacity: 1; transform: translateX(-50%) translateY(0); }
        }
        @keyframes slideDown {
          from { opacity: 1; transform: translateX(-50%) translateY(0); }
          to   { opacity: 0; transform: translateX(-50%) translateY(32px); }
        }
        @media (min-width: 640px) {
          @keyframes slideUp {
            from { opacity: 0; transform: translate(-50%, calc(-50% + 24px)); }
            to   { opacity: 1; transform: translate(-50%, -50%); }
          }
          @keyframes slideDown {
            from { opacity: 1; transform: translate(-50%, -50%); }
            to   { opacity: 0; transform: translate(-50%, calc(-50% + 24px)); }
          }
        }
      `}</style>
    </>
  );
}

// ─── Toggle no nav/footer (ícone de sino pequeno) ────────────────────────────

export function PushNotificationToggle() {
  const { permission, subscribe, unsubscribe, isSubscribed, isLoading } = usePushNotifications();

  if (permission === 'unsupported') return null;

  return (
    <button
      type="button"
      onClick={isSubscribed ? unsubscribe : subscribe}
      disabled={isLoading || permission === 'denied'}
      title={
        permission === 'denied'
          ? 'Notificações bloqueadas nas definições do browser'
          : isSubscribed
            ? 'Cancelar alertas de vagas'
            : 'Activar alertas de novas vagas'
      }
      className="inline-flex items-center gap-1.5 transition-colors disabled:opacity-50"
    >
      {isSubscribed ? (
        <BellOff className="h-4 w-4 text-[#64748B]" aria-hidden="true" />
      ) : (
        <Bell className="h-4 w-4 text-[#1769D2]" aria-hidden="true" />
      )}
      <span className="hidden sm:inline text-[#64748B] text-xs font-medium">
        {isLoading ? '…' : isSubscribed ? 'Alertas activos' : 'Activar alertas'}
      </span>
    </button>
  );
}

// Mantém o nome antigo como alias para não partir imports existentes
export { PushNotificationPopup as PushNotificationBar };
