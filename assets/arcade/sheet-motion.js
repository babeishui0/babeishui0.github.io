// Both objects live on Station. The URL records the destination only, so Back
// retraces the whole journey even when it takes two flights.
const transfer=(()=>{
  const station=devices.station, pocket=devices.pocket;
  const main=one('main'), sheet=one('.academic'), cover=one('.sheet-cover');
  const content=one('.academic-pages'), link=one('.academic-link');
  const mini=one('.mini'), icon=one('.sheet-slot .mini-sheet');
  const header=one('header'), selector=one('.switch');
  const animations=[];
  let busy=false, stationY=0, width, origin;
  const running=()=>busy;
  const visible=()=>root.hasAttribute('data-academic')?'academic':active;
  const destination=()=>academicRoute()===null?edition():'academic';
  function setSheet(open){
    root.toggleAttribute('data-academic',open);
    if(open)link.setAttribute('aria-current','page');
    else link.removeAttribute('aria-current');
    for(const button of all('[data-mode]')){
      button.setAttribute('aria-pressed',String(!open&&button.dataset.mode===active));
    }
    if(open)academic.show(academicRoute(),true);
    else{
      document.title='Jing Zhang · Juice Station';
      visit.record('station');
    }
  }
  function start(){
    if(academicRoute()===null)return render();
    render('station','');
    setSheet(true);
  }
  function change(mode){
    if(mode===destination()||current||pending||visit.isOpen())return;
    const state={depth:0,fromDevice:destination()};
    try{
      history.pushState(state,'','#'+mode);
    }catch(error){
      if(error.name!=='SecurityError')throw error;
      location.hash='#'+mode;
      return;
    }
    sync();
  }
  function finish(){
    for(const animation of animations)animation.finish();
  }
  window.addEventListener('pagehide',finish);
  reduced.addEventListener('change',finish);
  window.addEventListener('resize',()=>{
    if(busy&&Math.abs(root.clientWidth-width)>32)finish();
  });

  async function fly(from,to,connecting){
    skipBoot();
    const opening=from==='station';
    const paper=from==='academic'||to==='academic';
    const dock=paper?icon:mini;
    const pinned=opening?station:paper?sheet:pocket;
    const moving=paper?cover:pocket;
    const animate=!reduced.matches&&!!moving.animate&&!document.hidden;
    const oldTop=header.getBoundingClientRect().top;
    const oldMenu=selector.getBoundingClientRect().top;
    if(opening&&!connecting){
      stationY=Math.max(0,window.scrollY);
      origin=document.activeElement.closest('.sheet-slot,.pocket-slot')||one('[data-mode=station]');
    }
    width=root.clientWidth;
    root.dataset.arrived='';
    if(animate){
      const box=pinned.getBoundingClientRect();
      pinned.style.setProperty('--from-x',box.left+'px');
      pinned.style.setProperty('--from-y',box.top+'px');
      pinned.style.setProperty('--from-h',box.height+'px');
      root.dataset.transfer=to;
      root.dataset.object=paper?'paper':'pocket';
    }
    if(paper)setSheet(opening);
    else render(to,'');
    if(!opening)measureReceipt();
    // A connecting flight always shows the top of the cabinet. Only an
    // explicit return to Station should restore its previous scroll offset.
    window.scrollTo({top:opening||connecting?0:stationY,behavior:'instant'});
    if(!animate)return;

    // Keep both slots in view on a short landscape screen during the stopover.
    let cabinetScale=1;
    if(connecting){
      const top=station.getBoundingClientRect().top;
      const bottom=one('.pocket-slot .bay').getBoundingClientRect().bottom;
      if(bottom>innerHeight-12&&top<innerHeight-12){
        cabinetScale=(innerHeight-12-top)/(bottom-top);
        station.style.transformOrigin='50% 0';
        station.style.transform='scale('+cabinetScale+')';
      }
    }
    // Measure once after the destination has its final layout. Never scale a
    // scrolling text layer: only the opaque paper cover travels to the shelf.
    const small=dock.getBoundingClientRect(), full=moving.getBoundingClientRect();
    const style=getComputedStyle(dock);
    const angle=paper&&style.transform!=='none'&&window.DOMMatrixReadOnly?new DOMMatrixReadOnly(style.transform):null;
    const rotation=angle?Math.atan2(angle.b,angle.a):0;
    const sx=parseFloat(style.width)*cabinetScale/full.width,sy=parseFloat(style.height)*cabinetScale/full.height;
    const x=small.left-full.left+(small.width-full.width)/2;
    const y=small.top-full.top+(small.height-full.height)/2;
    const folded='translate3d('+x+'px,'+y+'px,0) rotate('+rotation+'rad) scale('+sx+','+sy+')';
    const unfolded='translate3d(0,0,0) rotate(0rad) scale(1,1)';
    const duration=connecting?(opening?610:520):opening?740:650;
    const easing='cubic-bezier(.32,.04,.2,1)';
    function move(el,frames,ease='linear'){
      const animation=el.animate(frames,{duration,easing:ease,fill:'both'});
      animations.push(animation);
    }
    function fade(el,low,high,incoming=true){
      const a=opening?low:1-high,b=opening?high:1-low;
      const opacity=Number(opening===incoming);
      move(el,[{opacity:1-opacity,offset:0},{opacity:1-opacity,offset:a},{opacity,offset:b},{opacity,offset:1}]);
    }
    try{
      const fold={transform:folded,easing},flat={transform:unfolded,easing};
      // Hold the flat shape while ink is visible. The content never extends
      // beyond a shrinking edge and the cover never becomes translucent midair.
      const frames=opening?[fold,flat]:[flat,fold];
      if(paper)frames.splice(1,0,{...flat,offset:opening ? .71 : .29});
      move(moving,frames);
      fade(station,.13,.65,false);
      fade(dock,.055,.085,false);
      fade(moving,.005,.055);
      if(paper){
        fade(one('.sheet-cover .mini-sheet'),.12,.52,false);
        fade(content,.71,.98);
      }else if(opening&&!location.hash.includes('/')){
        boot();
      }else{
        fade(one('.pixels>.splash'),.31,.55,false);
        fade(one('.start'),.48,.93);
      }
      for(const [el,before] of [[header,oldTop],[selector,oldMenu]]){
        const dy=before-el.getBoundingClientRect().top;
        if(Math.abs(dy)>1){
          move(el,[{translate:'0 '+dy+'px'},{translate:'0 0'}],easing);
          if(Math.abs(dy)>24)fade(el,.42,.8);
        }
      }
      if(!root.hasAttribute('data-boot'))music.cue(opening?paper?'paper':'boot':'back');
      await Promise.allSettled(animations.map(animation=>animation.finished));
    }finally{
      for(const a of animations)a.cancel();
      animations.length=0;
      if(cabinetScale!==1){
        station.style.removeProperty('transform');
        station.style.removeProperty('transform-origin');
      }
      root.removeAttribute('data-transfer');
      root.removeAttribute('data-object');
      for(const name of ['--from-x','--from-y','--from-h'])pinned.style.removeProperty(name);
    }
  }
  async function sync(){
    if(busy)return;
    if(visit.isOpen())one('.souvenir').close();
    if(pending)clearOrder();
    if(visible()!==destination()){
      busy=true;
      skipBoot();
      main.inert=true;
      try{
        if(current)render(active,'');
        const closing=camera.settled();
        if(closing)await closing;
        let connecting=false;
        while(visible()!==destination()){
          const from=visible(), target=destination();
          const via=from!=='station'&&target!=='station';
          await fly(from,via?'station':target,via||connecting);
          connecting=via;
        }
      }finally{
        main.inert=false;
        busy=false;
      }
      const target=visible()==='academic'?one('.academic .is-current .leave')||one('.wordmark'):
        active==='station'&&origin?origin:one('[data-mode="'+active+'"]');
      target.focus({preventScroll:true});
    }
    if(academicRoute()!==null)academic.show(academicRoute());
    else render();
  }
  return {start,sync,change,running};
})();
