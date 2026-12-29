// The cat sits on the edges of things and only ever moves while nobody is looking:
// both the place it leaves and the place it goes to have to be out of view.
// A place is any element with data-perch, which says how far along its upper edge (percent) the cat sits.
const POSES = ['looks', 'asleep', 'back', 'up', 'dozes'];
const SAYS = ['It allows this.', 'Prrrrrr.', 'It was here first.', 'It has not moved. Ask anybody.', 'Mrrp.'];
const MARGIN = 60;

export function startCat(cat, says, scrolled) {
  const perches = [...document.querySelectorAll('[data-perch]')];
  if (!cat || !perches.length) return;
  let on = null, pose = -1, said = 0, hush = 0;
  POSES.forEach(p => { new Image().src = `media/cat/${p}.webp`; });

  function settle() {   // Stays on its place when the page is laid out anew.
    if (!on) return;
    const r = on.getBoundingClientRect(), wide = cat.offsetWidth;
    // Its place in the finished layout, wherever the haze still has it.
    let shift = 0; const moved = getComputedStyle(on).translate; if (moved && moved !== 'none') shift = parseFloat(moved.split(' ')[1]) || 0;
    const left = r.left + scrollX + (r.width - wide) * on.dataset.perch / 100;
    cat.style.left = left + 'px'; cat.style.top = r.top + scrollY - shift - cat.offsetHeight + wide * .045 + 'px';
  }
  const hidden = (top, bottom) => bottom < -MARGIN || top > innerHeight + MARGIN;
  function look() {
    if (on) { const c = cat.getBoundingClientRect(); if (!hidden(c.top, c.bottom)) return; }
    // The next free place in the direction of travel, else the nearest one out of view.
    const tall = 130, places = perches.map(p => ({ p, top: p.getBoundingClientRect().top })).filter(q => hidden(q.top - tall, q.top + 20));
    if (!places.length) return;
    const ahead = places.filter(q => down ? q.top > 0 : q.top < 0);
    const best = (ahead.length ? ahead : places).sort((a, b) => Math.abs(a.top) - Math.abs(b.top))[0].p;
    if (best === on) return;
    on = best; pose = (pose + 1) % POSES.length; cat.hidden = false; says.classList.remove('here');
    cat.src = `media/cat/${POSES[pose]}.webp`; if (cat.complete) settle();
  }
  let last = scrollY, down = true;
  cat.onload = settle; cat.draggable = false;
  scrolled.push(() => { if (scrollY !== last) down = scrollY > last; last = scrollY; look(); });
  new ResizeObserver(settle).observe(document.body);
  cat.onclick = () => {
    says.textContent = SAYS[said++ % SAYS.length]; const r = cat.getBoundingClientRect();
    says.style.left = Math.min(Math.max(r.left + r.width / 2, 130), document.documentElement.clientWidth - 130) + scrollX + 'px'; says.style.top = r.top + scrollY - 8 + 'px'; says.classList.add('here');
    clearTimeout(hush); hush = setTimeout(() => says.classList.remove('here'), 2400);
  };
  look();
}
