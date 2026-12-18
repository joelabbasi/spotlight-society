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
      ctx = new Audio({latencyHint:'interactive'});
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
  // A short ceramic contact over a lower, damped mechanical tap.
  function tap(pitch=1,level=1,delay=0) {
    voice('sine',1960*pitch,1380*pitch,.024,.09*level,delay,.0009);
    voice('triangle',470*pitch,205*pitch,.054,.21*level,delay,.0015);
  }
  // The upper partial keeps the impact audible on small phone speakers.
  function impact(delay=0,level=1) {
    voice('sine',132,55,.62,.39*level,delay,.007);
    voice('sine',220,110,.35,.15*level,delay,.004);
    voice('triangle',110,110,.64,.09*level,delay,.015);
  }
  function bloom(delay,level) {
    [220,329.63,440,554.37,659.25].forEach((hz,i)=>{
      voice('sine',hz,hz,1.45-i*.08,level/(1+i*.48),delay+i*.042,.055);
      voice('sine',hz*1.004,hz*1.004,1.65,level*.32,delay+.09+i*.042,.1);
    });
  }
  const sounds={
    tick:()=>tap(1.36,.36),
    click:()=>tap(),
    switch:()=>{ tap(.82,.92); tap(1.38,.64,.052); },
    shutter:()=>{
      voice('air',5200,800,.085,.55);
      voice('triangle',320,95,.09,.23);
      voice('air',1900,520,.14,.43,.085);
      impact(.065,.46);
    },
    light:()=>{
      sounds.shutter();
      tap(.75,.85,.17);
      impact(.23);
      bloom(.26,.17);
    },
    film:()=>{ tap(.68); impact(.017,.86); bloom(.045,.09); },
    cut:()=>{ tap(.88); impact(.012,.48); },
    focus:()=>{ tap(1.16,.75); voice('sine',680,880,.095,.088,.018); },
    close:()=>{ tap(.77,.82); voice('sine',330,165,.14,.12); },
    shuffle:()=>[0,.049,.106].forEach((t,i)=>tap(.82+i*.25,.85,t)),
    success:()=>{ tap(); bloom(.025,.14); }
  };
  let last=-Infinity;
  function cue(name, gap=.038) {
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
  // Only intentional pointer entries on controls, never images passing under a scroll.
  let lastScroll=-Infinity;
  document.addEventListener('scroll',()=>{lastScroll=performance.now()},true);
  document.addEventListener('pointerover',e=>{
    if(e.pointerType!=='mouse'||e.buttons||performance.now()-lastScroll<180)return;
    const control=e.target.closest('nav a,.cuts button,.gallery-actions button,.menu-toggle,.pill-link,.film-card a');
    if(control && !control.contains(e.relatedTarget))cue('tick',.16);
  });
  document.addEventListener('keydown',e=>{
    if(!e.repeat && ['ArrowLeft','ArrowRight'].includes(e.key) &&
      document.querySelector('#lightbox[open],#gallery-dialog[open]'))cue('switch');
  });
  document.addEventListener('click',e=>{
    const target=e.target.closest('a,button,.viewer-stage img,.media-stage img');
    if(!target || target.closest('.sound-switch') || target.id==='replay-intro')return;
    if(target.closest('[data-video],.film-card'))cue('film',0);
    else if(target.matches('#playback,.cuts button'))cue('cut',0);
    else if(target.closest('.gallery-card,[data-photo]'))cue('shutter',0);
    else if(target.matches('.menu-toggle,#motion,#fullscreen,#prev-photo,#next-photo,#previous-media,#next-media'))cue('switch',0);
    else if(target.matches('#shuffle,#grid-mode,#floating-mode'))cue('shuffle',0);
    else if(target.matches('#zoom,#zoom-media,img'))cue('focus');
    else if(!target.matches('#close-media,#close-photo'))cue('click',0);
  },true);
  intro?.addEventListener('toggle',()=>{if(intro.open)cue('light')});
  document.querySelectorAll('#lightbox,#gallery-dialog,#video-dialog').forEach(d=>d.addEventListener('close',()=>cue('close')));
  document.querySelector('#demo-form')?.addEventListener('focusin',e=>{
    if(e.target.matches('input:not([tabindex="-1"]),textarea'))cue('tick',.12);
  });
  const form=document.querySelector('#demo-status');
  if(form)new MutationObserver(()=>{if(form.textContent&&!form.dataset.error)cue('success')}).observe(form,{childList:true});
  // Sound only on meaningful transitions, never on every scroll event.
  const rail=document.querySelector('.photo-grid');
  if(rail){
    let index=0;
    rail.addEventListener('scroll',()=>{
      if(rail.children.length<2)return;
      const next=Math.round(rail.scrollLeft/(rail.children[1].offsetLeft-rail.children[0].offsetLeft));
      if(next!==index){index=next;cue('tick',.19)}
    },{passive:true});
  }
  const skills=new MutationObserver(changes=>{
    if(changes.some(c=>!c.oldValue?.includes('shown') && c.target.classList.contains('shown')))cue('focus',.22);
  });
  document.querySelectorAll('.cast li').forEach(el=>skills.observe(el,{attributes:true,attributeOldValue:true,attributeFilter:['class']}));
  document.querySelector('.cast')?.addEventListener('pointerdown',e=>{if(e.target.matches('canvas'))cue('click')});
})();
