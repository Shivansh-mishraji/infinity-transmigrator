// RELEASE is prepended by the production build. Never activate partially installed content.
const PREFIX = 'infinity-release-';
const CACHE = PREFIX + RELEASE.version;
const assets = new Map(RELEASE.assets.map(a => [new URL(a.path,self.location.origin).href,a.sha256]));
const entry = new URL('/index.html',self.location.origin).href;
async function verified(url, expected) {
  const response = await fetch(url,{cache:'reload',credentials:'same-origin',redirect:'error'});
  if (!response.ok || response.type === 'opaque') throw new Error('Asset download failed: '+url);
  const digest = await crypto.subtle.digest('SHA-256',await response.clone().arrayBuffer());
  const actual = Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('');
  if (actual !== expected) throw new Error('Asset integrity failed: '+url);
  return response;
}
self.addEventListener('install', event => {
  event.waitUntil((async()=>{
    const cache = await caches.open(CACHE);
    try {
      for (const [url,digest] of assets) await cache.put(url,await verified(url,digest));
    } catch(error) {
      await caches.delete(CACHE);
      throw error;
    }
  })());
  // No skipWaiting: an old running game must finish before a new version takes over.
});
self.addEventListener('activate',event=>{
  event.waitUntil((async()=>{
    for (const key of await caches.keys()) if (key.startsWith(PREFIX)&&key!==CACHE) await caches.delete(key);
    await self.clients.claim();
  })());
});
self.addEventListener('fetch',event=>{
  const url = new URL(event.request.url);
  if (event.request.method!=='GET'||url.origin!==self.location.origin) return;
  const target = event.request.mode==='navigate' && (url.pathname==='/'||url.pathname==='/index.html') ? entry : url.href;
  if (!assets.has(target)) return;
  event.respondWith((async()=>{
    const cache = await caches.open(CACHE);
    const cached = await cache.match(target);
    if (cached) return cached;
    // Repair a missing entry only from an exact matching release, never a different build.
    const response = await verified(target,assets.get(target));
    await cache.put(target,response.clone());
    return response;
  })());
});
self.addEventListener('message',event=>{
  if(!['INFINITY_OFFLINE_STATUS','INFINITY_OFFLINE_REPAIR'].includes(event.data)||!event.ports[0]) return;
  const port=event.ports[0];
  event.waitUntil((async()=>{
    try {
      const cache=await caches.open(CACHE);
      for(const [url,digest] of assets) if(!await cache.match(url)) {
        if(event.data==='INFINITY_OFFLINE_REPAIR') await cache.put(url,await verified(url,digest));
        else { port.postMessage({ready:false,version:RELEASE.version});return; }
      }
      port.postMessage({ready:true,version:RELEASE.version});
    } catch { port.postMessage({ready:false,version:RELEASE.version}); }
  })());
});
