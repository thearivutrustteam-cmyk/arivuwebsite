const header = document.querySelector('.site-header');
const menu = document.querySelector('.menu-toggle');
const nav = document.querySelector('#site-nav');
const mobile = window.matchMedia('(max-width: 47.5rem)');

function closeMenu() {
  menu.setAttribute('aria-expanded', 'false');
}

menu.addEventListener('click', () => {
  const isOpen = menu.getAttribute('aria-expanded') === 'true';
  menu.setAttribute('aria-expanded', String(!isOpen));
});

nav.addEventListener('click', (event) => {
  const link = event.target.closest('a');
  if (!link || !mobile.matches) return;

  closeMenu();
  if (link.hash && link.pathname === location.pathname) {
    const target = document.querySelector(link.hash);
    target.setAttribute('tabindex', '-1');
    target.focus({ preventScroll: true });
  }
});

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') {
    closeMenu();
    menu.focus();
  }
});

mobile.addEventListener('change', closeMenu);
header.dataset.menuReady = '';

const motion = window.matchMedia('(prefers-reduced-motion: no-preference)');
if ('IntersectionObserver' in window && motion.matches) {
  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add('is-revealed');
      observer.unobserve(entry.target);
    }
  }, { rootMargin: '0px 0px -32px', threshold: .08 });

  document.querySelectorAll('[data-reveal]').forEach((element) => observer.observe(element));
}

const mapToggle = document.querySelector('.map-toggle');
const mapRegion = document.querySelector('#library-map');
const mapFrame = document.querySelector('[data-map-frame]');
const mapStatus = document.querySelector('.map-status');
let mapRequested = false;

function loadMap() {
  const iframe = document.createElement('iframe');
  iframe.title = 'Google map showing Manipay Library';
  iframe.referrerPolicy = 'no-referrer-when-downgrade';
  iframe.allowFullscreen = true;
  iframe.hidden = true;
  mapStatus.textContent = 'Loading map…';
  mapStatus.dataset.loading = '';

  const timeout = window.setTimeout(() => {
    delete mapStatus.dataset.loading;
    mapStatus.textContent = 'The map is taking longer than expected. You can open it in Google Maps.';
  }, 8000);

  iframe.addEventListener('load', () => {
    window.clearTimeout(timeout);
    mapStatus.hidden = true;
    iframe.hidden = false;
  }, { once: true });

  iframe.src = mapFrame.dataset.src;
  mapFrame.append(iframe);
}

mapToggle.addEventListener('click', () => {
  const open = mapRegion.hidden;
  mapRegion.hidden = !open;
  mapToggle.textContent = open ? 'Hide map' : 'Show map';
  mapToggle.setAttribute('aria-expanded', String(open));

  if (open && !mapRequested) {
    mapRequested = true;
    loadMap();
  }
});
mapToggle.hidden = false;
