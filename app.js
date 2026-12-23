// Puerta de la app de Artify. Aquí no hay datos del negocio: el panel y sus datos se descargan solo después de entrar.
const URL_BASE='https://yigklnhwpwwujkvfzict.supabase.co',PUBLICA='sb_publishable_yhcboPwWQeMrNEga0syfnQ_3gk9Tk2p',USUARIO='panel@artify-app.invalid';
const PUSH='BOn7rlBkHERx5MlK9CL4lVIWTnmZmrXmZ0dHOV8oI0Ue4Jz9iZBO-2p96FGqlfqIbZjFm-JxeUdK6KmNP865OMI';
const $p=i=>document.getElementById(i),instalada=matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
let ses=null,renovando=null;try{ses=JSON.parse(localStorage.sesion||'null')}catch{}
const guardarSes=j=>{ses={a:j.access_token,r:j.refresh_token,h:Date.now()+j.expires_in*1000};localStorage.sesion=JSON.stringify(ses)};
async function pedirSes(tipo,cuerpo){const r=await fetch(URL_BASE+'/auth/v1/token?grant_type='+tipo,{method:'POST',headers:{apikey:PUBLICA,'Content-Type':'application/json'},body:JSON.stringify(cuerpo)});if(!r.ok){const e=new Error('sesion');e.estado=r.status;throw e}guardarSes(await r.json())}
function salir(){const a=ses?.a;ses=null;localStorage.removeItem('sesion');if(a)fetch(URL_BASE+'/auth/v1/logout?scope=local',{method:'POST',headers:{apikey:PUBLICA,Authorization:'Bearer '+a}}).catch(()=>{}).finally(()=>location.reload());else location.reload()}
async function llave(){
  if(!ses)throw new Error('sesion');
  if(ses.h<Date.now()+60000)await(renovando??=pedirSes('refresh_token',{refresh_token:ses.r}).catch(e=>{if([400,401,403].includes(e.estado))salir();throw e}).finally(()=>renovando=null));
  return ses.a}
async function api(ruta,o={}){
  const r=await fetch(URL_BASE+ruta,{...o,headers:{apikey:PUBLICA,Authorization:'Bearer '+await llave(),...(o.body?{'Content-Type':'application/json'}:{}),...o.headers}});
  if(r.status===401){salir();throw new Error('Vuelve a entrar')}
  if(!r.ok)throw new Error('Error '+r.status);return r}
const json=r=>r.status===204||r.headers.get('content-length')==='0'?null:r.json();
const post=(ruta,b,h)=>api(ruta,{method:'POST',body:JSON.stringify(b),headers:h});

/* ---------- datos ---------- */
const todo={};let ultimo='',oyente=null,pidiendo=false;
async function traer(){
  if(pidiendo||!oyente)return;pidiendo=true;
  try{let cambio=!ultimo;for(let k=0;;k+=1000){
      const f=await(await api('/rest/v1/docs?select=col,id,data,borrado,actualizado&order=actualizado,col,id&limit=1000&offset='+k+(ultimo?'&actualizado=gt.'+encodeURIComponent(ultimo):''))).json();
      for(const d of f){cambio=true;const c=todo[d.col]??=new Map();d.borrado?c.delete(d.id):c.set(d.id,{...d.data,id:d.id})}
      if(f.length<1000){if(f.length)ultimo=f[f.length-1].actualizado;else ultimo||='1970-01-01';break}}
    if(cambio)oyente.ok(Object.fromEntries(Object.entries(todo).map(([c,m])=>[c,[...m.values()]])))
  }catch(e){oyente.mal(e)}finally{pidiendo=false}}
const parte=p=>{const i=p.indexOf('/');return[p.slice(0,i),p.slice(i+1)]};
const db={doc:p=>{const[col,id]=parte(p),poner=(data,borrado)=>post('/rest/v1/docs?on_conflict=col,id',{col,id,data,borrado},{Prefer:'resolution=merge-duplicates,return=minimal'}).then(traer);
  return{set:d=>poner(d,false),delete:()=>poner({},true),update:cambio=>post('/rest/v1/rpc/fusionar',{c:col,i:id,cambio}).then(traer)}}};
async function tienda(){
  const leer=async()=>(await(await api('/rest/v1/cache?clave=eq.tienda&select=data,cuando')).json())[0];
  let c=await leer();if(!c||Date.now()-Date.parse(c.cuando)>9e5){const r=await post('/functions/v1/tienda',{}).then(json);if(!r?.falta)c=await leer()}return c}
const firmas=new Map();
async function archivo(n){const f=firmas.get(n);if(f&&f.h>Date.now())return f.u;
  const u=URL_BASE+'/storage/v1'+(await(await post('/storage/v1/object/sign/privado/videos/'+encodeURIComponent(n),{expiresIn:21600})).json()).signedURL;firmas.set(n,{u,h:Date.now()+18e6});return u}

/* ---------- avisos ---------- */
const bytes=s=>Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')+'='.repeat((4-s.length%4)%4)),c=>c.charCodeAt(0));
const apuntar=s=>{const j=s.toJSON();return post('/rest/v1/dispositivos?on_conflict=endpoint',{endpoint:j.endpoint,p256dh:j.keys.p256dh,auth:j.keys.auth},{Prefer:'resolution=merge-duplicates,return=minimal'})};
async function activar(){
  if(await Notification.requestPermission()!=='granted')throw new Error('Los avisos están bloqueados. Actívalos en Ajustes, Notificaciones, Artify.');
  const r=await navigator.serviceWorker.ready;await apuntar(await r.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:bytes(PUSH)}));nube.avisos='activos'}
const nube=window.nube={db,tienda,archivo,activar,salir,instalada,avisos:'no',escuchar(col,ok,mal){oyente={ok,mal};traer();setInterval(()=>document.hidden||traer(),15000);document.addEventListener('visibilitychange',()=>document.hidden||traer())}};

/* ---------- entrar ---------- */
async function abrir(){
  const f=n=>api('/storage/v1/object/authenticated/privado/panel/'+n,{cache:'no-cache'}).then(r=>r.text());
  const reg='serviceWorker'in navigator?await navigator.serviceWorker.register('sw.js').catch(()=>null):null;
  const[css,html,js]=await Promise.all([f('panel.css'),f('panel.html'),f('panel.js')]);
  if(instalada&&reg&&'PushManager'in window){const s=await reg.pushManager.getSubscription().catch(()=>null);if(s&&Notification.permission==='granted'){nube.avisos='activos';apuntar(s).catch(()=>{})}else nube.avisos='faltan'}
  $p('estilo').textContent=css;document.body.className='';document.body.innerHTML=html;
  const s=document.createElement('script');s.src=URL.createObjectURL(new Blob([js],{type:'text/javascript'}));document.body.append(s)}
function puerta(m=''){$p('msg').textContent=m;$p('entrar').hidden=false;$p('espera').hidden=true;$p('instalar').hidden=instalada}
$p('entrar').onsubmit=async e=>{e.preventDefault();const b=$p('b');b.disabled=true;$p('msg').textContent='';
  try{await pedirSes('password',{email:USUARIO,password:$p('clave').value})}
  catch(x){b.disabled=false;$p('msg').textContent=x.estado===429?'Demasiados intentos. Espera unos minutos.':x.estado?'Esa no es la contraseña.':'No hay conexión. Prueba otra vez.';return}
  $p('clave').value='';try{await abrir()}catch(x){b.disabled=false;puerta('No se ha podido abrir. Prueba otra vez.')}};
if(ses)abrir().catch(()=>{if(!ses)return;puerta('No hay conexión. Cierra Artify y vuelve a abrirla.');$p('entrar').hidden=true;$p('sin').hidden=false;$p('sin').onclick=()=>location.reload()});else puerta();
