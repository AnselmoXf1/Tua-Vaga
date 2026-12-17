import { useCallback, useEffect, useState } from 'react';
import { api } from './api.ts';
import { trackPushSubscribe } from './analytics.ts';

type PermissionState = 'default' | 'granted' | 'denied' | 'unsupported';

interface UsePushResult {
  permission: PermissionState;
  subscribe: () => Promise<void>;
  unsubscribe: () => Promise<void>;
  isSubscribed: boolean;
  isLoading: boolean;
}

export function usePushNotifications(): UsePushResult {
  const [permission, setPermission] = useState<PermissionState>('default');
  const [isSubscribed, setIsSubscribed] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [registration, setRegistration] = useState<ServiceWorkerRegistration | null>(null);

  const isSupported =
    typeof window !== 'undefined' &&
    'serviceWorker' in navigator &&
    'PushManager' in window &&
    'Notification' in window;

  useEffect(() => {
    if (!isSupported) {
      setPermission('unsupported');
      return;
    }

    setPermission(Notification.permission as PermissionState);

    navigator.serviceWorker
      .register('/sw.js')
      .then(async (reg) => {
        setRegistration(reg);
        const sub = await reg.pushManager.getSubscription();
        setIsSubscribed(!!sub);
      })
      .catch(() => setPermission('unsupported'));
  }, [isSupported]);

  const subscribe = useCallback(async () => {
    if (!isSupported || !registration) return;
    setIsLoading(true);
    try {
      const perm = await Notification.requestPermission();
      setPermission(perm as PermissionState);
      if (perm !== 'granted') return;

      // Busca a chave pública VAPID do backend
      const keyRes = await api.get<{ success: boolean; data: { publicKey: string } }>(
        '/push/vapid-public-key'
      );
      const vapidPublicKey = keyRes.data.data.publicKey;

      const sub = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(vapidPublicKey),
      });

      const json = sub.toJSON();
      await api.post('/push/subscribe', {
        endpoint: json.endpoint,
        keys: { p256dh: json.keys?.p256dh, auth: json.keys?.auth },
      });

      setIsSubscribed(true);
      trackPushSubscribe();
    } catch (e) {
      console.error('[push] Subscrição falhou:', e);
    } finally {
      setIsLoading(false);
    }
  }, [isSupported, registration]);

  const unsubscribe = useCallback(async () => {
    if (!registration) return;
    setIsLoading(true);
    try {
      const sub = await registration.pushManager.getSubscription();
      if (sub) {
        await api.delete('/push/subscribe', { data: { endpoint: sub.endpoint } });
        await sub.unsubscribe();
      }
      setIsSubscribed(false);
    } catch (e) {
      console.error('[push] Cancelamento falhou:', e);
    } finally {
      setIsLoading(false);
    }
  }, [registration]);

  return { permission, subscribe, unsubscribe, isSubscribed, isLoading };
}

function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const raw = window.atob(base64);
  return Uint8Array.from([...raw].map((c) => c.charCodeAt(0)));
}
