// Pixel overlays use the same crop as the static panorama behind each display.
(()=>{
  const html=document.documentElement;
  // Retry the original JPEG or PNG if a compressed image fails to load or decode.
  function fallback(image){
    if(!image.matches?.('img[data-fallback]'))return;
    const src=image.dataset.fallback;
    delete image.dataset.fallback;
    image.src=src;
    if(image.classList.contains('panorama')){
      const key=image.closest('.sign')?'--station-scene':'--pocket-scene';
      html.style.setProperty(key,'url("'+image.src+'")');
    }
  }
  document.addEventListener('error',event=>fallback(event.target),true);
  for(const image of document.querySelectorAll('img[data-fallback]')){
    if(image.complete&&!image.naturalWidth)fallback(image);
  }
  const control=document.querySelector('.lighting select');
  const icon=document.querySelector('.lighting use');
  const still=matchMedia('(prefers-reduced-motion:reduce)');
  const views=Array.from(document.querySelectorAll('.scenery'),canvas=>({
    canvas,ctx:canvas.getContext('2d'),station:canvas.closest('.machine')!==null
  }));
  try{control.value=localStorage.getItem('juice.light')||'auto'}catch{}
  if(!control.value)control.value='auto';
  function setLight(){
    html.dataset.light=control.value==='auto'?daylight():control.value;
    document.querySelector('meta[name="theme-color"]').content=getComputedStyle(html).backgroundColor;
    icon.setAttribute('href',html.dataset.light==='night'?'#night':'#sky');
    control.parentNode.title='Lighting · '+control.value+' ('+html.dataset.light+')';
    refresh();
  }
  control.onchange=()=>{
    try{localStorage.setItem('juice.light',control.value)}catch{}
    setLight();
  };
  function resize(view){
    const {canvas,station}=view;
    const w=canvas.clientWidth,h=canvas.clientHeight;
    if(!w||!h)return;
    const width=station?496:320;
    const height=Math.round(width*h/w);
    if(canvas.width!==width)canvas.width=width;
    if(canvas.height!==height)canvas.height=height;
    const aspect=station?3:1672/941;
    const W=Math.max(canvas.width,canvas.height*aspect);
    const H=W/aspect;
    const mobile=matchMedia('(max-width:760px) and (orientation:portrait)').matches;
    view.crop=[W,H,(canvas.width-W)*(station ? (matchMedia('(max-width:760px)').matches ? .67 : .5) : mobile ? .65 : .5),(canvas.height-H)*(station ? .55 : .5)];
  }
  function draw(view,t){
    const {canvas,ctx:c,station,crop}=view;
    if(!crop)return;
    const [W,H,X,Y]=crop;
    const night=html.dataset.light==='night',w=canvas.width,h=canvas.height;
    c.clearRect(0,0,w,h);
    function pixel(x,y,a,b,color,opacity=1){
      c.fillStyle=color;
      c.globalAlpha=opacity;
      c.fillRect(Math.round(x),Math.round(y),a,b);
    }
    const point=(x,y,a,b,color,opacity)=>pixel(X+W*x,Y+H*y,a,b,color,opacity);
    // Slow stepped clouds, with three pixels of rim light along the top.
    for(let k=0;k<3;k++){
      const x=((t*1.8+k*151)%(w+110))-78,y=h*(.13+.084*k);
      const color=night?'#ccc9f9':'#fff7cf';
      pixel(x,y,53,2,color,.12);
      pixel(x+12,y-2,30,2,color,.15);
      pixel(x+19,y-4,14,2,color,.17);
      pixel(x+22,y-5,8,1,color,.31);
    }
    if(night){
      for(let i=1;i<42;i++){
        const alpha=.55+.39*Math.sin(i*93+t*1.65);
        pixel((i*1297)%w,(i*13.13)%(h*.39),1,1,'#ffeccc',alpha);
      }
    }
    if(station){
      const x=(t*8+263)%(w+130)-35;
      const y=h*.2+Math.sin(t*.62)*3;
      for(let i=0;i<3;i++){
        const flap=Math.sin(5*t+i)>.1?-1:1;
        const bx=x-i*11,by=y+(i===1?-4:i*2);
        const ink=night?'#e6d8f7':'#44234f';
        pixel(bx,by,2,1,ink,.85);
        pixel(bx-2,by+flap,2,1,ink,.85);
        pixel(bx+2,by+flap,2,1,ink,.85);
      }
      for(let i=0;i<8;i++)point(.768+i*.024,.499,2,2,'#ffd58b',.34+.31*Math.sin(i+t*2.5));
    }else{
      // Points on the tower, hotels and shoreline move with the photo crop.
      for(let i=0;i<46;i++){
        const x=.54+(i*79%175)/400;
        const y=.589-(i*13%11)/300;
        point(x,y,1+(i%2),1,i%3?'#ffe4a3':'#ffc4cf',(.53+.42*Math.sin(i*61+t*.94))*(night?1:.48));
      }
      if(t%2.8<.64)point(.794,.09,2,2,'#ff815b');
      const shipX=(t*.017+.6)%1.15-.06;
      const shipY=.75+Math.sin(t*2)*.004;
      for(const [dx,dy,a,b,col] of [[-9,0,18,1,'#ffb455'],[-8,1,15,2,'#321f4d'],[-6,-2,10,2,'#fff1bc'],[-3,-4,6,2,'#df6f68'],[-2,-6,1,2,'#45205b'],[-13,4,21,1,'#ffe2a799']]){
        pixel(X+W*shipX+dx,Y+H*shipY+dy,a,b,col);
      }
    }
    for(let i=0;i<86;i++){
      const x=((i*137)%997)/1000*(station ? .685 : 1);
      const y=(station ? .655 : .64)+(i*139%307)/1000;
      const opacity=.38+.34*Math.sin(i*24+t*(1.1+i%3));
      point(x+.006*Math.sin(t+i),y,2+i%7,1,i%3?'#ffebb0':'#ffaac7',opacity);
    }
    c.globalAlpha=1;
  }
  let timer,frame;
  const dialog=document.querySelector('.souvenir');
  function tick(){
    clearTimeout(timer);
    cancelAnimationFrame(frame);
    if(document.hidden||html.matches('[data-lens],[data-transfer],[data-academic],[data-sheet-motion]')||dialog.open)return;
    const view=views.find(v=>v.station===(html.dataset.view==='station'));
    draw(view,still.matches?0:performance.now()/1000);
    if(!still.matches)timer=setTimeout(()=>frame=requestAnimationFrame(tick),75);
  }
  function refresh(){views.forEach(resize);tick()}
  const observer=new ResizeObserver(refresh);
  views.forEach(view=>observer.observe(view.canvas));
  new MutationObserver(tick).observe(html,{attributes:true,attributeFilter:['data-lens','data-view','data-transfer','data-academic','data-sheet-motion']});
  new MutationObserver(tick).observe(dialog,{attributes:true,attributeFilter:['open']});
  function updateDaylight(){
    if(control.value!=='auto'||html.dataset.light===daylight())return false;
    setLight();
    return true;
  }
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden||!updateDaylight())refresh();
  });
  still.addEventListener('change',refresh);
  setInterval(updateDaylight,60000);
  setLight();
})();
