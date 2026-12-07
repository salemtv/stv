const V='stv-v31',SH=['./','index.html','offline.html','css/style.css','css/logos.css','js/app.js','manifest.webmanifest','icons/icon-192.png','icons/icon-512.png','icons/logo.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(SH)));self.skipWaiting()});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==V).map(x=>caches.delete(x)))));clients.claim()});
self.addEventListener('fetch',e=>{const r=e.request,u=new URL(r.url);
if(r.method!=='GET'||r.headers.has('range'))return;
// Sin Internet no se muestra la app: cualquier navegación sin conexión va a offline.html
if(r.mode==='navigate'){e.respondWith(fetch(r).catch(()=>caches.match('offline.html')));return}
// Comprobaciones de conexión (?_=), .env, catálogo y video nunca pasan por la caché
if(u.searchParams.has('_')||u.pathname.endsWith('.env')||u.pathname.includes('/data/')||/\.(mp4|webm|m3u8?|ts|php|json)$/i.test(u.pathname))return;
const ok=x=>x&&(x.ok||x.status===0),put=x=>{if(ok(x)){const c=x.clone();caches.open(V).then(h=>h.put(r,c))}return x};
if(u.origin===location.origin)e.respondWith(fetch(r).then(put).catch(()=>caches.match(r)));
else if(['image','font','style'].includes(r.destination))e.respondWith(caches.match(r).then(h=>h||fetch(r).then(put)))});
