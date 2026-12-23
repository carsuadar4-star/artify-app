// Recibe los avisos de Artify, los enseña y guarda los últimos 50 en el móvil.
const abrir=()=>new Promise((ok,mal)=>{const r=indexedDB.open('artify',1);r.onupgradeneeded=()=>r.result.createObjectStore('avisos',{autoIncrement:true});r.onsuccess=()=>ok(r.result);r.onerror=()=>mal(r.error)});
async function guardar(a){const db=await abrir();await new Promise((ok,mal)=>{const t=db.transaction('avisos','readwrite'),s=t.objectStore('avisos');s.add(a);const k=s.getAllKeys();k.onsuccess=()=>k.result.slice(0,-50).forEach(x=>s.delete(x));t.oncomplete=ok;t.onerror=()=>mal(t.error)});db.close()}
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('push',e=>{let d={};try{d=e.data.json()}catch{d={texto:e.data?e.data.text():''}}
  const a={titulo:d.titulo||'Artify',texto:d.texto||'',cuando:Date.now()};
  e.waitUntil(Promise.all([self.registration.showNotification(a.titulo,{body:a.texto,icon:'icono-180.png'}),guardar(a).catch(()=>{}),
    self.clients.matchAll({type:'window'}).then(c=>c.forEach(x=>x.postMessage('nuevo')))]))});
self.addEventListener('notificationclick',e=>{e.notification.close();e.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(c=>c[0]?c[0].focus():self.clients.openWindow('./')))});
