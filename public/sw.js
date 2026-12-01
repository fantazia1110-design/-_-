/* =========================================================================
   Service Worker — «بنك الحظ 2027»
   -------------------------------------------------------------------------
   الهدف: بعد أول فتح، اللعبة تُفتح من الذاكرة المحلية بلا تحميل صور/أصوات
   مرة أخرى، وتعمل حتى بدون إنترنت.

   الاستراتيجيات:
     • الصور والأصوات  → Cache First   (تُحمَّل مرة واحدة وتُخزَّن)
     • index.html      → Network First (تحديث فوري + بديل مخزَّن عند الانقطاع)
     • JS/CSS/خطوط     → Stale While Revalidate (أسماء مضغوطة بالـhash من Vite)
   ========================================================================= */

const SHELL_CACHE = 'beh-shell-v3';
const MEDIA_CACHE = 'beh-media-v2';
const MEDIA_LIMIT = 800; // سقف عدد الملفات المخزَّنة (صور + أصوات)

/* ---------------- التثبيت: لا ننتظر ---------------- */
self.addEventListener('install', () => {
  self.skipWaiting();
});

/* ---------------- التنشيط: حذف الإصدارات القديمة ---------------- */
self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys
          .filter((k) => k.startsWith('beh-') && k !== SHELL_CACHE && k !== MEDIA_CACHE)
          .map((k) => caches.delete(k))
      );
      await self.clients.claim();
    })()
  );
});

const isMedia = (pathname) => /\/images\//.test(pathname) || /\/audio\//.test(pathname);
const isHashed = (pathname) => /\/assets\//.test(pathname) || /\.(js|css|woff2?|ttf|otf|svg)$/i.test(pathname);

/* ---------------- الحد من حجم الذاكرة ---------------- */
async function trim(cacheName, limit) {
  const cache = await caches.open(cacheName);
  const keys = await cache.keys();
  if (keys.length <= limit) return;
  for (const req of keys.slice(0, keys.length - limit)) await cache.delete(req);
}

/* ---------------- Cache First (وسائط) ---------------- */
async function cacheFirst(request) {
  const cache = await caches.open(MEDIA_CACHE);
  const hit = await cache.match(request);
  if (hit) return hit;
  try {
    const res = await fetch(request);
    if (res && res.ok) {
      await cache.put(request, res.clone());
      trim(MEDIA_CACHE, MEDIA_LIMIT);
    }
    return res;
  } catch {
    return new Response('', { status: 504, statusText: 'offline' });
  }
}

/* ---------------- Network First (الصفحة) ---------------- */
async function networkFirst(request) {
  const cache = await caches.open(SHELL_CACHE);
  try {
    /* no-store: نتخطى كاش الـHTTP بتاع GitHub Pages (max-age=600) عشان التحديث يظهر فورًا */
    const res = await fetch(request, { cache: 'no-store' });
    if (res && res.ok) await cache.put(request, res.clone());
    return res;
  } catch {
    const hit = (await cache.match(request)) || (await cache.match('./')) || (await cache.match('./index.html'));
    return hit || new Response('غير متصل', { status: 503, headers: { 'content-type': 'text/plain; charset=utf-8' } });
  }
}

/* ---------------- Stale While Revalidate ---------------- */
async function staleWhileRevalidate(request) {
  const cache = await caches.open(SHELL_CACHE);
  const hit = await cache.match(request);
  const net = fetch(request)
    .then((res) => {
      if (res && res.ok) cache.put(request, res.clone());
      return res;
    })
    .catch(() => hit);
  return hit || net;
}

/* ---------------- التوجيه ---------------- */
self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  let url;
  try {
    url = new URL(req.url);
  } catch {
    return;
  }
  if (url.origin !== self.location.origin) return; // الصوت/الصور كلها محلية

  if (req.mode === 'navigate') {
    event.respondWith(networkFirst(req));
    return;
  }
  if (isMedia(url.pathname)) {
    event.respondWith(cacheFirst(req));
    return;
  }
  if (isHashed(url.pathname)) {
    event.respondWith(staleWhileRevalidate(req));
  }
});
