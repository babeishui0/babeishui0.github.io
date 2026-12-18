const menu = document.querySelector('.menu');
const compact = window.matchMedia('(max-width: 820px)');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

function closeMenu() {
  menu.setAttribute('aria-expanded', 'false');
  menu.hidden = !compact.matches;
}
closeMenu();
compact.addEventListener('change', closeMenu);
menu.addEventListener('click', () => {
  menu.setAttribute('aria-expanded', String(menu.getAttribute('aria-expanded') !== 'true'));
});
document.addEventListener('click', event => {
  if (event.target !== menu) closeMenu();
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') {
    closeMenu();
    menu.focus();
  }
});

// 平滑上下滚动（用于顶栏菜单和页内锚点跳转）
let scrollFrame = 0;
function cancelSmoothScroll() {
  if (!scrollFrame) return;
  cancelAnimationFrame(scrollFrame);
  scrollFrame = 0;
}
window.addEventListener('wheel', cancelSmoothScroll, { passive: true });
window.addEventListener('touchstart', cancelSmoothScroll, { passive: true });
window.addEventListener('keydown', event => {
  if (['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' '].includes(event.key)) {
    cancelSmoothScroll();
  }
});

function smoothScrollTo(targetY) {
  const maxY = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
  const destination = Math.min(Math.max(0, targetY), maxY);
  const startY = window.scrollY;
  const distance = destination - startY;

  cancelSmoothScroll();
  if (Math.abs(distance) < 1 || reducedMotion.matches) {
    window.scrollTo(0, destination);
    return;
  }

  const duration = Math.min(680, Math.max(380, Math.abs(distance) * 0.42));
  const startTime = performance.now();
  const easeOutCubic = t => 1 - Math.pow(1 - t, 3);

  function step(now) {
    const progress = Math.min(1, (now - startTime) / duration);
    window.scrollTo(0, startY + distance * easeOutCubic(progress));
    if (progress < 1) {
      scrollFrame = requestAnimationFrame(step);
    } else {
      scrollFrame = 0;
    }
  }
  scrollFrame = requestAnimationFrame(step);
}

const headerEl = document.querySelector('header');
for (const link of document.querySelectorAll('a[href^="#"]')) {
  link.addEventListener('click', event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const href = link.getAttribute('href');
    if (!href || href === '#') return;
    const id = href.slice(1);
    const target = document.getElementById(id);
    if (!target) return;

    event.preventDefault();
    closeMenu();

    const offset = (headerEl ? headerEl.getBoundingClientRect().height : 56) + 16;
    const targetY = id === 'about'
      ? 0
      : target.getBoundingClientRect().top + window.scrollY - offset;

    smoothScrollTo(targetY);
    if (location.hash !== href) {
      try { history.pushState(null, '', href); } catch {}
    }
  });
}

// 顶栏当前章节高亮
const navLinks = [...document.querySelectorAll('#sections a[href^="#"]')];
const observedSections = navLinks
  .map(link => ({ link, target: document.getElementById(link.getAttribute('href').slice(1)) }))
  .filter(item => item.target);

function updateActiveNav() {
  if (!observedSections.length) return;
  const offset = (headerEl ? headerEl.getBoundingClientRect().height : 56) + 40;
  let current = observedSections[0];
  for (const item of observedSections) {
    if (item.target.id === 'about') continue;
    if (item.target.getBoundingClientRect().top <= offset) current = item;
  }
  for (const item of observedSections) {
    item.link.classList.toggle('active', item === current);
  }
}
updateActiveNav();
window.addEventListener('scroll', updateActiveNav, { passive: true });

// 浅色 / 深色主题切换
const root = document.documentElement;
const theme = document.querySelector('.theme');
function updateTheme() {
  theme.textContent = root.dataset.theme === 'dark' ? 'Light mode' : 'Dark mode';
}
updateTheme();
theme.hidden = false;
theme.addEventListener('click', () => {
  root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
  updateTheme();
  try { localStorage.setItem('research.theme', root.dataset.theme); } catch {}
});

// 论文摘要与 BibTeX 折叠面板 + 复制
for (const paper of document.querySelectorAll('article')) {
  const controls = paper.querySelectorAll('[aria-controls]');
  for (const control of controls) {
    const panel = document.getElementById(control.getAttribute('aria-controls'));
    panel.hidden = true;
    control.hidden = false;
    control.addEventListener('click', () => {
      const expand = panel.hidden;
      for (const other of controls) {
        const show = expand && other.getAttribute('aria-controls') === panel.id;
        other.setAttribute('aria-expanded', String(show));
        document.getElementById(other.getAttribute('aria-controls')).hidden = !show;
      }
    });
  }
  const button = paper.querySelector('.copy');
  if (!button) continue;
  const code = paper.querySelector('code');
  button.hidden = false;
  let timer;
  button.addEventListener('click', async () => {
    clearTimeout(timer);
    try {
      await navigator.clipboard.writeText(code.textContent);
      button.textContent = 'Copied';
    } catch {
      const range = document.createRange();
      range.selectNodeContents(code);
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      button.textContent = 'Selected for manual copy';
    }
    timer = setTimeout(() => button.textContent = 'Copy BibTeX', 2200);
  });
}

// 论文配图点击放大
const viewer = document.getElementById('figure-view');
if (viewer.showModal) {
  for (const link of document.querySelectorAll('.figure')) {
    link.addEventListener('click', event => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      const image = link.querySelector('img').cloneNode();
      image.loading = 'eager';
      viewer.append(image);
      viewer.showModal();
    });
  }
  viewer.addEventListener('click', event => {
    if (event.target === viewer || event.target.tagName === 'IMG') viewer.close();
  });
  viewer.addEventListener('close', () => viewer.querySelector('img')?.remove());
}
