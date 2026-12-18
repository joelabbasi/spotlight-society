(() => {
  const Audio = window.AudioContext || window.webkitAudioContext;
  if (!Audio) return;
  const key = 'spotlight-sound';
  let enabled = false, ctx, master, buffer, loading, current;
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
  // Sprite offsets and lengths in seconds. The last recording includes a soft drum tail.
  const clips={
    press:[0,.11], release:[.15,.145], shutter:[.35,.43], light:[.85,1.26]
  };
  function unlock() {
    if (!enabled || playingFilm()) return;
    if (!ctx) {
      ctx = new Audio({latencyHint:'interactive'});
      master = ctx.createGain();
      master.gain.value=.68;
      master.connect(ctx.destination);
    }
    if (ctx.state!=='running') ctx.resume().catch(()=>{});
    if(!loading){
      loading=fetch('/assets/studio-sounds.wav')
        .then(res=>res.arrayBuffer())
        .then(bytes=>ctx.decodeAudioData(bytes))
        .then(decoded=>{buffer=decoded})
        .catch(()=>{loading=null});
    }
  }
  function stop(){
    if(!current)return;
    const {source,gain}=current;
    gain.gain.setTargetAtTime(0,ctx.currentTime,.006);
    source.stop(ctx.currentTime+.035);
    current=null;
  }
  let last=-Infinity;
  function cue(name){
    if(!enabled || !buffer || ctx.state!=='running' || playingFilm() || ctx.currentTime-last<.075)return;
    stop();
    last=ctx.currentTime;
    const source=ctx.createBufferSource(), gain=ctx.createGain();
    source.buffer=buffer;
    source.connect(gain).connect(master);
    current={source,gain};
    source.onended=()=>{if(current?.source===source)current=null};
    source.start(0,...clips[name]);
  }
  function startSound(){
    unlock();
    if(!ctx)return;
    const welcomeOpen=intro?.open;
    Promise.all([loading,ctx.resume()]).then(()=>{
      if(welcomeOpen && intro?.open)cue('light');
      else if(!welcomeOpen)cue('release');
    }).catch(()=>{});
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
      if(enabled) startSound();
      else stop();
    };
    buttons.push(button);
    host.append(button);
  }
  update();
  if(enabled){
    if(intro?.open)startSound();
    else unlock();
  }
  for(const event of ['pointerdown','keydown','touchend'])document.addEventListener(event,unlock,{capture:true,passive:true});
  document.addEventListener('click',e=>{
    const target=e.target.closest('a,button,.viewer-stage img,.media-stage img');
    if(!target || target.closest('.sound-switch,#replay-intro'))return;
    if(target.closest('[data-video],.film-card'))return stop();
    if(target.closest('.gallery-card,[data-photo]'))cue('shutter');
    else if(target.matches('#skip-welcome,#close-photo,#close-media,#close-video'))stop();
    else if(target.matches('#zoom,#zoom-media,img,#fullscreen,#grid-mode,#floating-mode,#shuffle,#motion,.menu-toggle'))cue('release');
    else cue('press');
  },true);
  intro?.addEventListener('toggle',()=>{if(intro.open)cue('light');else stop()});
  document.addEventListener('keydown',e=>{
    if(!e.repeat && ['ArrowLeft','ArrowRight'].includes(e.key) &&
       document.querySelector('#lightbox[open],#gallery-dialog[open]'))cue('press');
  });
  document.querySelectorAll('#lightbox,#gallery-dialog,#video-dialog').forEach(d=>d.addEventListener('close',()=>cue('press')));
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
  const form=document.querySelector('#demo-status');
  if(form)new MutationObserver(()=>{if(form.textContent&&!form.dataset.error)cue('release')}).observe(form,{childList:true});
})();
