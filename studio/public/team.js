const main=document.querySelector('main'), stage=main.querySelector('.stage');
const articles=[...main.querySelectorAll('article')];
const motion=document.querySelector('#motion'),hint=document.querySelector('#hint');
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
const small=matchMedia('(max-height:539px)');
let paused=reduce.matches, frame=0, active=true, last=0;
const renderers=[];
const tags=[...document.querySelectorAll('li')];
function redraw(){
  if (!frame && active && !document.hidden) frame=requestAnimationFrame(draw);
}
function draw(now){
  frame=0;
  const run=main.offsetHeight-stage.offsetHeight;
  const p=run<=0||paused?0:Math.min(1,Math.max(0,scrollY/run));
  stage.style.setProperty('--p',p);
  tags.forEach((el,i)=>el.classList.toggle('shown',paused||small.matches||run<=0||p>=[0,.28,.59,0,.17,.39,.63,.82][i]));
  if (now-last>30 || paused) {
    renderers.forEach(render=>render(p,paused?0:now/1000));
    last=now;
  }
  if (!paused && renderers.length) redraw();
}
function sync(){
  document.body.classList.toggle('running',!paused);
  motion.textContent=paused?'Play motion':'Pause motion';
  hint.textContent=paused||small.matches?'Drag to rotate':'Scroll to turn ↓';
  redraw();
}
motion.onclick=()=>{paused=!paused;sync()};
reduce.onchange=()=>{paused=reduce.matches;sync()};
small.onchange=sync;
addEventListener('scroll',redraw,{passive:true});
addEventListener('resize',redraw);
document.addEventListener('visibilitychange',redraw);
new IntersectionObserver(([entry])=>{active=entry.isIntersecting;redraw()}).observe(stage);
sync();
try {
  const {character}=await import('/team/characters.js');
  await Promise.all(articles.map(async (article,index)=>{
    renderers.push(await character(article,index,redraw));
    redraw();
  }));
} catch {
  paused=true;
  sync();
  hint.textContent='Team portraits';
  motion.hidden=true;
  document.body.classList.add('still');
}
