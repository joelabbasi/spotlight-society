document.documentElement.classList.add('js');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];

// A brief, session-only welcome. The page is never hidden if scripting fails.
const welcome = $('#welcome');
const welcomeKey = 'spotlight-welcome-v4';
let welcomeTimer, welcomeCloseTimer, welcomeTrigger = null;
function finishWelcome(immediate = false) {
  clearTimeout(welcomeTimer); clearTimeout(welcomeCloseTimer);
  if (!welcome.open) return;
  const close = () => {
    $('#lamp').pause();
    welcome.close(); welcome.hidden = true; document.body.classList.remove('welcome-active'); welcome.classList.remove('departing'); welcomeTrigger?.focus(); };
  if (immediate || reducedMotion.matches) close();
  else { welcome.classList.add('departing'); welcomeCloseTimer = setTimeout(close, 650); }
}
function playWelcome(trigger = null) {
  if (!welcome.showModal || welcome.open) return;
  welcomeTrigger = trigger;
  welcome.hidden = false; welcome.classList.remove('departing');
  welcome.showModal(); document.body.classList.add('welcome-active');
  try { sessionStorage.setItem(welcomeKey, 'seen'); } catch {}
  $('#skip-welcome').focus({ preventScroll: true });
  if (!reducedMotion.matches) {
    const lamp = $('#lamp');
    if (!navigator.connection?.saveData) {
      lamp.onplaying = () => welcome.classList.add('lit');
      if (!lamp.src) lamp.src = '/assets/spotlight.mp4';
      lamp.currentTime = 0;
      lamp.play().catch(() => welcome.classList.remove('lit'));
    }
    welcomeTimer = setTimeout(() => finishWelcome(), 2650);
  }
  else $('#skip-welcome').textContent = 'Enter site ↗';
}
$('#skip-welcome').addEventListener('click', () => finishWelcome(true));
welcome.addEventListener('cancel', e => { e.preventDefault(); finishWelcome(true); });
$('#replay-intro').addEventListener('click', e => playWelcome(e.currentTarget));
reducedMotion.addEventListener('change', () => { if(welcome.open) finishWelcome(true); });
let welcomeSeen = false;
try { welcomeSeen = sessionStorage.getItem(welcomeKey) === 'seen'; } catch {}
if (!reducedMotion.matches && !welcomeSeen && (!location.hash || location.hash === '#home')) playWelcome();


// Render useful content by default; motion only enhances it.
if ('IntersectionObserver' in window) {
  const reveal = new IntersectionObserver(entries => entries.forEach(entry => {
    if (entry.isIntersecting) { entry.target.classList.add('visible'); reveal.unobserve(entry.target); }
  }), { threshold: .08 });
  $$('.reveal').forEach(el => reveal.observe(el));
} else $$('.reveal').forEach(el => el.classList.add('visible'));

const hero = $('.hero');
let heroFrame = 0;
function updateHero() {
  heroFrame = 0;
  updateStrip();
  if (reducedMotion.matches) { hero.style.removeProperty('--travel'); hero.style.removeProperty('--hero-scale'); hero.style.removeProperty('--hero-radius'); return; }
  const progress = Math.min(1, Math.max(0, scrollY / (innerHeight * .45)));
  hero.style.setProperty('--travel', progress);
  hero.style.setProperty('--hero-scale', String(1 - progress * .16));
  hero.style.setProperty('--hero-radius', `${progress * 42}px`);
}
function queueScene() {
  if (!heroFrame) heroFrame = requestAnimationFrame(updateHero);
}
addEventListener('scroll', queueScene, {passive:true});
addEventListener('resize', () => { closeMenu(); updateHero(); });

const reel = $('#reel'), playback = $('#playback'), cuts = $$('.cuts button');
let playing = !reducedMotion.matches && !navigator.connection?.saveData;
let inView = true;
let reelReady;
// Pages may serve the whole MP4 without range support. A local blob keeps every cut seekable.
function loadReel() {
  return reelReady ??= fetch('/assets/reel.mp4').then(response => {
    if (!response.ok) throw new Error('Reel unavailable');
    return response.blob();
  }).then(blob => {
    reel.src = URL.createObjectURL(blob);
  }).catch(() => { reel.src = '/assets/reel.mp4'; });
}
function syncReel() {
  if (!playing || !inView || document.hidden || welcome.open) return reel.pause();
  if (!reel.src) return loadReel().then(syncReel);
  reel.play().catch(error => {
    if (error.name !== 'AbortError') playing = false;
  });
}
function playbackLabel() {
  playback.textContent = reel.paused ? '▶' : 'Ⅱ';
  playback.setAttribute('aria-label', reel.paused ? 'Play reel' : 'Pause reel');
}
reel.onplay = reel.onpause = playbackLabel;
playback.onclick = () => { playing = reel.paused; syncReel(); };
cuts.forEach(button => button.onclick = async () => {
  await loadReel();
  reel.preload = 'auto';
  reel.currentTime = Number(button.dataset.time);
});
reel.ontimeupdate = () => {
  const index = cuts.findLastIndex(b => reel.currentTime >= Number(b.dataset.time));
  cuts.forEach((b,i) => b.setAttribute('aria-pressed', i === index));
  $('#credit').textContent = ['Diablo Lake','Essentials First','Eight Ball','Diablo Lake'][index];
  $('#elapsed').style.transform = 'scaleX(' + reel.currentTime / 10 + ')';
};
welcome.addEventListener('close', syncReel);
document.addEventListener('visibilitychange', syncReel);
reducedMotion.addEventListener('change', () => { playing = !reducedMotion.matches; updateHero(); syncReel(); });
new IntersectionObserver(([entry]) => { inView = entry.isIntersecting; syncReel(); }).observe(hero);
syncReel();
const rail = $('.photo-grid');
const work = $('#work');
const sceneMode = matchMedia('(min-height:520px) and (prefers-reduced-motion:no-preference)');
let run = 0, previousPosition = -1;
function measureStrip() {
  run = sceneMode.matches ? Math.round((rail.scrollWidth - rail.clientWidth) * .82) : 0;
  work.style.setProperty('--run', run + 'px');
  previousPosition = -1;
  queueScene();
}
function updateStrip() {
  const position = Math.min(run, Math.max(0, -work.getBoundingClientRect().top));
  if (run && position !== previousPosition && !start && !document.body.classList.contains('locked')) {
    stopGlide();
    rail.scrollLeft = position / run * (rail.scrollWidth - rail.clientWidth);
    previousPosition = position;
  }
}
sceneMode.addEventListener('change', measureStrip);
window.addEventListener('resize', measureStrip);
measureStrip();
// Mouse flicks settle at the nearest projected frame. Touch uses native inertia.
let start, moved = false, historyX = [], glide;
function stopGlide() { cancelAnimationFrame(glide); }
rail.addEventListener('wheel', stopGlide, {passive:true});
rail.addEventListener('keydown', stopGlide);
function settleRail(e) {
  if (!start) return;
  start = null;
  if (!moved || reducedMotion.matches) return;
  const recent = historyX.filter(sample => e.timeStamp - sample.time < 100);
  const first = recent[0];
  let velocity = first ? (first.x - e.clientX) * 1000 / Math.max(8, e.timeStamp - first.time) : 0;
  velocity = Math.max(-3600, Math.min(3600, velocity));
  let x = rail.scrollLeft;
  const projected = x + velocity * .38;
  const limit = rail.scrollWidth - rail.clientWidth;
  const left = rail.firstElementChild.getBoundingClientRect().left;
  const stops = [...rail.children].map(card => Math.min(limit, card.getBoundingClientRect().left - left));
  const goal = stops.reduce((a,b) => Math.abs(a-projected) < Math.abs(b-projected) ? a : b);
  let last = performance.now();
  function tick(now) {
    const dt = Math.max(0, Math.min(.05, (now-last)/1000));
    last = now;
    // Exact critically damped spring, independent of display refresh rate.
    const offset = x-goal, slope = velocity + 14*offset, decay = Math.exp(-14*dt);
    x = goal + (offset + slope*dt)*decay;
    velocity = (velocity - 14*slope*dt)*decay;
    if (reducedMotion.matches || (Math.abs(x-goal)<.5 && Math.abs(velocity)<5)) {
      rail.scrollLeft = goal;
      return;
    }
    rail.scrollLeft = x;
    glide = requestAnimationFrame(tick);
  }
  glide = requestAnimationFrame(tick);
}
rail.onpointerdown = e => {
  stopGlide();
  historyX = [{x:e.clientX,time:e.timeStamp}];
  moved = false;
  if (e.pointerType === 'mouse' && e.button === 0) start = [e.clientX,rail.scrollLeft];
};
rail.ondragstart = e => e.preventDefault();
rail.onpointermove = e => {
  if (!start) return;
  historyX.push({x:e.clientX,time:e.timeStamp});
  if (historyX.length > 24) historyX.shift();
  const dx = start[0] - e.clientX;
  if (Math.abs(dx) > 5) {
    moved = true;
    rail.setPointerCapture(e.pointerId);
    rail.scrollLeft = start[1] + dx;
  }
};
window.addEventListener('pointerup', settleRail);
rail.onpointercancel = () => start = null;
rail.addEventListener('click', e => {
  if (moved && e.detail) { e.stopPropagation(); e.preventDefault(); }
}, true);
let lastY = scrollY;
addEventListener('scroll', () => {
  $('#header').classList.toggle('away', scrollY > 85 && scrollY > lastY && !menu.classList.contains('open'));
  $('#header').classList.toggle('floating', scrollY > 85);
  lastY = scrollY;
}, {passive:true});

const menu = $('#navigation'), menuButton = $('.menu-toggle');
function closeMenu() {
  menu.classList.remove('open'); menuButton.setAttribute('aria-expanded', 'false');
  menuButton.innerHTML = 'Menu <span>+</span>';
  if (!$('dialog[open]')) document.body.classList.remove('locked');
}
menuButton.addEventListener('click', () => {
  const open = !menu.classList.contains('open');
  menu.classList.toggle('open', open); menuButton.setAttribute('aria-expanded', String(open));
  menuButton.innerHTML = open ? 'Close <span>−</span>' : 'Menu <span>+</span>';
  document.body.classList.toggle('locked', open);
  if(open) menu.querySelector('a').focus();
});
menu.querySelectorAll('a').forEach(a => a.addEventListener('click', closeMenu));
document.addEventListener('keydown', e => {
  if(menu.classList.contains('open')) {
    if(e.key === 'Escape') { closeMenu(); menuButton.focus(); }
    if(e.key === 'Tab') {
      const links = [...menu.querySelectorAll('a'), menuButton];
      const first = links[0], last = links.at(-1);
      if(e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if(!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  }
});

const photoLinks = $$('[data-photo]');
const photos = photoLinks.map(a => ({ src: a.getAttribute('href'), alt: a.querySelector('img').alt, caption: a.querySelector('img').alt }));
const lightbox = $('#lightbox'), stage = $('#viewer-stage'), viewerImage = $('#viewer-image');
let photoIndex = 0, returnFocus = null;
function resetZoom() {
  stage.classList.remove('zoomed'); stage.scrollTop = 0; stage.scrollLeft = 0;
  $('#zoom').textContent = 'Zoom +'; $('#zoom').setAttribute('aria-label', 'Zoom in'); $('#zoom').setAttribute('aria-pressed', 'false');
}
function showPhoto(i) {
  photoIndex = (i + photos.length) % photos.length;
  const photo = photos[photoIndex];
  resetZoom(); viewerImage.src = photo.src; viewerImage.alt = photo.alt;
  $('#photo-count').textContent = `${String(photoIndex + 1).padStart(2,'0')} / ${String(photos.length).padStart(2,'0')}`;
  $('#photo-caption').textContent = photo.caption;
}
function toggleZoom() {
  const zoomed = stage.classList.toggle('zoomed');
  $('#zoom').textContent = zoomed ? 'Fit −' : 'Zoom +';
  $('#zoom').setAttribute('aria-label', zoomed ? 'Fit photograph to screen' : 'Zoom in');
  $('#zoom').setAttribute('aria-pressed', String(zoomed));
}
rail.addEventListener('click', e => {
  const a=e.target.closest('[data-photo]');
  if (!a) return;
  const i=Number(a.dataset.photo);
  if (!lightbox.showModal) return;
  e.preventDefault(); returnFocus = a; showPhoto(i); lightbox.showModal();
  document.body.classList.add('locked'); $('#close-photo').focus();
});
$('#close-photo').addEventListener('click', () => lightbox.close());
$('#next-photo').addEventListener('click', () => showPhoto(photoIndex + 1));
$('#prev-photo').addEventListener('click', () => showPhoto(photoIndex - 1));
$('#zoom').addEventListener('click', toggleZoom);
viewerImage.addEventListener('click', toggleZoom);
lightbox.addEventListener('keydown', e => {
  if(e.key === 'ArrowRight') { e.preventDefault(); showPhoto(photoIndex + 1); }
  if(e.key === 'ArrowLeft') { e.preventDefault(); showPhoto(photoIndex - 1); }
});
$('#fullscreen').hidden = !lightbox.requestFullscreen;
$('#fullscreen').addEventListener('click', async () => {
  try { if(document.fullscreenElement) await document.exitFullscreen(); else await lightbox.requestFullscreen(); }
  catch { $('#fullscreen').hidden = true; }
});
document.addEventListener('fullscreenchange', () => { $('#fullscreen').textContent = document.fullscreenElement ? 'Exit full screen ↙' : 'Full screen ↗'; });
lightbox.addEventListener('close', () => {
  if(document.fullscreenElement) document.exitFullscreen().catch(() => {});
  document.body.classList.remove('locked'); resetZoom(); returnFocus?.focus();
});

const videoDialog = $('#video-dialog');
$$('[data-video]').forEach(a => a.addEventListener('click', e => {
  if (!videoDialog.showModal) return;
  e.preventDefault(); returnFocus = a;
  $('#video-title').textContent = a.dataset.title;
  $('#youtube-link').href = a.href;
  const frame = document.createElement('iframe');
  frame.src = a.dataset.videoProvider === 'drive'
    ? `https://drive.google.com/file/d/${encodeURIComponent(a.dataset.video)}/preview`
    : `https://www.youtube-nocookie.com/embed/${encodeURIComponent(a.dataset.video)}?autoplay=1&rel=0`;
  frame.title = a.dataset.title;
  frame.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
  frame.allowFullscreen = true;
  $('#video-container').replaceChildren(frame);
  videoDialog.showModal(); document.body.classList.add('locked'); $('#close-video').focus();
}));
$('#close-video').addEventListener('click', () => videoDialog.close());
videoDialog.addEventListener('close', () => {
  $('#video-container').replaceChildren(); document.body.classList.remove('locked'); returnFocus?.focus();
});
videoDialog.addEventListener('click', e => { if(e.target === videoDialog) { const r=videoDialog.getBoundingClientRect(); if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom) videoDialog.close(); } });

// Load a shuffled set of true landscapes without blocking the reel or changing an open viewer.
async function loadLandscapes() {
  const response = await fetch('/api/gallery');
  if(!response.ok) return;
  const pool = (await response.json()).items.filter(item=>item.kind==='image');
  const frames = [];
  for(let count=0; pool.length && count<18 && frames.length<6; count+=3){
    const batch = Array.from({length:Math.min(3,pool.length)},()=>pool.splice(Math.floor(Math.random()*pool.length),1)[0]);
    const loaded = await Promise.all(batch.map(async item=>{
      const image=new Image();
      image.src=item.thumbnail;
      try { await image.decode(); } catch { return null; }
      if(image.naturalWidth<=image.naturalHeight) return null;
      return {image,item};
    }));
    frames.push(...loaded.filter(Boolean));
  }
  if(frames.length<4 || lightbox.open || start || rail.contains(document.activeElement) || scrollY>work.offsetTop) return;
  const cards=frames.slice(0,6).map(({image,item},i)=>{
    const card=rail.firstElementChild.cloneNode(true);
    const a=card.querySelector('a');
    image.alt='Spotlight Society photograph '+(i+1);
    a.href=item.thumbnail+'&large=1';
    a.dataset.photo=i;
    a.setAttribute('aria-label','Open photograph '+(i+1));
    card.querySelector('img').replaceWith(image);
    photos[i]={src:a.href,alt:image.alt,caption:''};
    return card;
  });
  rail.replaceChildren(...cards);
  measureStrip();
}
loadLandscapes().catch(()=>{}); // Local landscape photos remain available offline.
