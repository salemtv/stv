const V = 'stv-v4'; // Sube este número cada vez que quieras forzar la recarga de imágenes
const SH = [
    './',
    'index.html',
    'offline.html',
    'css/style.css',
    'css/logos.css',
    'js/app.js',
    'manifest.webmanifest',
    'icons/icon-192.png',
    'icons/icon-512.png',
    'icons/logo.png',
    'icons/qr.png',
    'icons/mas.gif'
];

// Instalación: cachear los archivos básicos
self.addEventListener('install', e => {
    e.waitUntil(caches.open(V).then(c => c.addAll(SH)));
    self.skipWaiting();
});

// Activación: limpiar cachés viejas
self.addEventListener('activate', e => {
    e.waitUntil(
        caches.keys().then(k => Promise.all(k.filter(x => x !== V).map(x => caches.delete(x))))
    );
    clients.claim();
});

// Estrategia de fetch
self.addEventListener('fetch', e => {
    const r = e.request;
    const u = new URL(r.url);
    
    // Ignorar peticiones que no sean GET o que tengan Range
    if (r.method !== 'GET' || r.headers.has('range')) return;
    
    // Navegación: si falla, mostrar offline.html
    if (r.mode === 'navigate') {
        e.respondWith(fetch(r).catch(() => caches.match('offline.html')));
        return;
    }
    
    // No cachear .env, data/ (catálogo), video, etc.
    if (u.searchParams.has('_') ||
        u.pathname.endsWith('.env') ||
        u.pathname.includes('/data/') ||
        /\.(mp4|webm|m3u8?|ts|php|json)$/i.test(u.pathname)) {
        return;
    }
    
    // ===== REGLA ESPECÍFICA PARA TMDB =====
    // Las imágenes de TMDB (https://image.tmdb.org/t/p/...) se cachean con "cache-first".
    // Se descargan una sola vez y se sirven siempre desde la caché.
    if (u.origin === 'https://image.tmdb.org') {
        e.respondWith(
            caches.match(r).then(cached => {
                if (cached) return cached;
                return fetch(r).then(res => {
                    if (res && res.ok) {
                        const clone = res.clone();
                        caches.open(V).then(cache => cache.put(r, clone));
                    }
                    return res;
                }).catch(() => new Response('', { status: 404 }));
            })
        );
        return;
    }
    
    // ===== ESTRATEGIA PARA EL RESTO DE IMÁGENES =====
    // Si son de otros orígenes, se cachean también con "cache-first"
    const esImagen = 
        r.destination === 'image' ||
        /\.(jpg|jpeg|png|gif|webp|svg|bmp|ico|avif)(\?|#|$)/i.test(u.pathname);
    
    if (esImagen) {
        e.respondWith(
            caches.match(r).then(cached => {
                if (cached) return cached;
                return fetch(r).then(res => {
                    if (res && res.ok) {
                        const clone = res.clone();
                        caches.open(V).then(cache => cache.put(r, clone).catch(()=>{}));
                    }
                    return res;
                }).catch(() => new Response('', { status: 404 }));
            })
        );
        return;
    }
    
    // ===== ESTRATEGIA PARA EL RESTO DE ARCHIVOS =====
    const ok = x => x && (x.ok || x.status === 0);
    const put = x => {
        if (ok(x)) {
            const c = x.clone();
            caches.open(V).then(h => h.put(r, c));
        }
        return x;
    };
    
    if (u.origin === location.origin) {
        // Mismo origen: network-first
        e.respondWith(fetch(r).then(put).catch(() => caches.match(r)));
    } else if (['font', 'style'].includes(r.destination)) {
        // Fuentes y estilos externos: cache-first
        e.respondWith(caches.match(r).then(h => h || fetch(r).then(put)));
    }
});
