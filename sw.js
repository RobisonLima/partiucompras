/* Incrementar a versão em cada publicação que alterar os arquivos. */
const CACHE='partiu-compras-v2.0.2';
const BASE=new URL('./',self.location.href);
const SHELL=['./','index.html','style.css','app.js','config.js','manifest.webmanifest','pwa.js','familia-mercado.webp','icon-192.png','icon-512.png','icon-maskable-512.png','apple-touch-icon.png'];
const sdk='https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.49.4/dist/umd/supabase.js';
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const cache=await caches.open(CACHE);await cache.addAll(SHELL.map(p=>new URL(p,BASE).href));
 // Cache apenas o SDK público, nunca respostas da API do Supabase.
 try{await cache.add(sdk);}catch{}
 await self.skipWaiting();
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 for(const key of await caches.keys())if(key.startsWith('partiu-compras-')&&key!==CACHE)await caches.delete(key);
 await self.clients.claim();
})()));
self.addEventListener('fetch',event=>{
 const req=event.request;if(req.method!=='GET')return;
 const u=new URL(req.url);const local=u.origin===BASE.origin&&u.pathname.startsWith(BASE.pathname);
 if(!local&&u.href!==sdk)return;
 const rel=local?u.pathname.slice(BASE.pathname.length):'';
 if(req.mode!=='navigate'&&local&&!SHELL.includes(rel))return;
 event.respondWith((async()=>{
  const cache=await caches.open(CACHE);
  try{
   const response=await fetch(req);
   if(response.ok){if(req.mode==='navigate'&&local){await cache.put(new URL('index.html',BASE).href,response.clone());}else if(response.type!=='opaque'){await cache.put(req,response.clone());}}
   return response;
  }catch{
   const fallback=req.mode==='navigate'&&local?await cache.match(new URL('index.html',BASE).href):await cache.match(req,{ignoreSearch:true});
   return fallback||new Response('Sem conexão. Conecte-se à internet para sincronizar suas compras.',{status:503,headers:{'Content-Type':'text/plain; charset=utf-8'}});
  }
 })());
});
