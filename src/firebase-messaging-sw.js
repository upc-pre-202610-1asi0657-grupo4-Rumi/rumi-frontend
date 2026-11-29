/* global firebase, importScripts, self */

function alertContext(data) {
  const uuid = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;
  if (
    typeof data?.alertId !== 'string' ||
    !uuid.test(data.alertId) ||
    typeof data.buildingId !== 'string' ||
    !uuid.test(data.buildingId)
  )
    return null;
  return { alertId: data.alertId, buildingId: data.buildingId };
}

async function openAlert(alertId) {
  const link = new URL('alerts/' + alertId, self.registration.scope).href;
  const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
  const page =
    windows.find((candidate) => candidate.url === link) ??
    windows.find((candidate) => candidate.url.startsWith(self.registration.scope));
  if (page) {
    try {
      const target = page.url === link ? page : await page.navigate(link);
      if (target) {
        await target.focus();
        return;
      }
    } catch {
      // The tab may have closed while the notification was clicked.
    }
  }
  await self.clients.openWindow(link);
}

self.addEventListener('notificationclick', (event) => {
  const data = event.notification.data;
  const alert = alertContext(data?.FCM_MSG?.data) ?? alertContext(data);
  if (!alert) return;

  event.stopImmediatePropagation();
  event.notification.close();
  event.waitUntil(openAlert(alert.alertId));
});

const config = new URL(self.location.href).searchParams.get('firebase');
if (config) {
  importScripts(
    './assets/firebase/firebase-app-compat.js',
    './assets/firebase/firebase-messaging-compat.js',
  );
  firebase.initializeApp(JSON.parse(config));
  firebase.messaging().onBackgroundMessage((payload) => {
    const alert = alertContext(payload.data);
    const severity = payload.data?.severity;
    if (!alert || payload.notification || (severity !== 'HIGH' && severity !== 'CRITICAL')) return;
    const english = /^en(?:-|$)/i.test(self.navigator.language);
    return self.registration.showNotification('Rumi', {
      body: english
        ? 'Open Rumi to see your building alert.'
        : 'Abre Rumi para consultar la alerta de tu edificio.',
      data: { ...alert, severity },
      tag: alert.alertId,
    });
  });
}
