// Where "Download" leads. Empty means that it is not out yet, and the buttons say "Coming soon".
const DOWNLOAD = 'https://github.com/tilare/hearth-and-haze/releases/latest/download/Hearth-and-Haze-Setup.exe';

import { startTitle } from './title.js';
import { startFlight } from './flight.js';
import { startAir } from './air.js';
import { startCat } from './cat.js';

const root = document.documentElement;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const all = (what, where = document) => [...where.querySelectorAll(what)];

for (const button of all('[data-download]')) {
  if (DOWNLOAD) { button.href = DOWNLOAD; button.textContent = 'Download'; button.classList.remove('waiting'); }
  else button.classList.add('waiting');
}

// ---- What rises out of the haze
if (!calm) {
  const rising = new IntersectionObserver(seen => {
    for (const s of seen) if (s.isIntersecting) { s.target.classList.add('here'); rising.unobserve(s.target); }
  }, { rootMargin: '0px 0px -12% 0px' });
  all('.rise').forEach(e => rising.observe(e));
}

// ---- Clips: loaded shortly before they are seen, running only while they are seen
const PLAY = '<svg viewBox="0 0 16 16"><path d="M3 1.5v13l11-6.500z"/></svg>', PAUSE = '<svg viewBox="0 0 16 16"><path d="M3 2h3.600v12H3zM9.400 2H13v12H9.400z"/></svg>';
let allStill = calm;
const clips = all('.clip').map(video => {
  const frame = document.createElement('div'), stop = document.createElement('button');
  frame.className = 'clip-frame'; stop.className = 'clip-stop'; stop.type = 'button';
  video.replaceWith(frame); frame.append(video, stop);
  const clip = { video, frame, near: false, seen: false, stopped: calm, loaded: '' };
  clip.update = () => {
    const name = video.dataset.clip, runs = clip.seen && !clip.stopped;
    if (clip.loaded !== name && ((clip.near && !clip.stopped) || runs)) {
      clip.loaded = name;
      video.innerHTML = `<source src="media/clips/${name}.mp4" type="video/mp4">`;
      video.load();
    }
    if (runs) video.play().catch(() => {}); else if (!video.paused) video.pause();
    frame.classList.toggle('paused', clip.stopped);
    stop.innerHTML = clip.stopped ? PLAY : PAUSE;
    stop.setAttribute('aria-label', clip.stopped ? 'Play this clip' : 'Pause this clip');
  };
  stop.onclick = () => { clip.stopped = !clip.stopped; clip.update(); };
  clip.update();
  return clip;
});
const clipOf = video => clips.find(c => c.video === video);
const nearing = new IntersectionObserver(l => l.forEach(s => { const c = clipOf(s.target); c.near = s.isIntersecting; c.update(); }), { rootMargin: '70% 0px' });
const seeing = new IntersectionObserver(l => l.forEach(s => { const c = clipOf(s.target); c.seen = s.isIntersecting; c.update(); }), { threshold: .2 });
clips.forEach(c => { nearing.observe(c.video); seeing.observe(c.video); });

const still = document.querySelector('.still');
if (still) {
  const say = () => { still.textContent = allStill ? 'Play the moving pictures' : 'Pause all moving pictures'; };
  still.hidden = false; say();
  still.onclick = () => { allStill = !allStill; clips.forEach(c => { c.stopped = allStill; c.update(); }); say(); };
}

// ---- Shapes of smoke
for (const button of all('[data-shape]')) button.onclick = () => {
  const video = document.querySelector('[data-clip="ship"], [data-clip="jellyfish"], [data-clip="smoke-dragon"]'), name = button.dataset.shape;
  all('[data-shape]').forEach(b => b.setAttribute('aria-pressed', b === button));
  if (video.dataset.clip === name) return;
  video.dataset.clip = name; video.poster = `media/clips/${name}.webp`;
  video.setAttribute('aria-label', { ship: 'A cloud of smoke turns into a sailing ship and crosses the tower room', jellyfish: 'A cloud of smoke turns into a jellyfish with long tentacles', 'smoke-dragon': 'A cloud of smoke turns into a dragon that flies around the room' }[name]);
  if (!calm && !allStill) video.animate([{ opacity: 0, filter: 'blur(14px)' }, { opacity: 1, filter: 'none' }], { duration: 700, easing: 'ease-out' });
  clipOf(video).update();
};

// ---- The hour of the page: how much of each sky, and where sun and moon stand
const HOURS = { sunset: 0, dusk: .5, night: 1, dawn: 1.5, morning: 2 };
const layers = Object.fromEntries(all('.sky-layer').map(l => [l.dataset.time, l]));
const parts = all('[data-sky]');
const [sun, moon] = ['.dial-sun', '.dial-moon'].map(s => document.querySelector(s));
const bar = document.querySelector('.bar');
let hour = 0;

function lookUp(time) {
  const size = innerWidth <= 700 ? '-small' : '';
  if (layers[time] && !layers[time].style.backgroundImage) layers[time].style.backgroundImage = `url("media/valley/${time}${size}.webp")`;
}

function findHour() {
  const eye = innerHeight * .55; let before = null, after = null;
  for (const p of parts) {
    const r = p.getBoundingClientRect(), at = HOURS[p.dataset.sky], middle = (r.top + r.bottom) / 2;
    if (middle <= eye) before = { at, middle }; else if (!after) after = { at, middle };
  }
  if (!before) return after ? after.at : 0;
  if (!after) return before.at;
  const t = clamp((eye - before.middle) / (after.middle - before.middle));
  return before.at + (after.at - before.at) * t * t * (3 - 2 * t);
}

function place(body, t) {   // t: 0 rises on the left, 1 sets on the right
  const a = Math.PI * (1 - t); body.setAttribute('transform', `translate(${48 + 42 * Math.cos(a)} ${30 - 21 * Math.sin(a)})`);
  body.setAttribute('opacity', clamp(Math.min(t, 1 - t) * 14));
}

const scrolled = [];
function onScroll() {
  bar?.classList.toggle('solid', !document.querySelector('.stage') || scrollY > document.querySelector('.flight').offsetHeight - innerHeight * .9);
  if (parts.length) {
    hour = findHour();
    if (hour > .05) lookUp('night');
    if (hour > 1.05) lookUp('morning');
    if (layers.night) layers.night.style.opacity = clamp(hour);
    if (layers.morning) layers.morning.style.opacity = clamp(hour - 1);
    document.querySelector('.sky-veil').style.opacity = 1 - .2 * clamp(hour - 1);
    const early = parts[0].getBoundingClientRect().top > 0 ? clamp(scrollY / (parts[0].offsetTop || 1)) : 1;
    if (sun) { place(sun, hour < 1 ? .70 + .16 * early + .14 * clamp(hour * 2.2) + (hour > .45 ? 1 : 0) : clamp((hour - 1.35) * .55)); place(moon, clamp((hour - .3) / 1.35)); }
  }
  scrolled.forEach(f => f());
}

let asked = false;
const ask = () => { if (!asked) { asked = true; requestAnimationFrame(() => { asked = false; onScroll(); }); } };
addEventListener('scroll', ask, { passive: true });
addEventListener('resize', ask);

// ---- Everything else
const opening = document.querySelector('.opening');
if (opening) {
  if (!calm) root.classList.add('fly');
  const title = startTitle(document.querySelector('.title'), calm);
  if (!calm) scrolled.push(startFlight(document.querySelector('.flight'), title));
}
if (parts.length) {
  const air = document.querySelector('.air');
  startAir(air, calm, () => {
    const eye = innerHeight * .5, p = parts.find(q => { const r = q.getBoundingClientRect(); return r.top < eye && r.bottom > eye; });
    return p ? p.dataset.air : '';
  });
  startCat(document.querySelector('.cat'), document.querySelector('.cat-says'), scrolled);
}
onScroll();
