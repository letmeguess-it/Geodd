/* Geodd: draws the landing page's Earth. Runs in a worker of its own (opening.js starts it), so it answers the hand at once
   while the page's main thread is busy starting the map.
   The scene: the real Earth in space. It can be dragged and spun; the sun follows the pointer, so day and the city lights of
   the night sweep over it. The labels on it belong to the tab whose link is pointed at, and show where the sun is up.
   On the way in, the camera moves until the last frame is the map's own opening view, pixel for pixel: it is the same
   perspective camera MapLibre uses (focal length D px, sphere radius R px, centre cx, cy).
   In:  {t:'init', canvas, W, H, dpr, D, still, night, pose, page, sets, font} {t:'day', buf} {t:'night', buf} {t:'set', i}
        {t:'ptr', x, y} (no x: the pointer left) {t:'drag', dx, dy} {t:'drop', vx, vy} {t:'tap', x, y} {t:'go', end, ms}
   Out: 'first' (a frame is on screen), 'landed' (the map's view is reached), 'fail' (no WebGL2, or a picture is broken),
        {over: label or null} the label under the pointer, {tap: label or null} the label clicked */
'use strict';
const VS = `#version 300 es
in vec2 a; void main(){ gl_Position = vec4(a, 0., 1.); }`;
const FS = `#version 300 es
precision highp float;
uniform vec2 res; uniform float px, D, R, lon0, lat0, flatLight, sky, dayIn, lod; uniform vec2 c; uniform vec3 sun, page;
uniform sampler2D dayT, nightT; out vec4 o;
const float PI = 3.14159265;
float h2(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
void main(){
  vec2 s = vec2(gl_FragCoord.x, res.y - gl_FragCoord.y) / px, p = vec2(s.x - c.x, c.y - s.y);   // CSS px from the globe's centre
  float r = length(p), limb = D * R / sqrt((R + D) * (R + D) - R * R);
  // the sky: night, a little light round the sun, then the page's own colour
  vec3 night = mix(vec3(.012, .02, .05), vec3(.03, .055, .12), clamp(1. - s.y / (res.y / px), 0., 1.) * .35 + .2);
  vec2 cell = floor(s / 3.); float st = h2(cell);
  float star = st > .9965 ? smoothstep(1.3, .2, length(s - (cell + .5) * 3.)) * (.25 + .75 * fract(st * 7919.)) : 0.;
  vec3 col = night + star * vec3(.8, .87, 1.) * .75;
  vec2 dir = p / max(r, 1.);
  float edge = dot(vec3(dir * sqrt(1. - pow(R / (R + D), 2.)), R / (R + D)), sun);               // is the sun up at this point of the edge?
  float up = smoothstep(-.34, .12, edge), alt = max(r - limb, 0.) / limb;
  vec3 air = mix(vec3(1., .42, .16), vec3(.36, .62, 1.), smoothstep(-.12, .2, edge));
  col += air * up * (exp(-alt * 60.) * .85 + exp(-alt * 13.) * .28);
  if (sun.z < -.05) {                                                                             // the sun itself, once it clears the edge
    vec2 q = sun.xy / -sun.z * D; float ds = length(p - q);
    float seen = smoothstep(limb - 14., limb + 26., length(q));
    col += vec3(1., .78, .52) * exp(-ds / 120.) * .55 * (.25 + .75 * seen) + vec3(1., .93, .8) * (smoothstep(17., 9., ds) + exp(-ds / 26.) * .8) * seen;
  }
  col = mix(mix(col, mix(vec3(.16, .3, .46), vec3(.6, .78, .93), page.r), smoothstep(0., .55, sky)), page, smoothstep(.4, 1., sky)); // night, morning blue (a deep one in dark mode, so the name stays readable), the page
  // the Earth
  vec3 rd = normalize(vec3(p, -D)), ro = vec3(0., 0., R + D);
  float b = dot(ro, rd), disc = b * b - (dot(ro, ro) - R * R);
  float cover = smoothstep(limb + .5 / px, limb - .5 / px, r);
  if (cover > 0.) {
    vec3 n = normalize(ro + rd * (-b - sqrt(max(disc, 0.))));
    float sl = sin(lat0), cl = cos(lat0), z = n.z * cl - n.y * sl;
    float lat = asin(clamp(n.y * cl + n.z * sl, -1., 1.)), lon = atan(n.x, z) + lon0;
    vec2 uv = vec2(lon / (2. * PI) + .5, .5 - lat / PI);
    float nv = clamp(dot(n, -rd), 0., 1.), l = lod + .5 * log2(1. / max(nv, .08));
    vec3 dc = textureLod(dayT, uv, l).rgb * dayIn, nc = textureLod(nightT, uv, l).rgb;
    float nl = dot(n, sun), lit = smoothstep(-.07, .3, nl);
    float sea = smoothstep(.02, .12, dc.b - dc.r) * dayIn;
    vec3 low = mix(vec3(1.25, .62, .34), vec3(1.12), smoothstep(-.02, .3, nl));
    vec3 e = dc * low * lit * (1. + .25 * lit);
    float lum = dot(nc, vec3(.4, .4, .2));                                                          // land by moonlight: a quiet slate; the cities in lamp colour
    e += (lum * vec3(.5, .72, 1.1) + vec3(.012, .02, .045) + vec3(1.2, .84, .44) * 1.5 * pow(smoothstep(.13, .75, max(nc.r, nc.g)), 1.1)) * (1. - smoothstep(-.16, .06, nl));
    e += vec3(1., .74, .46) * pow(clamp(dot(reflect(-sun, n), -rd), 0., 1.), 38.) * sea * lit * .55;   // sunlight on the sea
    e += air * pow(1. - nv, 3.2) * smoothstep(-.3, .25, nl) * .75;                                    // the air at the edge
    e = mix(e, dc, flatLight);
    col = mix(col, e, cover);
  }
  o = vec4(col + (h2(gl_FragCoord.xy * .731) - .5) / 255., 1.);
}`;
const WVS = `#version 300 es
in vec2 a; uniform vec2 view; uniform vec4 box, src; out vec2 t;
void main(){ vec2 k = a * .5 + .5, s = box.xy + k * box.zw; t = src.xy + k * src.zw; gl_Position = vec4(s.x / view.x * 2. - 1., 1. - s.y / view.y * 2., 0., 1.); }`;
const WFS = `#version 300 es
precision mediump float; in vec2 t; uniform sampler2D w; uniform float al; uniform vec3 tint; out vec4 o; void main(){ vec4 k = texture(w, t); o = vec4(k.rgb * tint, k.a) * al; }`;

const RAD = Math.PI / 180, clamp = (x, a, b) => Math.max(a, Math.min(b, x)), mix = (a, b, k) => a + (b - a) * k;
const smooth = (a, b, x) => { const k = clamp((x - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };
const inOut = (k) => k * k * k * (k * (6 * k - 15) + 10); // starts and stops with no speed and no jerk
let gl, cv, O, U = {}, WU = {}, prog, wprog, tex = {}, atlas = null, places = [], raf = 0, stopped = false;
let t0 = 0, last = 0, dayAt = 0, go = null, first = true, big = false, scale = 1, slow = 0, frames = 0;

function program(vs, fs, names, into) {
  const g = gl.createProgram();
  for (const [k, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const s = gl.createShader(k); gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(g, s); }
  gl.bindAttribLocation(g, 0, 'a'); gl.linkProgram(g);
  if (!gl.getProgramParameter(g, gl.LINK_STATUS)) throw new Error('opening shader: ' + gl.getProgramInfoLog(g));
  names.split(' ').forEach((n) => { into[n] = gl.getUniformLocation(g, n); });
  return g;
}
function texture(img, wrap) {
  const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img); gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap ? gl.REPEAT : gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  return t;
}
const picture = (buf) => createImageBitmap(new Blob([buf], {type: 'image/webp'}));

function makeWords() { // every label drawn once into one picture, at the screen's own sharpness
  const k = O.dpr, W = 2048, H = 1024, c = new OffscreenCanvas(W, H), g = c.getContext('2d');
  let x = 0, y = 0, row = 0; g.textBaseline = 'middle';
  O.sets.forEach((set, si) => set.items.forEach((it) => {
    const fs = set.px, lh = Math.ceil(fs * 1.9); g.font = `600 ${fs * k}px ${O.font}`;
    const w = Math.ceil(g.measureText(it.t).width) + 20 * k; if (x + w > W) { x = 0; y += row; row = 0; } row = Math.max(row, Math.ceil(lh * k));
    g.lineJoin = 'round'; g.lineWidth = 4 * k; g.strokeStyle = 'rgba(4,8,20,.6)'; g.shadowColor = 'rgba(4,8,20,.95)'; g.shadowBlur = 5 * k; g.strokeText(it.t, x + 10 * k, y + lh * k / 2); g.shadowBlur = 0; g.fillStyle = '#fff'; g.fillText(it.t, x + 10 * k, y + lh * k / 2);
    places.push({it, set: si, tint: set.tint, lon: it.lon * RAD, lat: it.lat * RAD, src: [x / W, y / H, w / W, lh * k / H], w: w / k, h: lh, al: 0, up: 0}); x += w;
  }));
  atlas = texture(c, false);
}

// where the Earth is and how it is turned; vlon, vlat: its spin in degrees a second; to: a place to turn to
const A = {lon: 0, lat: 0, vlon: 0, vlat: 0, to: null, drag: false, drift: true, since: 0};
let set = 0, ptr = null, over = null, sun = [-0.45, 0.35, 0.82], still = 0, sharp = false, dirty = true;
const unit = (v) => { const l = Math.hypot(...v); return v.map((x) => x / l); };
const spin = (l) => ((l + 540) % 360 + 360) % 360 - 180;
function radius() { const D = O.D, s = O.pose.limb / Math.hypot(O.pose.limb, D); return D * s / (1 - s); }
function aim() { // the way the sun should shine from: over the viewer's shoulder, leaning to the pointer
  if (!ptr || go) return go ? [0, 0.1, 1] : [-0.45, 0.35, 0.82];
  const x = clamp((ptr[0] - O.pose.cx) / O.pose.limb, -1.5, 1.5), y = clamp((O.pose.cy - ptr[1]) / O.pose.limb, -1.2, 1.2), far = Math.max(1, Math.hypot(x, y));
  return unit([x / far * 1.05, y / far * 0.9, 0.42]);
}
function step(dt, sec) { // the Earth's turning
  const ease = O.still ? 1 : 1 - Math.exp(-dt * 6);
  if (go) return;
  if (A.to) {
    const e = O.still ? 1 : 1 - Math.exp(-dt * 3.4), dl = spin(A.to[0] - A.lon), da = A.to[1] - A.lat; A.ramp = Math.min(1, (A.ramp || 0) + dt * 2.2);
    A.lon += dl * e * A.ramp; A.lat += da * e * A.ramp; if (Math.abs(dl) + Math.abs(da) < 0.05) A.to = null;
  } else if (!A.drag) {
    const drift = O.still || !A.drift ? 0 : 2.2 * smooth(0, 2, sec) * (1 - smooth(24, 30, sec)); // a slow turn for the first half minute, until someone takes over
    A.lon += (A.vlon + drift) * dt; A.lat = clamp(A.lat + A.vlat * dt, -62, 62); const f = Math.exp(-dt * 2.1); A.vlon *= f; A.vlat *= f;
  }
  const want = aim(); sun = unit(sun.map((v, i) => mix(v, want[i], ease)));
}
function frame(now) {
  if (stopped) return;
  raf = self.requestAnimationFrame ? requestAnimationFrame(frame) : setTimeout(() => frame(performance.now()), 16);
  const dt = Math.min(0.1, (now - last) / 1000), real = (now - last) / 1000; last = now;
  const sec = (now - t0) / 1000, was = [A.lon, A.lat, ...sun];
  step(dt, sec);
  // nothing moved: the last picture stays, and the graphics chip rests
  const moved = Math.abs(was[0] - A.lon) + Math.abs(was[1] - A.lat) > 0.002 || Math.abs(was[2] - sun[0]) + Math.abs(was[3] - sun[1]) + Math.abs(was[4] - sun[2]) > 0.0008;
  if (go || first || moved || dirty || now - dayAt < 900) still = 0; else still += dt;
  dirty = false; if (still > 1) { if (scale === 1 || sharp) return; sharp = true; } else sharp = false; // a chip drawing fewer pixels draws the last, resting picture in full
  if (!first && !sharp && ++frames > 4) { slow = slow * 0.85 + Math.min(0.3, real) * 0.15; if (slow > 0.026 && scale > 0.5) { scale = Math.max(0.5, scale * 0.75); slow = 0; frames = 0; } } // a weak graphics chip: fewer pixels, same motion
  const sc = sharp ? 1 : scale, cw = Math.round(O.W * O.dpr * sc), ch = Math.round(O.H * O.dpr * sc); if (cv.width !== cw || cv.height !== ch) { cv.width = cw; cv.height = ch; }
  let q = {R: radius(), cx: O.pose.cx, cy: O.pose.cy, lon: A.lon, lat: A.lat}, k = 0, D = O.D;
  if (go) {
    if (!go.at) { go.at = now; go.sun = sun; go.lon = q.lon + spin(go.end.lon - q.lon); }
    k = clamp((now - go.at) / go.ms, 0, 1); const e = inOut(k), E = go.end, s = aim();
    q = {R: Math.exp(mix(Math.log(q.R), Math.log(E.R), e)), cx: mix(q.cx, E.cx, e), cy: mix(q.cy, E.cy, e), lon: mix(q.lon, go.lon, e), lat: mix(q.lat, E.lat, e)};
    D = mix(D, E.D, e); sun = unit(go.sun.map((v, i) => mix(v, s[i], inOut(clamp(k * 1.4, 0, 1)))));
  }
  const flat = smooth(0.4, 0.95, k), sky = smooth(0.18, 0.8, k), dayIn = dayAt ? clamp((now - dayAt) / 600, 0, 1) : 0;
  gl.viewport(0, 0, cw, ch); gl.disable(gl.BLEND); gl.useProgram(prog);
  gl.uniform2f(U.res, cw, ch); gl.uniform1f(U.px, O.dpr * sc); gl.uniform1f(U.D, D); gl.uniform1f(U.R, q.R); gl.uniform2f(U.c, q.cx, q.cy);
  gl.uniform1f(U.lon0, q.lon * RAD); gl.uniform1f(U.lat0, q.lat * RAD); gl.uniform1f(U.flatLight, flat); gl.uniform1f(U.sky, sky); gl.uniform1f(U.dayIn, dayIn);
  gl.uniform1f(U.lod, Math.max(0, Math.log2((big ? 4096 : 2048) / (2 * Math.PI) / (q.R * O.dpr * sc)))); gl.uniform3f(U.sun, ...sun); gl.uniform3f(U.page, ...O.page);
  gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex.day || tex.night); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, tex.night);
  gl.uniform1i(U.dayT, 0); gl.uniform1i(U.nightT, 1); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  // the labels of the open set, where the sun is up and the place is well inside the edge
  const fade = 1 - smooth(0, 0.25, k), ease = O.still ? 1 : 1 - Math.exp(-dt * 9);
  if (atlas && fade > 0) {
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.useProgram(wprog); gl.uniform2f(WU.view, O.W, O.H);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, atlas); gl.uniform1i(WU.w, 0);
    const rim = q.R / (q.R + D), taken = [];
    for (const w of places) {
      const dl = w.lon - q.lon * RAD, a = q.lat * RAD, x = Math.cos(w.lat) * Math.sin(dl), y = Math.sin(w.lat) * Math.cos(a) - Math.cos(w.lat) * Math.cos(dl) * Math.sin(a), z = Math.sin(w.lat) * Math.sin(a) + Math.cos(w.lat) * Math.cos(dl) * Math.cos(a);
      const m = D * q.R / (D + q.R - q.R * z); w.x = q.cx + m * x; w.y = q.cy - m * y;
      const want = w.set !== set ? 0 : smooth(rim + 0.05, rim + 0.13, z) * smooth(0.0, 0.13, x * sun[0] + y * sun[1] + z * sun[2]);
      const clash = want > 0 && taken.some((b) => Math.abs(b[0] - w.x) < (b[2] + w.w) / 2 - 14 && Math.abs(b[1] - w.y) < w.h * 0.8);
      w.al += ((clash ? 0 : want) - w.al) * ease; w.up += ((over === w ? 1 : 0) - w.up) * ease;
      if (want > 0 && !clash) taken.push([w.x, w.y, w.w]);
      if (w.al < 0.01) continue;
      const g = 1 + w.up * 0.22, t = w.tint;
      gl.uniform4f(WU.box, w.x - w.w * g / 2, w.y - w.h * g / 2, w.w * g, w.h * g); gl.uniform4f(WU.src, ...w.src); gl.uniform1f(WU.al, w.al * fade);
      gl.uniform3f(WU.tint, mix(t[0], O.hot[0], w.up), mix(t[1], O.hot[1], w.up), mix(t[2], O.hot[2], w.up)); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
    if (ptr && !A.drag && !go) look();
  }
  if (first) { first = false; postMessage('first'); }
  if (go && k >= 1) { stopped = true; postMessage('landed'); }
}
function hit(x, y, pad) { // the label at a point
  let best = null, d0 = 1e9;
  for (const w of places) if (w.al > 0.5 && Math.abs(w.x - x) < w.w / 2 + pad && Math.abs(w.y - y) < w.h / 2 + pad) { const d = Math.hypot(w.x - x, w.y - y); if (d < d0) { d0 = d; best = w; } }
  return best;
}
function look() { const w = hit(ptr[0], ptr[1], 0); if (w !== over) { over = w; dirty = true; postMessage({over: w && w.it}); } }

onmessage = async (ev) => {
  const m = ev.data;
  try {
    if (m.t === 'init') {
      O = m; cv = m.canvas; gl = cv.getContext('webgl2', {alpha: false, antialias: false, powerPreference: 'high-performance'});
      if (!gl) throw new Error('no WebGL2');
      prog = program(VS, FS, 'res px D R lon0 lat0 flatLight sky dayIn lod c sun page dayT nightT', U); wprog = program(WVS, WFS, 'view box src w al tint', WU);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      const im = await picture(m.night); tex.night = texture(im, true); im.close();
      makeWords(); A.lon = O.pose.lon; A.lat = O.pose.lat; t0 = last = performance.now(); frame(t0);
    } else if (m.t === 'day') { const im = await picture(m.buf); while (!tex.night) await new Promise((f) => setTimeout(f, 10)); big = im.width > 2048; tex.day = texture(im, true); im.close(); dayAt = performance.now(); }
    else if (m.t === 'night') { const im = await picture(m.buf), old = tex.night; tex.night = texture(im, true); gl.deleteTexture(old); im.close(); } // the sharper night takes over from the small one
    else if (m.t === 'set') { set = m.i; A.to = O.sets[m.i].face; A.ramp = 0; A.vlon = A.vlat = 0; A.drift = false; over = null; dirty = true; }
    else if (m.t === 'ptr') { ptr = m.x == null ? null : [m.x, m.y]; if (m.on) A.drift = false; dirty = true; if (!ptr && over) { over = null; postMessage({over: null}); } }
    else if (m.t === 'drag') { const g = 1 / radius() / RAD; A.drag = true; A.to = null; A.drift = false; A.lon = spin(A.lon - m.dx * g); A.lat = clamp(A.lat + m.dy * g, -62, 62); dirty = true; }
    else if (m.t === 'drop') { const g = 1 / radius() / RAD; A.drag = false; A.vlon = O.still ? 0 : clamp(-m.vx * g, -260, 260); A.vlat = O.still ? 0 : clamp(m.vy * g, -90, 90); dirty = true; }
    else if (m.t === 'tap') { const w = hit(m.x, m.y, m.pad); postMessage({tap: w && w.it}); }
    else if (m.t === 'go') { if (!go) go = m; }
  } catch (e) { stopped = true; postMessage('fail'); }
};
