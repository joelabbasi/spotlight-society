(() => {
  const stage = document.querySelector('.viewer-stage, .media-stage');
  if (!stage) return;
  const dialog = stage.closest('dialog');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let drag, suppress = false;
  const animate = (from, opacity = 1) => {
    if (!reduced.matches) stage.animate([{transform:from,opacity},{transform:'none',opacity:1}],
      {duration:350,easing:'cubic-bezier(.18,.84,.24,1)'});
  };
  dialog.addEventListener('toggle', () => {
    if (!dialog.open) return;
    const origin = document.querySelector('body.gallery-page') ? activeTrigger : returnFocus;
    if (!origin) return;
    const box = origin.getBoundingClientRect();
    const area = stage.getBoundingClientRect();
    animate('translate('+(box.x+box.width/2-area.x-area.width/2)+'px,'+
      (box.y+box.height/2-area.y-area.height/2)+'px) scale('+Math.min(1,box.width/area.width)+')',.35);
  });
  stage.addEventListener('click', e => {
    if (suppress) {e.preventDefault(); e.stopImmediatePropagation(); suppress=false;}
  },true);
  function clear(){
    drag=null;
    stage.style.transform='';
    stage.style.opacity='';
  }
  dialog.addEventListener('close',clear);
  stage.addEventListener('pointercancel',clear);
  stage.addEventListener('pointerdown', e => {
    if(!e.isPrimary){clear();return;}
    suppress=false;
    if(e.button!==0 || stage.classList.contains('zoomed') || !stage.querySelector('img')) return;
    stage.getAnimations().forEach(a=>a.cancel());
    drag={id:e.pointerId,x:e.clientX,y:e.clientY};
  });
  stage.addEventListener('pointermove', e => {
    if(!drag || drag.id!==e.pointerId)return;
    const dx=e.clientX-drag.x, dy=e.clientY-drag.y;
    if(!drag.axis){
      if(Math.hypot(dx,dy)<9)return;
      drag.axis=Math.abs(dx)>Math.abs(dy)?'X':'Y';
      stage.setPointerCapture(e.pointerId);
      suppress=true;
    }
    drag.delta=drag.axis==='X'?dx:dy;
    if(!reduced.matches)stage.style.transform='translate'+drag.axis+'('+drag.delta+'px)';
    stage.style.opacity=Math.max(.38,1-Math.abs(drag.delta)/480);
  });
  stage.addEventListener('pointerup', e=>{
    if(!drag || drag.id!==e.pointerId)return;
    const {axis,delta}=drag;
    const {transform,opacity}=stage.style;
    clear();
    if(!axis)return;
    if(Math.abs(delta)<60){animate(transform,Number(opacity));return;}
    if(axis==='Y'){dialog.close();return;}
    dialog.querySelector(delta<0?'#next-photo, #next-media':'#prev-photo, #previous-media').click();
    animate('translateX('+(delta<0?12:-12)+'%)',.45);
  });
})();
