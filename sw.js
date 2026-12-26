// Offline support: the page itself, plus map tiles of the Dahab area.
const SHELL='dahab-shell-1', TILES='dahab-tiles-1';
const FILES=['./','lib/maplibre-gl.js','lib/maplibre-gl.css','manifest.webmanifest','icon-192.png','icon-512.png'];
const isTile=u=>u.hostname==='tiles.maps.eox.at'||u.pathname.startsWith('/elevation-tiles-prod/');
self.addEventListener('install',e=>e.waitUntil(caches.open(SHELL).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith('dahab-')&&n!==SHELL&&n!==TILES).map(n=>caches.delete(n)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
  const r=e.request,u=new URL(r.url);if(r.method!=='GET')return;
  if(isTile(u)){ // saved tile first, network second
    e.respondWith(caches.open(TILES).then(async c=>{const hit=await c.match(r.url);if(hit)return hit;return fetch(r)}));return}
  if(u.origin!==location.origin||u.pathname.endsWith('/mapbox.html'))return;
  // the page: saved copy at once, fresh copy for the next visit
  const key=r.mode==='navigate'?new URL('./',self.registration.scope).href:u.origin+u.pathname;
  e.respondWith(caches.open(SHELL).then(async c=>{
    const hit=await c.match(key),net=fetch(key,{cache:'no-cache'}).then(x=>{if(x.ok)c.put(key,x.clone());return x});
    if(hit){e.waitUntil(net.catch(()=>{}));return hit}return net}));
});
