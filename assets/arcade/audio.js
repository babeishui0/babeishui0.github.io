// Original, opt-in loop. Schedule against the audio clock, independent of animation frames.
const music = (() => {
  const switches = document.querySelectorAll('.play');
  const chords = [[50,57,60,65,69],[43,55,59,64,69],[48,55,59,62,64],[45,52,55,59,64]];
  const motif = [76,0,72,0,0,69,72,0, 71,0,0,67,0,0,64,0, 67,0,71,0,74,0,0,76, 72,0,0,71,0,64,67,0];
  const pocketChords=[[48,55,59,62,64],[45,52,55,60,64],[41,48,52,57,60],[43,50,53,57,62]];
  const pocketMelody=[72,0,76,0,79,83,0,76, 81,0,0,76,72,0,71,0, 69,72,76,0,79,0,0,76, 74,0,71,0,67,0,71,0];
  let ctx, master, timer, beat, start, active = false;
  const step = 60 / 85 / 2;
  function note(pitch, when, length, level, wave) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = wave;
    osc.frequency.value = 440 * 2 ** ((pitch-69)/12);
    gain.gain.setValueAtTime(0,when);
    gain.gain.linearRampToValueAtTime(level,when+.024);
    gain.gain.exponentialRampToValueAtTime(.0001,when+length);
    osc.connect(gain).connect(master);
    osc.start(when);
    osc.stop(when+length+.01);
  }
  function schedule() {
    if (!active || ctx.state!=='running' || document.hidden) return;
    if (start < ctx.currentTime - step) start = ctx.currentTime + .06;
    while (start < ctx.currentTime+.24) {
      const pocket=document.documentElement.dataset.view==='pocket';
      const chord = (pocket?pocketChords:chords)[Math.floor(beat/8)%4];
      const melody=(pocket?pocketMelody:motif)[beat%32];
      if (beat%8 === 0) chord.forEach((key,i)=>note(key,start+.018*i,3.2,.1,'sine'));
      if (beat%8 === 0 || beat%8 === 5) note(chord[0]-12,start,1,.17,'sine');
      if (melody) note(melody,start,pocket?.39:1.25,pocket?.033:.064,pocket?'square':'triangle');
      if (!pocket&&beat%4===2)note(89,start,.065,.035,'triangle');
      start+=pocket?(beat%2?.32:.5):step;
      beat++;
    }
  }
  function audioMode(type){
    try{if(navigator.audioSession)navigator.audioSession.type=type}catch{}
  }
  function update() {
    switches.forEach(button=>{
      button.setAttribute('aria-pressed',String(active));
      button.title=active?'Mute sound (M)':'Turn on sound (M)';
      button.setAttribute('aria-label',active?'Mute sound':'Turn on sound');
    });
  }
  function stop() {
    active = false;
    clearInterval(timer);
    audioMode('auto');
    update();
    if (ctx) {
      const old = ctx;
      if(master)master.gain.setTargetAtTime(0,ctx.currentTime,.03);
      setTimeout(()=>{if(old.state!=='closed')old.close().catch(()=>{})},200);
      ctx = null;
    }
  }
  function cue(kind) {
    if (!active || !ctx || ctx.state!=='running') return;
    const seq={jump:[67,76],fruit:[84,91],move:[74],open:[72,79],back:[67,60],vend:[60,67,72,76],zoom:[74,77],boot:[60,64,67,79],bonus:[72,76,79,84,88,91],paper:[47,50],drop:[42,36]}[kind];
    const click=kind==='paper'||kind==='drop';
    seq.forEach((pitch,i)=>note(pitch,ctx.currentTime+.01+i*(click?.04:.067),click?.075:.14,click?.09:.078,kind==='boot'?'square':'triangle'));
  }
  function unavailable(){
    stop();
    switches.forEach(button=>button.title='Tap to retry sound');
    document.querySelector('#notice').textContent='Audio unavailable. Tap the sound button to retry.';
  }
  // Keep creation, resume and the first scheduled notes inside the user gesture.
  function toggle() {
    if (active) return stop();
    try {
      audioMode('playback');
      const audio=new (window.AudioContext || window.webkitAudioContext)();
      ctx=audio;
      master=audio.createGain();
      master.gain.value=.42;
      master.connect(audio.destination);
      beat=0;
      start=audio.currentTime+.04;
      active=true;
      update();
      const ready=audio.resume();
      note(72,audio.currentTime+.01,.14,.12,'triangle');
      note(79,audio.currentTime+.09,.19,.12,'triangle');
      schedule();
      timer=setInterval(schedule,100);
      ready.catch(()=>{if(ctx===audio&&!document.hidden)unavailable()});
    }catch{unavailable()}
  }
  function resume(){
    if(!active||document.hidden||ctx.state==='running')return;
    if(ctx.state==='closed')return stop();
    ctx.resume().catch(()=>{});
  }
  update();
  switches.forEach(button=>button.addEventListener('click',toggle));
  document.addEventListener('visibilitychange',()=>{
    if(!active)return;
    if(document.hidden)ctx.suspend().catch(()=>{});
    else resume();
  });
  // Safari may wait for another gesture after a call, the share sheet or a lock.
  document.addEventListener('click',resume,true);
  window.addEventListener('keydown',resume,true);
  window.addEventListener('pageshow',resume);
  window.addEventListener('pagehide',event=>{if(!event.persisted&&active)stop()});
  return {cue,toggle};
})();
