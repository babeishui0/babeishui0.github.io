const one = (s,parent=document) => parent.querySelector(s);
const all = (s,parent=document) => [...parent.querySelectorAll(s)];
const modes = ['island','soda','vinyl'];
const ids = ['about','publications','blog','cv','news','contact'];
const titles = ['About Me','Publications','Blog Posts','Education & CV','News','Contact'];
const homes = ['Juice Island','Juice Station','Juice Records'];
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const reader = one('.reader');
const shade = one('.shade');
const scrollBox = one('.scroll');
const content = one('.copy');
const miniPlay = one('.play').cloneNode(true);
miniPlay.classList.add('mini-play');
one('.counter').after(miniPlay);
miniPlay.addEventListener('click',()=>one('.deck .play').click());
const mediaClock = new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Macau',hour:'2-digit',minute:'2-digit'});
const smooth='cubic-bezier(.2,.76,.18,1)';
const bounce='cubic-bezier(.22,1.25,.4,1)';
let mode, world, page=-1, focusBack, revision=0;
const animations = new Set();
const animate = (node, frames, duration, delay=0, easing=smooth) => {
  if (reduce.matches || !node.animate) return Promise.resolve();
  const effect = node.animate(frames,{duration,delay,easing,fill:'backwards'});
  animations.add(effect);
  return effect.finished.catch(()=>{}).finally(()=>animations.delete(effect));
};
function makeScenery() {
  const tick=()=>all('.world time').forEach(t=>t.textContent=mediaClock.format(new Date()));
  tick();
  setInterval(tick,10000);
  for (let n=0;n<34;n++) {
    const dot=document.createElement('i');
    dot.style.cssText='--lag:-'+(n*.57)+'s;--s:'+(7+n%7)+'px;--x:'+(10+n*31%80)+'%;--y:'+(12+n*23%79)+'%';
    one('.sparkles').append(dot);
  }
  for (let n=0;n<48;n++) {
    const bar=document.createElement('i');
    bar.style.cssText='--height:'+(15+Math.abs(Math.sin(.315*n)*Math.cos(.91*n))*85)+'%;--delay:-'+n*.13+'s';
    one('.soundwave').append(bar);
  }
}
function entrance(){
  if (mode==='island') {
    animate(one('.archipelago'),[{opacity:0,transform:'translateY(9%) scale(.62)'},{opacity:1,transform:'none'}],970,0,bounce);
    all('.pin').forEach((pin,i)=>animate(pin,[{opacity:0,scale:'.5'},{opacity:1,scale:'1'}],450,400+i*85,bounce));
    animate(one('.skyhead'),[{transform:'translateY(-125%)'},{transform:'none'}],800,160,bounce);
    animate(one('.stamp'),[{opacity:0,scale:'.55'},{opacity:1,scale:'1'}],640,430,bounce);
  } else if (mode==='soda') {
    animate(one('.machine'),[{transform:'translateY(-96%) rotate(-6deg)',opacity:0},{transform:'none',opacity:1}],800,0,bounce);
    all('.can').forEach((can,i)=>animate(can,[{opacity:0,transform:'translateY(-80%) rotate(-18deg)'},{opacity:1,transform:'none'}],540,320+65*i,bounce));
  } else {
    animate(one('.deck'),[{opacity:.4,transform:'translateX(85%) rotate(14deg)'},{opacity:1,transform:'none'}],980);
    animate(one('.disc'),[{rotate:'94deg'},{rotate:'0deg'}],1100);
    animate(one('.arm'),[{rotate:'-25deg'},{rotate:'13deg'}],850,300);
    all('.sleeve nav button,.sleeve h2').forEach((node,i)=>animate(node,[{opacity:0,transform:'translateX(-38px)'},{opacity:1,transform:'none'}],600,70*i));
  }
}
function loadWorld(next,home) {
  if (mode==='vinyl') music.stop();
  mode=next;
  document.body.dataset.mode=mode;
  for(const item of all('.world')){
    item.hidden=!item.classList.contains(mode);
    item.classList.remove('reading');
    item.inert=false;
  }
  world=one('.world.'+mode);
  all('aside button').forEach(btn=>btn.setAttribute('aria-pressed',String(btn.dataset.mode===mode)));
  window.scrollTo(0,0);
  if (home) entrance();
}
function gateWorld(block) {
  if (mode !== 'vinyl') {
    world.inert=block;
    return;
  }
  for (const el of all('.print > header,.sleeve,.turntable',world)) el.inert=block;
  one('.player',world).inert=block && matchMedia('(max-width:760px)').matches;
}
function fill(i) {
  const heading = document.createElement('h2');
  heading.textContent=titles[i];
  content.replaceChildren(heading);
  if (i===0) content.append(one('#author').content.cloneNode(true));
  content.append(one('#content-'+i).content.cloneNode(true));
  if (i===0) content.append(one('#social').content.cloneNode(true));
  one('.back span').textContent=homes[modes.indexOf(mode)];
  one('.counter').textContent='0'+(i+1)+' / 06';
  one('.next span').textContent=titles[(i+1)%6];
  scrollBox.scrollTop=0;
  scrollBox.setAttribute('aria-label',titles[i]);
  reader.setAttribute('aria-label',titles[i]);
}
function target(i){
  const item=one('[data-page="'+i+'"]',world);
  const pin=one('.pin[data-page="'+i+'"]');
  const land=one('.land');
  const style=pin && getComputedStyle(pin);
  land.style.setProperty('--x',style?style.getPropertyValue('--x'):'89%');
  land.style.setProperty('--y',style?style.getPropertyValue('--y'):'9%');
  all('.product').forEach((el,k)=>el.classList.toggle('selected',k===i));
  reader.style.setProperty('--selected',getComputedStyle(all('.product')[i]).getPropertyValue('--flavor'));
  return item;
}
function discSpin(dir){
  animate(one('.disc'),[{rotate:'0deg'},{rotate:(dir*360)+'deg'}],900);
  animate(one('.arm'),[{transform:'rotate(0)'},{transform:'rotate(-21deg)'},{transform:'rotate(0)'}],800);
}
function launch(i) {
  let frames, duration=650, delay=140;
  if(mode==='island') {
    const pin=one('.pin[data-page="'+i+'"]');
    const box=(pin||one('.bulletin')).getBoundingClientRect();
    reader.style.transformOrigin=(box.x+box.width/2-innerWidth/2+reader.offsetWidth/2)+'px '+(box.y+box.height/2-reader.getBoundingClientRect().y)+'px';
    frames=[{opacity:0,transform:'scale(.52)'},{opacity:1,transform:'scale(1)'}];
    animate(shade,[{opacity:0},{opacity:1}],630);
  } else if(mode==='soda') {
    const can=all('.product .can')[i], slot=one('.slot').getBoundingClientRect(), pos=can.getBoundingClientRect();
    const stage = one('.machine');
    const origin = stage.getBoundingClientRect();
    const clone = can.cloneNode(true);
    clone.classList.add('flying');
    clone.style.setProperty('--flavor',getComputedStyle(can).getPropertyValue('--flavor'));
    clone.style.left=(pos.x-origin.x)+'px';
    clone.style.top=(pos.y-origin.y)+'px';
    stage.append(clone);
    const x=slot.x+slot.width/2-pos.x-pos.width/2;
    const y=slot.y+slot.height/2-pos.y-pos.height/2;
    animate(clone,[
      {transform:'translateY(0)'},{transform:'translateY(-13%) rotate(-12deg)',offset:.22},
      {transform:'translate('+x+'px,'+y+'px) rotate(90deg) scale(.45)',opacity:.85,offset:.75},
      {opacity:0,transform:'translate('+x+'px,'+(y+40)+'px) rotate(98deg) scale(.35)'}
    ],550,0,'ease-in').finally(()=>clone.remove());
    animate(one('.machine'),[{transform:'none'},{transform:'translateY(5px)'},{transform:'none'}],180,410);
    animate(shade,[{opacity:0},{opacity:1}],330,360);
    delay=405;
    duration=510;
    frames=[{opacity:0,transform:'translateY(33vh) scale(.35) rotate(4deg)',clipPath:'inset(81% 0 0)'},{opacity:1,transform:'none',clipPath:'inset(0)'}];
  } else {
    discSpin(1);
    delay=80;
    animate(shade,[{opacity:0},{opacity:1}],430);
    frames=[{opacity:0,transform:'perspective(950px) translateX(16%) rotateY(-44deg)'},{opacity:1,transform:'perspective(950px) translateX(0) rotateY(0deg)'}];
  }
  animate(reader,frames,duration,delay);
  all('.copy > *').slice(0,6).forEach((el,n)=>animate(el,[{opacity:0,translate:'0 16px'},{opacity:1,translate:'0 0'}],390,delay+160+n*51));
}
function dismiss(){
  reader.hidden=shade.hidden=true;
  document.body.classList.remove('open');
  gateWorld(false);
  world.classList.remove('reading');
  all('.selected').forEach(el=>el.classList.remove('selected'));
  if (focusBack && !focusBack.closest('[hidden]')) focusBack.focus({preventScroll:true});
}
async function route() {
  const [key,slug]=location.hash.slice(1).split('/');
  const next=modes.includes(key)?key:'island';
  const index=ids.indexOf(slug);
  const id=++revision;
  const old=page;
  const changed=next!==mode;
  page=index;
  for(const effect of animations) effect.cancel();
  reader.style.transformOrigin='';
  if(changed) {
    const previous = mode;
    if(world) dismiss();
    focusBack=null;
    loadWorld(next,index<0);
    if (previous && index<0) {
      document.body.style.backgroundColor = {island:'#59dff6',soda:'#ffca41',vinyl:'#efe9de'}[previous];
      animate(world,[
        {clipPath:'circle(0% at 50% 100%)'},
        {clipPath:'circle(150% at 50% 100%)'}
      ],720).then(()=>{
        if (mode===next) document.body.style.backgroundColor='';
      });
    }
  }
  const home=homes[modes.indexOf(mode)];
  document.title=(index<0 ? home : titles[index]+' · '+home)+' — Jing ZHANG';
  one('.status').textContent=document.title;
  if(index<0){
    if(!changed && !reader.hidden) {
      world.classList.remove('reading');
      const exit={island:'scale(.84) translateY(4%)',soda:'translateY(22vh) scale(.5)',vinyl:'translateX(10%) rotate(3deg)'}[mode];
      animate(shade,[{opacity:1},{opacity:0}],390);
      await animate(reader,[{opacity:1,transform:'none'},{opacity:0,transform:exit}],370);
      if(id===revision) dismiss();
    }
    return;
  }
  const item=target(index);
  if(reader.hidden || old<0 || changed) {
    focusBack=item;
    reader.hidden=shade.hidden=false;
    document.body.classList.add('open');
    gateWorld(true);
    world.classList.add('reading');
    fill(index);
    reader.focus({preventScroll:true});
    launch(index);
  } else {
    const dir=(index-old+6)%6>3?-1:1;
    if(mode==='vinyl') discSpin(dir);
    const axis=mode==='soda'?'Y':'X';
    const move=(amount)=>'translate'+axis+'('+(amount*dir)+'%)';
    const height=reader.offsetHeight;
    await animate(content,[{opacity:1,transform:'none'},{opacity:0,transform:move(-16)}],200);
    if(id!==revision) return;
    fill(index);
    animate(reader,[{height:height+'px'},{height:reader.offsetHeight+'px'}],450);
    animate(content,[{opacity:0,transform:move(18)},{opacity:1,transform:'none'}],470);
    reader.focus({preventScroll:true});
  }
}
function go(i) {
  const path=mode+(i<0?'':'/'+ids[i%6]);
  if (location.hash === '#'+path) return;
  history.pushState(null,'','#'+path);
  route();
}
all('aside button').forEach(btn=>btn.addEventListener('click',()=>{
  if(btn.dataset.mode!==mode || page>=0) location.hash=btn.dataset.mode;
}));
all('[data-page]').forEach(btn=>btn.addEventListener('click',()=>go(Number(btn.dataset.page))));
all('.back,.close,.shade').forEach(btn=>btn.addEventListener('click',()=>go(-1)));
one('.prev').addEventListener('click',()=>go((page+5)%6));
one('.next').addEventListener('click',()=>go(page+1));
window.addEventListener('keydown',e=>{
  if(e.ctrlKey||e.metaKey||e.altKey||page<0)return;
  if(e.key==='Escape') go(-1);
  if(e.key==='ArrowLeft') go((page+5)%6);
  if(e.key==='ArrowRight') go(page+1);
});
if('scrollRestoration' in history) history.scrollRestoration='manual';
makeScenery();
route();
window.addEventListener('hashchange',route);
window.addEventListener('resize',()=>{
  if (mode==='vinyl' && !reader.hidden) gateWorld(true);
});
