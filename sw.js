// Bump this release whenever publishing changed game files. A new worker
// waits for the old tabs to close, so a session never mixes two releases.
const scope=self.registration.scope;
const prefix=`frostpost:${scope}:`;
const shell=prefix+'6F-2';
const request=path=>new Request(new URL(path,scope),{cache:'reload'});
self.addEventListener('install',event=>event.waitUntil((async()=>{
  const page=await fetch(request('./'));
  if(!page.ok)throw new Error(`Game unavailable: ${page.status}`);
  const html=await page.clone().text();
  const assets=new Set(['offline-worker.js','frostpost-192.png','frostpost-512.png']);
  for(const match of html.matchAll(/<(?:script|link)\b[^>]*?\b(?:src|href)="([\w.-]+)"/g))assets.add(match[1]);
  if(!assets.has('game.js')||!assets.has('install.js'))throw new Error('Incomplete Frostpost release');
  const cache=await caches.open(shell);
  await cache.addAll(Array.from(assets,request));
  await cache.put(scope,page);
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  for(const name of await caches.keys())if(name.startsWith(prefix)&&name!==shell)await caches.delete(name);
  await self.clients.claim();
})()));
self.addEventListener('fetch',event=>{
  const req=event.request;
  if(req.method!=='GET'||!req.url.startsWith(scope))return;
  const path=new URL(req.url).pathname.slice(new URL(scope).pathname.length);
  if(path.includes('/'))return;
  const key=path==='index.html'||path===''?scope:scope+path;
  event.respondWith(caches.open(shell).then(async cache=>(await cache.match(key))??fetch(req)));
});
