(()=>{
  const wordmark=document.querySelector('.wordmark');
  try{
    if(sessionStorage.getItem('juice.return')==='pocket')wordmark.href=wordmark.getAttribute('href').replace('#station','#pocket');
  }catch{}
  const homeTitle=document.title;
  function navigate(){
    const article=document.querySelector('.focus:target');
    const title=article?.querySelector('h1').textContent;
    document.title=title?title+' · Jing Zhang':homeTitle;
    const sections={'#publications':'publications','#background':'cv','#writing':'blog'};
    visit.record('academic',article?.dataset.path||sections[location.hash]);
    if(article){
      window.scrollTo(0,0);
      article.querySelector('.leave').focus({preventScroll:true});
    }
  }
  window.addEventListener('hashchange',navigate);
  navigate();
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
})();
