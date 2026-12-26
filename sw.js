// sw.js - Nursing Notes offline support. Bump SW_VERSION on every release.
// Only the app's own files are cached. The app never sends or stores patient details.
const SW_VERSION = 'nn-v1.1.6';
const STATIC_ASSETS = [
    './',
    './index.html',
    './styles.css',
    './theme-init.js',
    './sw-register.js',
    './js/app.js',
    './js/templates.js',
    './js/note.js',
    './js/scores.js',
    './js/icons.js',
    './fonts/inter-latin-wght-normal.woff2',
    './manifest.webmanifest',
    './privacy.html',
    './icons/icon-192.png',
    './icons/icon-512.png',
    './icons/maskable-512.png',
    './icons/apple-touch-icon.png'
];
const LOGO = 'https://raw.githubusercontent.com/shakeymedic/wmem/main/emevidence_logo.png';

self.addEventListener('install', (event) => {
    event.waitUntil(
        caches.open(SW_VERSION)
            .then((cache) => cache.addAll(STATIC_ASSETS.map((u) => new Request(u, { cache: 'reload' }))))
            .then(() => self.skipWaiting())
    );
});

// Delete this app's older caches only: other apps may share the origin.
self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches.keys()
            .then((keys) => Promise.all(keys.filter((k) => k.startsWith('nn-v') && k !== SW_VERSION).map((k) => caches.delete(k))))
            .then(() => self.clients.claim())
    );
});

const isAppFile = (url) => STATIC_ASSETS.some((u) => new URL(u, self.registration.scope).href === url.origin + url.pathname);

// Network first (so updates arrive), falling back to the cache when offline or slow.
// The app loads in steps, so after one 4 second wait the next files get a short wait, not 4 seconds each.
let slowUntil = 0;
self.addEventListener('fetch', (event) => {
    const req = event.request;
    if (req.method !== 'GET') return;
    const url = new URL(req.url);
    const sameOrigin = url.origin === self.location.origin;
    if (!sameOrigin && req.url !== LOGO) return;

    event.respondWith((async () => {
        const cache = await caches.open(SW_VERSION);
        const wait = isAppFile(url) && Date.now() < slowUntil ? 300 : 4000;
        try {
            const res = await Promise.race([
                fetch(req),
                new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), wait))
            ]);
            if (res && res.status >= 500 && isAppFile(url)) {
                // The host is failing: use the working offline copy rather than its error page.
                const saved = await cache.match(req, { ignoreSearch: true });
                if (saved) return saved;
            }
            if (res && (res.ok || res.type === 'opaque')) cache.put(req, res.clone());
            return res;
        } catch (e) {
            if (e.message === 'timeout' && wait === 4000) slowUntil = Date.now() + 30000;
            const cached = await cache.match(req, { ignoreSearch: sameOrigin });
            if (cached) return cached;
            if (req.mode === 'navigate') return cache.match('./index.html');
            throw e;
        }
    })());
});
