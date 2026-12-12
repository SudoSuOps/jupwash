// The same header is used on the home, service and generated neighborhood pages.
(() => {
  const button = document.querySelector('.mobile-menu-btn');
  const links = document.getElementById('navLinks');
  if (!button || !links) return;
  const nav = button.closest('nav');

  function setMenu(open) {
    button.setAttribute('aria-expanded', String(open));
    button.setAttribute('aria-label', open ? 'Close menu' : 'Menu');
    links.classList.toggle('open', open);
    if (open) links.querySelector('a').focus();
  }
  button.addEventListener('click', () => setMenu(!links.classList.contains('open')));
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && links.classList.contains('open')) {
      setMenu(false);
      button.focus();
    }
  });
  document.addEventListener('click', event => {
    if (links.classList.contains('open') && !button.contains(event.target)) setMenu(false);
  });
  document.addEventListener('focusin', event => {
    if (!nav.contains(event.target) && links.classList.contains('open')) setMenu(false);
  });
  window.matchMedia('(max-width: 920px)').addEventListener('change', () => setMenu(false));
})();
