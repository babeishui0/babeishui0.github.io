// A short run along Macau's waterfront. Coordinates are in LCD pixels,
// measured from the waterline so rotating the device never resets a run.
function createRuningJuice(panel,cue,reduced){
  const find=s=>panel.querySelector(s);
  const canvas=find('canvas'), c=canvas.getContext('2d');
  const message=find('.game-message'), action=find('.again'), pause=find('.pause');
  const counter=find('.score'), progress=find('.course i');
  const events=new AbortController();
  const listen=(el,name,fn)=>el.addEventListener(name,fn,{signal:events.signal});
  const held=new Map(), pad=document.querySelector('.dpad'), jumpButton=document.querySelector('.action .a');
  const left=pad.querySelector('[data-dir=left]'),right=pad.querySelector('[data-dir=right]');
  const piers=[
    // Start, end, elevation. Higher ledges can be jumped through from below.
    [0,202,0],[238,394,0],[436,566,16],[609,777,0],[819,957,12],
    [1004,1190,0],[1232,1316,22],[1356,1462,39],[1514,1640,14],[1686,1940,0],
    [112,169,37],[305,361,42],[675,737,38],[1043,1115,39],[1751,1814,40]
  ];
  const oranges=[
    [81,15],[125,52],[155,52],[220,42],[271,16],[335,57],[415,48],[490,33],
    [583,49],[650,17],[704,53],[799,46],[886,29],[980,50],[1076,54],
    [1207,51],[1278,40],[1408,56],[1488,69],[1572,30],[1664,47],[1780,55],[1832,16]
  ];
  const crabs=[[273,354,0],[653,733,0],[1056,1138,0],[1549,1618,14]];
  const finish=1870,checkpoints=[34,631,1027,1530];
  let width,height,ground,x,y,vx,vy,face,grace,buffer,onFloor,time,checkpoint,autoRun;
  const fruit=new Set(),cleared=new Set();
  let state,frame,last,accumulator,walk,burst=[],tap=0;
  function resize(){
    if(!canvas.clientHeight)return;
    height=canvas.height=182;
    width=canvas.width=Math.round(height*canvas.clientWidth/canvas.clientHeight);
    ground=Math.round(height*.805);
    draw();
  }
  function say(title,subtitle,button){
    message.hidden=!title;
    find('.game-message b').textContent=title||'';
    find('.game-message span').textContent=subtitle||'';
    action.hidden=!button;
    action.textContent=button||'';
  }
  function release(){
    held.clear();
    tap=0;
    for(const button of [left,right,jumpButton])button.classList.remove('pressed');
  }
  function reset(start){
    if(start){
      fruit.clear();
      cleared.clear();
      checkpoint=0;
      time=0;
    }
    x=checkpoints[checkpoint];
    y=checkpoint===3?14:0;
    vx=vy=buffer=walk=0;
    grace=.1;
    face=1;
    onFloor=true;
    autoRun=false;
    burst=[];
    state='ready';
    pause.hidden=false;
    counter.textContent=fruit.size+'/'+oranges.length;
    say(start?'Runing Juice':'Checkpoint',start?'Tap to run and jump · Collect oranges':'Keep going, King of Juice!');
    if(width)draw();
  }
  function halt(kind,title){
    cancelAnimationFrame(frame);
    release();
    state=kind;
    pause.hidden=true;
    if(kind==='paused')say('Paused','Reach Juice Station with your oranges.','Resume');
    if(kind==='lost'){
      cue('drop');
      say(title,'Oranges kept · '+fruit.size+' / '+oranges.length,'Try again');
    }
    if(kind==='won'){
      cue('bonus');
      say('Juice delivered!',fruit.size+' / '+oranges.length+' oranges · '+time.toFixed(1)+' s','Play again');
    }
  }
  function start(){
    if(state==='running')return;
    if(state==='lost'||state==='won')reset(state==='won');
    state='running';
    say();
    pause.hidden=false;
    canvas.focus({preventScroll:true});
    accumulator=0;
    last=performance.now();
    frame=requestAnimationFrame(tick);
  }
  function jump(){
    if(state!=='ready'&&state!=='running'){start();return}
    start();
    buffer=.14;
    jumpButton.classList.add('pressed');
  }
  function togglePause(){
    if(state==='paused')start();
    else if(state==='running'||state==='ready')halt('paused');
  }
  function scatter(px,py,color){
    if(reduced.matches)return;
    for(let i=0;i<8;i++)burst.push({x:px,y:py,vx:Math.cos(i*2.4)*46,vy:Math.sin(i*2.4)*45+23,life:.32,color});
  }
  const crabX=([a,b],i)=>(a+b)/2+Math.sin(time*1.8+i)*(b-a)/2;
  function step(dt){
    time+=dt;
    const controls=[...held.values()];
    const direction=autoRun?1:controls.some(Boolean)?Number(controls.includes(1))-Number(controls.includes(-1)):Math.sign(tap);
    tap=Math.sign(tap)*Math.max(0,Math.abs(tap)-dt);
    if(direction)face=direction;
    const accel=(direction?810:1110)*dt;
    vx+=Math.max(-accel,Math.min(accel,direction*132-vx));
    if(buffer>0&&grace>0){
      buffer=grace=0;
      vy=295;
      onFloor=false;
      cue('jump');
      scatter(x,y,'#fff1cd');
    }
    buffer-=dt;
    grace-=dt;
    walk+=Math.abs(vx)*dt;
    x=Math.max(10,Math.min(finish,x+vx*dt));
    const old=y;
    vy-=740*dt;
    y+=vy*dt;
    onFloor=false;
    if(vy<=0){
      for(const [a,b,h] of piers){
        if(x+5>a&&x-5<b&&old>=h&&y<=h){
          y=h;
          vy=0;
          grace=.1;
          onFloor=true;
        }
      }
    }
    if(y<-29)return halt('lost','Splash!');
    if(onFloor&&checkpoint+1<checkpoints.length&&x>=checkpoints[checkpoint+1]){
      checkpoint++;
      scatter(checkpoints[checkpoint],y+27,'#73ffcb');
      cue('open');
    }
    oranges.forEach(([fx,fy],i)=>{
      if(!fruit.has(i)&&Math.abs(fx-x)<12&&Math.abs(fy-y-10)<16){
        fruit.add(i);
        counter.textContent=fruit.size+'/'+oranges.length;
        scatter(fx,fy,'#ffdc50');
        cue('fruit');
      }
    });
    for(let i=0;i<crabs.length;i++){
      const h=crabs[i][2],cx=crabX(crabs[i],i);
      if(cleared.has(i)||Math.abs(x-cx)>13||y>h+11||y+16<h)continue;
      if(old>=h+8&&vy<0){
        cleared.add(i);
        y=h+11;
        vy=211;
        scatter(cx,h+6,'#ff99c0');
        cue('zoom');
      }else return halt('lost','Pinched!');
    }
    for(const bit of burst){
      bit.life-=dt;
      bit.x+=bit.vx*dt;
      bit.y+=bit.vy*dt;
      bit.vy-=170*dt;
    }
    if(burst.length)burst=burst.filter(bit=>bit.life>0);
    if(x>=finish)halt('won');
  }
  function tick(now){
    accumulator+=Math.min(.067,(now-last)/1000);
    last=now;
    while(accumulator>=1/120&&state==='running'){
      step(1/120);
      accumulator-=1/120;
    }
    draw();
    if(state==='running')frame=requestAnimationFrame(tick);
  }

  const ink='#321c42',cream='#fff6cf',gold='#ffc64a';
  function rect(px,py,w,h,color){
    c.fillStyle=color;
    c.fillRect(Math.round(px),Math.round(py),w,h);
  }
  function sprite(rows,palette){
    const image=document.createElement('canvas');
    image.width=Math.max(...rows.map(row=>row.length));
    image.height=rows.length;
    const ctx=image.getContext('2d');
    rows.forEach((row,j)=>[...row].forEach((key,i)=>{
      if(key==='.'){return}
      ctx.fillStyle=palette[key];
      ctx.fillRect(i,j,1,1);
    }));
    return image;
  }
  const paint={k:ink,w:cream,y:'#ffe868',o:'#ffae25',r:'#f36228',s:'#ff8d26',p:'#ff696b',a:'#ffcf50',b:'#c4f7fa'};
  const cup=sprite([
    '.......kk.......',
    '..kk..kyyk..kk..',
    '..kyk.kyyk.kyk..',
    '..kwykywwykyyk..',
    '..koyyoppyyoak..',
    '...koyyyyyyok...',
    '...kkkkkkkkkk...',
    '.kkwwwwwwwwwwkk.',
    '.kwbbbbbbbbbbwk.',
    '.kkkkkkkkkkkkkk.',
    '..kwaaaaoooosk..',
    '..kwyooooooosk..',
    '..kbokkooookkk..',
    '..kwokkooookkk..',
    '..kbppoooooppk..',
    '..kbssookkosrk..',
    '...ksssoossrk...',
    '...krrrrrrrrk...',
    '...kbbbbbbbwk...',
    '....kkkkkkkk....'
  ],paint);
  const orange=sprite([
    '......ggg..','....kggG...','..kkkkkkk..','.kywwyyook.','kywyyyaoook',
    'kyyyyaooosk','kaaaaooossk','kooossssrsk','.kssrrrrrk.','..kkkkkkk..'
  ],{...paint,g:'#1d6946',G:'#99f580'});
  const crab=sprite([
    '....kk....kk....','...kwwk..kwwk...','k.kkwkkkkkwkkk.k','kpkvkkkkkkkkvkpk',
    'kppvvvvvvvvvvppk','.kkvppvvvvppvkk.','..kvvvvvvvvvvk..','...kddddddddk...',
    '..kkkdkddkdkk...','.kk.kk.kk.kk.kk.'
  ],{...paint,v:'#cf79eb',d:'#8851b2'});
  function hero(){
    const stride=onFloor?Math.abs(vx)>18?Math.floor(walk/8)%2?2:-2:0:2;
    c.save();
    c.translate(Math.round(x),Math.round(ground-y));
    c.scale(face,1);
    if(onFloor)rect(-9,-1,18,2,'#23143888');
    for(const side of [-1,1]){
      const px=side*(4+Math.abs(stride)*.6)-3,py=side*stride>0?-6:-4;
      rect(px,py,7,4,ink);
      rect(px+1,py+1,5,2,'#fc5e55');
      rect(px+4,py+1,2,1,cream);
      rect(side*7-2,-10+(side*stride),4,4,ink);
      rect(side*7-1,-9+(side*stride),2,2,cream);
    }
    c.drawImage(cup,-8,-23-(onFloor&&stride>0?1:0));
    c.restore();
  }
  function pier(a,b,h){
    const top=ground-h,w=b-a;
    if(w>77){
      for(let p=a+9;p<=b-9;p+=27){
        rect(p,top+8,7,60,ink);
        rect(p+1,top+10,2,55,'#664064');
        rect(p-1,top+14,9,2,'#ab6060');
      }
    }
    rect(a,top,w,10,ink);
    rect(a+2,top-1,w-4,12,ink);
    rect(a+1,top,w-2,2,'#a2ffdc');
    rect(a+1,top+2,w-2,2,'#33bda7');
    rect(a+2,top+5,w-4,4,'#ae5860');
    for(let p=a+4;p<b-6;p+=14){
      rect(p,top+5,1,4,ink);
      rect(p+2,top+5,Math.min(11,b-p-4),1,'#feab69');
      rect(p+2,top+7,2,1,'#673057');
      rect(p-1,top+1,3,1,cream);
    }
  }
  function flag(px,py,lit){
    rect(px,py-33,3,33,ink);
    rect(px+1,py-33,1,32,cream);
    rect(px-1,py-35,5,4,gold);
    for(let i=0;i<6;i++){
      rect(px+3,py-31+i,14-i*2,12-i*2,lit?'#4ee5ae':'#ff6583');
    }
    rect(px+5,py-27,3,3,cream);
  }
  function station(px,py){
    rect(px-19,py-47,38,47,ink);
    rect(px-17,py-45,34,43,'#f5dfcf');
    rect(px-14,py-42,28,29,ink);
    rect(px-12,py-40,24,7,'#7a5289');
    rect(px-12,py-31,24,16,'#4d375f');
    for(let j=0;j<2;j++)for(let i=0;i<3;i++){
      const col=px-10+8*i,row=py-30+8*j;
      rect(col,row,4,6,[gold,'#59d3ea','#ff809a'][i]);
      rect(col,row,4,1,cream);
    }
    rect(px-10,py-10,20,6,ink);
    rect(px-9,py-9,18,1,'#916678');
    rect(px-1,py-38,2,3,gold);
    rect(px-5,py-37,10,2,gold);
    c.drawImage(orange,px-5,py-56);
  }
  function draw(){
    c.clearRect(0,0,width,height);
    const scroll=Math.max(0,Math.min(1940-width,Math.round(x-width*.29)));
    c.save();
    c.translate(-scroll,0);
    for(const [a,b,h] of piers)if(b>scroll&&a<scroll+width)pier(a,b,h);
    checkpoints.forEach((px,i)=>{if(i)flag(px-7,ground-(i===3?14:0),checkpoint>=i)});
    station(finish+12,ground);
    for(let i=0;i<3;i++)rect(55+i*2,ground-16+i*2,2,10-i*4,cream);
    oranges.forEach(([px,py],i)=>{
      if(fruit.has(i)||px<scroll-8||px>scroll+width+8)return;
      const hop=reduced.matches?0:Math.round(Math.sin(time*4+i)*1.5);
      c.drawImage(orange,px-5,ground-py-5+hop);
    });
    crabs.forEach((row,i)=>{
      if(!cleared.has(i))c.drawImage(crab,Math.round(crabX(row,i))-8,ground-row[2]-10);
    });
    hero();
    for(const bit of burst)rect(bit.x,ground-bit.y,2,2,bit.color);
    rect(scroll,ground+22,width,16,'#4b99d693');
    for(let j=0;j<width;j+=15){
      const tide=reduced.matches?0:Math.round(Math.sin(time*3+j)*1.5);
      rect(scroll+j,ground+21+tide,9,1,'#b0efff');
      rect(scroll+j+5,ground+25-tide,8,1,'#6ccff7');
    }
    c.restore();
    progress.style.transform='scaleX('+x/finish+')';
  }

  function pressControl(key,dir){
    if(!dir){held.set(key,0);jump();return}
    start();
    autoRun=false;
    tap=dir*.095;
    held.set(key,dir);
    (dir<0?left:right).classList.add('pressed');
  }
  function lift(key){
    const dir=held.get(key);
    held.delete(key);
    if(dir&&![...held.values()].includes(dir))(dir<0?left:right).classList.remove('pressed');
    if(dir===0&&![...held.values()].includes(0))jumpButton.classList.remove('pressed');
  }
  function keydown(event,key){
    if(key==='p'){event.preventDefault();if(!event.repeat)togglePause();return}
    const dir={arrowleft:-1,arrowright:1,arrowup:0,a:0,' ':0,enter:0}[key];
    if(dir==null)return;
    if((key===' '||key==='enter')&&event.target.closest('button,a'))return;
    event.preventDefault();
    if(!event.repeat)pressControl(key,dir);
  }
  listen(window,'keyup',e=>lift(e.key.toLowerCase()));
  for(const [el,dir] of [[left,-1],[right,1],[pad.querySelector('[data-dir=up]'),0],[jumpButton,0],[canvas,0]]){
    listen(el,'pointerdown',e=>{
      if(e.button!==0)return;
      e.preventDefault();
      el.setPointerCapture(e.pointerId);
      pressControl(e.pointerId,dir);
      if(el===canvas&&![...held.values()].some(Boolean))autoRun=true;
    });
    listen(el,'lostpointercapture',e=>lift(e.pointerId));
    if(el!==canvas)el.addEventListener('click',e=>{
      e.stopImmediatePropagation();
      e.preventDefault();
      if(!e.detail){
        pressControl('tap',dir);
        lift('tap');
      }
    },{capture:true,signal:events.signal});
  }
  function blur(){if(state==='running')halt('paused')}
  listen(window,'blur',blur);
  listen(document,'visibilitychange',()=>{if(document.hidden)blur()});
  listen(pause,'click',togglePause);
  listen(action,'click',start);
  const observer=new ResizeObserver(resize);
  reset(true);
  resize();
  observer.observe(canvas);
  return {keydown,jump,stop(){
    events.abort();
    observer.disconnect();
    cancelAnimationFrame(frame);
    release();
  }};
}
