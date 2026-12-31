// The way through the arch: the game's own opening flight, as a film. Scrolling sets it going, but it keeps its own time.
const clamp = v => Math.min(1, Math.max(0, v));
const soft = (v, a, b) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const FASTEST = 2.5;    // for those who scroll on while it plays
const BACK = .7;        // seconds from anywhere back to the title

export function startFlight(section, title) {
  const stage = section.querySelector('.stage'), film = stage.querySelector('.stage-film');
  const opening = stage.querySelector('.opening'), comeIn = stage.querySelector('.come-in');
  const captions = [...stage.querySelectorAll('.caption')].map(e => ({ e, from: +e.dataset.from, to: +e.dataset.to }));
  // away: scrolled off the title. there: 1 in the flight, 0 at the title, between them on the way back.
  let away = false, there = 0, called = false, calledAt = 0, running = false, before = 0, rate = 1;

  // Fetched once the rest of the page is there, or at the first scroll if that comes sooner.
  film.muted = true;
  function fetchFilm() { if (!film.src) { film.preload = 'auto'; film.src = `media/flight/${innerWidth / innerHeight < .8 ? 'tall' : 'large'}.mp4`; } }
  if (document.readyState === 'complete') fetchFilm(); else addEventListener('load', fetchFilm, { once: true });

  const travel = () => clamp(-section.getBoundingClientRect().top / (section.offsetHeight - innerHeight));
  const flown = () => film.ended ? 1 : film.duration ? clamp(film.currentTime / film.duration) : 0;
  function toEnd() {
    fetchFilm();
    const jump = () => { film.currentTime = film.duration; };
    if (film.readyState) jump(); else film.addEventListener('loadedmetadata', jump, { once: true });
  }
  // A browser that will not play it (saving power, say) shows the room at once.
  function play() { fetchFilm(); film.play().catch(e => { if (e.name === 'NotAllowedError') { toEnd(); wake(); } }); }

  function show() {
    const p = flown(), left = soft(p, .01, .13) * there;
    title.gone = clamp(p / .14) * there;
    opening.style.setProperty('--left', left);
    for (const e of opening.children) if (!e.classList.contains('title')) { e.style.opacity = 1 - left; e.style.translate = `0 ${-26 * left}px`; }
    if (!document.documentElement.classList.contains('smoking')) opening.querySelector('.title').style.opacity = 1 - left;
    opening.style.visibility = left >= 1 ? 'hidden' : '';
    const asked = soft(p, 0, .05) * there; comeIn.style.opacity = 1 - asked; comeIn.style.visibility = asked >= 1 ? 'hidden' : '';
    film.style.opacity = soft(p, 0, .05) * there;
    for (const c of captions) c.e.style.opacity = soft(p, c.from, c.from + .06) * (1 - soft(p, c.to - .06, c.to)) * there;
    stage.style.setProperty('--edge-fade', soft(travel(), .75, 1) * 26 + '%');
  }

  function step(now) {
    const passed = Math.min(.1, (now - before) / 1000); before = now;
    if (away) {
      there = 1;
      // Whoever scrolls ahead of the film hurries it, gently and in steps, since every change costs the browser something.
      const wish = 1 + (FASTEST - 1) * clamp((travel() - flown()) * 2.5);
      rate += (wish - rate) * Math.min(1, passed * 5);
      const next = Math.round(rate * 4) / 4; if (film.playbackRate !== next) film.playbackRate = next;
    } else {
      there = Math.max(0, there - passed / BACK);
      if (!there) { film.pause(); if (film.currentTime) film.currentTime = 0; rate = 1; }
    }
    show();
    if (away ? !film.ended && !film.paused : there > 0) requestAnimationFrame(step); else running = false;
  }
  function wake() { if (!running) { running = true; before = performance.now(); requestAnimationFrame(step); } }

  function scrolled() {
    const top = scrollY <= 1;
    if (!top) called = called && Math.abs(scrollY - calledAt) < 2;
    if (!away && !top) {
      away = true;
      if (section.getBoundingClientRect().bottom <= 0) toEnd(); else if (!film.ended) play();
    } else if (away && top && !called) away = false;
    wake();
  }

  // "Come in" shows the way first, and then goes on into the tower.
  comeIn.addEventListener('click', e => {
    if (film.error || e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault(); called = away = true; calledAt = scrollY; play(); wake();
  });
  film.addEventListener('ended', () => {
    wake();
    if (called) setTimeout(() => {
      if (!called) return;
      if (location.hash === comeIn.hash) document.querySelector(comeIn.hash).scrollIntoView(); else location.hash = comeIn.hash;
      called = false;
    }, 1400);
  });
  film.addEventListener('playing', wake); film.addEventListener('seeked', wake);
  show();
  return scrolled;
}
