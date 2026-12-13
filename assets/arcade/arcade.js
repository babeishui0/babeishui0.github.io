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
  bootTimer=setTimeout(skipBoot,2200);
}
function skipBoot(){
  clearTimeout(bootTimer);
  root.removeAttribute('data-boot');
}
one('.boot').addEventListener('animationend',e=>{if(e.animationName==='boot-screen')skipBoot()});
one('.console').addEventListener('pointerdown',skipBoot,{capture:true});

all('[data-mode]').forEach(b=>b.onclick=()=>transfer.change(b.dataset.mode));
window.addEventListener('popstate',transfer.sync);
window.addEventListener('hashchange',transfer.sync);
window.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&transfer.running()){
    e.preventDefault();
    transfer.change('station');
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
    if(e.button!==0||!e.isPrimary||game.active())return;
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
  if(current||pending||game.active()||transfer.running()||visit.isOpen())return;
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
  if(transfer.running()||root.hasAttribute('data-academic')||visit.isOpen()||current||e.repeat||e.metaKey||e.ctrlKey||e.altKey||e.target.matches('select,textarea'))return;
  sequence=(sequence+e.key.toLowerCase()).slice(-5);
  if(sequence==='juice')bonus();
});
transfer.start();
if(root.hasAttribute('data-boot'))boot();
