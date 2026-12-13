// Keep both URLs independently loadable. Pass only the on-screen position
// of the book between documents, never a snapshot or a copy of the page.
(()=>{
  const html=document.documentElement;
  const academic=html.classList.contains('academic-view');
  const reduce=matchMedia('(prefers-reduced-motion:reduce)');
  const native='onpagereveal' in window&&'onpageswap' in window&&location.protocol!=='file:';
  const key='juice.book';
  const links=academic?'.wordmark,footer a':'.book-slot,.academic-link';
  let closing=false,turn,timer;
  function read(){
    try{return JSON.parse(sessionStorage.getItem(key))}catch{return null}
  }
  function store(state){
    try{sessionStorage.setItem(key,JSON.stringify(state));return true}catch{return false}
  }
  function position(){
    const mode=html.dataset.view;
    const source=document.querySelector(mode==='pocket'?'.pixels':'.volume');
    let box=source.getBoundingClientRect();
    if(box.bottom<0||box.top>innerHeight||!box.width)box=document.querySelector('.academic-link').getBoundingClientRect();
    const x=(box.left+box.width/2)/innerWidth*100;
    const y=(box.top+box.height/2)/innerHeight*100;
    const w=(mode==='pocket'?box.width:Math.min(box.width,box.height*.8))/innerWidth*50;
    const h=box.height/innerHeight*50;
    return {x,y,w,h,mode,scroll:scrollY};
  }
  function locate(p){
    if(!p||![p.x,p.y,p.w,p.h].every(Number.isFinite))return;
    const {x,y,w,h}=p;
    html.style.setProperty('--book-hinge',x+'% '+y+'%');
    html.style.setProperty('--book-edge','inset('+(y-h)+'% '+(100-x-w)+'% '+(100-y-h)+'% '+(x-w)+'% round 7px)');
  }
  function reset(){
    closing=false;
    clearTimeout(timer);
    turn?.remove();
    delete html.dataset.opening;
    delete html.dataset.closing;
  }
  function sheet(returning){
    turn=document.createElement('div');
    turn.className='paper-turn'+(returning?' returning':'');
    turn.setAttribute('aria-hidden','true');
    document.body.append(turn);
  }
  function arrive(){
    reset();
    const state=read();
    if(!state||Date.now()-state.at>15000||state.to!==(academic?'academic':html.dataset.view))return;
    if(!academic&&location.hash.includes('/'))return;
    if(!academic){
      delete html.dataset.boot;
      html.dataset.arrived='';
      if(state.mode===state.to&&Number.isFinite(state.scroll)){
        const restore=()=>window.scrollTo({top:state.scroll,behavior:'instant'});
        if(document.readyState!=='complete')document.addEventListener('DOMContentLoaded',restore,{once:true});
        else restore();
      }
    }
    locate(academic?state:position());
    if(native||reduce.matches)return;
    if(academic)html.dataset.opening='';
    else sheet(true);
    timer=setTimeout(reset,660);
  }
  document.addEventListener('click',e=>{
    const link=e.target.closest(links);
    if(!link||e.defaultPrevented||e.button||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
    if(closing||html.matches('[data-transfer],[data-lens]')||document.querySelector('.dispensing')){
      e.preventDefault();return;
    }
    const to=academic?link.hash.slice(1):'academic';
    const state=academic?read():position();
    if(!store({...state,at:Date.now(),to}))return;
    if(!academic&&typeof music!=='undefined')music.cue('open');
    if(native||reduce.matches||!document.body.animate)return;
    // Older browsers and local file previews use the same paper silhouette.
    e.preventDefault();
    closing=true;
    locate(state);
    if(academic)html.dataset.closing='';
    else sheet(false);
    timer=setTimeout(()=>{
      location.assign(link.href);
      timer=setTimeout(reset,3000);
    },academic?240:610);
  });
  // pagehide also covers history traversal without a click on a return link.
  window.addEventListener('pagehide',()=>{
    const previous=read();
    if(academic&&previous?.to==='academic')store({...previous,to:previous.mode,at:Date.now()});
    if(!academic&&!html.hasAttribute('data-lens'))store({...position(),to:'academic',at:Date.now()});
    reset();
  });
  window.addEventListener('pageshow',e=>{if(e.persisted)arrive()});
  window.addEventListener('pagereveal',e=>{
    if(!e.viewTransition)return;
    if(!academic)locate(position());
    // A resize or an immediate second navigation can cancel a snapshot.
    // Leave the live document visible without restarting the transition.
    e.viewTransition.ready.catch(reset);
  });
  arrive();
})();
