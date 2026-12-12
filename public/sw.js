// Offline cache. Neutral names on purpose: the cache shows up in browser storage settings.
// Bump VERSION to drop every cached file on the next activation.
const VERSION = "v2";
const CACHE = `calc-${VERSION}`;

// Same-origin files that never change for a given URL: hashed build output, bundled samples,
// legal PDFs, images and the app icon.
const STATIC = ["/_next/static/", "/samples/", "/legal/", "/img/", "/icon.svg"];
// OCR engine files tesseract.js loads from jsDelivr (worker script and wasm core). The language
// data is not listed: tesseract.js keeps it in IndexedDB after the first download.
const OCR_HOST = "cdn.jsdelivr.net";
const OCR = ["/npm/tesseract.js@", "/npm/tesseract.js-core@"];

const isStatic = (url) =>
  url.origin === self.location.origin ? STATIC.some((p) => url.pathname.startsWith(p)) : url.hostname === OCR_HOST && OCR.some((p) => url.pathname.startsWith(p));

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.add("/")).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

// Files the page loaded before this worker controlled it (first visit). The page sends their URLs.
self.addEventListener("message", (event) => {
  if (event.data?.type !== "cache-urls" || !Array.isArray(event.data.urls)) return;
  const urls = event.data.urls.filter((u) => { try { return isStatic(new URL(u)); } catch { return false; } });
  event.waitUntil(caches.open(CACHE).then((c) => Promise.all(urls.map((u) => c.match(u).then((hit) => hit || c.add(u).catch(() => {}))))));
});

const cacheable = (res) => res.status === 200 || res.type === "opaque";

async function cacheFirst(req) {
  const c = await caches.open(CACHE);
  const hit = await c.match(req);
  if (hit) return hit;
  const res = await fetch(req);
  if (cacheable(res)) await c.put(req, res.clone());
  return res;
}

// The app is one document at "/". Fresh copy when online, saved copy when not.
async function page(req) {
  const c = await caches.open(CACHE);
  try {
    const res = await fetch(req);
    if (res.status === 200 && new URL(req.url).pathname === "/") await c.put("/", res.clone());
    return res;
  } catch (err) {
    const hit = await c.match("/");
    if (hit) return hit;
    throw err;
  }
}

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin === self.location.origin) {
    // API answers are never stored; RSC payloads vary by request headers.
    if (url.pathname.startsWith("/api/") || req.headers.has("RSC") || url.searchParams.has("_rsc")) return;
    if (req.mode === "navigate") return event.respondWith(page(req));
  }
  if (isStatic(url)) event.respondWith(cacheFirst(req));
});
