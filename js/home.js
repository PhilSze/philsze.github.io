// Navigation mobile améliorée progressivement : les liens restent visibles sans JS.
const menuButton = document.querySelector('.menu-toggle');
const navigation = document.querySelector('#navigation');
if (menuButton && navigation) {
  document.documentElement.classList.add('js');
  menuButton.hidden = false;
  const setMenuOpen = (open) => {
    menuButton.setAttribute('aria-expanded', String(open));
    navigation.classList.toggle('is-open', open);
    menuButton.querySelector('span').textContent = open ? '−' : '+';
  };
  menuButton.addEventListener('click', () => setMenuOpen(menuButton.getAttribute('aria-expanded') !== 'true'));
  navigation.addEventListener('click', (event) => {
    if (event.target.closest('a')) setMenuOpen(false);
  });
  const closeOutside = (event) => {
    if (menuButton.getAttribute('aria-expanded') === 'true' &&
        !menuButton.contains(event.target) && !navigation.contains(event.target)) setMenuOpen(false);
  };
  document.addEventListener('click', closeOutside);
  document.addEventListener('focusin', (event) => {
    if (event.target.matches(':focus-visible')) closeOutside(event);
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && menuButton.getAttribute('aria-expanded') === 'true') {
      setMenuOpen(false);
      menuButton.focus();
    }
  });
  window.matchMedia('(min-width: 721px)').addEventListener('change', () => setMenuOpen(false));
}


// Retour en haut commun aux pages qui chargent ce script.
(() => {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'back-to-top';
  button.setAttribute('aria-label', 'Retour en haut de la page');
  button.title = 'Retour en haut';
  button.hidden = true;
  button.innerHTML = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M12 19V5M5 12l7-7 7 7"/></svg>';
  document.body.appendChild(button);
  const update = () => { button.hidden = window.scrollY < 450; };
  window.addEventListener('scroll', update, { passive: true });
  window.addEventListener('pageshow', update);
  button.addEventListener('click', () => {
    const top = document.querySelector('.site-header .wordmark');
    if (top) top.focus({ preventScroll: true });
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: 0, left: 0, behavior: reduceMotion ? 'instant' : 'smooth' });
  });
  update();
})();
