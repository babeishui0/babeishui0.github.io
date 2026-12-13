// The /academic/ permalink and the two device routes share this document.
const academic=(()=>{
  const surface=one('.academic');
  const scroller=one('.sheet-ink');
  const slides=pageSlider(el=>el.hidden=true);
  for(const page of all('.academic .focus'))page.hidden=true;
  const home=one('.wordmark');
  const sections={publications:'publications',background:'cv',writing:'blog'};
  let route=null,article;
  const address=(id='')=>'#academic'+(id?'/'+id:'');
  const section=id=>{
    const el=id&&document.getElementById(id);
    return el&&surface.contains(el)?el:null;
  };
  for(const link of all('.sheet-slot,.academic-link'))link.href=address();
  for(const link of surface.querySelectorAll('a[href^="#"]')){
    if(section(link.hash.slice(1)))link.href=address(link.hash.slice(1));
  }
  function show(id,entering=false){
    if(!entering&&id===route)return;
    route=id;
    const target=section(id);
    const previous=article;
    article=target?.matches('.focus')?target:null;
    previous?.classList.remove('is-current');
    article?.classList.add('is-current');
    surface.classList.add('ready');
    const page=article||scroller;
    page.hidden=false;
    if(entering)scroller.hidden=!!article;
    slides.show(page,article?1:-1,entering);
    home.href='#'+active;
    const title=article?.querySelector('h1').textContent;
    document.title=title?title+' · Jing Zhang':'Jing Zhang · Academic View · University of Macau';
    visit.record('academic',article?.dataset.path||sections[id]);
    const saved=history.state?.readingTop;
    const top=Number.isFinite(saved)?saved:target&&!article?
      target.getBoundingClientRect().top-scroller.getBoundingClientRect().top+scroller.scrollTop-30:0;
    page.scrollTo({top,behavior:entering||article||previous||reduced.matches?'instant':'smooth'});
    const focus=article?.querySelector('.leave')||(previous&&one('.profile a[href="'+address(previous.id)+'"]'))||home;
    if(!entering){
      focus.focus({preventScroll:true});
    }
  }
  function exit(mode='station'){
    if(mode==='station'&&history.state?.fromDevice==='station')history.back();
    else transfer.change(mode);
  }
  function change(hash,state,replace=false){
    try{
      history[replace?'replaceState':'pushState'](state,'',hash);
      transfer.sync();
    }catch(error){
      if(error.name!=='SecurityError')throw error;
      location.hash=hash;
    }
  }
  function up(){
    if(!article)return exit();
    if(history.state?.fromProfile)return history.back();
    change(article.querySelector('.leave').hash,{},true);
  }
  document.addEventListener('click',e=>{
    if(e.defaultPrevented||e.button||e.metaKey||e.shiftKey||e.altKey||e.ctrlKey)return;
    const link=e.target.closest('a');
    if(!link)return;
    if(link.matches('.sheet-slot,.academic-link')){
      e.preventDefault();
      if(!transfer.running()&&root.hasAttribute('data-academic')){
        if(article)return up();
        if(route)return change(address(),{fromDevice:history.state?.fromDevice},true);
        return scroller.scrollTo({top:0,behavior:reduced.matches?'instant':'smooth'});
      }
      return transfer.change('academic');
    }
    if(!surface.contains(link)||!link.hash||link.origin!==location.origin)return;
    if(link.matches('.wordmark,footer a')){
      e.preventDefault();
      exit(link.hash.slice(1));
    }else if(link.hash.startsWith('#academic/')){
      e.preventDefault();
      if(link.matches('.leave'))return up();
      const detail=section(link.hash.slice(10))?.matches('.focus');
      if(detail){
        history.replaceState({...history.state,readingTop:scroller.scrollTop},'');
        change(link.hash,{fromProfile:true});
      }else{
        if(link.hash===location.hash)section(route)?.scrollIntoView({block:'start',behavior:reduced.matches?'instant':'smooth'});
        else change(link.hash,{fromDevice:history.state?.fromDevice},true);
      }
    }
  });
  window.addEventListener('keydown',e=>{
    if(!root.hasAttribute('data-academic')||transfer.running()||e.defaultPrevented||visit.isOpen()||e.key!=='Escape'||e.repeat)return;
    e.preventDefault();
    up();
  });
  for(const button of document.querySelectorAll('[data-citation]')){
    const status=button.nextElementSibling;
    const value=button.dataset.citation;
    let timer;
    button.onclick=async()=>{
      clearTimeout(timer);
      try{
        await navigator.clipboard.writeText(value);
        status.textContent='BibTeX copied';
        timer=setTimeout(()=>status.replaceChildren(),2200);
      }catch{
        const area=document.createElement('textarea');
        area.value=value;
        area.readOnly=true;
        area.setAttribute('aria-label','BibTeX citation');
        status.replaceChildren('Select and copy the citation',area);
        area.select();
      }
    };
  }
  for(const link of document.querySelectorAll('.prose a[href^="https://my.feishu.cn/"]')){
    const line=link.closest('p');
    if(line?.textContent.trim()==='You can view the full blog in this Blog Link.'){
      link.textContent='Read the full review on Feishu ↗';
      line.replaceChildren(link);
    }
  }
  return {show,exit};
})();
