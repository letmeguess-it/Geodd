/* Geodd: draws the opening screen's Earth. Runs in a worker of its own (opening.js starts it), so the picture keeps moving
   while the page's main thread is busy starting the map.
   The scene: night over the Earth, seen from low orbit. The sun comes up over the edge as the site loads. When the map is
   ready the camera pulls back, daylight floods the globe, and the last frame is the map's own opening view, pixel for pixel:
   the camera here is the same perspective camera MapLibre uses (focal length D px, sphere radius R px, centre cx, cy).
   The words are "street" as street signs write it, each at a place where it is on the signs; daylight lights them up.
   In:  {t:'init', canvas, W, H, dpr, end, night, wait, words, wordPx, font} {t:'day', buf} {t:'night', buf} {t:'progress', p} {t:'go', end, ms}
   Out: 'first' (a frame is on screen), 'landed' (the map's view is reached), 'fail' (no WebGL2, or a picture is broken) */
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
    e += (lum * vec3(.24, .34, .52) + vec3(1.1, .78, .42) * 1.15 * pow(smoothstep(.2, 1., max(nc.r, nc.g)), 1.3)) * (1. - smoothstep(-.16, .06, nl));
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
precision mediump float; in vec2 t; uniform sampler2D w; uniform float al; out vec4 o; void main(){ o = texture(w, t) * al; }`;

const RAD = Math.PI / 180, clamp = (x, a, b) => Math.max(a, Math.min(b, x)), mix = (a, b, k) => a + (b - a) * k;
const smooth = (a, b, x) => { const k = clamp((x - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };
const inOut = (k) => k * k * k * (k * (6 * k - 15) + 10); // starts and stops with no speed and no jerk
let gl, cv, O, U = {}, WU = {}, prog, wprog, tex = {}, atlas = null, places = [], raf = 0, stopped = false;
let t0 = 0, last = 0, p = 0, pTo = 0, dayAt = 0, go = null, first = true, big = false, scale = 1, slow = 0, frames = 0;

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

function makeWords() { // every word drawn once into one picture, at the screen's own sharpness
  const k = O.dpr, fs = O.wordPx, lh = Math.ceil(fs * 2.1), W = 1024, c = new OffscreenCanvas(W, 1024), g = c.getContext('2d');
  g.font = `600 ${fs * k}px ${O.font}`; g.textBaseline = 'middle';
  let x = 0, y = 0;
  O.words.forEach(([t, lon, lat]) => {
    const w = Math.ceil(g.measureText(t).width) + 20 * k; if (x + w > W) { x = 0; y += lh * k; }
    g.shadowColor = 'rgba(4,8,20,.95)'; g.shadowBlur = 5 * k; g.fillStyle = '#fff'; g.fillText(t, x + 10 * k, y + lh * k / 2); g.fillText(t, x + 10 * k, y + lh * k / 2);
    places.push({lon: lon * RAD, lat: lat * RAD, src: [x / W, y / 1024, w / W, lh * k / 1024], w: w / k, h: lh}); x += w;
  });
  atlas = texture(c, false);
}

// the view while waiting: the Earth's edge across the lower half of the screen
function waitPose(sec) {
  const D = O.end.D, limb = Math.max(O.W * O.wait.wide, O.H * 0.72), s = limb / Math.hypot(limb, D);
  return {rise: 188 - Math.atan(limb / D) / RAD, R: D * s / (1 - s), cx: O.W * O.wait.x, cy: O.H * O.wait.top + limb, lon: O.wait.lon + 26 * (1 - Math.exp(-sec / 9)), lat: O.wait.lat};
}
function frame(now) {
  if (stopped) return;
  raf = self.requestAnimationFrame ? requestAnimationFrame(frame) : setTimeout(() => frame(performance.now()), 16);
  const dt = Math.min(0.3, (now - last) / 1000); last = now;
  if (!first && ++frames > 4) { slow = slow * 0.85 + dt * 0.15; if (slow > 0.026 && scale > 0.5) { scale = Math.max(0.5, scale * 0.75); slow = 0; frames = 0; } } // a weak graphics chip: fewer pixels, same motion
  const cw = Math.round(O.W * O.dpr * scale), ch = Math.round(O.H * O.dpr * scale); if (cv.width !== cw || cv.height !== ch) { cv.width = cw; cv.height = ch; }
  const sec = (now - t0) / 1000;
  p += (pTo - p) * (1 - Math.exp(-dt * 1.1));
  let q = waitPose(sec), k = 0; const rise = q.rise; // where the sun is just under the edge, on this shape of screen
  if (go) {
    if (!go.at) { go.at = now; go.p = p; }
    k = clamp((now - go.at) / go.ms, 0, 1); const e = inOut(k), E = go.end;
    q = {R: Math.exp(mix(Math.log(q.R), Math.log(E.R), e)), cx: mix(q.cx, E.cx, e), cy: mix(q.cy, E.cy, e), lon: mix(q.lon, E.lon, e), lat: mix(q.lat, E.lat, e)};
  }
  const D = go ? mix(O.end.D, go.end.D, inOut(k)) : O.end.D;
  // the sun: behind the Earth at first, over the edge as the site loads, round to face the globe at the end
  const ang = mix(mix(rise, 106, go ? go.p : p), 8, inOut(clamp(k * 1.15, 0, 1))) * RAD, be = O.wait.sun * RAD;
  const sun = [Math.sin(ang) * Math.sin(be), Math.sin(ang) * Math.cos(be), Math.cos(ang)];
  const flat = smooth(0.5, 0.97, k), sky = smooth(0.32, 0.86, k), dayIn = dayAt ? clamp((now - dayAt) / 500, 0, 1) : 0;
  gl.viewport(0, 0, cw, ch); gl.disable(gl.BLEND); gl.useProgram(prog);
  gl.uniform2f(U.res, cw, ch); gl.uniform1f(U.px, O.dpr * scale); gl.uniform1f(U.D, D); gl.uniform1f(U.R, q.R); gl.uniform2f(U.c, q.cx, q.cy);
  gl.uniform1f(U.lon0, q.lon * RAD); gl.uniform1f(U.lat0, q.lat * RAD); gl.uniform1f(U.flatLight, flat); gl.uniform1f(U.sky, sky); gl.uniform1f(U.dayIn, dayIn);
  gl.uniform1f(U.lod, Math.max(0, Math.log2((big ? 4096 : 2048) / (2 * Math.PI) / (q.R * O.dpr * scale)))); gl.uniform3f(U.sun, ...sun); gl.uniform3f(U.page, ...O.page);
  gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex.day || tex.night); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, tex.night);
  gl.uniform1i(U.dayT, 0); gl.uniform1i(U.nightT, 1); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  // the words, where the sun is up and the place is well inside the edge
  const fade = 1 - smooth(0.4, 0.75, k);
  if (atlas && fade > 0) {
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.useProgram(wprog); gl.uniform2f(WU.view, O.W, O.H);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, atlas); gl.uniform1i(WU.w, 0);
    const rim = q.R / (q.R + D), taken = [];
    for (const w of places) {
      const dl = w.lon - q.lon * RAD, a = q.lat * RAD, x = Math.cos(w.lat) * Math.sin(dl), y = Math.sin(w.lat) * Math.cos(a) - Math.cos(w.lat) * Math.cos(dl) * Math.sin(a), z = Math.sin(w.lat) * Math.sin(a) + Math.cos(w.lat) * Math.cos(dl) * Math.cos(a);
      const m = D * q.R / (D + q.R - q.R * z), sx = q.cx + m * x, sy = q.cy - m * y;
      const want = smooth(rim + 0.015, rim + 0.08, z) * smooth(0.0, 0.13, x * sun[0] + y * sun[1] + z * sun[2]), bx = sx - w.w / 2, by = sy - w.h / 2;
      const clash = want > 0 && taken.some((b) => Math.abs(b[0] - sx) < (b[2] + w.w) / 2 - 14 && Math.abs(b[1] - sy) < w.h * 0.8);
      w.al = (w.al || 0) + ((clash ? 0 : want) - (w.al || 0)) * (1 - Math.exp(-dt * 7));
      if (want > 0 && !clash) taken.push([sx, sy, w.w]);
      if (w.al < 0.01) continue;
      gl.uniform4f(WU.box, bx, by, w.w, w.h); gl.uniform4f(WU.src, ...w.src); gl.uniform1f(WU.al, w.al * fade); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
  }
  if (first) { first = false; postMessage('first'); }
  if (go && k >= 1) { stopped = true; postMessage('landed'); }
}

onmessage = async (ev) => {
  const m = ev.data;
  try {
    if (m.t === 'init') {
      O = m; cv = m.canvas; gl = cv.getContext('webgl2', {alpha: false, antialias: false, powerPreference: 'high-performance'});
      if (!gl) throw new Error('no WebGL2');
      prog = program(VS, FS, 'res px D R lon0 lat0 flatLight sky dayIn lod c sun page dayT nightT', U); wprog = program(WVS, WFS, 'view box src w al', WU);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      const im = await picture(m.night); tex.night = texture(im, true); im.close();
      makeWords(); t0 = last = performance.now(); frame(t0);
    } else if (m.t === 'day') { const im = await picture(m.buf); while (!tex.night) await new Promise((f) => setTimeout(f, 10)); big = im.width > 2048; tex.day = texture(im, true); im.close(); dayAt = performance.now(); }
    else if (m.t === 'night') { const im = await picture(m.buf), old = tex.night; tex.night = texture(im, true); gl.deleteTexture(old); im.close(); } // the sharper night takes over from the small one
    else if (m.t === 'progress') pTo = Math.max(pTo, m.p);
    else if (m.t === 'go') { if (!go) go = m; else go.ms = Math.min(go.ms, m.ms); }
  } catch (e) { stopped = true; postMessage('fail'); }
};
