/* global firebase, importScripts, self */

function alertId(data) {
  const id = data?.alertId;
  return typeof id === 'string' && /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(id)
    ? id
    : null;
}

self.addEventListener('notificationclick', (event) => {
  const data = event.notification.data;
  const id = alertId(data) ?? alertId(data?.FCM_MSG?.data);
  if (!id) return;

  event.stopImmediatePropagation();
  event.notification.close();
  const link = new URL('alerts/' + id, self.registration.scope).href;
  event.waitUntil(
    (async () => {
      const pages = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
      const page = pages.find((candidate) => candidate.url.startsWith(self.registration.scope));
      if (page) {
        await page.navigate(link);
        await page.focus();
      } else {
        await self.clients.openWindow(link);
      }
    })(),
  );
});

const config = new URL(self.location.href).searchParams.get('firebase');
if (config) {
  importScripts(
    './assets/firebase/firebase-app-compat.js',
    './assets/firebase/firebase-messaging-compat.js',
  );
  firebase.initializeApp(JSON.parse(config));
  firebase.messaging().onBackgroundMessage((payload) => {
    const id = alertId(payload.data);
    if (!id || payload.notification) return;
    const english = /^en(?:-|$)/i.test(self.navigator.language);
    return self.registration.showNotification('Rumi', {
      body: english
        ? 'Open Rumi to see your building alert.'
        : 'Abre Rumi para consultar la alerta de tu edificio.',
      data: { alertId: id },
      tag: id,
    });
  });
}
