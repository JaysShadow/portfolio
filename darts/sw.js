// Uses the newest page when online and the saved copy when offline or slow.
const C='darts-v20',F=['./','manifest.webmanifest','icon-192.png','board.webp','saira-500.woff2','saira-600.woff2','saira-700.woff2','saira-800.woff2',...['boo','wah','laugh','chicken','laugh2','sheep','drama','crash','dhol3','dhol','dholbig','win','next'].map(n=>'sounds/'+n+'.mp3')];
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(C).then(c=>c.addAll(F.map(u=>new Request(u,{cache:'reload'})))))});
self.addEventListener('activate',e=>e.waitUntil((async()=>{
  const old=(await caches.keys()).filter(n=>n.startsWith('darts-')&&n!==C);
  await Promise.all(old.map(n=>caches.delete(n)));await self.clients.claim();
  if(old.length)for(const w of await self.clients.matchAll({type:'window'}))w.navigate(w.url).catch(()=>{});
})()));
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET'||!e.request.url.startsWith(self.registration.scope))return;
  const page=e.request.mode==='navigate';
  const saved=caches.open(C).then(c=>c.match(page?'./':e.request,{ignoreSearch:true}));
  const fresh=fetch(e.request,page?{cache:'no-cache'}:{}).then(async r=>{if(r.ok){const c=await caches.open(C);await c.put(page?'./':e.request,r.clone())}return r});
  e.waitUntil(fresh.catch(()=>{}));
  e.respondWith(saved.then(m=>!m?fresh:!page?m:Promise.race([fresh.catch(()=>m),new Promise(r=>setTimeout(()=>r(m),2000))])));
});
