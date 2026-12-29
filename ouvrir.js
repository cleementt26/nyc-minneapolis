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
// Both views use the final artwork. The reading view skips the print-only leaves.
function finalAsset(id){
 const match=/^b([1-9]|[1-5]\d|6[0-4])$/.exec(id);
 if(!match)return String(id);
 const n=Number(match[1]);
 return 'c'+(n===1?1:n===64?68:n+2);
}

function finalReader(){
 const byId=id=>document.getElementById(id);
 const dlg=byId('viewer'),bar=dlg?.querySelector('.bar');
 const tabs=byId('versions'),read=byId('readMode'),print=byId('printMode');
 const entry=document.querySelector('[data-read]'),controls=byId('pageControl');
 if(!dlg||!bar||!tabs||!read||!print||!entry||!controls)return;
 // The original edition switch still calls focus() on this legacy node.
 // Leave an inert placeholder after the encrypted reader has initialised.
 for(const id of ['startReview','reviewToggle','sideBySide','reviewSummary','blowup']){
  const old=byId(id);
  if(!old)continue;
  const empty=document.createElement('span');
  empty.id=id;empty.hidden=true;empty.inert=true;old.replaceWith(empty);
 }
 read.textContent='Lecture';
 read.title='V11 · Lecture sans les pages techniques';
 print.textContent='CoolLibri';
 print.title='V11 · Aperçu après coupe, avec les pages techniques';
 tabs.setAttribute('aria-label','Aperçu de la V11');
 print.before(read);
 bar.prepend(tabs);
 const share=document.createElement('button');
 share.id='finalShare';share.type='button';
 share.setAttribute('aria-label','Partager le lien privé du livre');
 share.title='Partager le lien privé du livre';
 share.innerHTML='<span><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 15V2m-5 5 5-5 5 5M6 10H4v11h16V10h-2"/></svg></span><span>Partager</span>';
 const notice=document.createElement('span');
 notice.id='shareNotice';notice.setAttribute('role','status');
 let timer;
 share.onclick=async()=>{
  if(navigator.share){
   try{await navigator.share({title:document.title,url:location.href});return}
   catch(e){if(e.name==='AbortError')return}
  }
  try{
   await navigator.clipboard.writeText(location.href);
   notice.textContent='Lien privé copié';
  }catch{notice.textContent='Copie le lien complet dans la barre d’adresse.'}
  clearTimeout(timer);timer=setTimeout(()=>{notice.textContent=''},3500);
 };
 controls.append(share);
 dlg.append(notice);
 // Keep the existing zoom and page-index shortcuts. Escape never exposes the gallery.
 dlg.addEventListener('cancel',e=>e.preventDefault());
 document.body.classList.add('finalBook');
 if(!dlg.open)entry.click();
 if(!dlg.open||!dlg.classList.contains('read')){
  document.body.classList.remove('finalBook');
  return;
 }
 if(read.getAttribute('aria-pressed')!=='true')read.click();
 const soft=dlg.querySelector('[data-coat="soft"]');
 if(soft?.getAttribute('aria-pressed')==='false')soft.click();
 dlg.focus({preventScroll:true});
}

const readerStyles=`
.startingBook>header,.startingBook>main:not(#gate),.startingBook>footer,
#startReview,#reviewToggle,#sideBySide,#reviewSummary,#blowup,
.finalBook>header,.finalBook>main,.finalBook>footer,
.finalBook #viewer #close,.finalBook #viewer #see,.finalBook #viewer #coatings{display:none!important}
.finalBook #viewer.read .bar{grid-template-columns: minmax(max-content,1fr) minmax(0,40%) minmax(max-content,1fr);gap:10px}
.finalBook #versions{justify-self:start;padding:0;gap:0}
.finalBook #viewer.read .bar #versions button{border-radius:24px;width:auto;min-width:0;height:36px;min-height:36px;font-size:14px;padding:0 15px;line-height:1.2;color:var(--ink)}
.finalBook #viewer.read .bar #versions button[aria-pressed=true]{color:#fffaf0;background:var(--ink)}
.finalBook #viewer.read .bar #versions button[aria-pressed=false]:hover{background:#ffffff80}
.finalBook #pageControl #finalShare{justify-self:end;margin:0 -10px 0 0}
#shareNotice{position:absolute;z-index:15;bottom:calc(68px + env(safe-area-inset-bottom));right:var(--edge);max-width:80%;background:#172039;color:white;border-radius:20px;padding:9px 16px;font:600 14px/1.35 DM,sans-serif;pointer-events:none}
#shareNotice:empty{display:none}
@media(max-width:850px),(max-height:520px){
 .finalBook #viewer.read .bar #versions button{font-size:13px;padding:0 11px;height:32px;min-height:32px}
 .finalBook #viewer.read .bar{gap:5px;grid-template-columns:max-content minmax(0,1fr) max-content}
}
@media(max-width:700px) and (orientation:portrait),(max-width:550px){
 .finalBook #viewer.read .bar{grid-template-columns:1fr auto;row-gap:0}
 .finalBook #pageControl #finalShare{margin:0}
}
@media(max-width:395px){
 .finalBook #viewer.read .bar #versions button{font-size:12px;padding:0 8px}
 .finalBook #viewer.read .bar .kit button:not(#close){width:35px;min-width:35px}
}
@media(max-width:336px){
 .finalBook #viewer.read .bar #versions button{padding:0 6px;font-size:11px}
 .finalBook #viewer.read .bar .kit button:not(#close){width:32px;min-width:32px}
}
`;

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
 await load('c1');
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
  id=finalAsset(id);
  // Only the artwork, guards and the four desk decorations are needed.
  if(!/^(?:c\d+|blank|1515|860|s495|s1181)$/.test(id))return;
  if(now||!lazy||refs.has(String(id))){assign(el,id);return}
  el.dataset.ref=String(id);lazy.observe(el)
 };
 const css=document.createElement('style');css.textContent=meta.css+readerStyles;document.head.append(css);
 const app=document.createElement('template');app.innerHTML=meta.html;
 // An image awaiting its encrypted chunk has no src yet. In that case
 // browsers report complete=true even before the first load event.
 const reader=meta.js.replace(/if\s*\(\s*im\.complete\s*\)\s*done\(\)/g,
   'if(im.complete && im.naturalWidth>0)done()');
 const script=document.createElement('script'), src=URL.createObjectURL(new Blob([reader],{type:'text/javascript'}));
 script.src=src;script.onload=()=>{URL.revokeObjectURL(src);document.body.classList.remove('startingBook');finalReader()};
 script.onerror=()=>{document.body.replaceChildren(gate);show('Ouverture interrompue','Rouvre le lien avec Safari, Chrome ou Firefox.');again.hidden=false};
 const style=document.getElementById('opening');style.remove();
 document.title='New York & Minneapolis · Juillet 2023';
 document.body.classList.add('startingBook');
 document.body.replaceChildren(app.content);
 document.getElementById('signal').onclick=()=>location.reload();
 document.body.append(script);
}catch(e){
 if(e.name==='OperationError'||e.name==='InvalidCharacterError')show('Lien incorrect','Vérifie que tu as copié le lien entier, sans espace ni ponctuation à la fin.');
 else {show('Ouverture interrompue','Vérifie ta connexion puis réessaie.');again.hidden=false}
}
})();
