const selector = document.querySelector('.chooser');
const collapse = selector.querySelector('.collapse');
const themeButton = document.querySelector('.theme');
const clock = document.querySelector('.clock time');
const timeFormat = new Intl.DateTimeFormat('en-GB', {timeZone:'Asia/Macau',hour:'2-digit',minute:'2-digit'});
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const portrait = document.querySelector('.portrait');

function updateThemeLabel() {
  const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
  themeButton.title = 'Use ' + next + ' mode';
  themeButton.setAttribute('aria-label', themeButton.title);
}
function refresh() {
  root.classList.add('switching');
  loadDesign();
  updateThemeLabel();
  for (const link of selector.querySelectorAll('a')) {
    if (link.hash === '#' + chosen()) link.setAttribute('aria-current', 'true');
    else link.removeAttribute('aria-current');
  }
  window.scrollTo(0,0);
  requestAnimationFrame(() => requestAnimationFrame(() => root.classList.remove('switching')));
}

refresh();
window.addEventListener('hashchange', refresh);
document.querySelectorAll('[href="#top"]').forEach(link => {
  link.addEventListener('click', event => {
    event.preventDefault();
    window.scrollTo({top:0,behavior:reduced.matches?'instant':'smooth'});
  });
});
function setMini(mini) {
  selector.classList.toggle('mini',mini);
  collapse.setAttribute('aria-expanded', String(!mini));
  collapse.setAttribute('aria-label', (mini?'Show':'Hide') + ' design switcher');
}
let manual = false;
let reading = false;
collapse.addEventListener('click', () => {
  manual = !selector.classList.contains('mini');
  setMini(manual);
});
window.addEventListener('scroll', () => {
  const scrolled = window.scrollY > 120;
  if (reading !== scrolled) {
    reading = scrolled;
    if (!manual && !selector.querySelector(':focus-visible')) setMini(scrolled);
  }
}, {passive:true});
themeButton.addEventListener('click', () => {
  root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
  try { localStorage.setItem('juice-preview-' + chosen(), root.dataset.theme); } catch {}
  updateThemeLabel();
});
document.querySelector('.mascot').addEventListener('click', () => {
  const mascot = document.querySelector('.jumper');
  if (reduced.matches) {
    mascot.style.opacity = '.7';
    setTimeout(() => { mascot.style.opacity = ''; },300);
    return;
  }
  mascot.animate([
    {transform:'translateY(0)'},{transform:'translateY(6px)',offset:.14},
    {transform:'translateY(-38px) rotate(-5deg)',offset:.49},
    {transform:'translateY(3px)',offset:.85},{transform:'translateY(0)'}
  ],{duration:610,easing:'ease-in-out'});
});
let pulseEnd;
document.querySelector('.chip-switch').addEventListener('click', () => {
  portrait.classList.add('pulsing');
  clearTimeout(pulseEnd);
  pulseEnd=setTimeout(()=>portrait.classList.remove('pulsing'),1050);
});
function tick() { clock.textContent = timeFormat.format(new Date()); }
tick();
setInterval(tick,10000);
