// Service Worker — Tuavaga.site Web Push
// Recebe notificações push e abre a vaga quando o utilizador clica.

self.addEventListener('push', (event) => {
  if (!event.data) return;

  let payload;
  try {
    payload = event.data.json();
  } catch {
    payload = { title: 'Tuavaga.site', body: event.data.text(), url: '/' };
  }

  const title = payload.title || 'Tuavaga.site';
  const options = {
    body: payload.body || 'Nova oportunidade disponível.',
    icon: payload.icon || '/assets/aistudio/file_000000002bec821090b1e6f99562a6ed_cc938852.webp',
    badge: '/assets/aistudio/file_000000002bec821090b1e6f99562a6ed_cc938852.webp',
    data: { url: payload.url || 'https://tuavaga.site/vagas' },
    vibrate: [100, 50, 100],
    requireInteraction: false,
  };

  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const url = event.notification.data?.url || 'https://tuavaga.site/vagas';
  event.waitUntil(
    clients
      .matchAll({ type: 'window', includeUncontrolled: true })
      .then((windowClients) => {
        for (const client of windowClients) {
          if (client.url === url && 'focus' in client) return client.focus();
        }
        return clients.openWindow(url);
      })
  );
});
