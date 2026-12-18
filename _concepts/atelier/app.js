function one(selector) {return document.querySelector(selector)}
function all(selector) {return Array.from(document.querySelectorAll(selector))}

const root = document.documentElement;
const main = one('main');
const reader = one('.reader');
const paper = one('.paper');
const paths = ['about','publications','blog','cv','news','contact'];
const titles = all('.tracks button').map(button=>button.childNodes[1].textContent);
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const compact = matchMedia('(max-width: 820px)');
let mode, index, lastTrigger;

const localTime = new Intl.DateTimeFormat('en-GB',{
  hour:'2-digit',minute:'2-digit',timeZone:'Asia/Macau'
});
function tick() {one('.location time').textContent=localTime.format(new Date())}
tick();
setInterval(tick,15000);

function animate(node,frames,ms) {
  if (reduce.matches || !node.animate) return;
  node.getAnimations().filter(e=>e.id==='page').forEach(e=>e.cancel());
  node.animate(frames,{id:'page',duration:ms,easing:'cubic-bezier(.22,.8,.22,1)'});
}

function navigate(nextMode,nextIndex=-1) {
  const dest='#'+nextMode+(nextIndex>=0?'/'+paths[nextIndex]:'');
  if (location.hash!==dest) location.hash=dest;
}
function move(delta) {
  if (index>=0) navigate(mode,(index+delta+paths.length)%paths.length);
}
function show() {
  const [route,section]=location.hash.slice(1).split('/');
  const prev=index, oldMode=mode;
  mode=route==='vinyl'?'vinyl':'soda';
  index=paths.indexOf(section);
  const switched=oldMode!==mode;
  const changing=!switched && prev>=0 && index>=0;
  const returning=prev>=0 && index<0;
  const album=mode==='vinyl';
  if (!album && switched && oldMode) music.stop();
  root.dataset.mode=mode;
  if (index>=0) root.dataset.page=paths[index];
  else delete root.dataset.page;
  one('meta[name="theme-color"]').content=album?'#10192c':'#d4e6e3';
  all('[data-choice]').forEach(b=>b.setAttribute('aria-pressed',String(mode===b.dataset.choice)));
  document.title=(index>=0?titles[index]+' · ':'')+'Jing ZHANG · Juice '+(album?'Records':'Station');
  reader.hidden=index<0;
  if (index>=0) {
    const shift=(index-prev+6)%6===1?1:-1;
    one('.swatch').className='swatch c'+index;
    one('.selected').className='selected day c'+index;
    one('#title').textContent=titles[index];
    one('#position').textContent=(album?'Track ':'Flavor ')+'0'+(index+1)+' / 06';
    one('.body').replaceChildren(one('#content-'+index).content.cloneNode(true));
    paper.scrollTop=0;
    if (changing) {
      animate(paper,[{opacity:0,transform:'translateX('+shift*22+'px)'},{opacity:1,transform:'none'}],390);
    }
    if (!album) animate(one('.swatch'),[
      {opacity:0,transform:'translateY(40px) rotate(16deg) scale(.7)'},
      {opacity:1,transform:'translateY(-6px) rotate(-3deg) scale(1.02)',offset:.76},
      {opacity:1,transform:'none'}],850);
    if (!changing || !reader.contains(document.activeElement)) one('#title').focus({preventScroll:true});
  } else if (returning && !switched && lastTrigger) {
    lastTrigger.focus({preventScroll:true});
  }
  if (!changing) {
    if (returning && compact.matches && !switched && lastTrigger) {
      lastTrigger.scrollIntoView({block:'nearest'});
    } else window.scrollTo(0,0);
  }
}
all('button[data-page]').forEach(button=>button.addEventListener('click',()=>{
  lastTrigger=button;
  navigate(mode,Number(button.dataset.page));
}));
all('[data-choice]').forEach(button=>button.addEventListener('click',()=>{
  if (mode!==button.dataset.choice) {
    lastTrigger=null;
    navigate(button.dataset.choice,index);
  }
}));
one('.back').onclick=one('.brand').onclick=()=>navigate(mode);
one('.next').onclick=()=>move(1);
one('.previous').onclick=()=>move(-1);
window.addEventListener('keydown',event=>{
  if (index<0 || event.ctrlKey || event.metaKey || event.altKey) return;
  if (event.key==='Escape') navigate(mode);
  if (event.key==='ArrowRight') move(1);
  if (event.key==='ArrowLeft') move(-1);
});
if ('scrollRestoration' in history) history.scrollRestoration='manual';
window.addEventListener('hashchange',show);
show();
