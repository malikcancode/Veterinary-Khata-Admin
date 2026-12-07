/* Veterinary Khata service worker: offline cache + push notifications.
 * Loaded by /sw.js (src/app/sw.js/route.ts), which sets self.VET_DEV first. */
const VERSION = "v2";
// Under `next dev`: push only, no caching. Dev bundles keep the same URL while
// their content changes, so caching them would serve stale code.
const DEV = self.VET_DEV === true;
const STATIC_CACHE = `vet-static-${VERSION}`;
const PAGE_CACHE = `vet-pages-${VERSION}`;
const API_CACHE = `vet-api-${VERSION}`;
const OFFLINE_URL = "/offline.html";

self.addEventListener("install", (event) => {
  if (DEV) {
    event.waitUntil(self.skipWaiting());
    return;
  }
  event.waitUntil(
    caches
      .open(STATIC_CACHE)
      .then((cache) => cache.addAll([OFFLINE_URL, "/icons/192", "/icons/512"]))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keep = DEV ? new Set() : new Set([STATIC_CACHE, PAGE_CACHE, API_CACHE]);
      let clearedStatic = false;
      for (const key of await caches.keys()) {
        if (key.startsWith("vet-") && !keep.has(key)) {
          if (key.startsWith("vet-static-")) clearedStatic = true;
          await caches.delete(key);
        }
      }
      await self.clients.claim();
      // Open tabs may be running code from the old static cache: reload them once.
      if (clearedStatic) {
        for (const client of await self.clients.matchAll({ type: "window" })) {
          if ("navigate" in client) client.navigate(client.url).catch(() => {});
        }
      }
    })(),
  );
});

async function networkFirst(request, cacheName) {
  const cache = await caches.open(cacheName);
  try {
    const response = await fetch(request);
    if (response.ok && response.status === 200) cache.put(request, response.clone());
    return response;
  } catch (error) {
    const cached = await cache.match(request);
    if (cached) return cached;
    throw error;
  }
}

async function cacheFirst(request, cacheName) {
  const cache = await caches.open(cacheName);
  const cached = await cache.match(request);
  if (cached) return cached;
  const response = await fetch(request);
  if (response.ok) cache.put(request, response.clone());
  return response;
}

self.addEventListener("fetch", (event) => {
  if (DEV) return;
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // Never cache auth, exports or the notification feed.
  if (/^\/api\/(auth|export|push)\b/.test(url.pathname)) return;

  if (url.pathname.startsWith("/api/uploads/")) {
    event.respondWith(cacheFirst(request, API_CACHE));
    return;
  }

  if (url.pathname.startsWith("/api/")) {
    // Data: fresh when online, last known copy when offline.
    event.respondWith(networkFirst(request, API_CACHE).catch(() => Response.error()));
    return;
  }

  if (url.pathname.startsWith("/_next/static/") || url.pathname.startsWith("/icons/")) {
    event.respondWith(cacheFirst(request, STATIC_CACHE));
    return;
  }

  // Client-side navigation payloads: network only; on failure Next falls back
  // to a full navigation, which the handler below serves from cache.
  if (request.headers.get("RSC") === "1" || url.searchParams.has("_rsc")) return;

  if (request.mode === "navigate") {
    event.respondWith(
      (async () => {
        try {
          const response = await fetch(request);
          // Only cache real pages, not redirects to the sign-in screen.
          if (response.ok && !response.redirected && url.pathname !== "/login") {
            const cache = await caches.open(PAGE_CACHE);
            cache.put(url.pathname, response.clone());
          }
          return response;
        } catch {
          const cache = await caches.open(PAGE_CACHE);
          const page = await cache.match(url.pathname);
          return page || (await caches.match(OFFLINE_URL)) || Response.error();
        }
      })(),
    );
  }
});

self.addEventListener("message", (event) => {
  if (event.data && event.data.type === "CLEAR_DATA") {
    event.waitUntil(Promise.all([caches.delete(API_CACHE), caches.delete(PAGE_CACHE)]));
  }
});

self.addEventListener("push", (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch {
    data = { title: "Veterinary Khata", body: event.data?.text() };
  }
  event.waitUntil(
    self.registration.showNotification(data.title || "Veterinary Khata", {
      body: data.body || "",
      tag: data.tag,
      icon: "/icons/192",
      badge: "/icons/192",
      data: { url: data.url || "/reminders" },
    }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const target = new URL(event.notification.data?.url || "/reminders", self.location.origin).href;
  event.waitUntil(
    (async () => {
      const windows = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
      for (const client of windows) {
        if ("focus" in client) {
          await client.focus();
          if ("navigate" in client) await client.navigate(target);
          return;
        }
      }
      await self.clients.openWindow(target);
    })(),
  );
});
