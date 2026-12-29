// The title gathers out of smoke and goes back to it: the game's own title shader, for the browser.
// Without WebGL the ordinary heading beneath simply stays.
const VERTEX = `attribute vec2 at; varying vec2 uv; void main() { uv = at * .5 + .5; gl_Position = vec4(at, 0., 1.); }`;
const FRAGMENT = `precision highp float;
varying vec2 uv; uniform sampler2D letters; uniform vec2 size; uniform float time, shown, gone, unit;
float hash(vec2 p) { p = fract(p * vec2(.1031, .1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x * 7.13); }
float noise(vec2 p) { vec2 i = floor(p), f = p - i; f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1., 0.)), f.x), mix(hash(i + vec2(0., 1.)), hash(i + vec2(1., 1.)), f.x), f.y); }
void main() {
  vec2 p = uv * size / unit; float loose = gone * gone, there = shown * (1. - gone);
  float early = 1. - shown;
  vec2 q = uv; q.y -= loose * (.20 + .10 * sin(p.x * 3. + 1.)); q.x -= (loose * .05 + early * .02) * sin(p.y * 9. + p.x * 5. + time * .6);
  vec2 n = vec2(p.x, p.y - time * .035 - gone * .4);
  float cloud = noise(n * 9.) * .5 + noise(n * 22.) * .32 + noise(n * 52.) * .18;
  float edge = smoothstep(1. - there * 1.25, 1.25 - there * 1.25, cloud);
  vec4 c = texture2D(letters, q);
  gl_FragColor = c * edge;
}`;

export function startTitle(box, calm) {
  const heading = box.querySelector('h1');
  const nothing = { set gone(_) {} };
  if (calm) return nothing;
  const canvas = document.createElement('canvas'); canvas.setAttribute('aria-hidden', 'true');
  const gl = canvas.getContext('webgl', { premultipliedAlpha: true, alpha: true });
  if (!gl) return nothing;

  const program = gl.createProgram();
  for (const [kind, text] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]]) {
    const s = gl.createShader(kind); gl.shaderSource(s, text); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) return nothing;
    gl.attachShader(program, s);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return nothing;
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const at = gl.getAttribLocation(program, 'at'); gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
  const u = Object.fromEntries(['size', 'time', 'shown', 'gone', 'unit'].map(n => [n, gl.getUniformLocation(program, n)]));
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);

  let width = 0, height = 0, size = 0, gone = 0, begun = 0, lost = false;
  function write() {
    const r = heading.getBoundingClientRect(), style = getComputedStyle(heading), dpr = Math.min(devicePixelRatio || 1, 2);
    size = parseFloat(style.fontSize); const line = parseFloat(style.lineHeight) || size;
    const edge = size * .55; width = Math.min(r.width + edge * 2, document.documentElement.clientWidth); height = r.height + edge * 2;
    canvas.style.width = width + 'px'; canvas.style.height = height + 'px';
    canvas.width = Math.round(width * dpr); canvas.height = Math.round(height * dpr);
    const paper = document.createElement('canvas'); paper.width = canvas.width; paper.height = canvas.height;
    const pen = paper.getContext('2d'); pen.scale(dpr, dpr);
    pen.font = `${size}px "Fell SC", Georgia, serif`; pen.textAlign = 'center'; pen.textBaseline = 'alphabetic';
    // Break the words where the heading does.
    const lines = []; let now = '';
    for (const word of heading.textContent.split(' ')) { const more = now ? now + ' ' + word : word; if (pen.measureText(more).width > r.width + 2 && now) { lines.push(now); now = word; } else now = more; }
    lines.push(now);
    const m = pen.measureText('H'), rise = m.actualBoundingBoxAscent, top = height / 2 - line * lines.length / 2;
    lines.forEach((l, i) => {
      const y = top + line * (i + .5) + rise / 2;
      pen.shadowColor = 'rgba(42,26,52,.85)'; pen.shadowBlur = size * .22 * dpr; pen.shadowOffsetY = size * .035 * dpr; pen.fillStyle = '#2a1a34'; pen.fillText(l, width / 2, y + size * .018);
      pen.shadowBlur = 0; pen.shadowOffsetY = 0;
      const g = pen.createLinearGradient(0, y - rise, 0, y); g.addColorStop(0, '#fff3d9'); g.addColorStop(1, '#f3d9a8'); pen.fillStyle = g; pen.fillText(l, width / 2, y);
    });
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, paper);
  }
  function draw(now) {
    if (lost) return;
    requestAnimationFrame(draw);
    if (gone >= 1) { canvas.style.visibility = 'hidden'; return; }
    canvas.style.visibility = '';
    const t = (now - begun) / 1000, k = Math.min(1, t / 3.4);
    gl.uniform2f(u.size, width, height); gl.uniform1f(u.unit, size * 2.2); gl.uniform1f(u.time, t);
    gl.uniform1f(u.shown, k * k * (3 - 2 * k)); gl.uniform1f(u.gone, gone);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
  canvas.addEventListener('webglcontextlost', () => { lost = true; canvas.remove(); document.documentElement.classList.remove('smoking'); });
  document.fonts.load('80px "Fell SC"').catch(() => {}).then(() => {
    box.append(canvas); document.documentElement.classList.add('smoking'); write();
    let wide = innerWidth; addEventListener('resize', () => { if (innerWidth !== wide) { wide = innerWidth; write(); } });
    requestAnimationFrame(now => { begun = now; draw(now); });
  });
  return { set gone(v) { gone = v; } };
}
