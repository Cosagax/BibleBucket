// The light-DOM home link remains usable until the shared fragment loads.
const siteHeaderMarkup = fetch('/assets/header.html').then(response => {
  if (!response.ok) throw new Error('Header unavailable');
  return response.text();
}).catch(() => '');

customElements.define('bb-site-header', class extends HTMLElement {
  async connectedCallback() {
    const markup = await siteHeaderMarkup;
    if (!markup || this.shadowRoot || !this.isConnected) return;
    const root = this.attachShadow({mode:'open'});
    root.innerHTML = '<link rel="stylesheet" href="/assets/site-header.css">' + markup;
    const path = location.pathname.replace(/\/index\.html$/i, '/');
    for (const link of root.querySelectorAll('nav a')) {
      if (link.pathname === path) link.setAttribute('aria-current', 'page');
      else if (link.pathname !== '/' && path.startsWith(link.pathname)) link.setAttribute('aria-current', 'location');
    }
    const menu = root.querySelector('button');
    menu.addEventListener('click', () => {
      menu.setAttribute('aria-expanded', String(menu.getAttribute('aria-expanded') !== 'true'));
    });
    root.addEventListener('keydown', event => {
      if (event.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') {
        menu.setAttribute('aria-expanded', 'false');
        menu.focus();
      }
    });
    // Menu interaction must not reach a game's document-level controls.
    for (const type of ['click','keydown','keyup','pointerdown','pointerup','touchstart','touchend','mousedown','mouseup']) {
      root.addEventListener(type, event => event.stopPropagation());
    }
  }
});
