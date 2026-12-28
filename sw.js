const CACHE='ic-a3ec73ab9e0db163', files=["./agents.js","./app.webmanifest","./art/beacon.webp","./art/cafe.webp","./art/crane.webp","./art/lab.webp","./art/lantern.webp","./art/portrait.webp","./art/reef.webp","./art/stars.webp","./art/whale.webp","./atlas.js","./connection.js","./core.js","./icons.js","./index.html","./input.js","./lens.wasm","./mark.svg","./navigation.js","./paint.js","./studio.css","./studio.js","./ui.js"]
self.oninstall=e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll([...files,'./'])).then(()=>self.skipWaiting()))
self.onactivate=e=>e.waitUntil(caches.keys().then(names=>Promise.all(names.filter(n=>n.startsWith('ic-')&&n!==CACHE).map(n=>caches.delete(n)))).then(()=>self.clients.claim()))
self.onfetch=e=>{
 if(e.request.method==='GET'&&!e.request.url.includes('/api/')) e.respondWith(caches.open(CACHE).then(c=>c.match(e.request)).then(hit=>hit||fetch(e.request)))
}