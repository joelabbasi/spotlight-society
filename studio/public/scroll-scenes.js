// Keep each section in normal flow when motion is disabled or content needs extra room.
(() => {
  const motion = matchMedia('(prefers-reduced-motion: no-preference)');
  const clamp = x => Math.max(0, Math.min(1, x));
  const ease = x => { x=clamp(x); return x*x*(3-2*x); };
  const scenes = [];
  let raf=0, previous=0;
  const schedule = () => { if (!raf && motion.matches) raf=requestAnimationFrame(draw); };
  function scene(selector, distance, setup) {
    const el=document.querySelector(selector);
    const wrap=document.createElement('div');
    wrap.className='sequence';
    el.before(wrap);
    wrap.append(el);
    scenes.push({el,wrap,distance,setup,value:null,velocity:0});
  }
  scene('.campaign',1.18,el=>{
    const photo=el.querySelector('.pour'), copy=el.querySelector('.pitch');
    const w=photo.offsetWidth,h=photo.offsetHeight;
    const dx=el.clientWidth/2-photo.offsetLeft-w/2;
    const dy=el.clientHeight/2-photo.offsetTop-h/2;
    const scale=Math.max(el.clientWidth/w,el.clientHeight/h);
    return p=>{
      const open=ease((p-.12)/.88);
      photo.style.transform=`translate3d(${dx*open}px,${dy*open}px,0) scale(${1+(scale-1)*open})`;
      copy.style.transform=`translate3d(${-65*open}%,${-20*open}%,0) scale(${1-.25*open})`;
      copy.style.opacity=1-ease(open*2.4);
      el.style.setProperty('--open',open);
    };
  });
  const work=document.querySelector('#work');
  // Expand the wall before the browser tries to focus a magnified, offscreen print.
  document.addEventListener('keydown',event=>{
    if(event.key==='Tab')work.classList.add('keyboard-wall');
    if(['PageUp','PageDown','Home','End','ArrowUp','ArrowDown',' '].includes(event.key)){
      work.classList.remove('keyboard-wall');
    }
  });
  for(const type of ['wheel','touchmove']){
    addEventListener(type,()=>work.classList.remove('keyboard-wall'),{passive:true});
  }
  scene('#work',1.65,el=>{
    const center=el.querySelector('.spotlight-print');
    // Measure the unscaled print. Include its rim and curved corners in the overscan.
    const fill=1.08*Math.max(el.clientWidth/center.clientWidth,el.clientHeight/center.clientHeight);
    return p=>{
      const reveal=ease((p-.075)/.82);
      // Equal changes in log scale feel like a continuous camera move.
      el.style.setProperty('--magnification',Math.pow(fill,1-reveal));
      el.style.setProperty('--title',1-ease((p-.05)/.24));
      el.style.setProperty('--gallery',ease((p-.76)/.16));
      el.classList.toggle('wall-open',p>.84);
    };
  });
  scene('#film',1.1,el=>{
    const cards=[...el.querySelectorAll('.film-card')];
    const mobile=cards[0].offsetTop!==cards[1].offsetTop;
    return p=>{
      cards.forEach((card,i)=>{
        const side=i-1;
        const stack=.89*(1-ease((p-.08*i)/.52));
        const focus=Math.sin(Math.PI*clamp((p-.58)/.42));
        card.style.transform=`translate3d(${-side*stack*(mobile?0:88)}%,${mobile?-side*stack*86:stack*(side?9:-5)-focus*side*6}%,0) rotate(${side*stack*11}deg) scale(${1-stack*.14})`;
      });
      el.style.setProperty('--fan',ease(p/.65));
    };
  });
  scene('.web-section',.98,el=>{
    const desktop=el.querySelector('.browser-demo'), phone=el.querySelector('.phone');
    const dx=el.clientWidth/2-desktop.offsetLeft-desktop.offsetWidth/2;
    const dy=el.clientHeight/2-desktop.offsetTop-desktop.offsetHeight/2;
    return p=>{
      const unfold=1-ease(p/.68),slide=1-ease((p-.34)/.58);
      desktop.style.transform=`translate3d(${dx*unfold}px,${dy*unfold}px,0) perspective(1200px) rotateX(${unfold*24}deg) rotateY(${-9*(1-unfold)}deg) scale(${1+unfold*(el.clientWidth<701?.15:.38)})`;
      phone.style.transform=`translate3d(${slide*145}%,${slide*55}%,0) rotate(${slide*28}deg)`;
      phone.style.opacity=1-slide;
      el.style.setProperty('--unfold',unfold);
    };
  });
  function measure(){
    for(const s of scenes){
      s.wrap.classList.remove('pinned');
      s.wrap.style.height='';
      for(const node of [s.el,...s.el.querySelectorAll('.pour,.pitch,.film-card,.browser-demo,.phone')]){
        for(const key of ['transform','opacity','--open','--fan','--unfold'])node.style.removeProperty(key);
      }
      s.paint=null;
      if(!motion.matches || innerHeight<540)continue;
      s.wrap.classList.add('pinned');
      const height=s.el.offsetHeight;
      if(height>innerHeight+2){s.wrap.classList.remove('pinned');continue;}
      s.run=Math.round(height*s.distance);
      s.wrap.style.height=height+s.run+'px';
      s.paint=s.setup(s.el);
      s.value=null;s.velocity=0;
    }
    schedule();
  }
  function draw(now){
    raf=0;
    if(!motion.matches)return;
    const dt=Math.min(.08,(now-previous)/1000);
    previous=now;
    let moving=false;
    for(const s of scenes){
      if(!s.paint)continue;
      const top=s.wrap.getBoundingClientRect().top;
      const goal=clamp(-top/s.run);
      if(s.value===goal && !s.velocity)continue;
      // Critically damped spring carries velocity when the user reverses direction.
      if(s.value===null || Math.abs(top)>s.run+innerHeight || s.el.matches(':focus-within')){
        s.value=goal;s.velocity=0;
      }
      const delta=s.value-goal, slope=s.velocity+26*delta, decay=Math.exp(-26*dt);
      s.value=goal+(delta+slope*dt)*decay;
      s.velocity=(s.velocity-26*slope*dt)*decay;
      if(Math.abs(goal-s.value)<.0005 && Math.abs(s.velocity)<.01){s.value=goal;s.velocity=0;}
      else moving=true;
      s.paint(clamp(s.value));
    }
    if(moving)schedule();
  }
  let width=innerWidth,height=innerHeight;
  addEventListener('resize',()=>{
    if(width===innerWidth && Math.abs(height-innerHeight)<125 && matchMedia('(pointer:coarse)').matches)return;
    width=innerWidth;height=innerHeight;measure();
  });
  addEventListener('scroll',schedule,{passive:true});
  motion.addEventListener('change',measure);
  document.fonts.ready.then(measure);
  measure();
})();
