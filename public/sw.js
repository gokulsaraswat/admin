/* Super Admin service worker: offline fallback for navigations; network-first
   for everything else so signed-in data is never served stale. */
const CACHE = "super-admin-v16";
const OFFLINE = "/offline.html";

// Cache Storage can reject (quota, private mode, wedged profile): a failed
// cache read must degrade to the network / plain response, never reject
// respondWith and break the icon, manifest or navigation it was helping.
const cacheMatch = async (key) => {
  try { return await caches.open(CACHE).then((cache) => cache.match(key)); } catch { return undefined; }
};

self.addEventListener("install", (event) => {
  // Tolerant: if the offline page cannot be precached the worker still
  // installs (icons/manifest caching + installability), and navigations
  // fall back to a plain 503 instead of the styled page.
  event.waitUntil(
    caches.open(CACHE).then(async (cache) => { const res = await fetch(OFFLINE, typeof AbortSignal !== "undefined" && AbortSignal.timeout ? { signal: AbortSignal.timeout(5000) } : undefined); if (res.status === 200 && !res.redirected && (res.headers.get("content-type") || "").includes("text/html")) await cache.put(OFFLINE, res); }).catch(() => {}).then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.allSettled(keys.filter((k) => k.startsWith("super-admin-") && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

// Notification tap (only ever shown after the user turns Notifications on
// in Settings): focus an open G Crew tab, else open the overview.
self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const target = new URL(event.notification.data?.url || "/", self.location.origin).href;
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((tabs) => {
      const open = tabs.find((tab) => new URL(tab.url).origin === self.location.origin);
      return open ? open.focus() : self.clients.openWindow(target);
    }),
  );
});

self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);
  if (event.request.method !== "GET" || url.origin !== self.location.origin) return;
  // Icons: cache-first (they only change with a redesign + cache bump).
  // Only the three generated sizes, query ignored: arbitrary /icons/<junk>?x=
  // URLs must not fill the cache with distinct entries.
  if (/^\/icons\/(180|192|512)$/.test(url.pathname)) {
    event.respondWith(
      cacheMatch(url.pathname).then((hit) =>
        hit ?? fetch(event.request).then((res) => {
          // Only a real PNG: a 200 HTML error/login page cached cache-first
          // would pose as the icon until the next cache-version bump.
          // Status exactly 200: a Range request answers 206, and
          // cache.put(206) throws (and a partial icon must never stick).
          if (res.status === 200 && !res.redirected && (res.headers.get("content-type") || "").includes("image/png")) {
            const copy = res.clone();
            event.waitUntil(caches.open(CACHE).then((cache) => cache.put(url.pathname, copy)).catch(() => {}));
          }
          return res;
        }),
      ),
    );
    return;
  }
  // Manifest: network-first so name/theme/shortcut changes land without a
  // cache-version bump; cached copy only when offline.
  if (url.pathname === "/manifest.webmanifest") {
    event.respondWith(
      fetch(event.request)
        .then(async (res) => {
          // A 5xx manifest is as unusable as no manifest: serve the cached
          // copy instead of handing the browser an error page to parse.
          if (res.status >= 500) return (await cacheMatch(url.pathname)) ?? res;
          if (res.status === 200 && !res.redirected && (res.headers.get("content-type") || "").includes("json")) {
            const copy = res.clone();
            event.waitUntil(caches.open(CACHE).then((cache) => cache.put(url.pathname, copy)).catch(() => {}));
          }
          return res;
        })
        .catch(async () => (await cacheMatch(url.pathname)) ?? new Response("{}", { headers: { "Content-Type": "application/manifest+json" } })),
    );
    return;
  }
  if (event.request.mode !== "navigate") return;
  event.respondWith(
    fetch(event.request)
      .then(async (res) => {
        // A 5xx navigation (deploy mid-flight, upstream down) showed the
        // raw error page; the offline page explains and auto-retries.
        if (res.status >= 500) return (await cacheMatch(OFFLINE)) ?? res;
        return res;
      })
      .catch(async () => (await cacheMatch(OFFLINE)) ?? new Response("You are offline.", { status: 503, headers: { "Content-Type": "text/plain" } })),
  );
});
