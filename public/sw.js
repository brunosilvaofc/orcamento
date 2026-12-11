/*
 * This app keeps authenticated documents online-only. There is deliberately no
 * fetch handler and no Cache Storage writes: logout must not leave budget pages
 * or API responses available through an offline service worker.
 * Keep this URL stable to replace workers installed by the previous next-pwa app.
 */
const legacyPrivateCaches = new Set([
  "start-url",
  "apis",
  "pages",
  "pages-rsc",
  "pages-rsc-prefetch",
  "next-data",
  "cross-origin",
]);

self.addEventListener("install", (event) => {
  event.waitUntil(self.skipWaiting());
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const names = await caches.keys();
      await Promise.all(
        names
          .filter((name) =>
            legacyPrivateCaches.has(name) ||
            (name.startsWith("workbox-precache-") && name.endsWith(self.registration.scope)),
          )
          .map((name) => caches.delete(name)),
      );
      await self.clients.claim();
    })(),
  );
});
