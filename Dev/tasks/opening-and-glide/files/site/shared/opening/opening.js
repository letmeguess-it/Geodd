/* Geodd: the landing page, and the site's home. The name GEODD is pressed into a country's number plate, on its toned flag and among
   three real roadside photos of it. Drag, use the arrow keys or the row of web domains, and a press line turns it into the next country.
   Below: what the four tabs are for. It stays until the visitor picks a tab; the map gets ready behind it.
   - Shows when the address has no tab in it (or #home), and again from the "Geodd" title and the browser's Back button.
     A link to a tab, a country or a search goes straight there.
   - "Open the Globe" is one move: the page closes into the Earth on the map's own first view, and the plate becomes the title.
   - The links are ordinary links (#globe, #study ...): they work before, and without, the drawing.
   - The photos are ordinary pictures BEHIND the canvas, which leaves windows for them, so the plate and its shadow lie over them.
     They come from plonkit.net after the first paint, for the country on show and the next one only.
   - By itself it only presses the name and changes country twice in the first five seconds. Reduce motion: not even that.
   countries.js holds the countries, plate.js draws. start.js calls LANDING.open() and .close() as the page's state (S.landing) says;
   map.js sends 'geo-first-picture' when the map has drawn its first complete view, and gets 'geo-opening-done' when this page leaves
   for the first time. Loaded as a plain script at the top of <body>, so it decides before the first paint. */
(function () {
  'use strict';
  var root = document.documentElement, box = document.getElementById('opening'), q = function (s) { return box.querySelector(s); };
  var top = q('.op-pl'), pics = q('.op-ph'), clues = q('.op-clues'), cv = q('canvas'), tell = q('.op-tell'), dial = q('.op-dial'), bar = q('.op-dial b'), say = q('.op-r');
  var L = window.OPENING_COUNTRIES, N = L.length, P = window.GEODD_PLATE;
  var mq = function (s) { return window.matchMedia(s).matches; }, darkQ = window.matchMedia('(prefers-color-scheme: dark)'), touch = mq('(pointer: coarse)');
  var dark = function () { var t = root.getAttribute('data-theme'); return t ? t === 'dark' : darkQ.matches; };
  var stored = function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } };
  var mod = function (i) { return ((i % N) + N) % N; }, clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  var inOut = function (z) { z = clamp(z, 0, 1); return z < .5 ? 4 * z * z * z : 1 - Math.pow(-2 * z + 2, 3) / 2; };

  var map = null, first = true, on = false, G = null, visit = 0; // G: what draws, visit: counts the times the page opened
  var W, H, dpr, sharp = 2, still, plain; // still: Reduce motion; plain: a fade instead of the flight
  // pos is where the dial stands (2.4 = 40% of the way from the third country to the fourth)
  var pos = 0, vel = 0, goal = 0, drag = null, moved = 0, ptr = {x: .62, y: .2, tx: .62, ty: .2}, tilt = {x: 0, y: 0, vx: 0, vy: 0};
  var up = 0, ink = 0, sweep = 0, hit = 0, pressed = 0, fly = null, want = null, keys = false, run = 0, last = 0, shown = -1, asked = false, slow = 0, timers = [], tour = [];
  var after = function (f, ms) { timers.push(setTimeout(f, ms)); };
  document.addEventListener('geo-first-picture', function (e) { map = e.detail; if (want) go(); });

  // ---- everything behind the page is out of reach while it is open, also what is added later (the phone's tab bar)
  var held = [], watch = new MutationObserver(hold);
  function hold() { [].forEach.call(document.body.children, function (e) { if (e !== box && !e.inert && !/^(SCRIPT|TEMPLATE|STYLE)$/.test(e.tagName)) { e.inert = true; held.push(e); } }); }
  function lock(yes) { if (yes) { hold(); watch.observe(document.body, {childList: true}); } else { watch.disconnect(); held.forEach(function (e) { e.inert = false; }); held = []; } }

  // ---- the scene: where the plate and the three photos lie (x, y, width, height), and where each caption stands (x, y, width, 1: it grows upwards)
  var place = {x: 0, y: 0, s: 1}, S = [], un = 1;
  function size() {
    W = top.clientWidth; var ih = window.innerHeight, tall = W < 700 || W / ih < .95, side = !tall && ih < 481 && W > 559;
    if (tall) {
      var m = clamp(W * .032, 20, 64), cap = W < 500 ? 56 : 52, k = W * .92 / 1040, ph = 57 * k * 3.3, a = W * (W < 390 ? .5 : .57), b = W * .43, c = W * .445, y = 58;
      var need = y + a * .5625 + ph * .86 + c * .5625 + 10 + cap + (W < 500 ? 118 : 170) + 58 + 66 + 46, extra = clamp(ih - need, 0, 200);
      H = Math.max(need, Math.min(ih, need + 260)); y += extra * .24;
      var py = y + a * .5625 - 12 + ph / 2, by = py + ph / 2 - 16; un = Math.min(1.3, W / 480); place = {x: W / 2, y: py, s: k};
      S = [[m, y, a, a * .5625, m + a + 14, y, W - a - m * 2 - 14], [m, by, b, b * .5625, m, by + b * .5625 + 9, b], [W - m - c, by + 8, c, c * .5625, W - m - c, by + 17 + c * .5625, c]];
      tell.style.top = by + 17 + c * .5625 + cap + extra * .34 + 'px'; top.style.height = H + 'px';
    } else {
      tell.style.top = ''; top.style.height = ''; H = top.clientHeight;
      if (side) {
        var s = Math.min(W / 844, H / 390); un = .7; place = {x: W * .29, y: H * .485, s: .42 * s};
        var at = function (x, y, w) { return [place.x + (x - 245) * s, place.y + (y - 189) * s, w * s, w * .5625 * s]; };
        S = [at(26, 84, 176).concat([place.x - 219 * s, place.y - 110 * s, 240 * s, 1]), at(296, 92, 158).concat([place.x + 51 * s, place.y - 102 * s, 176 * s, 1]), at(262, 230, 174).concat([place.x - 219 * s, place.y + 62 * s, 226 * s])];
      } else {
        un = Math.min(W / 1366, H / 732); var X = function (x) { return W / 2 + (x - 683) * un; }, y0 = (H - 732 * un) * .45; place = {x: W / 2, y: y0 + 372 * un, s: .9 * un};
        S = [[136, 106, 372, 209, 136, 98, 400, 1], [896, 116, 330, 186, 896, 108, 340, 1], [768, 462, 312, 175.5, 1096, 500, 226]].map(function (r) { return [X(r[0]), y0 + r[1] * un, r[2] * un, r[3] * un, X(r[4]), y0 + r[5] * un, r[6] * un, r[7]]; });
      }
    }
    top.style.setProperty('--u', un); canvas();
    links.forEach(function (a, i) {
      var r = S[i]; a.style.cssText = 'left:' + r[0] + 'px;top:' + r[1] + 'px;width:' + r[2] + 'px;height:' + r[3] + 'px';
      a.firstChild.style.cssText = 'left:' + (r[4] - r[0]) + 'px;top:' + (r[5] - r[1]) + 'px;width:' + r[6] + 'px;' + (r[7] ? 'transform:translateY(-100%)' : '');
    });
    L.forEach(function (p) { if (p.set) seat(p); });
  }
  function canvas() { dpr = Math.min(sharp, window.devicePixelRatio || 1, Math.sqrt(4e6 / (W * H))); cv.width = W * dpr; cv.height = H * dpr; } // at most about 4 million pixels

  // ---- flags and plates, each made once and handed to the graphics card at every visit
  function flag(p, then) {
    var im = new Image(), v = p.flag.match(/viewBox="[\d.]+ [\d.]+ ([\d.]+) ([\d.]+)"/), n = visit;
    im.onload = function () { if (n !== visit || !on) return; var c = document.createElement('canvas'); p.ar = im.width / im.height; c.width = 1400; c.height = Math.round(1400 / p.ar); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); if (G) p.ft = G.tex(c); else p.fc = c; then(); };
    im.onerror = function () { if (n === visit && on) then(); };
    im.src = 'data:image/svg+xml,' + encodeURIComponent(p.flag.replace('<svg ', '<svg width="1400" height="' + Math.round(1400 * v[2] / v[1]) + '" '));
  }
  function ready(p) { if (!p.c) P.make(p); if (G && !p.t) p.t = [G.tex(p.c), G.tex(p.d)]; return p; }
  // where the flag lies: x, y -> its own 0..1. Plain stripes stretch to the page; the others keep their shape.
  function lay(p) {
    var ar = p.ar || 1.5, w, h, x = .5, own = typeof p.fit === 'number'; if (p.fit === 's') return [1 / W, 1 / H, 0, 0];
    if (W / H > ar) { w = W; h = W / ar; } else {
      h = H; w = H * ar;
      if (own && W / H < 1) { w = Math.min(w, W * p.fit); h = w / ar; } else { x = W / H > 1 ? .5 : {l: .24, n: .34}[p.fit] || .5; x = clamp(x, W / 2 / w, 1 - W / 2 / w); }
    }
    return [1 / w, 1 / h, x - W / 2 / w, .5 - (own && h < H ? place.y : H / 2) / h];
  }

  // ---- the photos
  function photo(path) { return 'https://www.plonkit.net/images/resize/450/80/' + path.split('/').map(encodeURIComponent).join('/'); }
  function seat(p) { [].forEach.call(p.set.children, function (m, i) { var r = S[i]; m.style.cssText = 'left:' + (r[0] - 1) + 'px;top:' + (r[1] - 1) + 'px;width:' + (r[2] + 2) + 'px;height:' + (r[3] + 2) + 'px'; }); }
  function photos(i) {
    var p = L[mod(i)]; if (p.set) return; p.set = document.createElement('div'); p.o = [0, 0, 0]; p.l = [0, 0, 0]; // o: how far each has faded in, l: loaded
    p.ph.forEach(function (f, j) { var m = new Image(); m.alt = ''; m.decoding = 'async'; m.draggable = false; m.onload = function () { p.l[j] = 1; if (still) p.o[j] = 1; wake(); }; m.src = photo(f.p); p.set.appendChild(m); });
    seat(p); pics.appendChild(p.set);
  }
  function wipe(A, B, front) {
    L.forEach(function (p) { if (p.set) p.set.hidden = p !== A && p !== B; });
    var a = W * (front + .045), b = W * (front - .045);
    if (A.set) A.set.style.clipPath = 'polygon(0 0,' + a + 'px 0,' + b + 'px 100%,0 100%)';
    if (B.set) B.set.style.clipPath = 'polygon(' + a + 'px 0,100% 0,100% 100%,' + b + 'px 100%)';
  }

  // ---- the picture
  var NONE = [0, 0, 0];
  function half(p) { return [p.w / 2 * p.zoom, p.h / 2 * p.zoom]; }
  function draw() {
    var i = Math.floor(pos), fr = pos - i, A = ready(L[mod(i)]), B = ready(L[mod(i + 1)]), front = 1.18 - 1.36 * fr;
    var rot = [tilt.y * .20, tilt.x * .26, 0], sc = place.s, c = [place.x, place.y], disc = [0, 0, 1], le = 0;
    if (fly) { // the page closes into the Earth, the plate goes to the title
      var g = fly.end, e = fly.e, pe = fly.p, mid = Math.sin(pe * Math.PI), to = g.to; le = fly.k;
      disc = [W / 2 + (g.cx - W / 2) * e, H / 2 + (g.cy - H / 2) * e + fly.sy * e, fly.r0 + (g.r - fly.r0) * e];
      c = [place.x + (to[0] - place.x) * pe + mid * W * .03, place.y + (to[1] + fly.sy - place.y) * pe + mid * H * .10]; sc = place.s * Math.pow(to[2] / place.s, pe); rot[1] -= mid * .7; rot[0] += mid * .35;
    }
    var fade = function (o) { return (o || NONE).map(function (v) { return v * (fly ? Math.max(0, 1 - le * 7) : 1); }); };
    wipe(A, B, front);
    if (!G) { flat(fr > .5 ? B : A); return; }
    var hA = half(A), hB = half(B);
    G.draw({res: [W, H], c: c, hA: hA, hB: hB, ext: [Math.max(hA[0], hB[0]) + 4, Math.max(hA[1], hB[1]) + 4], ptr: [ptr.x * W, ptr.y * H], rot: rot, uA: lay(A), uB: lay(B), hs: [].concat(S[0].slice(0, 4), S[1].slice(0, 4), S[2].slice(0, 4)), oA: fade(A.o), oB: fade(B.o),
      ph: pos * .9, un: un, iA: P.rgb(A.ink), iB: P.rgb(B.ink), disc: disc, scale: sc, px: dpr, front: front, up: up, ink: ink, leave: le, sweep: sweep, dark: dark() ? .52 : 1}, [A.t[0], A.t[1], B.t[0], B.t[1], A.ft, B.ft]);
  }
  function flat(p) { // no WebGL: a plain plate on the flag
    var g = cv.getContext('2d'), h = half(p), s = place.s; if (!g) return; g.setTransform(dpr, 0, 0, dpr, 0, 0); g.fillStyle = '#23262b'; g.fillRect(0, 0, W, H);
    if (p.fc) { var y = lay(p); g.drawImage(p.fc, -y[2] / y[0], -y[3] / y[1], 1 / y[0], 1 / y[1]); }
    g.fillStyle = 'rgba(18,20,25,.68)'; g.fillRect(0, 0, W, H); S.forEach(function (r, i) { if ((p.o || NONE)[i]) g.clearRect(r[0], r[1], r[2], r[3]); });
    g.drawImage(p.c, place.x - h[0] * s, place.y - h[1] * s, h[0] * 2 * s, h[1] * 2 * s);
  }

  // ---- the words
  var heads = L.map(function (p, i) {
    var b = document.createElement('button'); b.type = 'button'; b.setAttribute('role', 'tab'); b.setAttribute('aria-controls', 'op-tell'); b.setAttribute('aria-label', p.n); b.textContent = p.dom;
    b.onclick = function () { var d = mod(i - mod(Math.round(pos))); to(Math.round(pos) + (d > N / 2 ? d - N : d)); }; dial.appendChild(b); return b;
  });
  var links = [0, 1, 2].map(function () { var a = document.createElement('a'); a.className = 'op-clue'; a.draggable = false; a.target = '_blank'; a.rel = 'noopener'; a.appendChild(document.createElement('span')); clues.appendChild(a); return a; });
  function label(now) {
    var i = mod(Math.round(pos)); if (i === shown) return; shown = i; var p = L[i];
    heads.forEach(function (b, k) { b.setAttribute('aria-selected', String(k === i)); b.tabIndex = k === i ? 0 : -1; });
    function put() {
      var s = tell.querySelector('.s'), f = tell.querySelector('.b'); tell.querySelector('h2').textContent = p.n; s.textContent = p.script.replace(/ ·/g, '\u00a0·'); s.lang = p.lg; tell.querySelector('.a').textContent = p.plate; f.textContent = '';
      ['Drives on the ' + (p.side === 'L' ? 'left' : 'right'), p.dom, p.call, p.lang].forEach(function (t, j) { var e = document.createElement('span'); e.textContent = t; if (j) f.append(' '); f.append(e); });
      links.forEach(function (a, j) { var c = p.ph[j]; a.href = 'https://www.plonkit.net/' + c.s + '#' + c.id; a.firstChild.textContent = c.t; });
      tell.classList.remove('swap'); clues.classList.remove('swap');
    }
    clearTimeout(label.t); if (now || still) put(); else { tell.classList.add('swap'); clues.classList.add('swap'); label.t = setTimeout(put, 120); }
  }

  // ---- motion: one loop, which stops as soon as nothing moves
  function wake() { if (on && !run) run = requestAnimationFrame(function (t) { last = t; frame(t); }); }
  function spring(x, v, aim, w, dt) { var a = x - aim, b = v + w * a, e = Math.exp(-w * dt); return [aim + (a + b * dt) * e, (v - w * b * dt) * e]; }
  function frame(t) {
    run = 0; if (!on) return; var gap = t - last, dt = Math.min(.05, gap / 1000) || .016, busy = false, r; last = t;
    if (pressed) { // the five letters, one stroke each, then the ink
      var x = (t - pressed) / 1000, n; up = clamp((x - .18) / .115, 0, 5); ink = clamp((x - .86) / .5, 0, 1); ink = ink * ink * (3 - 2 * ink); sweep = x * .35; n = Math.floor(up);
      if (n > hit) { hit = n; tilt.vy += 1.6; tilt.vx += (n - 3) * .9; } // each letter knocks the plate a little
      if (x > 1.4) { pressed = 0; up = 5; ink = 1; } busy = true;
    }
    if (!drag && !fly) { r = spring(pos, vel, goal, 6.2, dt); if (Math.abs(r[0] - goal) < .0006 && Math.abs(r[1]) < .004) { pos = goal; vel = 0; } else { pos = r[0]; vel = r[1]; busy = true; } }
    var k = 1 - Math.exp(-dt * 7); ptr.x += (ptr.tx - ptr.x) * k; ptr.y += (ptr.ty - ptr.y) * k; if (Math.abs(ptr.tx - ptr.x) + Math.abs(ptr.ty - ptr.y) > .0008) busy = true;
    [['x', (ptr.x - .5) * 1.5], ['y', -(ptr.y - .42) * 1.3]].forEach(function (a) { var v = 'v' + a[0]; if (Math.abs(tilt[a[0]] - a[1]) + Math.abs(tilt[v]) > .002) busy = true; r = spring(tilt[a[0]], tilt[v], a[1], 11, dt); tilt[a[0]] = r[0]; tilt[v] = r[1]; });
    if (fly) { var y = clamp((t - fly.t0) / 1350, 0, 1); fly.k = Math.max(.001, y); fly.e = inOut(y / .66); fly.p = inOut((y - .06) / .8); busy = true; if (y >= 1) { draw(); enter(); return; } }
    if (asked && !fly) { var fl = Math.floor(pos); if (drag || !busy) { photos(fl); photos(fl + 1); } else photos(Math.round(goal)); }
    [L[mod(Math.floor(pos))], L[mod(Math.floor(pos) + 1)]].forEach(function (p) { if (p.o) p.l.forEach(function (v, j) { if (p.o[j] < v) { p.o[j] = Math.min(1, p.o[j] + dt * 5); busy = true; } }); });
    if (G && !fly && !pressed && gap < 400 && sharp > 1 && (slow = gap > 34 ? slow + 1 : Math.max(0, slow - 1)) > 14) { slow = 0; sharp = sharp > 1.4 ? 1.4 : 1; canvas(); } // a slow graphics card gets fewer pixels
    label(); var c = mod(pos), cell = dial.clientWidth / N; bar.style.width = cell + 'px'; bar.style.transform = 'translateX(' + (c > N - 1 ? (c - (N - 1) < .5 ? N - 1 : 0) : c) * cell + 'px)';
    draw(); if (busy || drag) run = requestAnimationFrame(frame);
  }

  // ---- by hand: drag, arrow keys, the row of domains
  function stop() { tour.forEach(clearTimeout); tour = []; tell.setAttribute('aria-live', 'polite'); } // from here on the visitor leads, and screen readers hear each change
  function to(i, self) { if (!self) stop(); goal = i; if (still) { pos = goal; vel = 0; } wake(); }
  top.addEventListener('pointerdown', function (e) { if (e.button || want || e.target.closest('nav,.op-go,.op-dial')) return; stop(); moved = 0; drag = {id: e.pointerId, x: e.clientX, l: e.clientX, p: pos, v: 0, t: performance.now()}; wake(); });
  top.addEventListener('dragstart', function (e) { e.preventDefault(); });
  window.addEventListener('pointermove', function (e) {
    if (!on || fly) return; if (drag && e.pointerId !== drag.id) return;
    if (e.pointerType === 'mouse' || drag) { ptr.tx = e.clientX / W; ptr.ty = Math.min(1, (e.clientY + box.scrollTop) / H); if (still) { ptr.x = ptr.tx; ptr.y = ptr.ty; } }
    if (drag) { var n = performance.now(); moved = Math.max(moved, Math.abs(e.clientX - drag.x)); if (n > drag.t) { drag.v = .7 * drag.v - .3 * (e.clientX - drag.l) / W * 1.15 / ((n - drag.t) / 1000); drag.t = n; drag.l = e.clientX; } pos = drag.p - (e.clientX - drag.x) / W * 1.15; }
    wake();
  });
  function drop(e) {
    if (!drag || (e && e.pointerId !== drag.id)) return; var by = pos - drag.p, v = performance.now() - drag.t > 90 ? 0 : drag.v, g = Math.round(pos + clamp(v * .28, -.6, .6)); if (g === Math.round(drag.p) && Math.abs(by) > .1) g += by > 0 ? 1 : -1;
    vel = clamp(v, -4, 4); drag = null; to(g);
  }
  window.addEventListener('pointerup', drop); window.addEventListener('pointercancel', drop);
  box.addEventListener('scroll', function () { if (box.scrollTop > 40) stop(); }, {passive: true});
  window.addEventListener('keydown', function (e) {
    var d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (!d || !on || want || box.scrollTop > H * .6 || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault(); to(Math.round(goal) + d); if (dial.contains(document.activeElement)) heads[mod(goal)].focus();
  });
  window.addEventListener('resize', function () { if (!on || (window.innerWidth === size.w && Math.abs(window.innerHeight - size.h) < (touch ? 120 : 1))) return; if (fly) { enter(); return; } size.w = window.innerWidth; size.h = window.innerHeight; size(); wake(); });
  darkQ.addEventListener('change', wake);
  box.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a'); if (!a) return;
    if (a.classList.contains('op-clue')) { if (moved > 6) e.preventDefault(); return; } // the end of a drag is not a click
    if ((a.getAttribute('href') || '')[0] !== '#' || e.ctrlKey || e.metaKey || e.shiftKey || e.button) return;
    keys = e.detail === 0 && e.isTrusted; stop();
    if (a.hash === '#globe') { e.preventDefault(); if (want) return; want = {}; wait('Getting the globe ready'); after(function () { if (!fly) enter(); }, 12000); go(); } // whatever happens, nobody is kept here
    else wait('Opening ' + a.hash.slice(1).replace('look', 'Look').replace('study', 'Study').replace('practice', 'Practice')); // the link itself changes the address; the app follows as soon as it runs
  });
  function wait(t) { after(function () { if (on && !fly) say.textContent = t; }, 350); }

  // ---- into the globe
  function go() { // the globe was asked for: wait until its picture is complete, then fly
    if (!want || !on || fly || !map || !document.querySelector('#gmap')) return; map = window.__map || map;
    want.by = want.by || performance.now() + 1600; if ((map.isMoving() || !map.areTilesLoaded()) && performance.now() < want.by) { after(go, 60); return; }
    if (plain || !G || box.scrollTop > H * .5) { enter(); return; }
    say.textContent = ''; pos = goal = Math.round(goal); vel = 0; drag = null; up = 5; ink = 1; pressed = 0; top.style.width = W + 'px'; box.classList.add('go');
    fly = {end: end(), sy: box.scrollTop, k: .001, e: 0, p: 0, r0: Math.hypot(W, H) / 2 + 4 + box.scrollTop, t0: performance.now() + 20}; wake();
  }
  function end() { // where the Earth stands on the map (its outline is smaller than the sphere: the camera is close), and where the title is
    var r = map.getCanvas().getBoundingClientRect(), R = 512 * Math.pow(2, map.getZoom()) / (2 * Math.PI * Math.cos(map.getCenter().lat * Math.PI / 180)), D = map.transform && map.transform.cameraToCenterDistance || r.height * 1.5;
    var t = document.querySelector('.home .hn'), b = t && t.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    return {cx: cx, cy: cy, r: D * R / Math.sqrt((R + D) * (R + D) - R * R), to: b && b.width && b.top >= 0 && b.top < 80 && W >= 700 ? [b.left + b.width / 2, b.top + b.height / 2, b.width / 1040] : [cx, cy, .05]};
  }
  function enter() { if (!on) return; if (typeof window.leaveLanding === 'function') window.leaveLanding(true); else close(); } // the app leaves the landing state, which calls close()

  // ---- open and close
  function open() {
    if (on) return; on = true; visit++; var n = visit;
    still = mq('(prefers-reduced-motion: reduce)'); plain = still || stored('geo.tier.v1') === 'off'; // a map without the satellite picture has no Earth to close into
    box.className = ''; top.style.width = ''; say.textContent = ''; root.setAttribute('data-opening', ''); lock(true); box.scrollTop = 0;
    var c = cv.cloneNode(); cv.replaceWith(c); cv = c; size.w = window.innerWidth; size.h = window.innerHeight; size();
    fly = want = drag = null; slow = 0; vel = 0; pos = goal = mod(Math.round(goal)); keys = false; tell.removeAttribute('aria-live');
    G = P.renderer(cv); if (!G) { c = cv.cloneNode(); cv.replaceWith(c); cv = c; canvas(); } else cv.addEventListener('webglcontextlost', function (e) { e.preventDefault(); if (on && n === visit) { G = null; c = cv.cloneNode(); cv.replaceWith(c); cv = c; canvas(); L.forEach(function (p) { flag(p, wake); }); } });
    L.forEach(function (p) { p.t = p.ft = null; }); label(true); ready(L[mod(pos)]);
    var press = first && !still; if (!press) { up = 5; ink = 1; }
    flag(L[mod(pos)], function () {
      if (press) requestAnimationFrame(function (t) { pressed = last = t; frame(t); }); else wake();
      after(function () { asked = true; wake(); }, press ? 900 : 60);
      L.forEach(function (p, i) { if (i !== mod(pos)) after(function () { flag(p, wake); }, press ? 1450 + i * 40 : i * 40); if (!still) after(function () { ready(p); }, (press ? 1500 : 200) + i * 60); }); // the next ones are made while nobody waits
    });
    if (press) tour = [setTimeout(function () { to(1, true); }, 2400), setTimeout(function () { to(2, true); }, 4400)];
    if (!first) q('nav a').focus({preventScroll: true}); // back from the site: the keyboard starts at the first link
  }
  function close() { // the page underneath takes over
    if (!on) return; on = false; var n = visit, flew = fly, g = G; timers.concat(tour).forEach(clearTimeout); timers = []; tour = []; cancelAnimationFrame(run); run = 0; pressed = 0;
    var inside = keys || (box.contains(document.activeElement) && document.activeElement !== box);
    lock(false); root.removeAttribute('data-opening'); if (!flew && !still) box.classList.add('out');
    if (first) { first = false; document.dispatchEvent(new CustomEvent('geo-opening-done')); }
    if (inside) { var t = document.querySelector(root.getAttribute('data-ui') === 'mobile' ? '.mnav [aria-current="page"]' : '.tabs [aria-selected="true"]'); if (t) t.focus({preventScroll: true}); }
    setTimeout(function () { if (g) g.free(); if (n === visit) box.className = ''; }, flew || still ? 0 : 460); G = null; fly = want = null;
  }

  // the Practice picture is stored without its photo, which is shown from plonkit.net like every other
  var pr = q('.op-prac .live'); pr.setAttribute('src', photo(pr.getAttribute('data-p')));
  window.LANDING = {open: open, close: close, get state() { return on ? {drawn: up === 5 && !pressed, going: !!fly, want: want, at: L[mod(Math.round(goal))].k, webgl: !!G} : null; }};
  if (/^#?(home)?$/.test(location.hash)) open(); // as readURL() in app.js decides, but before the first paint
})();
