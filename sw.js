const CACHE='gold-watch-shell-7.1';
const SHELL=['./','./index.html','./style.css','./app.js','./prediction.js','./buying.mjs','./intelligence.mjs','./layout.mjs','./icon.svg','./icon-192.png','./icon-512.png','./manifest.webmanifest'];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(SHELL))));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('gold-watch-shell-')&&k!==CACHE).map(k=>caches.delete(k))))));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==self.location.origin||!SHELL.some(p=>new URL(p,self.registration.scope).pathname===u.pathname))return;e.respondWith(fetch(e.request).catch(async()=>{const c=await caches.open(CACHE);return await c.match(e.request,{ignoreSearch:true})||Response.error()}));});
