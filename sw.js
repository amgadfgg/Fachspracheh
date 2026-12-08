const PREFIX='fsp-studio-'+self.registration.scope+'-';
const CACHE=PREFIX+'6fe42472e094';
const scope=new URL(self.registration.scope);
const absolute=p=>new URL(p,scope).href;
const INDEX=absolute('index.html');
const REQUIRED=['index.html','studio-core-v4-1.js','pdf-archive-v4-1.js'].map(absolute);
const OPTIONAL=['manifest.webmanifest','icon-192.png','icon-512.png','icon-maskable.png','apple-touch-icon.png'].map(absolute);
self.addEventListener('install',event=>{
  event.waitUntil((async()=>{
    const cache=await caches.open(CACHE);
    // Atomic required files: only activate a complete offline release.
    await cache.addAll(REQUIRED.map(url=>new Request(url,{cache:'reload'})));
    await Promise.allSettled(OPTIONAL.map(url=>cache.add(new Request(url,{cache:'reload'}))));
    await self.skipWaiting();
  })());
});
self.addEventListener('activate',event=>{
  event.waitUntil((async()=>{
    const keys=await caches.keys();
    await Promise.all(keys.filter(key=>key.startsWith(PREFIX)&&key!==CACHE).map(key=>caches.delete(key)));
    await self.clients.claim();
  })());
});
self.addEventListener('fetch',event=>{
  const req=event.request;
  if(req.method!=='GET'||!req.url.startsWith(self.registration.scope))return;
  const url=new URL(req.url);
  if(req.mode==='navigate'&&(url.pathname===scope.pathname||url.pathname===new URL(INDEX).pathname)){
    event.respondWith((async()=>{
      const cache=await caches.open(CACHE);
      const saved=await cache.match(INDEX);
      // Start immediately from the coherent release already cached. Browser SW update checks retrieve new releases separately.
      if(saved)return saved;
      try {const res=await fetch(req);if(res.ok)return res;} catch(_){}
      return new Response('<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>FSP Studio</title><body style="font:18px system-ui;padding:24px"><h1>FSP Studio</h1><p>لم يكتمل تحميل التطبيق. اتصل بالإنترنت ثم حاول مرة أخرى.</p><button onclick="location.reload()">إعادة المحاولة</button></body></html>',{status:503,headers:{'Content-Type':'text/html; charset=utf-8'}});
    })());
    return;
  }
  if(REQUIRED.includes(url.href)||OPTIONAL.includes(url.href)){
    event.respondWith((async()=>{
      const cache=await caches.open(CACHE);
      return (await cache.match(req))||fetch(req);
    })());
  }
});
