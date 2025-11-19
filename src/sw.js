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

importScripts('https://storage.googleapis.com/workbox-cdn/releases/6.4.1/workbox-sw.js');

// Ensure Workbox is loaded
if (workbox) {
  console.log("Workbox is loaded.");
} else {
  console.log("Workbox failed to load.");
}

// Precache files for offline use
workbox.precaching.precacheAndRoute([
  '/index.html',
  '/src/styles/style.css',
  '/src/images/favicon.png',
  // Add all important files you want to cache here
]);

// Register runtime caching strategies
workbox.routing.registerRoute(
  // Example for caching images
  new RegExp('/src/images/'),
  new workbox.strategies.StaleWhileRevalidate({
    cacheName: 'image-cache',
    plugins: [
      new workbox.expiration.ExpirationPlugin({
        maxEntries: 50,
        maxAgeSeconds: 60 * 60 * 24, // Cache for 1 day
      }),
    ],
  })
);

workbox.routing.registerRoute(
  // Example for caching API responses
  ({url}) => url.origin === 'https://calm-music-api.dicoding.dev',
  new workbox.strategies.StaleWhileRevalidate({
    cacheName: 'calm-api',
  })
);

// Handle push notifications
self.addEventListener('push', (event) => {
  const data = event.data.json();
  const title = data.title || 'Default Title';
  const options = {
    body: data.body || 'Default Body',
    icon: data.icon || '/src/images/favicon.png',
    badge: data.badge || '/src/images/badge.png',
  };

  event.waitUntil(self.registration.showNotification(title, options));
});

// Handle notification click event
self.addEventListener('notificationclick', (event) => {
  const notification = event.notification;
  const action = event.action;

  notification.close();

  if (action === 'open') {
    clients.openWindow(notification.data.url);
  }
});