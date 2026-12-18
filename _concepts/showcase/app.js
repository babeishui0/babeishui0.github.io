function all(s){return Array.from(document.querySelectorAll(s))}
function one(s){return document.querySelector(s)}

const root=document.documentElement;
const sheet=one('.sheet');
const paper=one('.scroll');
const station=one('.station');
const menu=all('.save button');
const chapters=all('[data-chapter]');
const labels=menu.map(b=>b.textContent);
const paths=menu.map(b=>b.dataset.open);
const reduced=matchMedia('(prefers-reduced-motion:reduce)');
const narrow=matchMedia('(max-width:800px)');
const clock=new Intl.DateTimeFormat('en-GB',{hour:'2-digit',minute:'2-digit',timeZone:'Asia/Macau'});
const headline=one('.headline');
const call=one('.dive');
const chip=one('.chip');
const indexButton=one('.index');
let mode, page=-1, cursor=0, order, current=-1;
let scrollPending=false;
const content=i=>one('#content-'+i).content.cloneNode(true);

function tick(){one('.plate time').textContent=clock.format(new Date())}
tick();
setInterval(tick,15000);
function setCursor(index){
  cursor=(index+paths.length)%paths.length;
  menu.forEach((btn,i)=>btn.setAttribute('aria-current',String(i===cursor)));
}
setCursor(0);
function setIndex(open){
  one('.barwrap nav').classList.toggle('open',open);
  indexButton.textContent=open?'Close ×':'Index +';
  indexButton.setAttribute('aria-expanded',String(open));
}
function drawStory(){
  scrollPending=false;
  if(mode!=='silicon') return;
  const h=window.innerHeight;
  const p=Math.min(1,Math.max(0,window.scrollY/(h*.77)));
  const t=reduced.matches?Number(p>.45):p*p*(3-2*p);
  const textAlpha=Math.max(0,1-2.1*t);
  for (const el of [headline,call]){
    el.style.opacity=textAlpha;
    el.style.visibility=textAlpha<.02?'hidden':'visible';
    el.style.translate='0 '+(-t*80)+'px';
  }
  chip.style.translate=narrow.matches?'0 '+(-t*12)+'vh':(-25*t)+'vw '+(-9*t)+'vh';
  chip.style.scale=String(1-t*(narrow.matches ? .23 : .27));
  chip.style.opacity=String(1-t*(narrow.matches ? .88 : 0));
  one('.story').classList.toggle('reading',p>.7);
  const active=chapters.findIndex(el=>el.getBoundingClientRect().bottom>h*.35);
  const target=p>.7?(active<0?5:active):-1;
  if(target!==current){
    current=target;
    one('.die-index span').textContent=labels[current]||'';
    all('.silicon nav button,.steps button').forEach(b=>{
      if(b.dataset.open===paths[current]) b.setAttribute('aria-current','location');
      else b.removeAttribute('aria-current');
    });
  }
}
function requestDraw(){
  if(mode!=='silicon'||scrollPending)return;
  scrollPending=true;
  requestAnimationFrame(drawStory);
}
window.addEventListener('scroll',requestDraw,{passive:true});
window.addEventListener('resize',requestDraw);
function scrollChapter(i,smooth){
  const behavior=smooth&&!reduced.matches?'smooth':'instant';
  if(i<0) window.scrollTo({top:0,behavior});
  else chapters[i].scrollIntoView({behavior,block:'start'});
  requestDraw();
}
function route(view,i=-1){
  const hash='#'+view+(i<0?'':'/'+paths[i]);
  if(location.hash===hash){
    if(view==='silicon'){setIndex(false);scrollChapter(i,true)}
  }else location.hash=hash;
}
function openReader(i){
  const wasOpen=sheet.open;
  one('.tools span').textContent=(mode==='station'?'Juice ':'Stage ')+'0'+(i+1)+' / 06';
  one('#page-title').textContent=labels[i];
  one('.sheet .body').replaceChildren(content(i));
  if(!wasOpen) sheet.showModal();
  paper.scrollTop=0;
  if(!wasOpen) one('#page-title').focus({preventScroll:true});
  else if(!reduced.matches && paper.animate){
    paper.getAnimations().forEach(a=>a.cancel());
    paper.animate([{opacity:0,transform:'translateY(14px)'},{opacity:1,transform:'none'}],{duration:360,easing:'ease-out'});
  }
}
function resetMachine(){
  clearTimeout(order);
  station.classList.remove('dispense');
  all('.can.vend').forEach(btn=>btn.classList.remove('vend'));
  one('.led').textContent='CHOOSE A CAN';
}
function vend(i,btn){
  resetMachine();
  if(reduced.matches){route(mode,i);return}
  one('.pickup').className='pickup tint'+i;
  void station.offsetWidth;
  station.classList.add('dispense');
  btn.classList.add('vend');
  one('.led').textContent='SERVING 0'+(i+1);
  order=setTimeout(()=>route('station',i),730);
}
function render(){
  const last=mode;
  const key=location.hash.slice(1).split('/')[1];
  mode=world();
  page=paths.indexOf(key);
  const changed=last!==mode;
  if(last==='pocket'&&changed) music.stop();
  if(changed||page<0)resetMachine();
  if(changed&&mode==='pocket')setCursor(0);
  root.dataset.view=mode;
  document.title=(page<0?'':labels[page]+' · ')+'Jing Zhang — Juice '+mode[0].toUpperCase()+mode.slice(1);
  one('meta[name="theme-color"]').content={station:'#187bc9',silicon:'#000000',pocket:'#e6d7fb'}[mode];
  all('.editions button').forEach(b=>b.setAttribute('aria-pressed',String(mode===b.dataset.world)));
  setIndex(false);
  if(sheet.open&&(changed||page<0))sheet.close();
  if(changed)window.scrollTo({top:0,behavior:'instant'});
  if(mode==='silicon'){
    if(!chapters[0].querySelector('.body').hasChildNodes()){
      chapters.forEach((section,i)=>section.querySelector('.body').append(content(i)));
    }
    drawStory();
    scrollChapter(page,!changed);
  }else if(page>=0){
    if(mode==='pocket')setCursor(page);
    openReader(page);
  }
}
all('[data-open]').forEach(btn=>{
  const i=paths.indexOf(btn.dataset.open);
  if(btn.closest('.steps'))btn.title=labels[i];
  btn.addEventListener('click',()=>{
    if(btn.classList.contains('can'))vend(i,btn);
    else route(mode,i);
  });
});
one('.panel button').onclick=()=>{
  const i=Math.floor(Math.random()*paths.length);
  vend(i,all('.can')[i]);
};
all('.editions button').forEach(b=>b.addEventListener('click',()=>route(b.dataset.world)));
indexButton.onclick=()=>setIndex(indexButton.getAttribute('aria-expanded')!=='true');
one('.byline').onclick=one('.top').onclick=()=>route('silicon');
function turn(step){
  if(sheet.open)route(mode,(page+step+paths.length)%paths.length);
  else if(mode==='pocket')setCursor(cursor+step);
}
one('.exit').onclick=()=>route(mode);
one('.prev').onclick=()=>turn(-1);
one('.next').onclick=()=>turn(1);
sheet.addEventListener('cancel',e=>{e.preventDefault();route(mode)});
sheet.addEventListener('click',e=>{
  if(e.target!==sheet)return;
  const r=sheet.getBoundingClientRect();
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)route(mode);
});
menu.forEach((b,i)=>{
  b.addEventListener('focus',()=>setCursor(i));
  b.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')setCursor(i)});
});
all('[data-step]').forEach(b=>b.onclick=()=>turn(Number(b.dataset.step)));
one('.a').onclick=()=>route('pocket',cursor);
one('.b').onclick=()=>setCursor(0);
window.addEventListener('keydown',e=>{
  if(e.metaKey||e.altKey||e.ctrlKey)return;
  const k=e.key;
  if(k==='Escape'&&!sheet.open){resetMachine();setIndex(false);return}
  if(mode==='pocket'||sheet.open){
    if(k==='ArrowLeft'||k==='ArrowRight'){
      e.preventDefault();turn(k==='ArrowLeft'?-1:1);
    }
    if(mode==='pocket'){
      if(k.toLowerCase()==='b'){
        if(sheet.open)route(mode);else setCursor(0);
      }
      if(sheet.open)return;
      if(k==='ArrowUp'||k==='ArrowDown'){
        e.preventDefault();turn(k==='ArrowUp'?-1:1);
      }
      if(k.toLowerCase()==='a'||(k==='Enter'&&(menu.includes(e.target)||e.target===document.body))){
        e.preventDefault();route(mode,cursor);
      }
    }
  }
});
if('scrollRestoration' in history)history.scrollRestoration='manual';
window.addEventListener('hashchange',render);
render();
