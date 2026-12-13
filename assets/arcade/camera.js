// The reader lives inside the original LCD. Only the device stage travels.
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
  let mode,finishTimer,restY;
  function align(){
    const source=displays[mode];
    const w=source.offsetWidth,h=source.offsetHeight;
    if(!w||!h)return;
    // Use layout coordinates so reversing a transition never compounds its scale.
    let x=w/2,y=h/2;
    for(let el=source;el;el=el.offsetParent){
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
    const dx=vw/2+window.scrollX-x,dy=vh/2+window.scrollY-y-offset;
    stage.style.transformOrigin=(x-stage.offsetLeft)+'px '+(y-stage.offsetTop)+'px';
    stage.style.setProperty('--dolly','translate3d('+dx+'px,'+dy+'px,0) scale('+scale+')');
    // Lay out type at its final pixel size. This reciprocal is constant during
    // the move, so the reading surface always fills its parent edge to edge.
    source.style.setProperty('--resolution',scale);
  }
  function release(){
    clearTimeout(finishTimer);
    reader.hidden=true;
    root.removeAttribute('data-lens');
    root.removeAttribute('data-reading');
    for(const el of [...chrome,...menus])el.inert=false;
    stage.style.removeProperty('transform-origin');
    stage.style.removeProperty('--dolly');
  }
  function enter(view){
    clearTimeout(finishTimer);
    mode=view;
    if(reader.hidden){
      restY=window.scrollY;
      root.setAttribute('data-lens','');
      displays[mode].append(reader);
      reader.hidden=false;
    }
    align();
    for(const el of [...chrome,...menus])el.inert=true;
    reader.inert=false;
    stage.getBoundingClientRect();
    root.setAttribute('data-reading','');
  }
  function leave(target,onEnd){
    reader.inert=true;
    root.removeAttribute('data-reading');
    for(const el of [...chrome,...menus])el.inert=false;
    target?.focus({preventScroll:true});
    const finish=()=>{
      release();
      if(restY!==window.scrollY)window.scrollTo({top:restY,behavior:'instant'});
      onEnd();
    };
    if(reduced.matches)finish();
    else finishTimer=setTimeout(finish,740);
  }
  function realign(){
    if(!reader.hidden&&root.hasAttribute('data-reading'))align();
  }
  window.addEventListener('resize',realign);
  new ResizeObserver(realign).observe(document.querySelector('.shell'));
  return {enter,leave,release};
})();
