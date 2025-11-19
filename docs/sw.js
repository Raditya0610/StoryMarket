const SHELL_CACHE = 'storymarket-shell-v1';
const API_CACHE = 'storymarket-api-v1';
const SHELL_FILES = [
  '/',
  '/index.html',
  '/app.bundle.js',
  '/app.css',
  '/manifest.json',
  '/images/icon-192x192.png',
  '/images/icon-512x512.png'
  // Tambahkan file lain jika ada
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(SHELL_CACHE).then(cache => cache.addAll(SHELL_FILES))
  );
  self.skipWaiting();
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(
        keys.filter(k => k !== SHELL_CACHE && k !== API_CACHE)
            .map(k => caches.delete(k))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', event => {
  const req = event.request;
  const url = new URL(req.url);

  if (url.origin === 'https://story-api.dicoding.dev') {
    event.respondWith(
      caches.open(API_CACHE).then(cache =>
        fetch(req)
          .then(response => {
            if (req.method === 'GET' && response.status === 200) {
              cache.put(req, response.clone());
            }
            return response;
          })
          .catch(() => cache.match(req))
      )
    );
    return;
  }
  event.respondWith(
    caches.match(req).then(response =>
      response || fetch(req)
    )
  );
});

self.addEventListener('push', function(event) {
  let data = {};
  try { data = event.data.json(); } catch (e) {}

  const title = data.title || 'StoryMarket';
  const options = {
    body: data.body || 'Ada story baru!',
    icon: data.icon || '/images/icon-192x192.png',
    data: {
      url: data.url || '/#/home',
      storyId: data.storyId
    },
    actions: [{
      action: 'open_detail',
      title: 'Lihat Detail',
      icon: '/images/icon-192x192.png'
    }]
  };

  if (self.clients && self.clients.matchAll) {
    self.clients.matchAll({includeUncontrolled: true}).then(clients => {
      clients.forEach(client => {
        client.postMessage({
          type: 'PUSH_RECEIVED',
          notification: { title, ...options }
        });
      });
    });
  }

  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener('notificationclick', function(event) {
  event.notification.close();

  let url = event.notification.data?.url || '/#/home';

  if (event.action === 'open_detail' && event.notification.data?.storyId) {
    url = '/#/detail/' + event.notification.data.storyId;
  }

  event.waitUntil(
    clients.matchAll({ type: 'window' }).then(windowClients => {
      for (let client of windowClients) {
        if (client.url.includes(url) && 'focus' in client) {
          return client.focus();
        }
      }
      if (clients.openWindow) {
        return clients.openWindow(url);
      }
    })
  );
});