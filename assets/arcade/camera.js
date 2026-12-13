// The reader stays inside the original LCD throughout the camera move.
const camera=(()=>{
  const stage=document.querySelector('main');
  const reader=document.querySelector('.reader');
  const root=document.documentElement;
  const chrome=[document.querySelector('header'),document.querySelector('.under')];
  const reduced=matchMedia('(prefers-reduced-motion:reduce)');
  const displays={
    pocket:document.querySelector('.console .screen'),
    station:document.querySelector('.window .screen')
  };
  const menus=[...document.querySelectorAll('.start,.rack,.sign,.printer')];
  let mode,leaving,restY,closing;
  function align(){
    const source=displays[mode];
    const w=source.offsetWidth,h=source.offsetHeight;
    if(!w||!h)return;
    // Use layout coordinates so reversing a transition never compounds its scale.
    let x=w/2,y=h/2;
    for(let el=source;el&&el!==document.body;el=el.offsetParent){
      x+=el.offsetLeft;
      y+=el.offsetTop;
    }
    const vw=root.clientWidth,vh=window.innerHeight;
    const pocket=mode==='pocket';
    const portrait=matchMedia('(max-width:760px) and (orientation:portrait)').matches;
    const targetWidth=vw*(portrait ? .922 : pocket ? .735 : .928);
    const targetHeight=vh*(portrait ? .74 : pocket ? .79 : .76);
    const scale=Math.max(pocket?1.05:1,Math.min(targetWidth/w,targetHeight/h));
    const offset=portrait&&pocket ? Math.min(vh*.076,(vh-h*scale)*.23) : 0;
    // The fixed body keeps the original viewport offset while window.scrollY is zero.
    const dx=vw/2-x,dy=vh/2+restY-y-offset;
    stage.style.transformOrigin=(x-stage.offsetLeft)+'px '+(y-stage.offsetTop)+'px';
    stage.style.setProperty('--pan',dx+'px '+dy+'px');
    stage.style.setProperty('--zoom',scale);
    // Lay out type at its final pixel size. This reciprocal is constant during
    // the move, so the reading surface always fills its parent edge to edge.
    source.style.setProperty('--resolution',scale);
  }
  function release(){
    leaving=null;
    reader.hidden=true;
    const locked=root.hasAttribute('data-lens');
    root.removeAttribute('data-lens');
    root.removeAttribute('data-reading');
    root.style.removeProperty('--rest-top');
    if(locked&&window.scrollY!==restY)window.scrollTo({top:restY,behavior:'instant'});
    for(const el of [...chrome,...menus])el.inert=false;
    for(const property of ['transform-origin','--pan','--zoom']){
      stage.style.removeProperty(property);
    }
  }
  function enter(view){
    leaving=null;
    mode=view;
    if(reader.hidden){
      restY=Math.max(0,window.scrollY);
      root.style.setProperty('--rest-top',-restY+'px');
      root.setAttribute('data-arrived','');
      root.setAttribute('data-lens','');
      // Set the resolution before the first layout of the reader. Otherwise
      // its initial translate resolves to zero on the first visit to a device.
      align();
      displays[mode].append(reader);
      reader.hidden=false;
    }else align();
    for(const el of [...chrome,...menus])el.inert=true;
    reader.inert=false;
    // Establish the resting values before changing the transition target.
    reader.getBoundingClientRect();
    root.setAttribute('data-reading','');
  }
  function leave(target,onEnd){
    reader.inert=true;
    root.removeAttribute('data-reading');
    const finish=()=>{
      if(leaving!==finish)return;
      release();
      target?.focus({preventScroll:true});
      onEnd();
    };
    leaving=finish;
    if(reduced.matches)return finish();
    // A reversed or interrupted flight may be shorter than its CSS duration.
    const moves=[...stage.getAnimations(),...reader.getAnimations()]
      .filter(a=>['translate','scale'].includes(a.transitionProperty));
    if(!moves.length)return finish();
    closing=Promise.allSettled(moves.map(a=>a.finished)).then(finish);
  }
  function realign(){
    if(!reader.hidden&&root.hasAttribute('data-reading'))align();
  }
  window.addEventListener('resize',realign);
  new ResizeObserver(realign).observe(document.querySelector('.shell'));
  return {enter,leave,release,settled:()=>leaving?closing:null};
})();
