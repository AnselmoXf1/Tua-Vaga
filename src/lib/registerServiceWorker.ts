/**
 * Registo do service worker (/sw.js) no arranque da app.
 *
 * Necessário para as notificações push de vagas e para os anúncios push da
 * Monetag (o script deles é fundido no próprio /sw.js via importScripts).
 * Só corre em produção, sobre HTTPS.
 */
export function registerServiceWorker(): void {
  if (
    typeof navigator === 'undefined' ||
    !('serviceWorker' in navigator) ||
    window.location.protocol !== 'https:'
  ) {
    return;
  }

  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register('/sw.js')
      .then((reg) => {
        // Mantém o SW actualizado assim que uma nova versão é publicada.
        reg.update().catch(() => undefined);
      })
      .catch((err) => {
        console.warn('[sw] Falha ao registar o service worker:', err);
      });
  });
}
