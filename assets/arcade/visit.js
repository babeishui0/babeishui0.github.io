// A receipt belongs to the current tab. Only route identifiers are retained.
const visit=(()=>{
  const dialog=document.querySelector('.souvenir');
  const find=s=>dialog.querySelector(s);
  const front=find('.ticket-face'),reverse=find('.ticket-reverse');
  const stock=find('.ticket-stock'),save=find('.save-ticket');
  const preview=find('.ticket-image'),note=find('.ticket-note');
  const handheld=matchMedia('(pointer:coarse)').matches||/Android|iPhone|iPad|iPod/i.test(navigator.userAgent)||
    (navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
  if(handheld)save.querySelector('span').textContent='Save image';
  const privacy=note.textContent;
  const key='juice.visit.1';
  const items=[
    ['station','Juice Station'],['pocket','Juice Pocket'],['academic','Academic View'],
    ['runing-juice','Runing Juice'],['about','Original Juice'],['publications','Blue Silicon'],['blog','Cherry Bytes'],
    ['cv','Education & CV'],['news','News roll'],['contact','Lemon Link']
  ];
  const titles={station:'JUICE STATION',pocket:'JUICE POCKET',academic:'ACADEMIC VIEW'};
  let historyData={},device='station';
  function load(){
    try{
      const data=JSON.parse(sessionStorage.getItem(key));
      if(data&&typeof data==='object'&&!Array.isArray(data))historyData=data;
    }catch{}
  }
  function record(mode,path){
    device=mode;
    if(!historyData[mode])historyData[mode]=1;
    if(path)historyData[path]=(historyData[path]||0)+1;
    try{
      sessionStorage.setItem(key,JSON.stringify(historyData));
    }catch{}
  }
  load();
  // Another page in this tab can have added items while this one was cached.
  window.addEventListener('pageshow',e=>{if(e.persisted)load()});
  const ink='#31283c',soft='#655b64',accent='#a2452e';
  const paper='#fff9ed';
  const sounds=key=>{if(typeof music!=='undefined')music.cue(key)};
  const pad=n=>String(n).padStart(2,'0');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const qr=find('#home-qr').content.querySelector('svg');
  let qrPath;
  function sheet(canvas){
    const c=canvas.getContext('2d');
    c.setTransform(3,0,0,3,0,0);
    c.fillStyle=paper;
    c.fillRect(0,0,320,480);
    c.fillStyle='#56312607';
    for(let y=0;y<480;y+=3)c.fillRect(0,y,320,.7);
    return c;
  }
  function text(c,string,x,y,font='600 13px monospace',align='left',color=ink,width=276){
    c.fillStyle=color;
    c.font=font;
    c.textAlign=align;
    c.fillText(string,x,y,width);
  }
  function rule(c,y){
    c.fillStyle='#695e69';
    for(let x=21;x<299;x+=7)c.fillRect(x,y,4,1);
  }
  function skyline(c,top){
    c.save();
    c.translate(0,top);
    if(c.canvas===front){c.translate(38,0);c.scale(.76,.76)}
    c.fillStyle=accent;
    c.beginPath();c.arc(191,47,21,0,Math.PI*2);c.fill();
    c.fillStyle=ink;
    const line=(x1,y1,x2,y2,w=1)=>{
      c.lineWidth=w;c.strokeStyle=ink;
      c.beginPath();c.moveTo(x1,y1);c.lineTo(x2,y2);c.stroke();
    };
    for(let i=0;i<35;i++){
      const x=18+i*8,h=4+Math.floor((i*31)%17)+((i*7)%11);
      if(i<12)continue;
      c.fillRect(x,83-h,7,h);
      c.fillStyle=paper;
      for(let j=0;j<h-4;j+=5)c.fillRect(x+2,86-h+j,2,2);
      c.fillStyle=ink;
    }
    for(let x=34;x<109;x+=21)c.fillRect(x,71,3,12);
    line(20,72,108,72,3);line(54,53,54,76,2);line(76,53,76,76,2);
    for(const x of [54,76]){
      line(x,54,x-19,71);line(x,54,x+19,71);
    }
    line(230,5,230,31,1.4);
    line(228,33,225,83,3);line(232,33,235,83,3);
    c.fillRect(220,27,20,4);c.fillRect(223,31,14,3);c.fillRect(226,23,8,4);
    for(const x of [14,38,54,85,107,121,167,205,258,281]){
      const y=8+(x*13%37);
      c.fillRect(x,y,1,5);c.fillRect(x-2,y+2,5,1);
    }
    c.fillRect(19,83,282,2);
    for(let j=0;j<33;j++)c.fillRect(20+j*8,88+j*37%14,3+j*19%15,1);
    c.restore();
  }
  function draw(){
    const now=new Date();
    const stamp=new Intl.DateTimeFormat('en-GB',{day:'2-digit',month:'short',year:'numeric',timeZone:'Asia/Macau'}).format(now).toUpperCase();
    const time=new Intl.DateTimeFormat('en-GB',{hour:'2-digit',minute:'2-digit',timeZone:'Asia/Macau'}).format(now);
    const counts=items.map(([id,name])=>{
      const n=Object.entries(historyData).reduce((sum,[path,num])=>sum+(path.split('/')[0]===id?num:0),0);
      return [name,n];
    }).filter(([,n])=>n>0);
    const seen=Object.keys(historyData);
    const papers=seen.filter(p=>p.startsWith('publications/')).length;
    const posts=seen.filter(p=>/^blog\/\d/.test(p)).length;
    const f=sheet(front);
    text(f,'JUICE STATION',160,43,'22px Pixel,monospace','center');
    text(f,'MACAU   /   '+stamp+'   /   '+time,160,64,'600 12px monospace','center',soft);
    rule(f,78);
    text(f,'YOUR VISIT',22,98,'bold 12px monospace','left',accent);
    text(f,'QTY',298,98,'bold 12px monospace','right',accent);
    const line=Math.min(21,158/counts.length);
    counts.forEach(([name,n],i)=>{
      text(f,name,22,118+i*line);
      text(f,'× '+pad(n),298,118+i*line,'600 13px monospace','right');
    });
    if(counts.length<=4)skyline(f,185);
    else if(counts.length<=6)text(f,'Juice',160,252,'32px Sign,cursive','center',accent);
    rule(f,270);
    text(f,'Papers opened',22,292);text(f,pad(papers),298,292,'600 13px monospace','right');
    text(f,'Posts opened',22,312);text(f,pad(posts),298,312,'600 13px monospace','right');
    rule(f,324);
    text(f,'TOTAL',22,350,'18px Pixel,monospace');
    text(f,'0.00 MOP',298,350,'18px Pixel,monospace','right');
    text(f,'Thanks for visiting!',160,389,'32px Sign,cursive','center',accent);
    text(f,'JING ZHANG   /   JUICE',160,411,'bold 11px monospace','center');
    f.fillStyle=ink;
    for(let x=46;x<274;){
      const w=1+(x*7)%4;
      f.fillRect(x,426,w,21);x+=w+1+x%3;
    }
    text(f,titles[device]+' · '+pad(seen.length),160,464,'11px monospace','center',soft);
    front.setAttribute('aria-label','Juice Station receipt. '+counts.map(row=>row.join(' × ')).join(', ')+'. Papers opened '+papers+'. Posts opened '+posts+'. Total 0.00 MOP.');
    const r=sheet(reverse);
    text(r,'Greetings from',160,43,'14px Pixel,monospace','center');
    text(r,'Macau',160,97,'58px Sign,cursive','center',accent);
    skyline(r,109);
    rule(r,224);
    r.save();
    const size=qr.viewBox.baseVal.width;
    r.translate((320-size*4)/2,241);
    r.scale(4,4);
    qrPath??=new Path2D(qr.querySelector('path').getAttribute('d'));
    r.fillStyle=ink;r.fill(qrPath);
    r.restore();
    text(r,'Jing Zhang',160,420,'18px Pixel,monospace','center');
    text(r,'babeishui0.github.io',160,442,'600 13px monospace','center',accent);
    text(r,'University of Macau',160,460,'12px monospace','center',soft);
    filename='Juice-Macau-'+stamp.replaceAll(' ','-')+'.png';
    const version=++exportVersion;
    requestAnimationFrame(()=>requestAnimationFrame(()=>{
      if(dialog.open&&version===exportVersion)prepareDownload(version);
    }));
  }
  // Save both faces as one high-resolution souvenir without a network request.
  let exportVersion=0,downloadURL,filename,imageFile;
  function prepareDownload(version){
    const out=document.createElement('canvas');
    out.width=2100;out.height=1560;
    const c=out.getContext('2d');
    c.fillStyle='#28223e';c.fillRect(0,0,out.width,out.height);
    [front,reverse].forEach((face,i)=>{
      c.save();c.translate(60+1020*i,60);
      c.beginPath();
      for(let x=0;x<960;x+=30){c.lineTo(x,0);c.lineTo(x+15,14)}
      c.lineTo(960,0);
      for(let x=960;x>0;x-=30){c.lineTo(x,1440);c.lineTo(x-15,1426)}
      c.lineTo(0,1440);c.closePath();c.clip();
      c.drawImage(face,0,0);c.restore();
    });
    out.toBlob(blob=>{
      out.width=out.height=0;
      if(!blob||!dialog.open||version!==exportVersion)return;
      if(downloadURL)URL.revokeObjectURL(downloadURL);
      downloadURL=URL.createObjectURL(blob);
      imageFile=null;
      if(handheld&&navigator.share&&navigator.canShare){
        try{
          const file=new File([blob],filename,{type:blob.type});
          if(navigator.canShare({files:[file]}))imageFile=file;
        }catch{}
      }
      save.disabled=false;
      if(!preview.hidden)preview.src=downloadURL;
    },'image/png');
  }
  function open(){
    if(dialog.open||document.documentElement.matches('[data-transfer],[data-lens]')||document.querySelector('.dispensing'))return;
    dialog.classList.remove('torn','reversed','saving');
    note.textContent=privacy;
    preview.hidden=true;
    front.setAttribute('aria-hidden','false');
    reverse.setAttribute('aria-hidden','true');
    dialog.showModal();
    dialog.scrollTop=0;
    sounds('paper');
    draw();
    if(!document.fonts.check('22px Pixel')||!document.fonts.check('32px Sign')){
      Promise.all([document.fonts.load('22px Pixel'),document.fonts.load('32px Sign')])
        .then(()=>{if(dialog.open)draw()}).catch(()=>{});
    }
  }
  function tear(){
    dialog.classList.add('torn');
    sounds('drop');
    if(!reduced.matches&&stock.animate)stock.animate([
      {transform:'translateY(0) rotate(0)'},{transform:'translateY(12px) rotate(-3deg)',offset:.42},{transform:'none'}
    ],{duration:430,easing:'ease-out'});
    find('.turn-ticket').focus({preventScroll:true});
  }
  function turn(){
    const flipped=dialog.classList.toggle('reversed');
    front.setAttribute('aria-hidden',String(flipped));
    reverse.setAttribute('aria-hidden',String(!flipped));
    sounds('move');
  }
  let drag,wasTorn;
  stock.onpointerdown=e=>{
    if(!e.isPrimary||e.button!==0)return;
    wasTorn=dialog.classList.contains('torn');
    if(wasTorn)return;
    drag={y:e.clientY,id:e.pointerId};
    stock.setPointerCapture(e.pointerId);
  };
  stock.onpointermove=e=>{
    if(drag?.id!==e.pointerId)return;
    const distance=Math.max(0,e.clientY-drag.y);
    stock.style.transform='translateY('+Math.min(distance*.45,26)+'px) rotate('+Math.min(distance*.03,4)+'deg)';
    if(distance>=44){drag=null;stock.style.transform='';tear()}
  };
  stock.onpointerup=stock.onpointercancel=()=>{drag=null;stock.style.transform=''};
  stock.onclick=()=>{if(wasTorn)turn()};
  find('.take-ticket').onclick=tear;
  find('.turn-ticket').onclick=turn;
  save.onclick=async()=>{
    if(!downloadURL)return;
    dialog.classList.add('saving','torn');
    preview.src=downloadURL;
    preview.hidden=false;
    if(!handheld){
      const link=document.createElement('a');
      link.href=downloadURL;
      link.download=filename;
      link.click();
      note.textContent='You can also right-click the image to save it.';
      return;
    }
    // Share the prepared PNG in the tap handler while user activation is live.
    const hint='Touch and hold the image to save it to Photos.';
    note.textContent=hint;
    if(!imageFile)return;
    note.textContent='Choose “Save Image” in the share sheet, or touch and hold the image.';
    try{
      await navigator.share({files:[imageFile]});
    }catch{
      // Cancelling the sheet must never start a download.
      if(dialog.open&&!preview.hidden)note.textContent=hint;
    }
  };
  find('.back-ticket').onclick=()=>{
    dialog.classList.remove('saving');
    preview.hidden=true;
    note.textContent=privacy;
    find('.turn-ticket').focus({preventScroll:true});
  };
  find('.print-ticket').onclick=()=>window.print();
  find('.close-ticket').onclick=()=>dialog.close();
  dialog.onclick=e=>{if(e.target===dialog)dialog.close()};
  dialog.onclose=()=>{
    drag=null;stock.style.transform='';
    exportVersion++;
    save.disabled=true;
    imageFile=null;
    preview.removeAttribute('src');
    if(downloadURL)URL.revokeObjectURL(downloadURL);
    downloadURL=null;
  };
  document.querySelectorAll('.visit-launch').forEach(button=>button.onclick=open);
  return {record,isOpen:()=>dialog.open};
})();
