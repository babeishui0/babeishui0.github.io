const menu = document.querySelector('.menu');
const compact = window.matchMedia('(max-width: 820px)');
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
