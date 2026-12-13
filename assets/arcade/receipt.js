// Print from the bottom of the roll. The newest item stays next to the torn edge.
function mountReceipt(printer,news,open){
  const receipt=printer.querySelector('.receipt');
  const machine=printer.closest('.machine');
  const roll=printer.querySelector('.paper-roll');
  const list=roll.querySelector('ol');
  const feed=printer.querySelector('.feed');
  const compact=matchMedia('(max-width:760px)');
  const reduced=matchMedia('(prefers-reduced-motion:reduce)');
  const entries=[...news.children];
  list.style.setProperty('--number',entries.length+1);
  for(const entry of entries.reverse()){
    const row=document.createElement('li');
    row.append(...entry.cloneNode(true).childNodes);
    for(const link of row.querySelectorAll('a[data-route]')){
      link.href='#station/'+link.dataset.route;
      link.draggable=false;
      link.onclick=e=>{
        if(e.metaKey||e.ctrlKey||e.altKey||e.shiftKey)return;
        e.preventDefault();
        open(link);
      };
    }
    list.append(row);
  }
  const rows=[...list.children];
  feed.hidden=rows.length<=2;

  let initial=0,limit=0,travel=0,position=0,target=0,frame=0,lastTime=0;
  let bounds=[],drag;
  const clamp=value=>Math.max(0,Math.min(limit,value));
  function draw(){
    const height=initial+Math.min(position,travel);
    const offset=limit-position;
    roll.style.height=height+'px';
    list.style.transform='translateY('+(-offset)+'px)';
    for(const {row,top,bottom} of bounds){
      const hidden=bottom<=offset+.5||top>=offset+height-.5;
      if(row.inert!==hidden)row.inert=hidden;
    }
    const full=position>=limit-.5;
    feed.setAttribute('aria-expanded',String(full));
    const text=full?'Roll back':compact.matches?'Pull for more':'Scroll or pull';
    if(feed.firstElementChild.textContent!==text)feed.firstElementChild.textContent=text;
  }
  function measure(){
    if(!printer.clientWidth)return;
    const fraction=limit?position/limit:0;
    const goal=limit?target/limit:0;
    // Fractional line heights can leave an earlier story focusable above the slot.
    bounds=rows.map((row,i)=>({row,top:row.offsetTop,bottom:rows[i+1]?.offsetTop??list.offsetHeight}));
    limit=bounds[rows.length-2]?.top??0;
    initial=list.offsetHeight-limit;
    const trim=receipt.offsetHeight-roll.offsetHeight;
    const unit=parseFloat(getComputedStyle(printer).fontSize);
    printer.style.setProperty('--rest-height',(initial+trim)+'px');
    // Allow a little overhang below the case. Long archives feed through
    // a fixed opening without moving the shelf or the camera's origin.
    const next=limit-(bounds[rows.length-3]?.top??0);
    const paperSpace=Math.min(limit,Math.max(next,unit*26));
    machine.style.setProperty('--paper-space',paperSpace+'px');
    const minimum=initial+trim+Math.max(unit*6,Math.min(next,unit*23)-unit*4.5);
    printer.style.setProperty('--minimum',Math.ceil(minimum)+'px');
    const available=printer.clientHeight-trim;
    travel=compact.matches?paperSpace:Math.min(limit,Math.max(0,available-initial+unit*5));
    position=limit*fraction;
    target=limit*goal;
    draw();
  }
  function advance(now){
    const dt=lastTime?Math.min(now-lastTime,60):16;
    lastTime=now;
    position+=(target-position)*(1-Math.exp(-dt/84));
    if(reduced.matches||Math.abs(position-target)<.4)position=target;
    draw();
    if(position!==target)frame=requestAnimationFrame(advance);
    else{
      frame=lastTime=0;
      printer.classList.remove('printing');
    }
  }
  function pull(value){
    target=clamp(value);
    if(!frame){
      music.cue('paper');
      printer.classList.add('printing');
      frame=requestAnimationFrame(advance);
    }
  }
  printer.addEventListener('wheel',e=>{
    if(e.ctrlKey||e.metaKey||!e.deltaY||Math.abs(e.deltaX)>Math.abs(e.deltaY))return;
    const delta=e.deltaY*(e.deltaMode===1?20:e.deltaMode===2?initial:1);
    const next=clamp(target+delta);
    if(next===target&&!frame)return;
    e.preventDefault();
    pull(next);
  },{passive:false});

  // Leave vertical page scrolling available on touch screens except on the grip.
  receipt.onpointerdown=e=>{
    if(!e.isPrimary||e.button!==0||e.pointerType==='touch'&&!feed.contains(e.target))return;
    drag={id:e.pointerId,y:e.clientY,start:position};
  };
  receipt.onpointermove=e=>{
    if(e.pointerId!==drag?.id||!e.buttons)return;
    const distance=e.clientY-drag.y;
    if(!drag.moved){
      if(Math.abs(distance)<4)return;
      drag.moved=true;
      receipt.setPointerCapture(e.pointerId);
      receipt.classList.add('pulling');
    }
    pull(drag.start+distance);
  };
  function endDrag(e){
    if(e.pointerId!==drag?.id)return;
    receipt.classList.remove('pulling');
    if(drag.moved&&e.type==='pointerup'){
      // Settle at an entry boundary when the user releases the paper.
      const down=target>drag.start;
      const stops=down?[...bounds].reverse():bounds;
      const edge=stops.find(b=>down?b.top<=limit-target:b.top>=limit-target);
      if(edge)pull(limit-edge.top);
    }
    drag=null;
  }
  receipt.onpointerup=endDrag;
  receipt.onpointercancel=endDrag;
  feed.onclick=()=>pull(target>=limit-.5?0:limit);
  printer.onkeydown=e=>{
    const moves={ArrowDown:52,ArrowUp:-52,PageDown:initial,PageUp:-initial,Home:-limit,End:limit};
    if(e.key in moves){
      e.preventDefault();
      pull(target+moves[e.key]);
    }
  };
  new ResizeObserver(measure).observe(list);
  window.addEventListener('resize',measure);
  document.fonts.ready.then(measure);
  measure();
  return measure;
}
