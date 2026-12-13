// Storage is optional, including when this page is opened directly from disk.
const bookmarks=(()=>{
  const button=one('.resume');
  const key='juice.reading.v1';
  let mark,timer;
  try{mark=JSON.parse(localStorage.getItem(key))}catch{}
  const readable=doc=>doc&&(doc.group==='paper'||doc.group==='post'||doc.path==='cv/full');
  if(!readable(pages.get(mark?.path))||!Number.isFinite(mark.ratio))mark=null;
  function save(doc){
    clearTimeout(timer);
    if(!readable(doc)||doc.body.inert||!doc.body.isConnected)return;
    remember(doc);
    mark={path:doc.path,ratio:doc.ratio,large:reader.classList.contains('large')};
    try{localStorage.setItem(key,JSON.stringify(mark))}catch{}
  }
  function show(){
    button.hidden=!mark;
    if(!mark)return;
    const title=pages.get(mark.path).title;
    button.title='Continue · '+title;
    button.setAttribute('aria-label','Continue reading '+title);
  }
  function schedule(doc){
    clearTimeout(timer);
    timer=setTimeout(()=>{if(current===doc)save(doc)},175);
  }
  button.onclick=()=>{
    if(!mark)return;
    const doc=pages.get(mark.path);
    doc.width=-1;
    doc.ratio=mark.ratio;
    reader.classList.toggle('large',!!mark.large);
    const scale=one('.zoom');
    scale.setAttribute('aria-pressed',String(!!mark.large));
    scale.setAttribute('aria-label',mark.large?'Standard text':'Larger text');
    scale.title=scale.getAttribute('aria-label')+' (A)';
    go('pocket',mark.path);
  };
  function restoreSaved(doc){
    if(!doc||mark?.path!==doc.path||doc.body.isConnected||doc.width)return;
    doc.ratio=mark.ratio;
  }
  window.addEventListener('pagehide',()=>save(current));
  document.addEventListener('visibilitychange',()=>{if(document.hidden)save(current)});
  return {show,save,schedule,restoreSaved};
})();

const flip=one('.flip');
function flipSign(){
  if(current||pending)return;
  const flipped=one('.sign').classList.toggle('flipped');
  one('.sign .hud').inert=flipped;
  one('.credentials').inert=!flipped;
  flip.setAttribute('aria-pressed',String(flipped));
  flip.title=flipped?'Show profile':'Show education';
  flip.setAttribute('aria-label',flip.title);
  music.cue('move');
}
one('.sign').onclick=e=>{if(!e.target.closest('a'))flipSign()};

let bootTimer;
function boot(){
  clearTimeout(bootTimer);
  if(reduced.matches||current){skipBoot();return}
  root.setAttribute('data-boot','');
  music.cue('boot');
  bootTimer=setTimeout(()=>root.removeAttribute('data-boot'),1370);
}
function skipBoot(){
  clearTimeout(bootTimer);
  root.removeAttribute('data-boot');
}
one('.console').addEventListener('pointerdown',skipBoot,{capture:true});

// Use the actual Pocket as the travelling object. Only its title screen
// fades, so the controls stay attached throughout both directions.
const transfer=(()=>{
  const main=one('main');
  const shelf=one('.mini');
  const pocket=devices.pocket;
  const station=devices.station;
  const controls=one('.under');
  let animations=[],source,savedY=0;
  const running=()=>!!source;
  function reset(){
    if(!source)return;
    for(const animation of animations)animation.cancel();
    animations=[];
    source.style.removeProperty('--from-x');
    source.style.removeProperty('--from-y');
    source=null;
    root.removeAttribute('data-transfer');
    main.inert=controls.inert=false;
  }
  function move(el,frames,duration,easing='ease-in-out',delay=0){
    const anim=el.animate(frames,{duration,easing,delay,fill:'both'});
    animations.push(anim);
    return anim;
  }
  function showShelf(){
    const rect=shelf.getBoundingClientRect();
    if(rect.top<0||rect.bottom>innerHeight){
      const top=window.scrollY+rect.top+(rect.height-innerHeight)/2;
      window.scrollTo({top,behavior:'instant'});
    }
  }
  function change(mode,fromHistory=false){
    if(active===mode||pending||current||running())return;
    skipBoot();
    const opening=mode==='pocket';
    const animate=!reduced.matches&&main.animate&&!root.hasAttribute('data-lens');
    root.setAttribute('data-arrived','');
    if(opening){
      showShelf();
      savedY=window.scrollY;
    }
    if(animate){
      source=devices[active];
      const rect=source.getBoundingClientRect();
      source.style.setProperty('--from-x',rect.left+'px');
      source.style.setProperty('--from-y',rect.top+'px');
      main.inert=controls.inert=true;
      root.dataset.transfer=mode;
    }
    if(fromHistory)render();
    else go(mode);
    if(!opening){
      window.scrollTo({top:savedY,behavior:'instant'});
      showShelf();
    }
    const target=one('[data-mode="'+mode+'"]');
    if(!animate||active!==mode){
      reset();
      if(active===mode)target.focus({preventScroll:true});
      return;
    }
    const small=shelf.getBoundingClientRect();
    const full=pocket.getBoundingClientRect();
    const cabinet=station.getBoundingClientRect();
    const x=small.left-full.left,y=small.top-full.top;
    const sx=small.width/full.width,sy=small.height/full.height;
    const dock='translate3d('+x+'px,'+y+'px,0) scale('+sx+','+sy+')';
    const origin=(small.left+small.width/2-cabinet.left)+'px '+(small.top+small.height/2-cabinet.top)+'px';
    const duration=opening?950:850;
    const frames=[{transform:dock},{transform:'translate3d(0,0,0) scale(1)'}];
    const backdrop=[
      {transformOrigin:origin,transform:'scale(1)',opacity:1},
      {transformOrigin:origin,transform:'scale(1.08)',opacity:0}
    ];
    move(station,opening?backdrop:backdrop.reverse(),opening?720:660);
    const splash=one('.pixels>.splash');
    const menu=one('.start');
    const fadeIn=[{opacity:0},{opacity:1}];
    move(opening?splash:menu,[{opacity:1},{opacity:0}],opening?195:150,'ease-in-out',opening?375:0);
    move(opening?menu:splash,fadeIn,opening?345:185,'ease-out',opening?565:145);
    move(one('.hints'),fadeIn,320,'ease-out',duration-320);
    music.cue(opening?'boot':'back');
    const flight=move(pocket,opening?frames:frames.reverse(),duration,opening?'cubic-bezier(.32,.04,.15,1)':'cubic-bezier(.42,.02,.19,1)');
    flight.onfinish=()=>{
      if(!animations.includes(flight))return;
      reset();
      target.focus({preventScroll:true});
    };
  }
  return {change,reset,running};
})();
all('[data-mode]').forEach(b=>b.onclick=()=>{
  if(root.hasAttribute('data-academic'))return academic.exit(b.dataset.mode);
  sheetMotion.finish();
  transfer.change(b.dataset.mode);
});
function navigate(){
  if(academic.sync())return;
  const mode=edition();
  if(active===mode&&!location.hash.includes('/')&&!current)return;
  sheetMotion.finish();
  transfer.reset();
  if(mode!==active&&!current&&!pending&&!location.hash.includes('/'))transfer.change(mode,true);
  else render();
}
window.addEventListener('popstate',navigate);
window.addEventListener('hashchange',navigate);
window.addEventListener('pagehide',transfer.reset);
window.addEventListener('resize',transfer.reset);
window.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&transfer.running()){
    transfer.reset();
    e.preventDefault();
  }
  if(e.key.startsWith('Arrow'))skipBoot();
},true);

for(const button of all('[data-dir]')){
  let delay,repeat,held=false;
  const stop=()=>{
    clearTimeout(delay);
    clearInterval(repeat);
    button.classList.remove('pressed');
  };
  button.onpointerdown=e=>{
    if(e.button!==0||!e.isPrimary)return;
    held=false;
    button.setPointerCapture(e.pointerId);
    delay=setTimeout(()=>{
      held=true;
      button.classList.add('pressed');
      move(button.dataset.dir);
      repeat=setInterval(()=>move(button.dataset.dir),current?365:165);
    },340);
  };
  button.onlostpointercapture=button.onpointercancel=button.onpointerup=stop;
  button.onclick=e=>{if(!held||e.detail===0)move(button.dataset.dir);held=false};
  window.addEventListener('blur',stop);
}
let bonusTimer;
function bonus(){
  if(current||pending||transfer.running()||visit.isOpen()||root.hasAttribute('data-sheet-motion'))return;
  const badge=one('.bonus');
  clearTimeout(bonusTimer);
  badge.hidden=false;
  if(!reduced.matches&&badge.animate){
    for(const a of badge.getAnimations())a.cancel();
    badge.animate([{transform:'translateY(10px) scale(.75)',opacity:0},{transform:'translateY(-8px) scale(1)',opacity:1,offset:.2},{transform:'translateY(-12px)',opacity:1,offset:.8},{transform:'translateY(-22px)',opacity:0}],{duration:1550,fill:'both'});
  }
  one('#notice').textContent='King of Juice!';
  music.cue('bonus');
  bonusTimer=setTimeout(()=>badge.hidden=true,1550);
}
all('.secret').forEach(b=>b.onclick=bonus);
let sequence='';
window.addEventListener('keydown',e=>{
  if(root.hasAttribute('data-academic')||visit.isOpen()||current||e.repeat||e.metaKey||e.ctrlKey||e.altKey||e.target.matches('select,textarea'))return;
  sequence=(sequence+e.key.toLowerCase()).slice(-5);
  if(sequence==='juice')bonus();
});
render();
academic.sync(true);
if(root.hasAttribute('data-boot'))boot();
