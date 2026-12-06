// Bump CACHE_NAME when the app shell changes.
const CACHE_PREFIX = 'converse-pwa-';
const CACHE_NAME = `${CACHE_PREFIX}v2`;
const APP_SHELL = [
    'skin.html',
    'pwa.js',
    'manifest.json',
    'dist/converse.css',
    'dist/converse.js',
    'dist/emoji.json',
    'dist/webfonts/baumans.ttf',
    'dist/webfonts/muli.ttf',
    'dist/sounds/msg_received.mp3',
    'dist/sounds/msg_received.ogg',
    'images/favicon.ico',
    'dist/images/logo/conversejs-filled-192.png',
    'dist/images/logo/conversejs-filled-512.png',
    'dist/images/logo/conversejs-maskable-192.png',
    'dist/images/logo/conversejs-maskable-512.png',
    'dist/images/logo/conversejs-apple-touch-icon.png',
    'dist/images/logo/conversejs-filled-192.svg',
    'dist/images/logo/conversejs-filled-512.svg',
    'dist/images/logo/conversejs-filled.svg',
    'dist/images/logo/conversejs-gold-gradient.svg',
    'dist/images/custom_emojis/converse.png',
    'dist/images/custom_emojis/xmpp.png',
];
const shellURL = (path) => new URL(path, self.registration.scope).href;

self.addEventListener('install', (event) => {
    event.waitUntil(
        caches.open(CACHE_NAME).then(async (cache) => {
            await Promise.allSettled(APP_SHELL.map((path) => cache.add(shellURL(path))));
            await self.skipWaiting();
        }),
    );
});

self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches.keys().then(async (names) => {
            await Promise.all(
                names
                    .filter((name) => name.startsWith(CACHE_PREFIX) && name !== CACHE_NAME)
                    .map((name) => caches.delete(name)),
            );
            await self.clients.claim();
        }),
    );
});

self.addEventListener('fetch', (event) => {
    const { request } = event;
    const url = new URL(request.url);
    if (
        request.method !== 'GET' ||
        url.origin !== self.location.origin ||
        url.href === shellURL('sw.js') ||
        url.pathname.endsWith('.map')
    )
        return;

    if (request.mode === 'navigate') {
        event.respondWith(
            fetch(request)
                .then((response) => {
                    if (response.ok && response.type === 'basic') {
                        event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.put(request, response.clone())));
                    }
                    return response;
                })
                .catch(async () => (await caches.match(request)) || caches.match(shellURL('skin.html'))),
        );
        return;
    }

    const cached = caches.open(CACHE_NAME).then((cache) => cache.match(request));
    const network = fetch(request).then((response) => {
        if (response.ok && response.type === 'basic') {
            event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.put(request, response.clone())));
        }
        return response;
    });
    event.respondWith(cached.then((response) => response || network));
    event.waitUntil(network.catch(() => {}));
});
