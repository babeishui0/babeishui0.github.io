// Load the cartridge only when its menu item (or deep link) is opened.
const game=(()=>{
  const slot=one('[data-game-src]'), panel=one('.game');
  const message=one('.game-message'), retry=one('.again');
  const active=()=>root.hasAttribute('data-game');
  let player,loading=false;
  function load(){
    if(!active()||player||loading)return;
    retry.hidden=true;
    one('.pause').hidden=true;
    message.hidden=false;
    one('.game-message b').textContent='Runing Juice';
    one('.game-message span').textContent='Loading…';
    if(typeof createRuningJuice==='function'){
      player=createRuningJuice(panel,music.cue,reduced);
      return;
    }
    loading=true;
    const script=document.createElement('script');
    script.src=slot.dataset.gameSrc;
    script.onload=script.onerror=()=>{
      loading=false;
      script.remove();
      if(!active())return;
      if(typeof createRuningJuice==='function')load();
      else{
        one('.game-message span').textContent='Could not load the game.';
        retry.textContent='Retry';
        retry.hidden=false;
        retry.onclick=load;
      }
    };
    document.head.append(script);
  }
  function open(){
    skipBoot();
    root.dataset.game='';
    one('.start').inert=true;
    panel.inert=false;
    panel.querySelector('canvas').focus({preventScroll:true});
    music.cue('open');
    load();
  }
  function close(){
    player?.stop();
    player=null;
    panel.inert=true;
    one('.start').inert=false;
    root.removeAttribute('data-game');
    music.cue('back');
  }
  return {path:'runing-juice',active,open,close,
    keydown:(event,key)=>player?.keydown(event,key),jump:()=>player?.jump()};
})();
