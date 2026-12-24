// Opens instantly from the saved copy, then refreshes it in the background.
const C='darts-v1',F=['./','manifest.webmanifest','icon-192.png','saira-500.woff2','saira-600.woff2','saira-700.woff2','saira-800.woff2'];
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(C).then(c=>c.addAll(F)))});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith('darts-')&&n!==C).map(n=>caches.delete(n)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET'||!e.request.url.startsWith(self.registration.scope))return;
  const fresh=fetch(e.request).then(async r=>{if(r.ok){const c=await caches.open(C);await c.put(e.request,r.clone())}return r});
  e.waitUntil(fresh.catch(()=>{}));
  e.respondWith(caches.open(C).then(c=>c.match(e.request,{ignoreSearch:true})).then(m=>m||fresh));
});
