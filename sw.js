// Keeps artfsy_craftfsy working offline after the first visit:
// the page, the little book, the 3D viewer and "see it in your space".
// Videos stream from the network as before.
const VERSION = 'artfsy-v1';
const CORE = [
    './', 'index.html', 'classic.html', 'fart logo.jpg', 'fart img.jpg',
    'vendor/model-viewer.min.js', 'media/hero-myway.jpg',
    'media/cover-urges.webp', 'media/cover-portrait.webp', 'media/cover-myway.webp',
    'media/blur-urges.webp', 'media/blur-portrait.webp', 'media/blur-myway.webp',
    'media/flat-urges.jpg', 'media/flat-portrait.jpg', 'media/flat-myway.jpg',
    ...['urges', 'portrait', 'myway'].flatMap(n => ['s', 'm', 'l'].map(k => `media/ar/${n}-${k}.glb`))
];

self.addEventListener('install', e => {
    e.waitUntil(caches.open(VERSION).then(c => Promise.allSettled(CORE.map(u => c.add(u)))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
    e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
    const req = e.request;
    if (req.method !== 'GET' || req.headers.has('range') || req.url.endsWith('.mp4')) return;
    const url = new URL(req.url);
    if (!/^https?:$/.test(url.protocol)) return;

    // pages: fresh when online, cached when offline
    if (req.mode === 'navigate') {
        e.respondWith(fetch(req).then(res => {
            const copy = res.clone(); caches.open(VERSION).then(c => c.put(req, copy));
            return res;
        }).catch(() => caches.match(req).then(r => r || caches.match('index.html'))));
        return;
    }

    // everything else (images, 3D files, Tailwind, fonts): cache first, refresh in the background
    e.respondWith(caches.match(req).then(hit => {
        const net = fetch(req).then(res => {
            if (res && (res.ok || res.type === 'opaque')) { const copy = res.clone(); caches.open(VERSION).then(c => c.put(req, copy)); }
            return res;
        }).catch(() => hit);
        return hit || net;
    }));
});
