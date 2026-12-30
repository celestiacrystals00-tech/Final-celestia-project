// Celestia Store Web Push notification handlers (imported by Workbox PWA Service Worker)
self.addEventListener('push', (event) => {
  let payload = {
    title: 'Celestia Store',
    body: 'You have a new notification.',
    url: '/notifications',
    tag: 'celestia-notification',
  };

  if (event.data) {
    try {
      const parsed = event.data.json();
      payload = {
        title: typeof parsed.title === 'string' && parsed.title ? parsed.title : payload.title,
        body: typeof parsed.body === 'string' && parsed.body ? parsed.body : payload.body,
        url: typeof parsed.url === 'string' && parsed.url ? parsed.url : payload.url,
        tag: typeof parsed.tag === 'string' && parsed.tag ? parsed.tag : payload.tag,
      };
    } catch {
      const text = event.data.text();
      if (text) payload.body = text;
    }
  }

  event.waitUntil(
    self.registration.showNotification(payload.title, {
      body: payload.body,
      icon: '/pwa-192x192.png',
      badge: '/pwa-192x192.png',
      tag: payload.tag,
      renotify: true,
      data: { url: payload.url },
    })
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const targetUrl =
    (event.notification.data && typeof event.notification.data.url === 'string'
      ? event.notification.data.url
      : '/notifications') || '/notifications';

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if ('focus' in client) {
          client.navigate(targetUrl).catch(() => {});
          return client.focus();
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow(targetUrl);
      }
      return undefined;
    })
  );
});
