const CACHE_PREFIX = 'vetin-eccentricity-';
const CACHE_NAME = CACHE_PREFIX + 'v2';
const ASSETS = [
    './index.html',
    './style.css',
    './script.js',
    './script3d.js',
    './translations.js',
    './poly_utils.js',
    './logo.svg',
    './IUC.svg',
    './icon-192.png',
    './icon-512.png',
    './manifest.json'
];

self.addEventListener('install', (event) => {
    self.skipWaiting();
    event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.addAll(ASSETS)));
});

self.addEventListener('activate', (event) => {
    // Yalnız BU uygulamanın eski önbelleklerini sil. vetin uygulamaları aynı kaynakta (www.rasimtemur.com)
    // yayınlandığı için CacheStorage ortaktır; "kendi adım dışındakilerin hepsi" diye silmek öteki
    // uygulamaların çevrimdışı dosyalarını da götürürdü.
    event.waitUntil(
        caches.keys().then(keys => Promise.all(
            keys.filter(k => k.startsWith(CACHE_PREFIX) && k !== CACHE_NAME).map(k => caches.delete(k))
        ))
    );
    self.clients.claim();
});

self.addEventListener('fetch', (event) => {
    // Cache.put yalnız GET isteklerini kabul eder; ötekiler önbelleğe hiç girmez.
    if (event.request.method !== 'GET') return;
    if (!event.request.url.startsWith('http')) return;
    event.respondWith(
        fetch(event.request)
            .then(response => {
                // Aynı kaynaklı başarılı yanıtlar çalışma anında saklanır (ASSETS dışındaki
                // dosyalar da ilk kullanımda önbelleğe girer).
                if (!response || response.status !== 200 || response.type !== 'basic') return response;
                const clone = response.clone();
                caches.open(CACHE_NAME).then(cache => cache.put(event.request, clone));
                return response;
            })
            .catch(() => caches.match(event.request))
    );
});

self.addEventListener('message', (event) => {
    // event.data boş gelebilir (ör. boş postMessage) — koşulsuz erişim atardı.
    if (event.data && event.data.action === 'skipWaiting') self.skipWaiting();
});
