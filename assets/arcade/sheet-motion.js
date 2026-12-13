// Pin the outgoing object only. The page header, switch and sky stay on the stage.
const sheetMotion=(()=>{
  const sheet=one('.academic');
  const art=one('.sheet-art');
  const content=one('.academic-pages');
  const link=one('.academic-link');
  const controls=all('[data-mode]');
  let flight,pinned,scrollY=0,source,returnFocus,stageWidth;
  function finish(){
    if(!flight)return;
    const animations=flight;
    flight=null;
    for(const animation of animations)animation.cancel();
    root.removeAttribute('data-sheet-motion');
    for(const key of ['--sheet-x','--sheet-y','--sheet-h'])pinned.style.removeProperty(key);
    pinned=null;
  }
  function change(open,instant=false){
    finish();
    const device=devices[active];
    const station=active==='station';
    const animate=!instant&&!reduced.matches&&sheet.animate&&!root.hasAttribute('data-lens');
    if(open){
      scrollY=window.scrollY;
      source=active;
      returnFocus=document.activeElement.closest('.sheet-slot,.academic-link')||link;
    }
    root.dataset.arrived='';
    if(animate){
      pinned=open?device:sheet;
      const rect=pinned.getBoundingClientRect();
      pinned.style.setProperty('--sheet-x',rect.left+'px');
      pinned.style.setProperty('--sheet-y',rect.top+'px');
      pinned.style.setProperty('--sheet-h',rect.height+'px');
      root.dataset.sheetMotion=open?'in':'out';
    }
    root.toggleAttribute('data-academic',open);
    if(open)link.setAttribute('aria-current','page');
    else link.removeAttribute('aria-current');
    for(const control of controls)control.setAttribute('aria-pressed',String(!open&&control.dataset.mode===active));
    for(const item of Object.values(devices))item.inert=open;
    sheet.inert=!open;
    window.scrollTo({top:!open&&active===source?scrollY:0,behavior:'instant'});
    if(!open&&!current){
      const target=returnFocus?.getClientRects().length&&active===source?returnFocus:one('[data-mode="'+active+'"]');
      target.focus({preventScroll:true});
    }
    if(!instant)music.cue(open?'paper':'back');
    if(!animate)return;
    stageWidth=root.clientWidth;
    const small=one(station?'.sheet-slot .mini-sheet':'.pixels').getBoundingClientRect();
    const full=sheet.getBoundingClientRect();
    const dx=small.left-full.left+(small.width-full.width)/2;
    const dy=small.top-full.top+(small.height-full.height)/2;
    const dock='translate3d('+dx+'px,'+dy+'px,0) rotate('+(station?-4:0)+'deg) scale('+small.width/full.width+','+small.height/full.height+')';
    const duration=open?905:790;
    const easing=open?'cubic-bezier(.32,.04,.15,1)':'cubic-bezier(.42,.02,.19,1)';
    flight=[];
    function move(el,frames){
      const path=open?frames:frames.slice().reverse().map(f=>({...f,offset:1-f.offset}));
      const animation=el.animate(path,{duration,easing,fill:'both'});
      flight.push(animation);
      return animation;
    }
    if(station)move(art,[{opacity:1,offset:0},{opacity:1,offset:.12},{opacity:0,offset:.56},{opacity:0,offset:1}]);
    move(device,[
      {transform:'scale(1)',opacity:1,offset:0},
      {transform:'scale(1.045)',opacity:0,offset:.82},
      {transform:'scale(1.045)',opacity:0,offset:1}
    ]);
    move(content,[{opacity:0,offset:0},{opacity:0,offset:.2},{opacity:1,offset:.78},{opacity:1,offset:1}]);
    const run=move(sheet,[
      {transform:dock,opacity:station?1:0,offset:0},
      {opacity:1,offset:.25},
      {transform:'translate3d(0,0,0) rotate(0deg) scale(1,1)',opacity:1,offset:1}
    ]);
    run.onfinish=()=>{if(flight?.includes(run))finish()};
  }
  window.addEventListener('pagehide',finish);
  // Mobile browser bars can resize the viewport without moving the shelf.
  window.addEventListener('resize',()=>{
    if(flight&&Math.abs(root.clientWidth-stageWidth)>32)finish();
  });
  reduced.addEventListener('change',finish);
  return {change,finish};
})();
