const tr=s=>window.arivuT?.(s)??s;
function setCopy(el,s){el.dataset.arivuText=s;el.textContent=tr(s);}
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
  setCopy(mapStatus,'Loading map…');
  mapToggle.dataset.busy='true';mapToggle.setAttribute('aria-busy','true');
  mapStatus.dataset.loading = '';

  const timeout = window.setTimeout(() => {
    delete mapStatus.dataset.loading;
    setCopy(mapStatus,'The map is taking longer than expected. You can open it in Google Maps.');
    delete mapToggle.dataset.busy;mapToggle.removeAttribute('aria-busy');
  }, 8000);

  iframe.addEventListener('load', () => {
    window.clearTimeout(timeout);
    mapStatus.hidden = true;
    delete mapToggle.dataset.busy;mapToggle.removeAttribute('aria-busy');
    iframe.hidden = false;
  }, { once: true });

  iframe.src = mapFrame.dataset.src;
  mapFrame.append(iframe);
}

mapToggle.addEventListener('click', () => {
  const open = mapRegion.hidden;
  mapRegion.hidden = !open;
  setCopy(mapToggle,open ? 'Hide map' : 'Show map');
  mapToggle.setAttribute('aria-expanded', String(open));

  if (open && !mapRequested) {
    mapRequested = true;
    loadMap();
  }
});
mapToggle.hidden = false;

const film = document.querySelector('#network-video');
const playback = document.querySelector('#map-playback');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
let userPaused = false;
let inView = false;
const filmLoading=document.querySelector('#film-loading');
if(filmLoading){for(const ev of ['waiting','stalled','loadstart'])film.addEventListener(ev,()=>{if(!film.paused)filmLoading.hidden=false;});for(const ev of ['playing','canplay','pause','ended','error'])film.addEventListener(ev,()=>filmLoading.hidden=true);}

function updatePlaybackLabel() {
  setCopy(playback,film.ended ? 'Replay map' : film.paused ? 'Play map' : 'Pause map');
}

function playFilm() {
  if(filmLoading&&film.readyState<3)filmLoading.hidden=false;
  film.play().catch(()=>{if(filmLoading)filmLoading.hidden=true;updatePlaybackLabel();});
}

playback.addEventListener('click', () => {
  userPaused = !film.paused;
  if (userPaused) film.pause();
  else playFilm();
});

for (const event of ['play', 'pause', 'ended']) {
  film.addEventListener(event, updatePlaybackLabel);
}

function syncPlayback() {
  if (!inView || document.hidden) film.pause();
  else if (!reducedMotion.matches && !userPaused && !film.ended) playFilm();
}

if ('IntersectionObserver' in window) {
  film.controls = false;
  playback.hidden = false;
  const visibility = new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting;
    syncPlayback();
  }, { threshold: 0.15 });
  visibility.observe(film);
  document.addEventListener('visibilitychange', syncPlayback);
  reducedMotion.addEventListener('change', () => {
    if (reducedMotion.matches) film.pause();
    else syncPlayback();
  });
}

const questionForm = document.querySelector('#question-form');
const sendQuestion = questionForm.querySelector('button[type="submit"]');
const questionStatus = document.querySelector('#question-status');
const draftLink = document.querySelector('#question-draft');
questionForm.hidden = false;

draftLink.addEventListener('click', () => {
  const data = new FormData(questionForm);
  const body = data.get('message') + '\n\nReply email: ' + data.get('email');
  draftLink.href = 'mailto:info@thearivuinitiative.org?subject=Question%20for%20the%20Arivu%20team&body=' + encodeURIComponent(body);
});

questionForm.addEventListener('submit', async event => {
  event.preventDefault();
  if (sendQuestion.disabled) return;
  sendQuestion.disabled = true;
  setCopy(sendQuestion,'Sending…');sendQuestion.dataset.busy='true';sendQuestion.setAttribute('aria-busy','true');
  draftLink.hidden = true;
  setCopy(questionStatus,'');
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), 12000);
  try {
    const response = await fetch(questionForm.action, {
      method: 'POST',
      headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
      body: JSON.stringify(Object.fromEntries(new FormData(questionForm))),
      signal: controller.signal
    });
    if (!response.ok) throw new Error('Service unavailable');
    const result = await response.json();
    if (result.success !== true && result.success !== 'true') throw new Error('Submission unconfirmed');
    questionForm.reset();
    setCopy(questionStatus,'Thanks for your question. We’ll reply to the email address you provided.');
  } catch {
    setCopy(questionStatus,'We couldn’t confirm your submission. Your question is still here. Open it in your email app to send it directly, or try again later.');
    draftLink.hidden = false;
  } finally {
    window.clearTimeout(timeout);
    sendQuestion.disabled = false;
    setCopy(sendQuestion,'Send question');delete sendQuestion.dataset.busy;sendQuestion.removeAttribute('aria-busy');
  }
});
