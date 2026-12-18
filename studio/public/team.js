const main=document.querySelector('main'), stage=main.querySelector('.stage');
const articles=[...main.querySelectorAll('article')];
const motion=document.querySelector('#motion'),hint=document.querySelector('#hint');
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
const small=matchMedia('(max-height:539px)');
let paused=reduce.matches||small.matches, frame=0, active=true, last=0;
const renderers=[];
const beats=[[0,.24,.58],[0,.14,.38,.67,.86],[0]];
let progress=0, previous=0;
function redraw(){
  if (!frame && active && !document.hidden) frame=requestAnimationFrame(draw);
}
function draw(now){
  frame=0;
  const run=main.offsetHeight-stage.offsetHeight;
  const target=run<=0||paused||small.matches?0:Math.min(1,Math.max(0,scrollY/run));
  const dt=Math.min(80,now-previous);
  previous=now;
  progress+= (target-progress)*(1-Math.exp(-dt/85));
  if (paused || Math.abs(progress-target)<.0005) progress=target;
  const p=progress;
  stage.style.setProperty('--p',p);
  articles.forEach((article,i)=>{
    const phase=(i%2?-1:1)*Math.sin(p*Math.PI*4);
    article.style.setProperty('--beam',phase*10+'deg');
    article.style.setProperty('--pool',1+phase*.25);
    article.style.setProperty('--shift',phase*9+'px');
    article.style.setProperty('--depth',1-Math.max(0,-phase)*.14);
    const visible=paused||small.matches||run<=0?beats[i].length:beats[i].filter(at=>p>=at).length;
    article.querySelectorAll('li').forEach((tag,j)=>{
      tag.classList.toggle('shown',j<visible);
      tag.classList.toggle('latest',j===visible-1 && p<.98);
    });
  });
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
small.onchange=()=>{paused=small.matches||reduce.matches;sync()};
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
  hint.textContent='Memo, Joe & Martin';
  motion.hidden=true;
  document.body.classList.add('still');
}
