/* Geodd: the opening screen's last act. Takes the paper map out of the travellers' hands (the film leaves it out from there on),
   curls it into a ball and lands it as the map's own first view. Runs in a worker of its own (opening.js starts it), so it keeps
   moving while the page is busy starting the map.
   One sheet of points does it all: with curvature k a place (lon, lat) sits at (cos(lat k) sin(lon k), sin(lat k), cos(lat k) cos(lon k) - 1) / k,
   which is the flat map for k = 0 and the globe for k = 1. The first camera is Blender's (pose.json, through opening.js), the last
   is MapLibre's (focal length D px, sphere radius R px, centre cx, cy), and both are met exactly. The satellite picture spreads from the pin.
   In:  {t:'init', canvas, W, H, dpr, map, pin} {t:'day', buf} {t:'go', from, end, ms}
   Out: 'ready' (the paper map can be shown), 'up' (it is on screen), 'landed', 'fail' (no WebGL2, or a picture is broken) */
'use strict';
const NX = 160, NY = 80, RAD = Math.PI / 180;
const VS = `#version 300 es
in vec2 a; uniform float k, pivot, depth, F, wave, time; uniform vec2 mid, off, view; uniform mat3 rot;
out vec2 uv; out vec3 N, P;
vec3 at(vec2 q){ // q: lon, lat in radians
  float j = max(k, 1e-4); vec3 p = vec3(cos(q.y * j) * sin(q.x * j), sin(q.y * j), cos(q.y * j) * cos(q.x * j) - 1.) / j;
  p.z += wave * (sin(q.x * 1.7 - time * 9.) * .14 + sin(q.x * .9 + q.y * 1.6 - time * 7.) * .1) * abs(q.x) / 3.14; return p; }
void main(){
  vec2 q = a; vec3 p = at(q), n = normalize(cross(at(q + vec2(.01, 0.)) - p, at(q + vec2(0., .01)) - p));
  uv = vec2(q.x / 6.2831853 + .5, .5 - q.y / 3.14159265);
  vec3 v = rot * (p + vec3(0., 0., pivot)) + vec3(off, -depth); N = rot * n; P = v;
  vec2 s = mid + vec2(v.x, -v.y) * F / -v.z;                                     // CSS px on the page
  float z = -v.z, near = depth * .4, far = depth * 1.8;
  gl_Position = vec4((s.x / view.x * 2. - 1.) * z, (1. - s.y / view.y * 2.) * z, (far + near) / (far - near) * z - 2. * far * near / (far - near), z); }`;
const FS = `#version 300 es
precision highp float; in vec2 uv; in vec3 N, P; uniform sampler2D mapT, dayT; uniform vec3 gain; uniform vec2 pinLL; uniform float shade, front, calm; out vec4 o;
void main(){
  vec3 n = normalize(N) * (gl_FrontFacing ? 1. : -1.), paper = gl_FrontFacing ? texture(mapT, uv).rgb : vec3(.94, .88, .75);
  float l = .5 + .62 * max(dot(n, normalize(vec3(-.45, .55, .7))), 0.);
  vec3 c = paper * mix(gain, vec3(l), shade);
  if (gl_FrontFacing && front > 0.) {
    vec2 q = vec2((uv.x - .5) * 6.2831853, (.5 - uv.y) * 3.14159265);
    float d = acos(clamp(sin(q.y) * sin(pinLL.y) + cos(q.y) * cos(pinLL.y) * cos(q.x - pinLL.x), -1., 1.)), w = smoothstep(front, front - .34, d), rim = smoothstep(.34, 0., abs(d - front + .17)) * calm;
    vec3 day = texture(dayT, uv).rgb;
    c = mix(c, day * mix(1., l, calm * .7), w) + vec3(1., .74, .36) * rim * .5;  // a warm edge where the paper turns into the real world
  }
  o = vec4(c, 1.); }`;
const PVS = `#version 300 es
uniform vec4 at; uniform vec2 view; void main(){ gl_Position = vec4(at.x / view.x * 2. - 1., 1. - at.y / view.y * 2., -1., 1.); gl_PointSize = at.z; }`;
const PFS = `#version 300 es
precision highp float; uniform vec4 at; out vec4 o; void main(){ vec2 p = gl_PointCoord * 2. - 1.; float r = length(p), a = smoothstep(1., 1. - 3. / at.z, r) * at.w; float l = .62 + .5 * max(0., dot(vec3(p.x, -p.y, sqrt(max(0., 1. - r * r))), normalize(vec3(-.45, .55, .7)))); o = vec4(vec3(.85, .2, .12) * l, 1.) * a; }`;

const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), mix = (a, b, k) => a + (b - a) * k, lmix = (a, b, k) => Math.exp(mix(Math.log(a), Math.log(b), k));
const smooth = (a, b, x) => { const k = clamp((x - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };
const inOut = (k) => k * k * k * (k * (6 * k - 15) + 10); // starts and stops with no speed and no jerk
// rotations as quaternions [x, y, z, w]
const axis = (x, y, z, a) => { const s = Math.sin(a / 2); return [x * s, y * s, z * s, Math.cos(a / 2)]; };
const times = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
const slerp = (a, b, t) => { let d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3]; if (d < 0) { b = b.map((x) => -x); d = -d; } const o = Math.acos(Math.min(1, d)); if (o < 1e-4) return b; const s = Math.sin(o), p = Math.sin((1 - t) * o) / s, q = Math.sin(t * o) / s; return a.map((x, i) => x * p + b[i] * q); };
const matrix = ([x, y, z, w]) => [[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)], [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)], [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]];
const quat = (m) => { const w = Math.sqrt(Math.max(0, 1 + m[0][0] + m[1][1] + m[2][2])) / 2; return [(m[2][1] - m[1][2]) / (4 * w), (m[0][2] - m[2][0]) / (4 * w), (m[1][0] - m[0][1]) / (4 * w), w]; }; // enough for turns under half a circle

let gl, cv, O, U = {}, PU = {}, prog, pprog, day = null, go = null, stopped = false, count = 0, sheet, slow = 0, last = 0, scale = 1, frames = 0;
function program(vs, fs, names, into) {
  const g = gl.createProgram();
  for (const [k, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const s = gl.createShader(k); gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(g, s); }
  gl.bindAttribLocation(g, 0, 'a'); gl.linkProgram(g);
  if (!gl.getProgramParameter(g, gl.LINK_STATUS)) throw new Error('opening shader: ' + gl.getProgramInfoLog(g));
  names.split(' ').forEach((n) => { into[n] = gl.getUniformLocation(g, n); });
  return g;
}
async function texture(unit, buf) {
  const im = await createImageBitmap(new Blob([buf], {type: 'image/webp'})), t = gl.createTexture(), x = gl.getExtension('EXT_texture_filter_anisotropic');
  gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im); gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  if (x) gl.texParameterf(gl.TEXTURE_2D, x.TEXTURE_MAX_ANISOTROPY_EXT, 8);
  im.close(); return t;
}
function size() { const w = Math.round(O.W * O.dpr * scale), h = Math.round(O.H * O.dpr * scale); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } gl.viewport(0, 0, w, h); }
function plan() { // both cameras in the same words: a pivot on screen, its distance in map radians, a focal length
  const f = go.from, e = go.end, u = f.map / (2 * Math.PI), v = f.view, z = -v[2][3] / u;
  go.a = {q: quat(v), depth: z, A: f.F / z, mx: f.cx, my: f.cy, ox: v[0][3] / u, oy: v[1][3] / u};
  const dz = (e.D + e.R) / e.R; go.b = {q: times(axis(1, 0, 0, e.lat * RAD), axis(0, 1, 0, -e.lon * RAD)), depth: dz, A: e.D / dz, mx: e.cx, my: e.cy, ox: 0, oy: 0};
}
function frame(now) {
  if (stopped) return;
  if (!go.at) { go.at = now; plan(); }
  const dt = (now - last) / 1000; last = now;
  if (++frames > 3) { slow = slow * 0.8 + Math.min(dt, 0.2) * 0.2; if (slow > 0.026 && scale > 0.5) { scale = Math.max(0.5, scale * 0.75); slow = 0; frames = 0; } } // a weak graphics chip: fewer pixels, same motion
  size();
  const t = clamp((now - go.at) / go.ms, 0, 1), e = inOut(t), a = go.a, b = go.b, k = smooth(0.1, 0.8, e), depth = lmix(a.depth, b.depth, e), lift = Math.sin(Math.PI * smooth(0, 1, t));
  const A = lmix(a.A, b.A, e), F = A * depth, q = slerp(a.q, b.q, smooth(0, 1, e)), m = matrix(q), piv = smooth(0.05, 0.9, e), mx = mix(a.mx, b.mx, e), my = mix(a.my, b.my, e) - lift * O.H * 0.05, ox = mix(a.ox, b.ox, e), oy = mix(a.oy, b.oy, e), wave = Math.sin(Math.PI * smooth(0.02, 0.6, t)) * (1 - k);
  gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.useProgram(prog);
  gl.uniform1f(U.k, k); gl.uniform1f(U.pivot, piv); gl.uniform1f(U.depth, depth); gl.uniform1f(U.F, F); gl.uniform1f(U.wave, wave); gl.uniform1f(U.time, t * go.ms / 1000);
  gl.uniform2f(U.mid, mx, my); gl.uniform2f(U.off, ox, oy); gl.uniform2f(U.view, O.W, O.H); gl.uniformMatrix3fv(U.rot, false, [m[0][0], m[1][0], m[2][0], m[0][1], m[1][1], m[2][1], m[0][2], m[1][2], m[2][2]]);
  gl.uniform1i(U.mapT, 0); gl.uniform1i(U.dayT, 1); gl.uniform3f(U.gain, ...O.gain); gl.uniform2f(U.pinLL, O.pin[0], O.pin[1]); gl.uniform1f(U.shade, smooth(0, 0.35, t)); gl.uniform1f(U.calm, 1 - smooth(0.72, 0.97, t));
  gl.uniform1f(U.front, day ? smooth(0.3, 0.86, t) * (Math.PI + 0.4) : 0);
  gl.bindVertexArray(sheet); gl.drawElements(gl.TRIANGLES, count, gl.UNSIGNED_SHORT, 0);
  const gone = 1 - smooth(0.22, 0.38, t); // the pin's head: it sinks into the place it marks, and the real world spreads from there
  if (gone > 0) {
    const [lo, la] = O.pin, j = Math.max(k, 1e-4), h = 0.085 / (go.from.map / (2 * Math.PI)) * gone, n = [Math.cos(la * j) * Math.sin(lo * j), Math.sin(la * j), Math.cos(la * j) * Math.cos(lo * j)], p = [n[0] / j + n[0] * h, n[1] / j + n[1] * h, (n[2] - 1) / j + n[2] * h + piv];
    const x = m[0][0] * p[0] + m[0][1] * p[1] + m[0][2] * p[2] + ox, y = m[1][0] * p[0] + m[1][1] * p[1] + m[1][2] * p[2] + oy, z = depth - (m[2][0] * p[0] + m[2][1] * p[1] + m[2][2] * p[2]);
    gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.useProgram(pprog); gl.uniform2f(PU.view, O.W, O.H);
    gl.uniform4f(PU.at, mx + x * F / z, my - y * F / z, 2 * 0.034 / (go.from.map / (2 * Math.PI)) * F / z * O.dpr * scale * mix(0.4, 1, gone), Math.min(1, gone * 3)); gl.bindVertexArray(null); gl.drawArrays(gl.POINTS, 0, 1);
  }
  if (!go.up) { go.up = true; postMessage('up'); }
  if (t >= 1) { stopped = true; postMessage('landed'); return; }
  self.requestAnimationFrame ? requestAnimationFrame(frame) : setTimeout(() => frame(performance.now()), 16);
}

onmessage = async (ev) => {
  const m = ev.data;
  try {
    if (m.t === 'init') {
      O = m; cv = m.canvas; gl = cv.getContext('webgl2', {alpha: true, antialias: true, premultipliedAlpha: true, powerPreference: 'high-performance'});
      if (!gl) throw new Error('no WebGL2');
      prog = program(VS, FS, 'k pivot depth F wave time mid off view rot mapT dayT gain pinLL shade front calm', U); pprog = program(PVS, PFS, 'at view', PU);
      const v = new Float32Array((NX + 1) * (NY + 1) * 2), f = new Uint16Array(NX * NY * 6); let i = 0;
      for (let y = 0; y <= NY; y++) for (let x = 0; x <= NX; x++) { v[i++] = (x / NX - 0.5) * 2 * Math.PI; v[i++] = (0.5 - y / NY) * Math.PI; }
      for (let y = 0; y < NY; y++) for (let x = 0; x < NX; x++) { const p = y * (NX + 1) + x; f.set([p, p + NX + 1, p + 1, p + 1, p + NX + 1, p + NX + 2], count); count += 6; }
      sheet = gl.createVertexArray(); gl.bindVertexArray(sheet); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, v, gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, f, gl.STATIC_DRAW); gl.bindVertexArray(null);
      await texture(0, m.map); size(); postMessage('ready');
    } else if (m.t === 'day') { while (!sheet) await new Promise((f) => setTimeout(f, 10)); day = await texture(1, m.buf); }
    else if (m.t === 'go') { if (!go) { go = m; last = performance.now(); frame(last); } else go.ms = Math.min(go.ms, m.ms); }
  } catch (e) { stopped = true; postMessage('fail'); }
};
