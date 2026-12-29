(async function(){
'use strict';
const gate=document.getElementById('gate'), title=document.getElementById('gateTitle'), note=document.getElementById('gateText'),again=document.getElementById('again');
const fragment=location.hash.match(/^#k=([A-Za-z0-9_-]{43})$/);
window.addEventListener('hashchange',()=>location.reload());
if(!fragment)return;
const show=(a,b)=>{gate.className='';title.textContent=a;note.textContent=b};
again.onclick=()=>location.reload();
gate.className='loading';title.textContent='Ouverture du livre';note.textContent='Les photos se déchiffrent sur ton appareil.';
if(!window.crypto?.subtle){show('Navigateur incompatible','Ouvre le lien HTTPS complet dans un navigateur récent.');return}
try{
 const raw=Uint8Array.from(atob(fragment[1].replace(/-/g,'+').replace(/_/g,'/')+'='),c=>c.charCodeAt(0));
 const key=await crypto.subtle.importKey('raw',raw,'AES-GCM',false,['decrypt']);
 const read=async file=>{
  if(!/^(?:album|p\d{2})\.bin$/.test(file))throw Error();
  const response=await fetch('./'+file,{credentials:'omit',referrerPolicy:'no-referrer',redirect:'error'});
  if(!response.ok)throw Error('fetch');
  const bytes=new Uint8Array(await response.arrayBuffer());
  return new Uint8Array(await crypto.subtle.decrypt({name:'AES-GCM',iv:bytes.subarray(0,12),additionalData:new TextEncoder().encode(file),tagLength:128},key,bytes.subarray(12)));
 };
 const meta=JSON.parse(new TextDecoder().decode(await read('album.bin')));
 const refs=new Map(),pending=new Map(),entries={};
 for(const [id,[file,start,size]] of Object.entries(meta.map))(entries[file]??=[]).push([id,start,size]);
 async function unpack(file){
  let bytes;
  for(let i=0;i<3;i++){
   try{bytes=await read(file);break}catch(e){if(i===2)throw e;await new Promise(r=>setTimeout(r,600*(i+1)))}
  }
  for(const [id,start,len] of entries[file]){
   const blob=new Blob([bytes.subarray(start,start+len)],{type:'image/webp'});
   refs.set(id,URL.createObjectURL(blob));
  }
 }
 const load=id=>{
  const file=meta.map[id][0];
  if(!pending.has(file))pending.set(file,unpack(file).catch(e=>{pending.delete(file);throw e}));
  return pending.get(file);
 };
 await load('316');
 const assign=(el,id)=>{
   id=String(id);el.dataset.ref=id;
   const set=()=>{if(el.dataset.ref===id)el.src=refs.get(id)};
   if(refs.has(id))return set();
   el.removeAttribute('src');
   load(id).then(set).catch(()=>{
    if(el.dataset.ref!==id)return;
    const toast=document.getElementById('signal');
    const parent=document.querySelector('dialog[open]')||document.body;
    parent.append(toast);toast.hidden=false;
    el.dispatchEvent(new Event('error'));
   });
 };
 const lazy='IntersectionObserver' in window?new IntersectionObserver(list=>{for(const x of list)if(x.isIntersecting){
  lazy.unobserve(x.target);assign(x.target,x.target.dataset.ref)
 }},{rootMargin:'440px'}):null;
 window.albumPhoto=(el,id,now=true)=>{
  if(now||!lazy||refs.has(String(id))){assign(el,id);return}
  el.dataset.ref=String(id);lazy.observe(el)
 };
 const css=document.createElement('style');css.textContent=meta.css;document.head.append(css);
 const app=document.createElement('template');app.innerHTML=meta.html;
 const script=document.createElement('script'), src=URL.createObjectURL(new Blob([meta.js],{type:'text/javascript'}));
 script.src=src;script.onload=()=>URL.revokeObjectURL(src);
 script.onerror=()=>{document.body.replaceChildren(gate);show('Ouverture interrompue','Rouvre le lien avec Safari, Chrome ou Firefox.');again.hidden=false};
 const style=document.getElementById('opening');style.remove();
 document.title='New York & Minneapolis · Juillet 2023';
 document.body.replaceChildren(app.content);
 document.getElementById('signal').onclick=()=>location.reload();
 document.body.append(script);
}catch(e){
 if(e.name==='OperationError'||e.name==='InvalidCharacterError')show('Lien incorrect','Vérifie que tu as copié le lien entier, sans espace ni ponctuation à la fin.');
 else {show('Ouverture interrompue','Vérifie ta connexion puis réessaie.');again.hidden=false}
}
})();
