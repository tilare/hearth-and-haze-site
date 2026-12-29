// The way through the arch, moved by scrolling: 101 pictures of the game's own opening flight.
const COUNT = 101;
const clamp = v => Math.min(1, Math.max(0, v));
const soft = (v, a, b) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };

export function startFlight(section, title) {
  const stage = section.querySelector('.stage'), canvas = stage.querySelector('.stage-film'), pen = canvas.getContext('2d');
  const opening = stage.querySelector('.opening'), comeIn = stage.querySelector('.come-in');
  const captions = [...stage.querySelectorAll('.caption')].map(e => ({ e, from: +e.dataset.from, to: +e.dataset.to }));
  const tall = innerWidth / innerHeight < .8, folder = `media/flight/${tall ? 'tall' : 'large'}/`;
  const frames = new Array(COUNT); let drawn = -1, wanted = 0, smooth = 0, running = false;

  // Every eighth picture first, so that the way is there early; then those in between.
  const order = []; for (const step of [16, 8, 4, 2, 1]) for (let i = 0; i < COUNT; i += step) if (!order.includes(i)) order.push(i);
  let next = 0;
  function fetchNext() {
    if (next >= order.length) return;
    const i = order[next++], img = new Image(); img.decoding = 'async';
    img.src = folder + String(i).padStart(3, '0') + '.webp';
    img.decode().then(() => { frames[i] = img; if (Math.abs(i - wanted) < 9) { drawn = -1; wake(); } }, () => {}).then(fetchNext);
  }
  const begin = () => { for (let i = 0; i < 6; i++) fetchNext(); };
  if (document.readyState === 'complete') begin(); else addEventListener('load', begin, { once: true });

  function nearest(i) { for (let d = 0; d < COUNT; d++) { if (frames[i - d]) return i - d; if (frames[i + d]) return i + d; } return -1; }
  function draw() {
    const i = nearest(Math.round(wanted)); if (i < 0 || i === drawn) return;
    const img = frames[i], w = canvas.clientWidth, h = canvas.clientHeight, dpr = Math.min(devicePixelRatio || 1, 1.5);
    const cw = Math.round(w * dpr), ch = Math.round(h * dpr); if (canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch; }
    const s = Math.max(cw / img.naturalWidth, ch / img.naturalHeight), iw = img.naturalWidth * s, ih = img.naturalHeight * s;
    pen.imageSmoothingQuality = 'high'; pen.drawImage(img, (cw - iw) / 2, (ch - ih) / 2, iw, ih); drawn = i;
  }
  function show(p) {
    title.gone = clamp(p / .16);
    const left = soft(p, .05, .15); opening.style.setProperty('--left', left);
    for (const e of opening.children) if (!e.classList.contains('title')) { e.style.opacity = 1 - left; e.style.translate = `0 ${-26 * left}px`; }
    if (!document.documentElement.classList.contains('smoking')) opening.querySelector('.title').style.opacity = 1 - left;
    opening.style.visibility = p > .17 ? 'hidden' : ''; comeIn.style.opacity = 1 - soft(p, .01, .07); comeIn.style.visibility = p > .08 ? 'hidden' : '';
    wanted = clamp((p - .04) / .88) * (COUNT - 1); draw();
    canvas.style.opacity = drawn >= 0 ? soft(p, .015, .06) : 0;
    for (const c of captions) c.e.style.opacity = soft(p, c.from, c.from + .06) * (1 - soft(p, c.to - .06, c.to));
    stage.style.setProperty('--edge-fade', soft(p, .93, 1) * 26 + '%');
  }
  const progress = () => clamp(-section.getBoundingClientRect().top / (section.offsetHeight - innerHeight));
  // Follows the wheel a little late, so that a notch is a glide and not a jump.
  function step() {
    const goal = progress(); smooth += (goal - smooth) * .16;
    if (Math.abs(goal - smooth) < .0004) { smooth = goal; running = false; } else requestAnimationFrame(step);
    show(smooth);
  }
  function wake() { if (!running) { running = true; requestAnimationFrame(step); } }
  addEventListener('resize', () => { drawn = -1; wake(); });
  smooth = progress(); show(smooth);
  return wake;
}
