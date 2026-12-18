(() => {
  const Audio = window.AudioContext || window.webkitAudioContext;
  if (!Audio) return;
  const key = 'spotlight-sound';
  let enabled = false, ctx, master, noise;
  try { enabled = localStorage.getItem(key) === 'on'; } catch {}
  const buttons = [];
  const intro = document.querySelector('#welcome');
  const playingFilm = () => document.hidden || document.querySelector('dialog[open] iframe');
  function update() {
    for (const button of buttons) {
      button.setAttribute('aria-pressed', String(enabled));
      button.title = enabled ? 'Mute sound effects' : 'Enable sound effects';
      button.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9h4l5-4v14l-5-4H3z"/><path d="${enabled?'M16 8q4 4 0 8M19 5q7 7 0 14':'M16 10l5 5m0-5-5 5'}"/></svg><span>Sound ${enabled?'on':'off'}</span>`;
    }
  }
  function unlock() {
    if (!enabled || playingFilm()) return;
    if (!ctx) {
      ctx = new Audio();
      master = ctx.createGain();
      master.gain.value = .36;
      master.connect(ctx.destination);
      noise = ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate);
      const data = noise.getChannelData(0);
      for(let i=0;i<data.length;i++) data[i]=Math.random()*2-1;
    }
    if(ctx.state!=='running') ctx.resume().catch(()=>{});
  }
  // Each sound has a short attack and a smooth release, even on quick repeats.
  function voice(type,from,to,length,level,delay=0,attack=.004) {
    const at=ctx.currentTime+delay, end=at+length;
    const gain=ctx.createGain();
    const air=type==='air';
    const source=air?ctx.createBufferSource():ctx.createOscillator();
    const filter=air?ctx.createBiquadFilter():source;
    if(air){
      source.buffer=noise;
      source.connect(filter);
      filter.type='bandpass';
      filter.Q.value=1.2;
    }else source.type=type;
    filter.frequency.setValueAtTime(from,at);
    filter.frequency.exponentialRampToValueAtTime(to,end);
    gain.gain.setValueAtTime(0,at);
    gain.gain.linearRampToValueAtTime(level,at+attack);
    gain.gain.exponentialRampToValueAtTime(.0001,end);
    filter.connect(gain).connect(master);
    source.start(at);
    source.stop(end+.01);
  }
  const sounds={
    click:()=>voice('sine',740,340,.065,.14),
    shutter:()=>{
      voice('air',5200,800,.085,.66);
      voice('triangle',320,95,.09,.23);
      voice('air',1900,520,.14,.55,.085);
    },
    light:()=>{
      sounds.shutter();
      voice('sine',86,130,.8,.2,.12,.12);
      voice('air',240,2250,.82,.26,.09,.19);
      voice('sine',659,659,.64,.059,.23);
    },
    sweep:()=>voice('air',380,1560,.46,.34,0,.12),
    focus:()=>voice('sine',370,650,.13,.11),
    close:()=>voice('sine',520,230,.14,.13),
    shuffle:()=>[0,.055,.115].forEach((t,i)=>voice('air',3200-i*440,650,.14,.34,t)),
    success:()=>[440,554,659].forEach((f,i)=>voice('sine',f,f,.38,.11,i*.085))
  };
  let last=-Infinity;
  function cue(name, gap=.065) {
    if(!enabled || !ctx || ctx.state!=='running' || playingFilm() || ctx.currentTime-last<gap)return;
    last=ctx.currentTime;
    sounds[name]();
  }
  for(const host of [document.body,intro].filter(Boolean)){
    const button=document.createElement('button');
    button.type='button';
    button.className='sound-switch';
    button.setAttribute('aria-label','Sound effects');
    button.onclick=()=>{
      enabled=!enabled;
      try { localStorage.setItem(key,enabled?'on':'off'); } catch {}
      update();
      if(!enabled){
        if(ctx) master.gain.setTargetAtTime(0,ctx.currentTime,.008);
        return;
      }
      unlock();
      if(!ctx)return;
      master.gain.setTargetAtTime(.36,ctx.currentTime,.008);
      ctx.resume().then(()=>cue(intro?.open?'light':'success',0)).catch(()=>{});
    };
    buttons.push(button);
    host.append(button);
  }
  update();
  if(enabled){
    unlock();
    if(intro?.open && ctx)ctx.resume().then(()=>{if(intro.open)cue('light')}).catch(()=>{});
  }
  for(const event of ['pointerdown','keydown','touchend'])document.addEventListener(event,unlock,{capture:true,passive:true});
  document.addEventListener('click',e=>{
    const target=e.target.closest('a,button,.viewer-stage img,.media-stage img');
    if(!target || target.closest('.sound-switch,[data-video],.film-card') || target.id==='replay-intro')return;
    if(target.closest('.gallery-card,[data-photo]'))cue('shutter');
    else if(target.matches('#shuffle,#grid-mode,#floating-mode'))cue('shuffle');
    else if(target.matches('#zoom,#zoom-media,img'))cue('focus');
    else if(!target.matches('#close-media,#close-photo'))cue('click');
  },true);
  intro?.addEventListener('toggle',()=>{if(intro.open)cue('light')});
  document.querySelectorAll('#lightbox,#gallery-dialog').forEach(d=>d.addEventListener('close',()=>cue('close')));
  const form=document.querySelector('#demo-status');
  if(form)new MutationObserver(()=>{if(form.textContent&&!form.dataset.error)cue('success')}).observe(form,{childList:true});
  // Sound only on meaningful transitions, never on every scroll event.
  const observer=new IntersectionObserver(entries=>{
    for(const entry of entries)if(entry.isIntersecting && scrollY>40)cue('sweep',.85);
  },{rootMargin:'-25% 0px -35% 0px'});
  document.querySelectorAll('.campaign,#work .work-window,#film,#services,.web-section,#demo').forEach(el=>observer.observe(el));
  const rail=document.querySelector('.photo-grid');
  if(rail){
    let index=0;
    rail.addEventListener('scroll',()=>{
      if(rail.children.length<2)return;
      const next=Math.round(rail.scrollLeft/(rail.children[1].offsetLeft-rail.children[0].offsetLeft));
      if(next!==index){index=next;cue('click',.19)}
    },{passive:true});
  }
  const skills=new MutationObserver(changes=>{
    if(changes.some(c=>!c.oldValue?.includes('shown') && c.target.classList.contains('shown')))cue('focus',.22);
  });
  document.querySelectorAll('.cast li').forEach(el=>skills.observe(el,{attributes:true,attributeOldValue:true,attributeFilter:['class']}));
  document.querySelector('.cast')?.addEventListener('pointerdown',e=>{if(e.target.matches('canvas'))cue('click')});
})();
