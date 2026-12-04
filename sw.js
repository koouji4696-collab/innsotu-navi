// 引率ナビ service worker: keeps the app usable without a network.
const V='inso-navi-v7-2026-12-04';
const CORE=['./','./index.html','./manifest.webmanifest','./icon-192.png','./icon-512.png','./apple-touch-icon.png','./leaflet.js','./leaflet.css','./shiori.pdf','./pdf.min.mjs','./pdf.worker.min.mjs','./jbig2.wasm','./jbig2_nowasm_fallback.js'];
const T='inso-navi-tiles';
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(CORE)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==V&&k!==T).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
async function trim(c){const ks=await c.keys();if(ks.length>900)for(const k of ks.slice(0,ks.length-800))await c.delete(k)}
self.addEventListener('fetch',e=>{
  const r=e.request;if(r.method!=='GET')return;
  const u=new URL(r.url);
  if(u.hostname==='tile.openstreetmap.org'){
    // map tiles: keep the ones a teacher has already looked at, for use without a network
    e.respondWith(caches.open(T).then(async c=>{const hit=await c.match(r);if(hit)return hit;try{const res=await fetch(r);if(res.ok){await c.put(r,res.clone());trim(c)}return res}catch(x){return new Response('',{status:504,statusText:'offline'})}}));
    return;
  }
  const font=u.hostname==='fonts.googleapis.com'||u.hostname==='fonts.gstatic.com';
  if(u.origin!==location.origin&&!font)return;
  e.respondWith(caches.open(V).then(async c=>{
    const hit=await c.match(r,{ignoreSearch:u.origin===location.origin});
    const net=fetch(r).then(res=>{if(res&&(res.ok||res.type==='opaque'))c.put(r,res.clone());return res}).catch(()=>null);
    if(hit){e.waitUntil(net);return hit}
    const res=await net;if(res)return res;
    if(r.mode==='navigate'){const idx=await c.match('./index.html')||await c.match('./');if(idx)return idx}
    return new Response('',{status:504,statusText:'offline'});
  }));
});
