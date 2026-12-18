const $=s=>document.querySelector(s);
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const canvas=$('#gallery-canvas'), notice=$('#gallery-notice');
const modal=$('#gallery-dialog'), stage=$('#media-stage');
let items=[], selected=0, activeTrigger=null, isGrid=true, busy=false;
const title=item=>item.title||cleanTitle(item.name);
const cleanTitle=name=>name.replace(/^Copy of\s+/i,'').replace(/\.(mp4|mov|m4v|webm|jpe?g|png|webp|heic)$/i,'').trim()||name;
function tell(message,error=false){notice.replaceChildren(document.createTextNode(message));notice.hidden=false;if(error){const a=document.createElement('a');a.href='https://drive.google.com/drive/folders/1F3uVoKo2jGskFgXxl0j-wIO-GkjubZyv';a.target='_blank';a.rel='noopener noreferrer';a.textContent=' Open the collection in Drive ↗';notice.append(a);}}
function setMode(grid){
  isGrid=grid;
  document.body.classList.toggle('grid-view',grid);
  $('#grid-mode').setAttribute('aria-pressed',String(grid));
  $('#floating-mode').setAttribute('aria-pressed',String(!grid));
}
$('#grid-mode').onclick=()=>setMode(true);
$('#floating-mode').onclick=()=>setMode(false);
reduced.addEventListener('change',()=>{if(reduced.matches)setMode(true)});
// Randomize each visit, retaining the relative order of surviving items during sync.
function reconcile(incoming){
  const pending=new Map(incoming.map(item=>[item.id,item]));
  const retained=[];
  for(const item of items){
    if(pending.has(item.id)){
      retained.push(pending.get(item.id));
      pending.delete(item.id);
    }
  }
  return retained.concat(shuffle([...pending.values()]));
}
function shuffle(additions){
  for(let i=additions.length-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1));
    [additions[i],additions[j]]=[additions[j],additions[i]];
  }
  return additions;
}
// Reserve the right space before lazy images finish loading. New uploads self-correct on load.
const portraitIds = new Set([
  "1aTDJh_2-un-hGM9UZzgiYq-Du_czObZ5",
  "14_ylax2eXhmXIcS-Kuatle85bSFYSfxu",
  "1COUMVYGfFHtlM49KzSQW9GSUJvr4Hk44",
  "1bnO6n0clKND4LbrYUlOgmNyaGBQGjaEZ",
  "1KDGlHQwQJuv4LDCSDcVwFutsCRx33pYn",
  "1yilvP-Y_3PZz1TO6tLJ20ka6Sv6dhbKX",
  "1nFxK2qiKGHWw_dHfoUATQOjJxV9Q5pft",
  "1G5fChc-AvSffcIV1PSXitdY0FJIuA0Ow",
  "1piBRWrWcu2W2J_Xn0uCe04uC271EokJa",
  "1-1wjtvw93VXKIcQo5SI-3a0uEE3Q2hgf",
  "1-W-ASU6zNQt6vybfPO4iJWi27ZeZx4ln",
  "1LLNf72rLtGOSXG2BJbCoEBxpF9y1fd5I",
  "1-ctTvQv1ei6Pr8cdL9OjCcIUKw-OsTBd",
  "1qnNJIfL9adRR7tENeXQ5okOYV5dmH7nj",
  "13ebLTDbNFlLHAdhHcZOaq5JjL04VUU_2",
  "1ZII7xNIBeoyRXrvCEXj42azARiGlUvhZ",
  "1E0lcLGMNqxXHowVus0dPPOChwJm5vm1p",
  "1WYKriZH3TjL1zyh8iKNJ--3jS1Upbwi8",
  "1A47LMLm7oHDPdQjSC94M0gMq5pPSCYpi",
  "1tjy1u1lB6RzG6Pf7ZRhynC3ZxNoop6SB",
  "1p-MkVEtiS39Rf1n_bGiL1BTC7Cu79psm",
  "1AOVD_gTQjuqwPrCcJ64g_TX3gkAqcqHp",
  "1M3ZTUONeMg4nZ82qEduknZKQxHCcx6Hl",
  "1KC-JZlKdMIpbh5323upaS0f2LOUX8y8n",
  "1kqx8c6Hk4xKJBZUNBQ8odwLU4U3SDzie",
  "1XMucJWFFfnCPRphfuyBHWBor1BIB_heN",
  "1PssfWQlP7P-srVc3n3Bpxm3XolIjQJM0",
  "1ESz8Vm6HQYyRQ6OJcD1kpQIqI2Uw_yVS",
  "1qcP_R1aRutsk-SClZhGPx9lqRB7V40ZV",
  "1mr3XC353k9I1I-2M-AxTaM_daMDZsDeD",
  "1JbuDNZw4ziDzxWWuJ1s6JBbqS3Vl-5-g",
  "18KneoaP1HYfvu5cPdqzAVph1Z5lmSz9G",
  "16z47_5zxBS2KmZY0Zdludn7H3E7SVnKq",
  "145t_e72wxat7CJTKf5edZetrtnHZXPyt",
  "1O51xg7lu3QOniEoN76zWCWGMu-x3AmVI",
  "1U0TESugANxDw5LW21acMUij73KqbVFxe",
  "1UqZt1GxdH8GHC6o0trw7LKjS5kS7A0A_",
  "1US-PlaF3rgw5jq6pmc2zfH218vREFfYa",
  "1PSCg5XdemWxraTtVCnBso26Fe3fbUPj_",
  "1FqXimoWaSSA_ptIeyxa7BLNq7JqJoruI",
  "1ObmyvGFk6Qpb7PSVO31Gasu4nvqcQm6n",
  "1s3D5uhRS7OM0u91qqpMhhmORoT__vLEu"
]);
function render(){
  const fragment=document.createDocumentFragment();
  items.forEach((item,index)=>{
    const card=document.createElement('figure');
    card.className=item.kind==='video'?'gallery-card':'gallery-card photo';
    const link=document.createElement('a');link.href=item.url;link.setAttribute('aria-label',`Open ${item.kind==='video'?'film':'photograph'}: ${title(item)}`);
    const img=document.createElement('img');
    const vertical=portraitIds.has(item.id);
    img.width=vertical?600:900;
    img.height=vertical?900:600;
    card.style.setProperty('--aspect',img.width/img.height);
    img.onload=()=>{
      card.style.setProperty('--aspect',img.naturalWidth/img.naturalHeight);
      if(img.naturalHeight>img.naturalWidth)portraitIds.add(item.id);
      else portraitIds.delete(item.id);
    };
    img.alt=title(item);
    img.loading=index<12?'eager':'lazy';
    img.draggable=false;
    img.addEventListener('error',()=>card.classList.add('poster-error'));
    img.src=item.thumbnail;
    link.append(img);
    const icon=document.createElement('span');icon.className='gallery-play';icon.textContent=item.kind==='video'?'▶':'↗';icon.setAttribute('aria-hidden','true');link.append(icon);
    link.addEventListener('click',e=>{if(!modal.showModal)return;e.preventDefault();openMedia(items.findIndex(entry=>entry.id===item.id),link);});
    card.append(link);fragment.append(card);
  });
  canvas.replaceChildren(fragment);
}
// Keep image nodes loaded and animate from their current screen positions.
$('#shuffle').onclick=()=>{
  if(items.length<2)return;
  const cards=[...canvas.children];
  const before=cards.map(card=>card.getBoundingClientRect());
  const order=shuffle(cards.map((_,i)=>i));
  if(order[0]===0)order.push(order.shift());
  items=order.map(i=>items[i]);
  canvas.append(...order.map(i=>cards[i]));
  if(reduced.matches)return;
  const after=cards.map(card=>card.getBoundingClientRect());
  cards.forEach((card,i)=>{
    const end=after[i];
    if(end.bottom<0 || end.top>innerHeight)return;
    const start=before[i];
    card.getAnimations().filter(a=>a.id==='shuffle').forEach(a=>a.cancel());
    const dx=Math.max(-innerWidth,Math.min(innerWidth,start.left-end.left));
    const dy=Math.max(-innerHeight*.6,Math.min(innerHeight*.6,start.top-end.top));
    card.animate([{transform:`translate(${dx}px,${dy}px) scale(.76)`,opacity:.3},
      {transform:'none',opacity:1}],{id:'shuffle',duration:580,easing:'cubic-bezier(.18,.92,.25,1.07)'});
  });
};
async function refresh(){
  if(busy||modal.open)return;busy=true;$('#refresh-gallery').disabled=true;
  try{
    const res=await fetch('/api/gallery',{cache:'no-store'});const data=await res.json();if(!res.ok||!Array.isArray(data.items))throw new Error(data.error||'Gallery unavailable.');
    if(modal.open)return;
    const next=reconcile(data.items);
    if(JSON.stringify(items)!==JSON.stringify(next)){
      items=next;
      render();
    }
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
setInterval(()=>{if(!document.hidden&&!modal.open)refresh();},300_000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh();});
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
