// The service worker: a script the browser keeps, which answers the app's requests from
// files stored on the device. That is what makes Recall work offline.
// The list below is written by tools/list-files.js. Each file has a fingerprint, so the
// browser refuses a file from another version and an update is stored completely or not at all.

// LIST START
const VERSION = '4ebe6816';
const FILES = {
  'index.html': 'GW3KKefGOsUu9v2BQhbSDcrHRklctZ7brkQVDjkxyYQ=',
  'manifest.webmanifest': 'TxIc2ZvwcYgeHhzkFRNXxTt7uyv5Tm+kSP6Z2rkecSA=',
  'icon.svg': 'v3PmDHH4vSzedYUP/FLxDZfLks85mYBraPYjUFnlmng=',
  'css/app.css': 'ie8U02T3nXJ/mG6/WJC0Vri05aRbOYNiN5wPwxP0uGA=',
  'css/fonts.css': 'vegIjhK28hTndL5rXZkzafbYv/np5u2t6D4ESRLEXxc=',
  'js/add.js': '+D195/P0dxFjNdfM2x4szV81AuoNZI4A4zlnV5x/hWE=',
  'js/app.js': 'qFzryoz745GtfL4M4KY1A/jokIc8jrg+eYjz3IhaebU=',
  'js/backup.js': 'f9JdDevzffC2cwavKdAWEm3RtUS5bJRPspxCcz1XR4I=',
  'js/dates.js': 'Q8kYSMZdc3XIjOAuFjR/fUiEkla93nqM18+mk4NepOQ=',
  'js/db.js': 'c3AnemTUx9PsRjidFzgLoWpJy+X+ILiWdyuM0LpSfwE=',
  'js/dom.js': 'KGIv5HZW4LXqmfM+ZAdDhiJYEflni7TM6Z4xhu2YQ6E=',
  'js/facts.js': 'TdiyAAubvcivO2z+0yCnlsY5v6DN3HNTqFyN10QmDV8=',
  'js/import.js': 'aBehmPK7uscMKnZLeH73sAi634j1mhJnNbBGDuq87WM=',
  'js/library.js': 'fCfhT2laF2JwmO53hHcjh9AJsuOFD8QHQkjhBiIZiNY=',
  'js/marking.js': 'zXydMisgKTtE3nBEUO87NI69ia6XL2rsS/Kg1vRnYkA=',
  'js/notes.js': 'h6YWKNaL5zkzTHEWEofwMIJZcEQjG9CpeSyAiZ6q1DE=',
  'js/numbers.js': 'EjJXP2Lhrq0iVTzfju7nxqqyPNutitqVQ6br/zErMuM=',
  'js/offline.js': '7hPAqAcgc63GMJ58VV6o4UtnTA7D/V6LHFozjtKfp38=',
  'js/schedule.js': 'oNdsR90KeaTpo5AxM0PLXZT9vfyn4zxKuBSJ+PD7y7c=',
  'js/session.js': 'u0NLkYrN5G8bb1dmwoEMjEhp17zEM+D4J0nFLmQJi3g=',
  'js/settings.js': 'cpjXrY1JJ4G3EvDsnVDdfQzktKtdL0R86LhQ74p4lB0=',
  'js/stats.js': 'y5l5GPe9o+fH/qbVhg1/DeDSk1vd9c4JBG2YXITRkDo=',
  'js/store.js': 'j5ukOFxwgNfG8l1mK/rU1/NjQcU1tH4/czRMx/OdmOk=',
  'js/test.js': 'kI47Xb5yhF93piTLbCXbuk6velONsyR8bIezjCvTBBQ=',
  'js/theme.js': 'DDY6lI3M8wShOsRsRwPZcEuncfklZA+ZTtz7ITsmmbw=',
  'js/units.js': 'gMeQ2PrGizsQ4J+AvPU52w+HZ0ngb8ctBOayKhIIYkQ=',
  'icons/apple-touch-icon.png': '5/13IQ3aE+gL8uKVpJqitJuiNdj65Lzwu4ulSysS0Ks=',
  'icons/icon-192.png': 'a2HX4vRiF+2dMcnyUvCj0/YVAXFyxlrKBNfUHhtKuKY=',
  'icons/icon-512.png': '7RXNDvVG9arGx/EtBb5eq6VjE71zsmPSxL8sIdLpcDk=',
  'icons/icon-maskable-512.png': 'BybnOLZM2sabGg7VispQI5r+rrXGYGPRVQNhh0mjsO0=',
  'fonts/schibsted-grotesk-extra-wght-normal.woff2': 'jBOnn4yleE8AYFF7j6b4SGmGk+EG6QgSpxLvOpmU19A=',
  'fonts/schibsted-grotesk-latin-ext-wght-normal.woff2': '1yPDjXprtQyALyQnofJlowzextRKJ2Jr4s+AAgfjXC0=',
  'fonts/schibsted-grotesk-latin-wght-normal.woff2': 'PRbu1YQG9Sq2rb44+plAfdVkukxyfPO8V6jbsd3tsW4=',
  'fonts/stix-two-math.woff2': 'jZ+TxkOmFVV3v8QIaGNYVARQ7ZNTe5efZkQdY5Eo5dU=',
  'fonts/stix-two-text-cyrillic-ext-wght-italic.woff2': 'h+I7yIoEisNKaHAmqeYXEOVknxTZ7fBFSQi0FstkmiY=',
  'fonts/stix-two-text-cyrillic-ext-wght-normal.woff2': 'yXJgvMhohUSvJutr0KvYtWDKMS9DgkWyGmM5cCO2FuA=',
  'fonts/stix-two-text-cyrillic-wght-italic.woff2': 'nrjRQhJDYR6khsd8WzYwaMu2SOiDW0RbT6NS/sVIeKc=',
  'fonts/stix-two-text-cyrillic-wght-normal.woff2': 'b/IlpTcPKeTK/vnQBhZz4xMnQ1kMdFkkYYWKY19XYTc=',
  'fonts/stix-two-text-extra-wght-italic.woff2': 'oTjKvOW8p/2NE2/DLw4rV6Vw7mhKFcp044uBORM5sZM=',
  'fonts/stix-two-text-extra-wght-normal.woff2': 'nLDHx/T6FfoDYeXB541AbzO4mLWgh0+/RQht9eIyVuk=',
  'fonts/stix-two-text-greek-wght-italic.woff2': 'LohrWnRGQY1wJD2zHxaRWNab4DC298wHV6bjXIRErP0=',
  'fonts/stix-two-text-greek-wght-normal.woff2': 'OwWYhG5ZQH0IBwXcsRNyHJ5RJzYridJE5NwN8k/8kiw=',
  'fonts/stix-two-text-latin-ext-wght-italic.woff2': 's/O/NBKJUqiabgMTQJF2+G09aT6enhfLxqRHkujZ3SI=',
  'fonts/stix-two-text-latin-ext-wght-normal.woff2': 'jnnGxZyeyPZje+r8EgzUmC6UJiXyi/KeoPaIn0vS4Uc=',
  'fonts/stix-two-text-latin-wght-italic.woff2': 'Uy3u7liju3zYyFXWlwhCicFB0tjDcfl+Tm+Mvb6YWrg=',
  'fonts/stix-two-text-latin-wght-normal.woff2': 'GC5uabwJgzPZHlHMOEsH8MoFBpjm7j9W8tx0hJKQIsE=',
  'fonts/stix-two-text-vietnamese-wght-italic.woff2': '0OyFd2rBZnT8aGZktL3g+xTj78H7MqcBQ2K6armaul8=',
  'fonts/stix-two-text-vietnamese-wght-normal.woff2': 'sDTiJwy+5IEF2AzwiZWcR+hzTXYwXIEsnkG4Roro/to=',
  'vendor/katex/katex.mjs': 'cm5M51yXSBgAerSSP8zJxHMGp8kfjLq5u6I+HWycvaA='
};
// LIST END

const CACHE = 'recall-' + VERSION;
const home = new URL('index.html', self.registration.scope).href;

self.addEventListener('install', event => event.waitUntil((async () => {
  const cache = await caches.open(CACHE);
  await Promise.all(Object.entries(FILES).map(async ([file, hash]) => {
    const url = new URL(file, self.registration.scope).href;
    const response = await fetch(`${url}?v=${encodeURIComponent(hash)}`, { cache: 'no-store', integrity: 'sha256-' + hash });
    if (!response.ok) throw new Error(`${file}: ${response.status}`);
    await cache.put(url, response);
  }));
})()));

self.addEventListener('activate', event => event.waitUntil((async () => {
  // Remove older versions of this app only. Your facts are stored elsewhere and are not touched.
  for (const name of await caches.keys()) if (name.startsWith('recall-') && name !== CACHE) await caches.delete(name);
  await self.clients.claim();
})()));

self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);
  if (event.request.method !== 'GET' || url.origin !== location.origin) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const stored = await cache.match(event.request.mode === 'navigate' ? home : url.origin + url.pathname);
    return stored ?? fetch(event.request);
  })());
});

// Sent when you tap "Update".
self.addEventListener('message', event => { if (event.data === 'update') self.skipWaiting(); });
