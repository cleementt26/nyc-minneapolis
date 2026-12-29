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
// Each edition has its own artwork. The print edition also includes the guards.
function finalReader(){
 const byId=id=>document.getElementById(id);
 const dlg=byId('viewer'),bar=dlg?.querySelector('.bar');
 const tabs=byId('versions'),read=byId('readMode'),print=byId('printMode');
 const entry=document.querySelector('.actions [data-read]'),controls=byId('pageControl');
 const originalLink=document.querySelector('.actions .toPics'),cover=document.querySelector('.stack .featured');
 const head=document.querySelector('header .wide');
 if(!dlg||!bar||!tabs||!read||!print||!entry||!controls||!cover||!originalLink||!head)return;
 // The original edition switch still calls focus() on this legacy node.
 // Leave an inert placeholder after the encrypted reader has initialised.
 for(const id of ['startReview','reviewToggle','sideBySide','reviewSummary','blowup']){
  const old=byId(id);
  if(!old)continue;
  const empty=document.createElement('span');
  empty.id=id;empty.hidden=true;empty.inert=true;old.replaceWith(empty);
 }
 read.textContent='Cadrage d’origine';
 read.title='Cadrage d’origine, sans les marges d’impression';
 print.textContent='CoolLibri';
 print.title='Aperçu du livre imprimé avec marges de reliure';
 tabs.setAttribute('aria-label','Cadrage des pages');
 read.before(print);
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
 head.append(share,notice);
 const home=document.createElement('button');
 home.id='backHome';home.type='button';
 home.innerHTML='<span><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M20 12H4m7-7-7 7 7 7"/></svg></span><span>Accueil</span>';
 home.setAttribute('aria-label','Revenir à l’accueil');
 home.onclick=()=>dlg.close();
 controls.append(home);

 const openReader=entry.onclick;
 const open=mode=>{
  if(!dlg.open)openReader.call(entry);
  if(!dlg.open)return;
  if(mode.getAttribute('aria-pressed')!=='true')mode.click();
  const soft=dlg.querySelector('[data-coat="soft"]');
  if(soft?.getAttribute('aria-pressed')==='false')soft.click();
  dlg.focus({preventScroll:true});
 };
 entry.onclick=()=>open(print);
 entry.title=print.title;
 originalLink.removeAttribute('data-to');
 originalLink.innerHTML='Cadrage d’origine <svg aria-hidden="true" viewBox="0 0 22 22"><path d="M4 18 18 4 M4 4h14v14"/></svg>';
 originalLink.title=read.title;
 originalLink.onclick=()=>open(read);
 const caption=document.createElement('p');
 caption.id='editionHint';
 caption.textContent='Le livre s’ouvre en version CoolLibri, avec des marges prévues pour la reliure.';
 originalLink.parentElement.after(caption);
 const book=new Image();
 book.alt='Couverture du livre';
 window.albumPhoto(book,'c1',true);
 cover.replaceChildren(book);cover.removeAttribute('data-show');
 cover.setAttribute('aria-label','Feuilleter le livre en version CoolLibri');
 cover.onclick=()=>open(print);
 const sticker=document.querySelector('.stack .goodie');
 if(sticker){
  sticker.removeAttribute('data-show');sticker.onclick=null;
  sticker.disabled=true;sticker.setAttribute('aria-hidden','true');
 }
 document.body.classList.add('finalBook');
}

const readerStyles=`
.startingBook>header,.startingBook>main:not(#gate),.startingBook>footer,
#startReview,#reviewToggle,#sideBySide,#reviewSummary,#blowup,
.finalBook>footer,.finalBook header .wide>:not(.brand):not(#finalShare):not(#shareNotice),
.finalBook #home>:not(.intro),.finalBook #film,.finalBook #stickers,.finalBook #browse,
.finalBook #viewer #close,.finalBook #viewer #see,.finalBook #viewer #coatings{display:none!important}
.finalBook header .wide{height:68px;padding-block:0;flex-wrap:nowrap}
.finalBook header .brand{cursor:default}
.finalBook #finalShare{display:inline-flex;align-items:center;gap:8px;font-size:.95rem;font-weight:700;min-height:44px}
.finalBook #finalShare:hover,.finalBook .toPics:hover{color:var(--blue)}
.finalBook #home .intro{padding-bottom:0}
.finalBook #home .hero{min-height:calc(100vh - 69px);min-height:calc(100svh - 69px);padding-block:clamp(50px,5.5vw,110px)}
.finalBook #home .cityInk{bottom:0;height:85%;opacity:.9}
.finalBook #home .stack{aspect-ratio:1;width:min(78%,60vh,568px);margin:0 auto}
.finalBook .stack .featured{border:0;border-radius:4px 8px 8px 4px;box-shadow:-1px 3px #a49c93,-2px 6px #f4ede2,-3px 9px #c7b9aa,-4px 12px #253148,-5px 25px 32px #1e17214a;overflow:hidden}
.finalBook .stack .featured:before{inset:0 auto 0 0;z-index:1;transform:none;width:9%;height:100%;clip-path:none;background:linear-gradient(90deg,#0f102544,transparent 11%,#fff5 31%,#1a14334f 53%,#fff4 68%,transparent)}
.finalBook .stack .featured img{aspect-ratio:1;object-fit:contain}
.finalBook .stack .under{width:93%;left:-7%;top:3%;transform:rotate(-12deg)}
.finalBook .stack .postmark{top:-10%;right:-13%;width:22%}
.finalBook .stack .goodie:disabled{opacity:1;cursor:default;pointer-events:none;right:-14%;bottom:-10%;width:26%}
.finalBook .hero .actions{gap:clamp(12px,1.9vw,28px);flex-wrap:wrap}
.finalBook #editionHint{font-size:.91rem;line-height:1.45;color:#455065;max-width:39ch;margin-top:18px}
@media(max-width:740px){
 .finalBook header .wide{height:55px}
 .finalBook #home .hero{min-height:calc(100svh - 56px);padding-block:24px max(24px,env(safe-area-inset-bottom));justify-content:center}
 .finalBook #home .stack{width:min(68vw,36svh,360px);margin:4vw auto}
 .finalBook #home h1{font-size:min(21vw,10svh)}
 .finalBook #home .hand{font-size:min(7vw,3.8svh)}
 .finalBook #home .cityInk{height:49%;bottom:18%;opacity:.65}
 .finalBook .hero .actions{margin-top:5vw;justify-content:center;row-gap:5px}
 .finalBook #editionHint{order:5;text-align:center;align-self:center;font-size:.83rem;margin-top:12px}
 .finalBook .hero .cta{font-size:.88rem;min-height:44px;padding-inline:12px;gap:7px}
 .finalBook .hero .toPics{font-size:.86rem}
}
.finalBook #viewer.read .bar{grid-template-columns: minmax(max-content,1fr) minmax(0,40%) minmax(max-content,1fr);gap:10px}
.finalBook #versions{justify-self:start;padding:0;gap:0}
.finalBook #viewer.read .bar #versions button{border-radius:24px;width:auto;min-width:0;height:36px;min-height:36px;font-size:14px;padding:0 15px;line-height:1.2;color:var(--ink)}
.finalBook #viewer.read .bar #versions button[aria-pressed=true]{color:#fffaf0;background:var(--ink)}
.finalBook #viewer.read .bar #versions button[aria-pressed=false]:hover{background:#ffffff80}
.finalBook #pageControl #backHome{justify-self:end;margin:0 -10px 0 0}
#shareNotice{position:fixed;z-index:15;top:66px;right:5vw;max-width:80%;background:#172039;color:white;border-radius:20px;padding:9px 16px;font:600 14px/1.35 DM,sans-serif;pointer-events:none}
#shareNotice:empty{display:none}
@media(max-width:850px),(max-height:520px){
 .finalBook #viewer.read .bar #versions button{font-size:13px;padding:0 11px;height:32px;min-height:32px}
 .finalBook #viewer.read .bar{gap:5px;grid-template-columns:max-content minmax(0,1fr) max-content}
}
@media(max-width:700px) and (orientation:portrait),(max-width:550px){
 .finalBook #viewer.read .bar{grid-template-columns:1fr auto;row-gap:0}
 .finalBook #pageControl #backHome{margin:0}
}
@media(max-width:460px){
 .finalBook #viewer.read .bar{grid-template-columns:minmax(0,1fr) auto;column-gap:4px;row-gap:2px}
 .finalBook #viewer.read .bar #versions{grid-column:1/-1;justify-self:center}
 .finalBook #viewer.read .bar #versions button{font-size:13px;padding:0 15px;height:36px}
 .finalBook #viewer.read #chapters{grid-column:1;grid-row:2;min-width:0;justify-content:flex-start;margin:0}
 .finalBook #viewer.read .bar .kit{grid-column:2;grid-row:2}
 .finalBook #viewer.read .bar .kit button:not(#close){width:37px;min-width:37px;height:40px;min-height:40px}
 .finalBook #viewer.read #chapterTitle{font-size:.875rem}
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
  id=String(id);
  // Only the two editions, home and desk decorations are needed.
  if(!/^(?:[bc]\d+|blank|1455|780|s1708-blanc|1515|860|s495|s1181)$/.test(id))return;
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
