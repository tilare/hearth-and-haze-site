// What drifts behind the page: haze, motes in the sun, embers by the hearth, stars at night.
export function startAir(canvas, calm, whatIsHere) {
  const pen = canvas.getContext('2d'); if (!pen) return;
  let w = 0, h = 0;
  const some = (n, make) => Array.from({ length: n }, make), r = Math.random;
  function puff(size, stops) {
    const c = document.createElement('canvas'); c.width = c.height = size; const p = c.getContext('2d'), g = p.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    stops.forEach(([at, color]) => g.addColorStop(at, color)); p.fillStyle = g; p.fillRect(0, 0, size, size); return c;
  }
  // A cloud is a handful of soft balls.
  function cloud() {
    const c = document.createElement('canvas'); c.width = 512; c.height = 256; const p = c.getContext('2d'), ball = puff(200, [[0, 'rgba(236,214,226,.075)'], [.5, 'rgba(214,186,214,.034)'], [1, 'rgba(200,170,210,0)']]);
    for (let i = 0; i < 22; i++) { const s = 90 + r() * 120, a = r() * 6.28, d = Math.sqrt(r()); p.drawImage(ball, 256 + Math.cos(a) * d * 155 - s / 2, 128 + Math.sin(a) * d * 52 - s / 2, s, s); }
    return c;
  }
  const spark = puff(48, [[0, 'rgba(255,236,190,1)'], [.16, 'rgba(255,190,100,.85)'], [.45, 'rgba(255,130,50,.22)'], [1, 'rgba(255,110,40,0)']]);
  const mote = puff(32, [[0, 'rgba(255,232,190,.85)'], [.3, 'rgba(255,220,170,.3)'], [1, 'rgba(255,210,150,0)']]);
  const star = puff(32, [[0, 'rgba(255,255,255,1)'], [.14, 'rgba(226,232,255,.7)'], [.5, 'rgba(180,200,255,.12)'], [1, 'rgba(180,200,255,0)']]);
  const clouds = some(3, cloud);
  const haze = some(9, (_, i) => ({ x: r(), y: .1 + r() * .85, s: .55 + r() * .7, v: .006 + r() * .010, c: clouds[i % 3], a: .5 + r() * .5 }));
  const motes = some(34, () => ({ x: r(), y: r(), v: .004 + r() * .008, p: r() * 6.28, s: 5 + r() * 9 }));
  const embers = some(30, () => ({ x: r(), t: r(), v: .07 + r() * .08, p: r() * 6.28, s: 7 + r() * 13 }));
  const stars = some(90, () => ({ x: r(), y: r() * .8, p: r() * 6.28, v: .25 + r() * .5, s: 5 + r() * 11 }));
  const strength = { haze: .5, motes: 0, embers: 0, stars: 0 };

  function size() { w = canvas.width = innerWidth; h = canvas.height = innerHeight; }
  function paint(t) {
    pen.clearRect(0, 0, w, h);
    if (strength.stars > .01) for (const s of stars) { pen.globalAlpha = strength.stars * (.45 + .3 * Math.sin(t * s.v + s.p)); pen.drawImage(star, s.x * w, s.y * h, s.s, s.s); }
    if (strength.haze > .01) for (const c of haze) { const cw = Math.max(w, 700) * c.s, x = ((c.x + t * c.v) % 1.6 - .5) * w; pen.globalAlpha = strength.haze * c.a; pen.drawImage(c.c, x, c.y * h - cw * .25 + Math.sin(t * .1 + c.x * 9) * 18, cw, cw * .5); }
    if (strength.motes > .01) for (const m of motes) { pen.globalAlpha = strength.motes * (.35 + .3 * Math.sin(t * .5 + m.p)); pen.drawImage(mote, ((m.x + Math.sin(t * .11 + m.p) * .03 + 1) % 1) * w, ((m.y - t * m.v + 100) % 1) * h, m.s, m.s); }
    if (strength.embers > .01) for (const e of embers) { const k = (e.t + t * e.v) % 1; pen.globalAlpha = strength.embers * Math.sin(Math.PI * Math.pow(k, .6)) * .85; pen.drawImage(spark, (e.x + Math.sin(k * 7 + e.p) * .02) * w, (1.04 - k * .85) * h, e.s * (1 - k * .5), e.s * (1 - k * .5)); }
    pen.globalAlpha = 1;
  }
  size(); addEventListener('resize', () => { size(); if (calm) paint(3); });
  if (calm) { paint(3); return; }
  let before = 0, frame = 0, here = '';
  function step(now) {
    requestAnimationFrame(step);
    if (document.hidden || now - before < 30) return;
    const d = Math.min((now - before) / 1000, .1); before = now;
    if (frame++ % 8 === 0) here = whatIsHere();
    for (const k in strength) { const goal = here ? (k === here ? 1 : k === 'haze' ? (here === 'stars' ? .3 : .6) : 0) : 0; strength[k] += (goal - strength[k]) * (1 - Math.exp(-d * 1.4)); }
    paint(now / 1000);
  }
  requestAnimationFrame(step);
}
