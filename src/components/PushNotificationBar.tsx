import { Bell, BellOff, X } from 'lucide-react';
import { useState } from 'react';
import { usePushNotifications } from '../lib/usePushNotifications.ts';

export function PushNotificationBar() {
  const { permission, subscribe, unsubscribe, isSubscribed, isLoading } = usePushNotifications();
  const [dismissed, setDismissed] = useState(false);

  // Não mostra se: browser não suporta, já subscrito, negado ou dispensado
  if (permission === 'unsupported' || permission === 'denied' || isSubscribed || dismissed) {
    return null;
  }

  // Se já deu permissão mas ainda não subscreveu (raro), subscreve silenciosamente
  if (permission === 'granted' && !isSubscribed && !isLoading) {
    subscribe();
    return null;
  }

  return (
    <div className="bg-[#1769D2] text-white px-4 py-2.5">
      <div className="mx-auto max-w-6xl flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <Bell className="h-4 w-4 shrink-0" aria-hidden="true" />
          <p className="text-sm font-medium truncate">
            Recebe alertas de novas vagas no teu browser — grátis e sem registo.
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={subscribe}
            disabled={isLoading}
            className="rounded-lg bg-white/15 hover:bg-white/25 px-3 py-1.5 text-xs font-semibold transition-colors disabled:opacity-60"
          >
            {isLoading ? 'A activar…' : 'Activar alertas'}
          </button>
          <button
            type="button"
            onClick={() => setDismissed(true)}
            aria-label="Dispensar"
            className="rounded-lg p-1.5 hover:bg-white/15 transition-colors"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}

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
      className="inline-flex items-center gap-1.5 text-sm font-medium transition-colors disabled:opacity-50"
    >
      {isSubscribed ? (
        <BellOff className="h-4 w-4 text-[#64748B]" aria-hidden="true" />
      ) : (
        <Bell className="h-4 w-4 text-[#1769D2]" aria-hidden="true" />
      )}
      <span className="hidden sm:inline text-[#64748B] text-xs">
        {isLoading ? '…' : isSubscribed ? 'Alertas activos' : 'Activar alertas'}
      </span>
    </button>
  );
}
