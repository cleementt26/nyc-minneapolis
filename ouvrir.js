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
function finalReader(assignCover){
 const byId=id=>document.getElementById(id);
 const dlg=byId('viewer'),bar=dlg?.querySelector('.bar');
 const tabs=byId('versions'),read=byId('readMode'),print=byId('printMode');
 const entry=document.querySelector('.actions [data-read]'),controls=byId('pageControl');
 const originalLink=document.querySelector('.actions .toPics'),cover=document.querySelector('.stack .featured');
 const head=document.querySelector('header .wide');
 if(!dlg||!bar||!tabs||!read||!print||!entry||!controls||!cover||!originalLink||!head)throw Error('reader');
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
 caption.textContent='La version CoolLibri inclut les marges de reliure du livre imprimé.';
 originalLink.parentElement.after(caption);
 const book=new Image();
 book.alt='Couverture du livre';
 assignCover(book,'c1');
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
// Runs in the encrypted reader's scope. Reuse its book transform, bounds,
// animation loop, loupe and navigation instead of scaling the whole dialog.
function installBookTouch(){
 const points=new Map();
 let origin=null;
 function measure(){
  const [a,b=a]=points.values(),rect=desk.getBoundingClientRect();
  return {
   x:(a.x+b.x-rect.width)/2-rect.left,
   y:(a.y+b.y-rect.height)/2-rect.top,
   distance:Math.max(8,Math.hypot(a.x-b.x,a.y-b.y))
  }
 }
 function rebase(){
  origin={...measure(),scale:zoom,px:pan.x,py:pan.y};
 }
 function consume(e){
  if(e.cancelable)e.preventDefault();
  e.stopImmediatePropagation();
 }
 function clearTouches(){
  // A normal one-finger page drag also calls resetZoom when it starts.
  if(!origin)return;
  origin=null;
  const ids=[...points.keys()];points.clear();
  for(const id of ids)if(desk.hasPointerCapture(id))desk.releasePointerCapture(id);
  desk.style.cursor='grab';
 }
 // Resolve fine text and faces from the original page images once a
 // pinch settles. Avoid allocating three oversized full-screen canvases.
 let detail=null;
 function forgetDetail(){
  if(!detail)return;
  detail.remove();detail.width=detail.height=1;detail=null
 }
 function sharpen(){
  if(detail||zoom<=1||!position||active||shown!==page||!reading||!dlg.open)return;
  const pages=folios(),images=pages.map(n=>getPic(n));
  if(!images.every(rec=>rec?.ready))return;
  const {P,Y}=position;
  const side=Math.min(1440,...images.map(rec=>rec.im.naturalWidth));
  if(!side||side<=P*box.d)return;
  const pad=Math.ceil(side*.015),toCSS=n=>n*P/side+'px';
  const layer=document.createElement('canvas');
  layer.width=side*pages.length+2*pad;layer.height=side+2*pad;
  const c=layer.getContext('2d');
  if(!c)return;
  layer.style.cssText='inset:auto;left:50%;transform:translateX(-50%);top:'+
   (Y/box.d-P*pad/side)+'px;width:'+toCSS(layer.width)+';height:'+toCSS(layer.height);
  c.imageSmoothingQuality='high';
  for(let i=0;i<pages.length;i++){
   const left=pages.length===2?i===0:pages[i]===lastFace();
   c.setTransform(side,0,0,side,pad+side*(i+Number(left)),pad);
   pageTexture(c,pages[i],left?-1:1)
  }
  glaze.before(layer);detail=layer
 }
 // A pinch can finish before the high-resolution page has loaded.
 const paint=renderBook;
 renderBook=function(){paint();if(!origin)sharpen()};
 const resetView=resetZoom;
 resetZoom=function(){clearTouches();forgetDetail();resetView()};
 function startTouch(e){
  if(e.pointerType!=='touch'||!reading||!position||!dlg.open)return;
  if(active&&(!active.held||active.run))return;
  points.set(e.pointerId,{x:e.clientX,y:e.clientY});
  if(points.size===1&&zoom===1)return;
  // A finger can already have lifted the edge of a page before the
  // second finger lands. Restore that page without committing a turn.
  if(active){cancel();ask()}
  drag=null;
  consume(e);
  desk.setPointerCapture(e.pointerId);
  rebase();
 }
 function moveTouch(e){
  if(!points.has(e.pointerId))return;
  points.set(e.pointerId,{x:e.clientX,y:e.clientY});
  if(!origin)return;
  consume(e);
  const mid=measure(),before=zoom;
  zoom=clamp(origin.scale*mid.distance/origin.distance,1,5);
  const ratio=zoom/origin.scale;
  // Keep the detail between the fingers under their moving midpoint.
  pan.x=mid.x-(origin.x-origin.px)*ratio;
  pan.y=mid.y-(origin.y-origin.py)*ratio;
  if(zoom===1){pan.x=0;pan.y=0}else constrain();
  if((before>1)!==(zoom>1))label('magnify',zoom>1?'Réduire':'Agrandir',zoom>1?'unzoom':'zoom');
  ask()
 }
 function endTouch(e){
  if(e.type==='lostpointercapture'&&e.target!==desk)return;
  if(!points.delete(e.pointerId)||!origin)return;
  consume(e);
  // Keep ownership until the last finger is up, including at 1×.
  if(points.size){rebase();return}
  origin=null;
  desk.style.cursor='grab';
  targetLight={x:-.22,y:-.18};
  if(zoom<1.025)resetZoom();
  else sharpen();
  ask()
 }
 function interrupt(){
  if(!points.size)return;
  clearTouches();points.clear();
  if(drag){drag=null;if(active?.held&&!active.run)cancel()}
  if(zoom===1)forgetDetail();else sharpen();
  ask()
 }
 desk.addEventListener('pointerdown',startTouch,true);
 desk.addEventListener('pointermove',moveTouch,true);
 for(const type of ['pointerup','pointercancel','lostpointercapture'])desk.addEventListener(type,endTouch,true);
 // Suppress native magnification only over the open book (including Safari).
 const prevent=e=>{if(reading&&dlg.open&&e.cancelable)e.preventDefault()};
 for(const type of ['gesturestart','gesturechange'])desk.addEventListener(type,prevent,{passive:false});
 desk.addEventListener('touchmove',e=>{if(e.touches.length>1)prevent(e)},{passive:false});
 dlg.addEventListener('close',interrupt);
 window.addEventListener('blur',interrupt);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)interrupt()});
}

const readerStyles=`
.finalBook #viewer.read #desk{touch-action:none;overscroll-behavior:contain}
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
.finalBook #versions{justify-self:start;padding:0;gap:0}
.finalBook #viewer.read .bar #versions button{border-radius:24px;width:auto;min-width:0;height:36px;min-height:36px;font-size:14px;padding:0 15px;line-height:1.2;color:var(--ink)}
.finalBook #viewer.read .bar #versions button[aria-pressed=true]{color:#fffaf0;background:var(--ink)}
.finalBook #viewer.read .bar #versions button[aria-pressed=false]:hover{background:#ffffff80}
.finalBook #pageControl #backHome{justify-self:end;margin:0 -10px 0 0}
#shareNotice{position:fixed;z-index:15;top:66px;right:5vw;max-width:80%;background:#172039;color:white;border-radius:20px;padding:9px 16px;font:600 14px/1.35 DM,sans-serif;pointer-events:none}
#shareNotice:empty{display:none}
/* One entry point for sharing. Keep the two editions and the original artwork. */
.finalBook .moreTools{display:none!important}
.finalBook{ -webkit-text-size-adjust:100%;text-size-adjust:100% }
.finalBook header{padding-top:env(safe-area-inset-top)}
.finalBook .brand,.finalBook #finalShare{white-space:nowrap;min-height:44px}
.finalBook .hero .actions button,.finalBook #pageControl button{white-space:nowrap}
.finalBook .hero .hand{margin-top:5px}
.finalBook .hero h1{width:max-content;max-width:100%}
.finalBook #editionHint{font-size:.94rem;max-width:37ch;text-wrap:pretty}
.finalBook .hero .actions{row-gap:12px}
.finalBook #viewer.read{height:100%;height:100dvh;overflow:hidden}
.finalBook #viewer.read .bar{grid-template-columns:max-content minmax(0,1fr) max-content;gap:12px}
.finalBook #viewer.read #chapters{min-width:0;gap:6px;min-height:44px}
.finalBook #viewer.read #chapterTitle{line-height:1.22;white-space:normal;text-align:center;text-wrap:balance;overflow-wrap:anywhere}
.finalBook #viewer.read .kit button:not(#close),.finalBook #indexClose{min-width:44px;min-height:44px}
.finalBook #pageControl button{min-height:44px}
.finalBook #idxPages button{min-width:0;overflow-wrap:anywhere}
.finalBook #idxPages button span{font-size:15px}
.finalBook #viewer.read .bar #versions button{height:40px;padding-inline:14px}
.finalBook #viewer.read #versions button[aria-pressed=false]{opacity:.85}
.finalBook #viewer.read .step{height:46px;width:46px}
.finalBook #viewer.read .step:not(:disabled){background-color:#fffaf0db}
.finalBook #viewer.read .step:disabled{opacity:.33}
.finalBook #viewer.read .bar .kit{gap:0}
.finalBook .bar #versions{min-width:0}
.finalBook #backHome span:first-child{display:inline-flex}
.finalBook #shareNotice{top:calc(64px + env(safe-area-inset-top))}
@media(orientation:portrait) and (max-width:1100px){
 .finalBook header .wide{height:clamp(54px,7svh,70px)}
 .finalBook #home .hero{display:flex;flex-direction:column;justify-content:center;align-items:center;min-height:calc(100svh - clamp(54px,7svh,70px) - 1px - env(safe-area-inset-top));padding:clamp(14px,2.4svh,36px) 0 max(18px,env(safe-area-inset-bottom))}
 .finalBook .heroCopy{display:contents}
 .finalBook .hero .kicker{margin:0;font-size:clamp(11px,1.52svh,15px)}
 .finalBook #home h1{font-size:min(21.3vw,10svh);margin:clamp(12px,1.9svh,22px) 0 0;line-height:.86;transform-origin:center}
 .finalBook #home .hand{align-self:center;font-size:min(7.5vw,3.8svh);margin:clamp(11px,1.8svh,24px) 0 0}
 .finalBook #home .cityInk{width:100%;height:49%;bottom:18%;opacity:.6;mask-image:linear-gradient(to bottom,transparent,#000 38%,#000 65%,transparent);-webkit-mask-image:linear-gradient(to bottom,transparent,#000 38%,#000 65%,transparent)}
 .finalBook #home .stack{width:min(68vw,36svh,460px);margin:clamp(34px,5.5svh,68px) auto clamp(35px,5.8svh,72px);flex:none}
 .finalBook .hero .actions{order:4;justify-content:center;align-items:center;gap:5px clamp(10px,3vw,26px);margin:0;width:100%}
 .finalBook .hero .cta{font-size:clamp(14px,3.73vw,18px);padding:11px clamp(12px,3.7vw,22px);min-height:48px;gap:7px}
 .finalBook .hero .toPics{font-size:clamp(14px,3.6vw,17px);gap:5px;min-height:44px}
 .finalBook #editionHint{order:5;align-self:center;text-align:center;margin:clamp(8px,1.8svh,22px) 0 0;max-width:36ch;font-size:clamp(14px,1.79svh,17px);line-height:1.42;text-wrap:balance}
 .finalBook #viewer.read .stage{margin-bottom:52px}
 .finalBook #viewer.read .step{top:auto;bottom:-50px;transform:none;width:48px;height:48px}
 .finalBook #viewer.read .step.prev{left:calc(50% - 122px)}
 .finalBook #viewer.read .step.next{right:calc(50% - 122px)}
 .finalBook #viewer.read .caprow{position:relative;padding-block:5px max(9px,env(safe-area-inset-bottom))}
 .finalBook #pageControl{display:flex;flex-wrap:nowrap;justify-content:space-between;align-items:center;gap:12px}
 .finalBook #pageControl .sliderBox{flex:1;min-width:0;margin:0}
 .finalBook #pageControl #indicator{position:absolute;top:-26px;left:50%;transform:translate(-50%,-50%);text-align:center;pointer-events:none;font-size:16px}
 .finalBook #pageControl #plan,.finalBook #pageControl #backHome{margin:0;gap:6px;padding:0;width:auto;font-size:clamp(14px,2.4vw,16px)}
 .finalBook #pageControl button span:nth-child(2){display:inline}
}
@media(orientation:portrait) and (max-width:700px){
 .finalBook #viewer.read .bar{grid-template-columns:minmax(0,1fr) auto;gap:0 6px;padding: max(8px,env(safe-area-inset-top)) 12px 0}
 .finalBook #viewer.read .bar #versions{grid-column:1/-1;justify-self:center}
 .finalBook #viewer.read .bar #versions button{height:41px;padding-inline:18px;font-size:14px}
 .finalBook #viewer.read #chapters{grid-column:1/-1;grid-row:2;min-height:46px;justify-content:center;margin:0;gap:5px;padding-block:2px}
 .finalBook #viewer.read #chapterTitle{font-size:16px}
 .finalBook #viewer.read .bar .kit{grid-column:1/-1;grid-row:3;justify-self:center;gap:12px}
 .finalBook #viewer.read .bar .kit button:not(#close){width:44px;min-height:44px}
 .finalBook #viewer.read .bar .kit button:not(#close) svg{width:23px;height:23px}
}
@media(orientation:portrait) and (max-height:740px) and (max-width:700px){
 .finalBook #viewer.read .bar{padding-top:max(4px,env(safe-area-inset-top));column-gap:4px}
 .finalBook #viewer.read .bar #versions button{height:37px;font-size:14px}
 .finalBook #viewer.read #chapters{grid-column:1;min-height:46px}
 .finalBook #viewer.read #chapterTitle{font-size:14px}
 .finalBook #viewer.read .bar .kit{grid-column:2;grid-row:2;gap:0}
 .finalBook #viewer.read .bar .kit button:not(#close){width:40px;min-width:40px}
 .finalBook #home .stack{width:min(64vw,32svh);margin:4.4svh auto 5.2svh}
 .finalBook #home h1{font-size:min(20vw,9.5svh)}
}
@media(orientation:portrait) and (max-width:350px){
 .finalBook .hero .actions{flex-direction:column;gap:6px}
 .finalBook .hero .cta{padding-inline:22px}
 .finalBook #editionHint{margin-top:2px}
 .finalBook #home .stack{width:min(64vw,30svh)}
 .finalBook #viewer.read .bar{padding-inline:8px}
 .finalBook #viewer.read .bar .kit button:not(#close){width:38px;min-width:38px}
 .finalBook #pageControl{gap:9px}
}
@media(orientation:landscape) and (max-height:600px){
 .finalBook .wide{width:calc(100% - max(4.5vw,env(safe-area-inset-left)) - max(4.5vw,env(safe-area-inset-right)))}
 .finalBook header .wide{height:46px}
 .finalBook .brand{font-size:22px}
 .finalBook .brand .stamp{width:30px;height:30px}
 .finalBook #home .hero{display:grid;align-items:center;grid-template-columns:55% 45%;padding:14px 0 max(15px,env(safe-area-inset-bottom));min-height:calc(100svh - 47px);gap:0}
 .finalBook .heroCopy{display:block}
 .finalBook #home h1{font-size:min(10.3vw,17.4svh);margin:10px 0 0}
 .finalBook #home .hand{font-size:min(4vw,6.6svh);margin:10px 0 10px}
 .finalBook #home .stack{width:min(29vw,54svh);margin:0 auto}
 .finalBook #home .cityInk{width:56%;height:88%;bottom:0}
 .finalBook .hero .actions{margin:0;justify-content:start;gap:5px 12px}
 .finalBook .hero .cta{font-size:14px;min-height:44px;gap:6px;padding:8px 13px}
 .finalBook .hero .toPics{font-size:14px;min-height:44px;gap:4px}
 .finalBook #editionHint{font-size:13px;margin:9px 0 0;text-align:left;max-width:39ch}
 .finalBook #viewer.read .bar{grid-template-columns:auto minmax(0,1fr) auto;min-height:44px;gap:6px;padding-block:0}
 .finalBook #viewer.read .bar #versions button{height:36px;font-size:13px;padding:0 11px}
 .finalBook #viewer.read .bar .kit button:not(#close){min-width:40px;width:40px}
 .finalBook #viewer.read #chapters{grid-column:auto;order:0;margin:0}
 .finalBook #viewer.read #chapterTitle{font-size:14px}
 .finalBook #viewer.read .caprow{padding-block:0 max(0px,env(safe-area-inset-bottom))}
 .finalBook #pageControl{display:grid;grid-template-columns:auto minmax(0,1fr) auto;gap:18px}
 .finalBook #pageControl button{min-height:44px}
 .finalBook #pageControl .sliderBox{max-width:55vw;gap:8px}
 .finalBook #indicator{min-width:74px}
}
@media(orientation:landscape) and (max-width:705px){
 .finalBook .hero .actions{flex-direction:column;align-items:flex-start;gap:5px}
 .finalBook .hero .toPics{min-height:38px}
 .finalBook #editionHint{display:none}
 .finalBook #viewer.read .bar #versions button{padding-inline:8px}
 .finalBook #viewer.read .bar .kit button:not(#close){width:38px;min-width:38px}
}
@media(prefers-reduced-motion:reduce){.finalBook .stack>*{transition:none!important}}

@media(orientation:portrait) and (max-width:385px){
 .finalBook .hero .actions{gap:6px 9px}
 .finalBook .hero .cta{font-size:14px;padding-inline:12px}
 .finalBook .hero .toPics{font-size:14px}
}
@media(orientation:portrait) and (max-height:620px){
 .finalBook #home .hero{padding-block:12px}
 .finalBook #home .hand{margin-top:11px}
 .finalBook #home .stack{margin:26px auto 28px;width:min(51vw,30svh)}
 .finalBook #editionHint{margin-top:6px}
}
@media(orientation:portrait) and (max-width:350px) and (max-height:640px),
       (orientation:landscape) and (max-height:345px){
 .finalBook #editionHint{display:none}
}
@media(orientation:landscape) and (max-height:350px){
 .finalBook #home h1{font-size:min(9vw,15svh)}
 .finalBook #home .hero{padding-block:9px max(9px,env(safe-area-inset-bottom))}
}
@media(orientation:landscape) and (max-width:550px){
 .finalBook #viewer.read .bar{grid-template-columns:minmax(0,1fr) max-content;gap:0 6px;padding-inline:8px}
 .finalBook #viewer.read .bar #versions{justify-self:start}
 .finalBook #viewer.read .bar .kit{grid-column:2;grid-row:1}
 .finalBook #viewer.read #chapters{grid-column:1/-1;grid-row:2;min-height:30px}
 .finalBook #viewer.read .stage{margin:0}
 .finalBook #viewer.read .step{top:50%;bottom:auto;transform:translateY(-50%)}
 .finalBook #viewer.read .step.prev{left:10px}
 .finalBook #viewer.read .step.next{right:10px}
 .finalBook #pageControl #indicator{position:static;transform:none}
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
 // Keep the initial cover on screen until the embedded typefaces are ready.
 if(document.fonts)await Promise.allSettled(['400 24px Affiche','400 24px Main','700 16px DM','400 16px DM'].map(font=>document.fonts.load(font)));
 const app=document.createElement('template');app.innerHTML=meta.html;
 // An image awaiting its encrypted chunk has no src yet. In that case
 // browsers report complete=true even before the first load event.
 // Apply the layout changes to the existing encrypted reader, without changing its files.
 const reader=meta.js
  .replace('innerWidth>=720||innerWidth>innerHeight*1.14','innerWidth>innerHeight && innerWidth>=540')
  .replace('innerWidth<=550||(innerWidth<=700&&innerHeight>=innerWidth)','innerWidth<=1100&&innerHeight>=innerWidth')
  .replace('const clearance=innerHeight<=520?39:55;', 'const clearance=6;')
  .replace('function nextTo(n,dir){let p=folios(n);return clampPage(dir===1?p.at(-1)+1:p[0]-1)}',
   `function nextTo(n,dir){
     const p=folios(n);
     let next=clampPage(dir===1?p.at(-1)+1:p[0]-1);
     if(printEdition){
       // Leave blank guards in the index but avoid stopping on empty screens.
       if(!useSpread() && next===2)next=dir>0?3:1;
       if(next===66||next===67)next=dir>0?68:65;
     }
     return next
   }`)
  .replace(/if\s*\(\s*im\.complete\s*\)\s*done\(\)/g,
   'if(im.complete && im.naturalWidth>0)done()')
  +'\n;('+installBookTouch.toString()+')();';
 const script=document.createElement('script'), src=URL.createObjectURL(new Blob([reader],{type:'text/javascript'}));
 script.src=src;
 script.onload=()=>{
  URL.revokeObjectURL(src);
  try{
   finalReader(assign);
   document.body.classList.remove('startingBook');
  }catch{script.onerror()}
 };
 script.onerror=()=>{css.remove();document.head.append(style);document.body.classList.remove('startingBook','finalBook');document.body.replaceChildren(gate);show('Ouverture interrompue','Rouvre le lien avec Safari, Chrome ou Firefox.');again.hidden=false};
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
