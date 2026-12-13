const one=s=>document.querySelector(s);
const all=s=>Array.from(document.querySelectorAll(s));
const root=document.documentElement;
const reader=one('.reader');
const pocketMenu=all('.save button');
const menu=all('.save [data-section]');
const products=all('.product');
const drinks=products.filter(item=>item.querySelector('.tin'));
const ids=menu.map(b=>b.dataset.section);
const labels=menu.map(b=>b.textContent);
const reduced=matchMedia('(prefers-reduced-motion:reduce)');
const devices={pocket:one('.console'),station:one('.machine')};
const cursor={pocket:0,station:0};
let active, page=-1, current, pane, pending, swipe, copyTimer, receiptSource;
const pages=new Map();
for(const template of all('template[data-path]')){
  const {path,label,title,group}=template.dataset;
  const body=document.createElement('article');
  body.className='page body';
  body.dataset.page=path;
  body.tabIndex=0;
  body.setAttribute('aria-label',title);
  body.append(template.content);
  template.remove();

  body.addEventListener('scroll',()=>{
    if(body!==pane||!current)return;
    updateMeter();
    bookmarks.schedule(current);
  },{passive:true});
  pages.set(path,{path,body,group,label,title,top:0,width:0,ratio:0});
}
const siblings=doc=>[...pages.values()].filter(other=>other.group&&other.group===doc.group);
// Reuse the visible content of the existing Jekyll homepage and archive pages.
function prepareLibrary(){
  const home=one('#profile-source').content;
  const about=pages.get('about').body;
  const cv=pages.get('cv').body;
  const news=pages.get('news').body;
  const intro=home.querySelector('.home-2d-intro p');
  if(intro)about.querySelector('.introduction').append(intro);
  for(const item of home.querySelectorAll('.home-2d-education li')){
    const entry=document.createElement('div');
    entry.className='entry';
    const year=document.createElement('small');
    year.textContent=item.querySelector('span').textContent;
    const degree=document.createElement('b');
    degree.textContent=item.querySelector('strong').textContent;
    const school=item.querySelector('span:last-child').textContent.split(', ').slice(1).join(', ');
    entry.append(year,degree,school);
    cv.querySelector('.timeline').append(entry);
    one('.credentials').append(entry.cloneNode(true));
  }
  for(const item of home.querySelectorAll('.home-2d-news li')){
    const entry=document.createElement('div');
    entry.className='entry';
    entry.append(...item.childNodes);
    news.append(entry);
  }
  for(const strong of news.querySelectorAll('strong')){
    const paper=[...pages.values()].find(doc=>doc.group==='paper'&&doc.title===strong.textContent);
    if(!paper)continue;
    const link=document.createElement('a');
    link.dataset.route=paper.path;
    link.textContent=paper.title;
    strong.replaceWith(link);
  }
  for(const doc of pages.values()){
    if(doc.group!=='paper'&&doc.group!=='post')continue;
    const full=doc.body.querySelector('.post-content a[href^="https://my.feishu.cn/"]');
    if(full){
      const p=full.closest('p');
      if(p&&p.textContent.trim()==='You can view the full blog in this Blog Link.')p.textContent='You can view the full blog on Feishu.';
      const action=full.cloneNode(false);
      action.className='out primary';
      action.textContent='Read on Feishu';
      action.append(one('.social a svg').cloneNode(true));
      action.querySelector('use').setAttribute('href','#arrow');
      doc.body.querySelector('.actions').prepend(action);
    }
    const group=siblings(doc);
    if(group.length<2)continue;
    const next=group[(group.indexOf(doc)+1)%group.length];
    const more=document.createElement('a');
    more.className='related';
    more.dataset.route=next.path;
    const text=document.createElement('span');
    const title=document.createElement('b');
    title.textContent=next.title;
    text.append('Next '+doc.group,title);
    more.append(text,one('.next svg').cloneNode(true));
    doc.body.append(more);
  }
}
prepareLibrary();
const measureReceipt=mountReceipt(one('.printer'),pages.get('news').body,link=>{
  if(pending||current||root.hasAttribute('data-lens')||transfer.running())return;
  receiptSource=link;
  go('station',link.dataset.route);
});

const linkContainers=[...pages.values()].map(doc=>doc.body);
for(const container of [one('.machine'),...linkContainers]){
  for(const link of container.querySelectorAll('a[href^="https:"]')){
    link.target='_blank';
    link.rel='noopener noreferrer';
  }
}
// Both pages share one clock. Reverse in place on Back, and coalesce
// additional taps into a single follow-up slide without tearing a page out.
function pageSlider(hide){
  let current,flight,queued;
  function retire(page){
    page.style.removeProperty('visibility');
    hide(page);
  }
  function discard(keep){
    for(const a of flight?.moves||[])a.cancel();
    if(flight&&flight.out!==keep)retire(flight.out);
    if(queued)retire(queued.page);
    flight=queued=null;
  }
  function show(page,step=1,instant=false){
    if(queued){
      if(queued.page!==page)retire(queued.page);
      else page.style.removeProperty('visibility');
      queued=null;
    }
    if(instant||!current||reduced.matches||!page.animate){
      discard(page);
      if(current&&current!==page)retire(current);
      current=page;
      page.inert=false;
      return;
    }
    if(page===current)return;
    if(flight){
      if(flight.out===page){
        flight.out=current;
        current.inert=true;
        current=page;
        page.inert=false;
        for(const a of flight.moves)a.reverse();
      }else{
        page.inert=true;
        page.style.visibility='hidden';
        queued={page,step};
      }
      return;
    }
    const out=current;
    current=page;
    out.inert=true;
    page.inert=false;
    const at=x=>({transform:'translate3d('+x+'%,0,0)'});
    const options={duration:385,easing:'cubic-bezier(.27,.07,.21,1)',fill:'both'};
    const moves=[out.animate([at(0),at(-100*step)],options),page.animate([at(100*step),at(0)],options)];
    flight={out,moves};
    Promise.allSettled(moves.map(a=>a.finished)).then(()=>{
      if(flight?.moves!==moves)return;
      const next=queued;
      queued=null;
      discard();
      if(next){
        next.page.style.removeProperty('visibility');
        show(next.page,next.step);
        if(document.activeElement===document.body)next.page.focus({preventScroll:true});
      }
    });
  }
  function reset(){
    discard();
    if(current)retire(current);
    current=null;
  }
  return {show,reset};
}
function press(button){
  if(!button)return;
  button.classList.add('pressed');
  clearTimeout(button.release);
  button.release=setTimeout(()=>button.classList.remove('pressed'),144);
}
function updateMeter(){
  if(!pane||!current)return;
  const max=pane.scrollHeight-pane.clientHeight;
  const p=max>1?Math.min(1,Math.max(0,pane.scrollTop/max)):1;
  one('.meter>div').style.transform='scaleX('+p+')';
}
const observer=new ResizeObserver(updateMeter);
function scrollByStep(direction){
  const amount=Math.max(64,pane.clientHeight*.57);
  pane.scrollBy({top:amount*direction,behavior:reduced.matches?'instant':'smooth'});
}
function select(i,sound=false){
  const list=active==='station'?products:pocketMenu;
  const next=(i+list.length)%list.length;
  if(sound&&next!==cursor[active])music.cue('move');
  cursor[active]=next;
  list.forEach((b,k)=>b.setAttribute('aria-current',String(k===next)));
  const label=active==='pocket'?list[next].textContent:products[next].querySelector('.key').textContent;
  if(active==='pocket'){
    one('.save').style.setProperty('--row',next);
    one('.pixels').dataset.highlight=list[next].dataset.section||'game';
  }
  else if(!pending)one('.led').textContent=label;
  if(sound)one('#notice').textContent=label;
}
function hints(){
  const rows=game.active()?[['◀ ▶','Run'],['A','Jump'],['B','Exit']]:active==='pocket'?
    [['✛','Move'],['A','Open'],['B','Back']]:
    [['✛','Choose'],['↵','Open'],['R','Random']];
  one('.hints').innerHTML=rows.map(([key,label])=>'<span><b class="'+(key==='A'?'amber':'')+'">'+key+'</b>'+label+'</span>').join('');
}
function clearOrder(){
  clearTimeout(pending);
  pending=null;
  devices.station.classList.remove('dispensing');
  products.forEach(b=>b.classList.remove('ordered'));
  // Leave the can in the tray while the door closes. stock() replaces it.
  one('.led').textContent='Select item';
}
function stock(i){
  const drink=products[i].querySelector('.tin');
  if(!drink){one('.tray').replaceChildren();return}
  const tin=drink.cloneNode(true);
  tin.classList.add('flavor'+i);
  one('.tray').replaceChildren(tin);
}
function vend(i){
  if(pending||page>=0||active!=='station'||root.matches('[data-transfer],[data-lens]'))return;
  select(i);
  if(products[i].matches('a')){products[i].click();return}
  const device=products[i].dataset.device;
  if(device){transfer.change(device);return}
  music.cue('vend');
  stock(i);
  products[i].classList.add('ordered');
  one('.led').textContent='Serving 0'+(i+1);
  devices.station.classList.add('dispensing');
  if(reduced.matches){go(active,ids[i]);return}
  // Start the camera as the can lands, while the tray settles.
  pending=setTimeout(()=>{
    pending=null;
    go('station',ids[i]);
  },330);
}
one('.tray').addEventListener('animationstart',e=>{if(e.animationName==='deliver')music.cue('drop')});
function randomCan(){
  const drink=drinks[Math.floor(Math.random()*drinks.length)];
  vend(products.indexOf(drink));
}
function remember(doc){
  const {body}=doc;
  doc.top=body.scrollTop;
  doc.width=body.clientWidth;
  doc.height=body.scrollHeight;
  doc.ratio=doc.top/Math.max(body.scrollHeight-body.clientHeight,1);
}
function restore(doc){
  const {body}=doc;
  body.scrollTop=doc.width===body.clientWidth&&doc.height===body.scrollHeight?doc.top:doc.ratio*(body.scrollHeight-body.clientHeight);
}
function textSize(){
  if(!current)return;
  remember(current);
  const large=reader.classList.toggle('large');
  const button=one('.zoom');
  button.setAttribute('aria-pressed',String(large));
  button.setAttribute('aria-label',large?'Standard text':'Larger text');
  button.title=button.getAttribute('aria-label')+' (A)';
  restore(current);
  bookmarks.save(current);
  updateMeter();
  music.cue('zoom');
}
function toolbar(doc){
  const group=siblings(doc);
  const pos=group.indexOf(doc);
  const detail=doc.group!=='section';
  const backTo=history.state?.parent;
  const label=pages.get(backTo)?.label || (receiptSource?'receipt':detail&&backTo==null?labels[page]:'menu');
  one('.exit').setAttribute('aria-label','Back to '+label);
  one('.exit').title='Back to '+label+' (B)';
  one('#title').textContent=doc.label;
  const fruit=active==='station'&&products[page].querySelector('.tin .i');
  one('.emblem').replaceChildren((fruit||menu[page].querySelector('.sprite')).cloneNode(true));
  one('.count').textContent=pos<0?'':String(pos+1).padStart(2,'0')+' / '+String(group.length).padStart(2,'0');
  for(const key of ['prev','next']){
    const b=one('.'+key);
    b.hidden=group.length<2;
    b.setAttribute('aria-label',(key==='prev'?'Previous ':'Next ')+doc.group);
    b.title=b.getAttribute('aria-label')+(key==='prev'?' (←)':' (→)');
  }
}
const leaf=one('.leaf');
const slides=pageSlider(el=>el.remove());
let direction=0,visibleDepth=0;
function openPage(doc,old,step){
  if(active==='station'){
    if(!devices.station.classList.contains('dispensing')||old)stock(page);
    one('.led').textContent=drinks.includes(products[page])?'No. 0'+(page+1):labels[page];
  }
  if(!old)camera.enter(active);
  bookmarks.restoreSaved(doc);
  toolbar(doc);
  pane=doc.body;
  for(const anchor of pane.querySelectorAll('[data-route]')){
    anchor.href='#'+active+'/'+anchor.dataset.route;
  }
  if(!pane.isConnected)leaf.append(pane);
  slides.show(pane,step,!old);
  restore(doc);
  const last=doc.focus;
  if(!old||!one('.tools').contains(document.activeElement)||document.activeElement.hidden){
    (step<0&&last&&pane.contains(last)?last:pane).focus({preventScroll:true});
  }
  observer.disconnect();
  observer.observe(pane);
  one('#notice').textContent=doc.title;
  updateMeter();
  music.cue(old?'move':'open');
}
function closePage(previous,immediate){
  observer.disconnect();
  const target=receiptSource||(active==='pocket'?menu[previous]:
    products[previous].dataset.device?one('.feed'):products[previous]);
  receiptSource=null;
  const clear=()=>{
    slides.reset();
    pane=null;
  };
  if(immediate){
    camera.release();
    clear();
  }else{
    music.cue('back');
    camera.leave(target,clear);
  }
}
function render(mode=edition(),path=location.hash.split('/').slice(1).join('/')){
  const next=pages.get(path);
  const index=next?ids.indexOf(path.split('/')[0]):-1;
  const playing=mode==='pocket'&&path===game.path;
  if(mode===active&&next===current&&playing===game.active())return;
  const wasPlaying=game.active();
  if(wasPlaying)game.close();
  const changed=active!==mode;
  const old=current;
  const depth=history.state?.depth??(next?(next.group==='section'?1:2):0);
  const step=direction||(depth<visibleDepth?-1:1);
  visibleDepth=depth;
  direction=0;
  if(old){
    remember(old);
    bookmarks.save(old);
    if(changed||!next)closePage(page,changed||playing);
  }
  if(changed||!next||pending)clearOrder();
  if((changed||playing)&&!old&&root.hasAttribute('data-lens')){
    camera.release();
    slides.reset();
    pane=null;
  }
  active=mode;
  page=index;
  current=next;
  root.dataset.view=mode;
  if(academicRoute()===null)visit.record(mode,playing?path:next?.path);
  if(changed&&!root.hasAttribute('data-transfer'))window.scrollTo({top:0,behavior:'instant'});
  const sectionIndex=mode==='pocket'?pocketMenu.indexOf(menu[index]):index;
  select(playing?0:next?sectionIndex:cursor[mode]);
  if(playing)game.open();
  else if(wasPlaying&&!changed&&!next)pocketMenu[0].focus({preventScroll:true});
  if(!next&&mode==='station')one('.led').textContent='Select item';
  if(next)openPage(next,changed?null:old,step);
  if(changed||playing||wasPlaying)hints();
  if(next){
    root.removeAttribute('data-boot');
    bookmarks.save(next);
  }else bookmarks.show();
  const action=playing?'Jump':next?'Text size':'Open';
  one('.a').setAttribute('aria-label','A — '+action);
  one('.a').title=action+' (A)';
  one('.lucky').setAttribute('aria-label',next?'Back':'Random section');
  one('.lucky').title=next?'Back (B)':'Random section (R)';
  document.title=(playing?'Runing Juice · ':next?next.title+' · ':'')+'Jing Zhang · Juice '+(mode==='pocket'?'Pocket':'Station');
  all('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',String(mode===b.dataset.mode)));
}
// Only siblings replace the current entry. Opening a child creates a step
// so browser Back follows the same trail as the on-screen return key.
function go(mode,path='',replace=false,step=1,up=false){
  if(transfer.running())return;
  const hash='#'+mode+(path?'/'+path:'');
  if(hash===location.hash)return;
  direction=step;
  let state={depth:0};
  if(path){
    state=replace?{...history.state,depth:visibleDepth}:
      {parent:current?.path||'',depth:visibleDepth+1};
    if(up)state={depth:1};
  }
  try{
    history[replace?'replaceState':'pushState'](state,'',hash);
  }catch(error){
    if(error.name!=='SecurityError')throw error;
    location.hash=hash;
    return;
  }
  render();
}
function back(){
  if(game.active()){
    if(history.state?.parent==='')history.back();
    else go('pocket','',true,-1);
    return;
  }
  if(pending){clearOrder();return}
  if(!current){
    if(root.hasAttribute('data-lens'))return;
    if(active==='pocket')transfer.change('station');
    else select(0,true);
    return;
  }
  if(history.state?.parent!=null){history.back();return}
  go(active,current.group==='section'?'':ids[page],true,-1,true);
}
function move(dir){
  if(pending||game.active())return;
  const vertical=dir==='up'||dir==='down';
  const step=dir==='up'||dir==='left'?-1:1;
  if(current){
    if(vertical){scrollByStep(step);return}
    const group=siblings(current);
    if(group.length<2)return;
    const index=(group.indexOf(current)+step+group.length)%group.length;
    go(active,group[index].path,true,step);
    return;
  }
  const columns=active==='station'?3:1;
  select(cursor[active]+(vertical?columns:1)*step,true);
}
function confirmChoice(){
  if(game.active())game.jump();
  else if(current)textSize();
  else if(active==='station')vend(cursor.station);
  else pocketMenu[cursor.pocket].click();
}
leaf.addEventListener('click',async e=>{
  const anchor=e.target.closest('a[data-route]');
  if(anchor&&e.button===0&&!e.metaKey&&!e.ctrlKey&&!e.shiftKey&&!e.altKey){
    e.preventDefault();
    const next=pages.get(anchor.dataset.route);
    current.focus=anchor;
    go(active,next.path,!!next.group&&current.group===next.group);
    return;
  }
  const copy=e.target.closest('[data-copy]');
  if(!copy)return;
  const status=copy.nextElementSibling;
  try{
    await navigator.clipboard.writeText(copy.dataset.copy);
    status.textContent='Title and link copied';
    clearTimeout(copy.timer);
    copy.timer=setTimeout(()=>status.replaceChildren(),2000);
  }catch{
    const text=document.createElement('textarea');
    text.readOnly=true;
    text.value=copy.dataset.copy;
    status.replaceChildren('Select and copy',text);
    text.select();
  }
});
function showPressed(key){if(active==='pocket')press(one(key))}

one('.home').onclick=()=>{
  if(transfer.running())return transfer.change('station');
  if(root.hasAttribute('data-academic'))return academic.exit();
  if(current||pending||game.active())back();
  else select(0,true);
};
pocketMenu.forEach(b=>{
  b.onclick=()=>{press(one('.a'));go('pocket',b.dataset.section||game.path)};
});
products.forEach((b,i)=>{if(b.matches('button'))b.onclick=()=>vend(i)});
for(const list of [pocketMenu,products])list.forEach((button,i)=>{
  button.onpointermove=e=>{
    if(e.pointerType==='mouse'&&!pending&&page<0&&cursor[active]!==i)select(i,true);
  };
  button.onfocus=()=>{if(!pending&&page<0)select(i)};
});
one('.lucky').onclick=()=>page>=0?back():randomCan();
one('.a').onclick=confirmChoice;
one('.b').onclick=back;
one('.exit').onclick=back;
document.addEventListener('click',e=>{
  if(current&&!e.target.closest('.screen,button,a,.start,.rack'))back();
});
one('.zoom').onclick=textSize;
one('.prev').onclick=()=>move('left');
one('.next').onclick=()=>move('right');

window.addEventListener('keydown',e=>{
  if(visit.isOpen()||transfer.running()||root.hasAttribute('data-academic'))return;
  if(e.metaKey||e.ctrlKey||e.altKey||e.defaultPrevented||e.target.matches('select'))return;
  if(root.matches('[data-lens]:not([data-reading])'))return;
  const k=e.key.toLowerCase();
  if(e.target.matches('textarea')&&k!=='escape')return;
  if(game.active()){
    if(!e.repeat&&(k==='b'||k==='escape')){e.preventDefault();showPressed('.b');back()}
    else if(k==='m'&&!e.repeat)music.toggle();
    else game.keydown(e,k);
    return;
  }
  if(k.startsWith('arrow')){
    const dir=k.slice(5);
    e.preventDefault();
    showPressed('[data-dir="'+dir+'"]');
    move(dir);
    return;
  }
  if(e.repeat)return;
  const choose=k==='enter'&&page<0&&(e.target===document.body||e.target.closest('.rack,.save,.switch [aria-pressed=true]'));
  if(k==='a'||choose){e.preventDefault();showPressed('.a');confirmChoice()}
  if(k==='b'||k==='escape'){e.preventDefault();showPressed('.b');back()}
  if(k==='r'&&active==='station'&&page<0)randomCan();
  if(k==='m')music.toggle();
});
leaf.addEventListener('touchcancel',()=>{swipe=null},{passive:true});
leaf.addEventListener('touchstart',e=>{
  swipe=e.touches.length===1?e.touches[0]:null;
},{passive:true});
leaf.addEventListener('touchend',e=>{
  if(!swipe||e.touches.length)return;
  const dx=e.changedTouches[0].clientX-swipe.clientX;
  const dy=e.changedTouches[0].clientY-swipe.clientY;
  swipe=null;
  if(Math.abs(dx)>54&&Math.abs(dx)>2.1*Math.abs(dy))move(dx<0?'right':'left');
},{passive:true});
const address=pages.get('contact').body.querySelector('a[href^="mailto:"]');
const copy=document.createElement('button');
copy.className='copy';
copy.setAttribute('aria-label','Copy email address');
copy.title='Copy email address';
copy.innerHTML='<svg class="i" aria-hidden="true"><use href="#copy"/></svg><svg class="i" aria-hidden="true"><use href="#check"/></svg>';
address.after(copy);
copy.onclick=async()=>{
  const email=address.href.slice(7);
  try{
    await navigator.clipboard.writeText(email);
    copy.classList.add('done');
    one('#notice').textContent='Email address copied';
    clearTimeout(copyTimer);
    copyTimer=setTimeout(()=>copy.classList.remove('done'),1700);
  }catch{
    const range=document.createRange();
    range.selectNodeContents(address);
    const selection=window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
    one('#notice').textContent='Email selected. Use Copy to save it.';
  }
};
if('scrollRestoration' in history)history.scrollRestoration='manual';
