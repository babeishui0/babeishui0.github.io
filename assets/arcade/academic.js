// The /academic/ permalink and the two device routes share this document.
const academic=(()=>{
  const surface=one('.academic');
  const scroller=one('.academic-pages');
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
  function show(id,initialLoad){
    const target=section(id);
    const previous=article;
    article=target?.matches('.focus')?target:null;
    previous?.classList.remove('is-current');
    article?.classList.add('is-current');
    surface.classList.add('ready');
    surface.classList.toggle('detail',!!article);
    home.href='#'+active;
    const title=article?.querySelector('h1').textContent;
    document.title=title?title+' · Jing Zhang':'Jing Zhang · Academic View · University of Macau';
    visit.record('academic',article?.dataset.path||sections[id]);
    const saved=history.state?.readingTop;
    const top=Number.isFinite(saved)?saved:target&&!article?target.offsetTop-30:0;
    scroller.scrollTo({top,behavior:'instant'});
    const focus=article?.querySelector('.leave')||(previous&&one('.profile a[href="'+address(previous.id)+'"]'))||home;
    if(!initialLoad)focus.focus({preventScroll:true});
  }
  function sync(initial=false){
    const id=academicRoute();
    if(id===route)return id!==null;
    const entering=route===null;
    route=id;
    if(visit.isOpen())one('.souvenir').close();
    sheetMotion.finish();
    transfer.reset();
    skipBoot();
    if(pending)clearOrder();
    if(id===null){
      render();
      if(!current){
        document.title='Jing Zhang · Juice '+(active==='pocket'?'Pocket':'Station');
        visit.record(active);
      }
      sheetMotion.change(false,!!current);
      return true;
    }
    if(entering){
      if(active!==edition()||current||root.hasAttribute('data-lens'))render();
      sheetMotion.change(true,initial);
    }
    show(id,initial);
    return true;
  }
  function change(hash,state,replace=false){
    try{
      history[replace?'replaceState':'pushState'](state,'',hash);
    }catch{
      location.hash=hash;
      return;
    }
    sync();
  }
  function exit(mode=active){
    if(route===null)return;
    if(mode===active&&history.state?.fromDevice)history.back();
    else change('#'+mode,{depth:0},true);
  }
  function up(){
    if(!article)return exit();
    if(history.state?.fromProfile)return history.back();
    change(article.querySelector('.leave').hash,{device:active},true);
  }
  document.addEventListener('click',e=>{
    if(e.defaultPrevented||e.button||e.metaKey||e.shiftKey||e.altKey||e.ctrlKey)return;
    const link=e.target.closest('a');
    if(!link)return;
    if(link.matches('.sheet-slot,.academic-link')){
      e.preventDefault();
      if(route!==null)return article?up():scroller.scrollTo({top:0,behavior:reduced.matches?'instant':'smooth'});
      if(!current&&!pending&&!transfer.running()&&!visit.isOpen()){
        change(address(),{device:active,fromDevice:true});
      }
      return;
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
        change(link.hash,{device:active,fromProfile:true});
      }else{
        if(link.hash===location.hash)section(route)?.scrollIntoView({block:'start',behavior:'instant'});
        else change(link.hash,{device:active,fromDevice:history.state?.fromDevice},true);
      }
    }
  });
  window.addEventListener('keydown',e=>{
    if(route===null||e.defaultPrevented||visit.isOpen()||e.key!=='Escape'||e.repeat)return;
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
  return {sync,exit};
})();
