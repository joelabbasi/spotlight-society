const $=s=>document.querySelector(s);
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const canvas=$('#gallery-canvas'), notice=$('#gallery-notice');
const modal=$('#gallery-dialog'), stage=$('#media-stage');
let items=[], selected=0, activeTrigger=null, isGrid=reduced.matches, busy=false;
const title=item=>item.title||cleanTitle(item.name);
const cleanTitle=name=>name.replace(/^Copy of\s+/i,'').replace(/\.(mp4|mov|m4v|webm|jpe?g|png|webp|heic)$/i,'').trim()||name;
function tell(message,error=false){notice.replaceChildren(document.createTextNode(message));notice.hidden=false;if(error){const a=document.createElement('a');a.href='https://drive.google.com/drive/folders/1Z80OtvvGuXiz9U2mYhVg8sPtFkGDIwjj';a.target='_blank';a.rel='noopener noreferrer';a.textContent=' Open the collection in Drive ↗';notice.append(a);}}
function setMode(grid){
  isGrid=grid;
  document.body.classList.toggle('grid-view',grid);
  $('#grid-mode').setAttribute('aria-pressed',String(grid));
  $('#floating-mode').setAttribute('aria-pressed',String(!grid));
}
$('#grid-mode').onclick=()=>setMode(true);
$('#floating-mode').onclick=()=>setMode(false);
reduced.addEventListener('change',()=>setMode(reduced.matches));
function render(){
  const fragment=document.createDocumentFragment();
  items.forEach((item,index)=>{
    const card=document.createElement('figure');
    card.className='gallery-card';
    const link=document.createElement('a');link.href=item.url;link.setAttribute('aria-label',`Open ${item.kind==='video'?'film':'photograph'}: ${title(item)}`);
    const img=document.createElement('img');img.src=({'1J8g8WqQYvvXrL7Ohqoed3-GGYuafxELx':'/assets/cut2.webp','1a4127ZMkk4qZcO0fQ-Enb2F5quVyCndS':'/assets/cut1.webp','1EoMD5NMbWUdj3Rem5wAoa7XH3Sjf5bSd':'/assets/cut3.webp'})[item.id]||item.thumbnail;img.alt=title(item);img.width=900;img.height=600;img.loading=index<12?'eager':'lazy';img.draggable=false;img.addEventListener('error',()=>card.classList.add('poster-error'));link.append(img);
    const icon=document.createElement('span');icon.className='gallery-play';icon.textContent=item.kind==='video'?'▶':'↗';icon.setAttribute('aria-hidden','true');link.append(icon);
    link.addEventListener('click',e=>{if(!modal.showModal)return;e.preventDefault();openMedia(index,link);});
    const caption=document.createElement('figcaption');caption.className='gallery-caption';const name=document.createElement('span');name.textContent=title(item);const number=document.createElement('span');number.textContent=`${item.kind==='video'?'FILM':'PHOTO'} / ${String(index+1).padStart(2,'0')}`;caption.append(name,number);card.append(link,caption);fragment.append(card);
  });
  canvas.replaceChildren(fragment);
}
async function refresh(){
  if(busy)return;busy=true;$('#refresh-gallery').disabled=true;
  try{
    const res=await fetch('/api/gallery',{cache:'no-store'});const data=await res.json();if(!res.ok||!Array.isArray(data.items))throw new Error(data.error||'Gallery unavailable.');
    const changed=JSON.stringify(items)!==JSON.stringify(data.items);items=data.items;if(changed)render();
    if(!items.length)tell('New work is on its way. This collection is empty for now.',true);else if(data.stale)tell('Showing the last available collection. Reconnecting to Drive…');else notice.hidden=true;
    const films=items.filter(i=>i.kind==='video').length,photos=items.length-films;
    $('#gallery-status').textContent=`${films?`${films} film${films===1?'':'s'}`:''}${films&&photos?' · ':''}${photos?`${photos} photo${photos===1?'':'s'}`:''}${data.stale?' · Offline copy':' · Updated from Drive'}`;
  }catch{
    tell(items.length?'The latest update is unavailable. Showing the last loaded collection.':'The collection could not load right now. Please retry.',true);
    $('#gallery-status').textContent=items.length?'Last loaded collection':'Connection unavailable';
  }finally{busy=false;$('#refresh-gallery').disabled=false;}
}
$('#refresh-gallery').addEventListener('click',refresh);
// Live reads on entry and while the page remains in use. No fixed media snapshot.
setInterval(()=>{if(!document.hidden&&!modal.open)refresh();},60_000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh();});
function resetZoom(){stage.classList.remove('zoomed');$('#zoom-media').textContent='Zoom +';$('#zoom-media').setAttribute('aria-pressed','false');}
function showMedia(index){
  if(!items.length)return;selected=(index+items.length)%items.length;const item=items[selected];resetZoom();stage.replaceChildren();$('#media-title').textContent=title(item);$('#drive-original').href=item.url;$('#media-count').textContent=`${selected+1} / ${items.length}`;$('#zoom-media').hidden=item.kind==='video';
  if(item.kind==='video'){
    const iframe=document.createElement('iframe');iframe.src=`https://drive.google.com/file/d/${encodeURIComponent(item.id)}/preview`;iframe.title=title(item);iframe.allow='autoplay; fullscreen';iframe.allowFullscreen=true;stage.append(iframe);
  }else{
    const img=document.createElement('img');img.src=`${item.thumbnail}&large=1`;img.alt=title(item);img.addEventListener('click',toggleZoom);img.addEventListener('error',()=>{const p=document.createElement('p');p.className='media-placeholder';p.textContent='This photograph could not be loaded.';const a=document.createElement('a');a.href=item.url;a.target='_blank';a.rel='noopener noreferrer';a.textContent='Open the original in Drive ↗';p.append(a);stage.replaceChildren(p);});stage.append(img);
  }
}
function toggleZoom(){const zoomed=stage.classList.toggle('zoomed');$('#zoom-media').textContent=zoomed?'Fit −':'Zoom +';$('#zoom-media').setAttribute('aria-pressed',String(zoomed));}
function openMedia(index,trigger){activeTrigger=trigger;showMedia(index);modal.showModal();document.body.classList.add('locked');$('#close-media').focus();}
$('#zoom-media').addEventListener('click',toggleZoom);$('#close-media').addEventListener('click',()=>modal.close());$('#previous-media').addEventListener('click',()=>showMedia(selected-1));$('#next-media').addEventListener('click',()=>showMedia(selected+1));
modal.addEventListener('keydown',e=>{if(e.key==='ArrowRight'){e.preventDefault();showMedia(selected+1);}if(e.key==='ArrowLeft'){e.preventDefault();showMedia(selected-1);}});
modal.addEventListener('close',()=>{stage.replaceChildren();document.body.classList.remove('locked');activeTrigger?.focus();});
setMode(isGrid);refresh();
