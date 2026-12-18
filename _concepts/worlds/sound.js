// Original, opt-in loop. Schedule against the audio clock, independent of animation frames.
const music = (() => {
  const play = document.querySelector('.play');
  const vinyl = document.querySelector('.vinyl');
  const chords = [[50,57,60,65,69],[43,55,59,64,69],[48,55,59,62,64],[45,52,55,59,64]];
  const motif = [76,0,72,0,0,69,72,0, 71,0,0,67,0,0,64,0, 67,0,71,0,74,0,0,76, 72,0,0,71,0,64,67,0];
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
    if (start < ctx.currentTime - step) start = ctx.currentTime + .06;
    while (start < ctx.currentTime+.24) {
      const chord = chords[Math.floor(beat/8)%4];
      if (beat%8 === 0) chord.forEach((key,i)=>note(key,start+.018*i,3.2,.1,'sine'));
      if (beat%8 === 0 || beat%8 === 5) note(chord[0]-12,start,1,.17,'sine');
      if (motif[beat%32]) note(motif[beat%32],start,1.25,.064,'triangle');
      start+=step;
      beat++;
    }
  }
  function update() {
    vinyl.classList.toggle('playing',active);
    all('.play').forEach(button=>{
      button.setAttribute('aria-pressed',String(active));
      button.setAttribute('aria-label',active?'Pause music':'Play music');
    });
  }
  function stop() {
    active = false;
    clearInterval(timer);
    update();
    if (ctx) {
      const old = ctx;
      master.gain.setTargetAtTime(0,ctx.currentTime,.03);
      setTimeout(()=>old.close(),200);
      ctx = null;
    }
  }
  play.addEventListener('click',async()=>{
    if (active) return stop();
    try {
      const audio = new (window.AudioContext || window.webkitAudioContext)();
      ctx = audio;
      active = true;
      master = ctx.createGain();
      master.gain.value = .39;
      master.connect(ctx.destination);
      await audio.resume();
      if (!active || audio !== ctx) return;
      beat=0;
      start=ctx.currentTime+.04;
      schedule();
      timer = setInterval(schedule,100);
      update();
    } catch {
      stop();
      play.title='Playback unavailable in this browser';
    }
  });
  window.addEventListener('pagehide',stop);
  return {stop};
})();
