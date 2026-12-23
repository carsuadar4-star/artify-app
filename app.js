const $=i=>document.getElementById(i),CLAVE='BOn7rlBkHERx5MlK9CL4lVIWTnmZmrXmZ0dHOV8oI0Ue4Jz9iZBO-2p96FGqlfqIbZjFm-JxeUdK6KmNP865OMI';
const instalada=matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
const bytes=s=>Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')+'='.repeat((4-s.length%4)%4)),c=>c.charCodeAt(0));
function enseñar(sub){const c=JSON.stringify(sub);$('t').value=c;$('activar').hidden=true;$('codigo').hidden=localStorage.pegado===sub.endpoint;
  $('listo').onclick=()=>{localStorage.pegado=sub.endpoint;$('codigo').hidden=true}}
async function pintar(){let a=[];try{a=await new Promise((ok,mal)=>{const r=indexedDB.open('artify',1);r.onupgradeneeded=()=>r.result.createObjectStore('avisos',{autoIncrement:true});r.onerror=()=>mal();r.onsuccess=()=>{const q=r.result.transaction('avisos').objectStore('avisos').getAll();q.onsuccess=()=>{r.result.close();ok(q.result)}}})}catch{}
  const l=$('lista');l.replaceChildren();if(!a.length){l.textContent='Todavía no hay ninguno.';return}
  a.reverse().forEach(x=>{const d=document.createElement('div'),s=document.createElement('small');d.textContent=x.texto?x.titulo+' · '+x.texto:x.titulo;s.textContent=new Date(x.cuando).toLocaleString('es-ES',{weekday:'short',day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'});d.append(s);l.append(d)})}
$('copiar').onclick=async()=>{try{await navigator.clipboard.writeText($('t').value);$('copiar').textContent='Copiado';location.href=$('panel').href}catch{$('t').select()}};
$('on').onclick=async()=>{try{if(await Notification.requestPermission()!=='granted'){$('msg').textContent='Los avisos están bloqueados. Actívalos en Ajustes, Notificaciones, Artify.';return}
  const r=await navigator.serviceWorker.ready;enseñar((await r.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:bytes(CLAVE)})).toJSON())}catch(e){$('msg').textContent='No se han podido activar: '+e.message}};
(async()=>{pintar();document.addEventListener('visibilitychange',()=>document.hidden||pintar());$('instalar').hidden=instalada;
  if(!('serviceWorker'in navigator))return;const r=await navigator.serviceWorker.register('sw.js');navigator.serviceWorker.addEventListener('message',pintar);
  if(!instalada||!('PushManager'in window))return;const s=await r.pushManager.getSubscription();s?enseñar(s.toJSON()):$('activar').hidden=false})();
