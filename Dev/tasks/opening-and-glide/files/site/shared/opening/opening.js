/* Geodd: the opening screen, shown while the globe gets ready. Four travellers puzzle over a map (a short film that repeats while
   the site loads); when the globe is ready they find the place, let the map go, and it curls into the map's own first view (draw.js).
   - Only when the page opens on the plain globe: a link to a country, a search or another tab goes straight there.
   - A click, a tap or a key says "I'm in a hurry": the map takes off at once, as soon as the globe is ready.
   - Not with Reduce motion, Data Saver, the imagery switched off, or a browser that cannot draw from a worker.
   map.js sends 'geo-first-picture' when the map has drawn its first complete view; 'geo-opening-done' is sent back at the end.
   Loaded as a plain script at the top of <body>, so it decides before the first paint and its files download first.
   The films, the pictures and the numbers in SHOT come from scripts/opening/ (Blender). */
(function () {
  'use strict';
  var root = document.documentElement, box = document.getElementById('opening'), T0 = performance.now();
  var mq = function (q) { return window.matchMedia(q).matches; }, get = function (s, k) { try { return window[s].getItem(k); } catch (e) { return null; } };
  var net = navigator.connection || {}, cv = document.getElementById('opening-cv');
  var show = /^#?(home|globe)?$/.test(location.hash) && !mq('(prefers-reduced-motion: reduce)') && !mq('(prefers-reduced-data: reduce)') && !net.saveData &&
    get('localStorage', 'geo.tier.v1') !== 'off' && !(navigator.deviceMemory < 4) && !!window.Worker && !!window.OffscreenCanvas && !!cv.transferControlToOffscreen && window.innerWidth > 0;
  if (!show) { box.remove(); return; }

  // the films' camera and the paper map in front of it, at the moment the map is let go (pose.json); take: that moment, seconds
  var SHOT = /*SHOT*/{"wide":{"size":[1280,720],"lens":1.38889,"shift":[-0.165,0.0],"map":[1.36,0.68],"take":1.64,"loop":2.4,"view":[[0.99946,-0.02106,0.0251,-0.09012],[0.00581,0.86785,0.49679,0.04465],[-0.03225,-0.49638,0.86751,-5.88557]]},"tall":{"size":[640,1280],"lens":2.05556,"shift":[0.0,0.0],"map":[1.36,0.68],"take":1.64,"loop":2.4,"view":[[1.0,0.0,0.0,0.0],[0.0,0.842,0.53947,-0.48469],[0.0,-0.53947,0.842,-9.13715]]}}/*SHOT*/, GAIN = /*GAIN*/[1.096, 1.08, 0.953]/*GAIN*/, PIN = [0.2 * Math.PI, 0.23 * Math.PI]; // GAIN: the light on the paper there; PIN: longitude and latitude of the pin (radians)
  var W = window.innerWidth, H = window.innerHeight, phone = root.getAttribute('data-ui') === 'mobile', kind = W > H * 0.68 ? 'wide' : 'tall', fit = kind === 'wide' && W < H * 1.77, shot = SHOT[kind];
  var again = get('sessionStorage', 'geo.opening.v1') === '1'; // a reload in the same visit: they find the place at once
  try { sessionStorage.setItem('geo.opening.v1', '1'); } catch (e) { /* storage off: the full opening each time */ }
  var files = document.getElementById('opening-files').content, file = function (n) { return files.querySelector('[data-f="' + n + '"]').getAttribute('src'); };
  var bytes = function (n) { return fetch(file(n), {priority: 'high'}).then(function (r) { if (!r.ok) throw new Error(n + ' ' + r.status); return r.arrayBuffer(); }); };
  root.setAttribute('data-opening', ''); box.classList.add(kind); if (fit) box.classList.add('fit'); if (again) box.classList.add('again');

  var title = box.querySelector('.op-t'), stage = box.querySelector('.op-s'), w = null, map = null, drawn = false, over = false, going = false, acting = false, hurry = false, late = 0;
  var app = function (off) { var a = document.querySelector('.app'); if (a) a.inert = off; };
  // the films: "loop" repeats, "act" waits behind it with its first picture ready
  var ext = document.createElement('video').canPlayType('video/mp4; codecs="avc1.640020"') ? '.mp4' : '.webm';
  var film = function (part) {
    var v = document.createElement('video'); v.muted = true; v.playsInline = true; v.setAttribute('muted', ''); v.setAttribute('playsinline', ''); v.preload = 'auto'; v.disablePictureInPicture = true; v.tabIndex = -1;
    if (part === 'loop') { v.poster = file(kind); v.loop = true; } v.src = file(kind + '-' + part + ext); stage.appendChild(v); return v;
  };
  var play = function (v) { var p = v.play(); if (p) p.catch(function () { /* blocked (low power mode): the still picture stays, and the map takes off from it */ }); };
  var loop = film('loop'), act = film('act');
  if (!again) play(loop);

  function done() { // the map takes over: the last frame looks just like it, so a short fade is enough
    if (over) return; over = true; clearTimeout(cap); clearTimeout(late);
    app(false); root.removeAttribute('data-opening'); box.classList.add('out');
    document.dispatchEvent(new CustomEvent('geo-opening-done'));
    setTimeout(function () { if (w) w.terminate(); loop.src = act.src = ''; box.remove(); }, 460);
    ['pointerdown', 'keydown'].forEach(function (t) { window.removeEventListener(t, quick, true); }); window.removeEventListener('resize', turned);
  }
  function from() { // the films' camera on this screen: the picture covers the stage (object-fit: cover, or contain when it is squarer than the film), and the stage may have moved in
    var r = act.getBoundingClientRect(), s = Math[fit ? 'min' : 'max'](r.width / shot.size[0], r.height / shot.size[1]), fw = shot.size[0] * s, fh = shot.size[1] * s, at = getComputedStyle(act).objectPosition.split(' ').map(parseFloat), unit = kind === 'wide' ? fw : fh;
    return {view: shot.view, map: shot.map[0], F: shot.lens * unit, cx: r.left + (r.width - fw) * at[0] / 100 + fw / 2 - shot.shift[0] * unit, cy: r.top + (r.height - fh) * at[1] / 100 + fh / 2 + shot.shift[1] * unit};
  }
  function end() { // the map's own camera
    var r = map.getCanvas().getBoundingClientRect(), c = map.getCenter();
    return {R: 512 * Math.pow(2, map.getZoom()) / (2 * Math.PI * Math.cos(c.lat * Math.PI / 180)), cx: r.left + r.width / 2, cy: r.top + r.height / 2, D: r.height * 1.5, lon: c.lng, lat: c.lat};
  }
  function fly() { // out of their hands
    if (going || over) return; going = true; clearTimeout(late);
    if (act.readyState > 1 && act.currentTime < shot.take - 0.1) { act.currentTime = shot.take + 0.04; play(act); box.classList.add('act'); } // in a hurry: skip the film to where the map is gone
    var ms = hurry ? 1100 : 2000; w.postMessage({t: 'go', from: from(), end: end(), ms: ms});
  }
  function flying() { // the paper map is drawn here now
    var ms = hurry ? 1100 : 2000, to = document.querySelector('.home .hn'), a = title.getBoundingClientRect(), b = to && to.getBoundingClientRect(); // the name travels to its place in the top bar
    box.style.setProperty('--op-ms', ms + 'ms');
    if (b && b.width && !phone) title.style.transform = 'translate(' + (b.left - a.left) + 'px,' + (b.top - a.top) + 'px) scale(' + b.width / a.width + ',' + b.height / a.height + ')';
    else title.classList.add('gone');
    box.classList.add('go');
  }
  function start() { // "there!"
    if (acting || going || over) return; acting = true; play(act); late = setTimeout(fly, 4000);
    var t = shot.take - 0.045, seen = function (time) { if (going || over) return; if (time > 0 && !box.classList.contains('act')) box.classList.add('act'); if (time >= t) fly(); else next(); };
    var next = function () { act.requestVideoFrameCallback ? act.requestVideoFrameCallback(function (n, f) { seen(f.mediaTime); }) : requestAnimationFrame(function () { seen(act.currentTime); }); };
    next();
  }
  function go() { // the globe is ready and so is the paper map: finish the round, then the find
    if (over || going || acting || !map || !drawn) return;
    if (hurry) { fly(); return; }
    if (again || loop.paused || loop.readyState < 2) { if (act.readyState < 2) { act.addEventListener('loadeddata', start, {once: true}); late = setTimeout(fly, 1500); } else start(); return; }
    loop.loop = false; loop.addEventListener('ended', start, {once: true}); late = setTimeout(start, shot.loop * 1000 + 400);
  }
  function quick(e) { if (e.type === 'keydown' && (e.ctrlKey || e.metaKey || e.altKey)) return; e.preventDefault(); e.stopPropagation(); hurry = true; if (going) w.postMessage({t: 'go', ms: 1100}); else if (acting) fly(); else if (map && drawn) fly(); }
  function turned() { if (Math.abs(window.innerWidth - W) > 40 || Math.abs(window.innerHeight - H) > 120) done(); } // the window changed shape: no matching view to land on
  ['pointerdown', 'keydown'].forEach(function (t) { window.addEventListener(t, quick, true); }); window.addEventListener('resize', turned);
  var cap = setTimeout(done, 15000); // whatever happens, the site is never kept behind this screen
  document.addEventListener('DOMContentLoaded', function () { if (!over) { app(true); if (!window.__map) done(); } });
  document.addEventListener('geo-first-picture', function (e) { map = e.detail; go(); }, {once: true});

  try {
    w = new Worker(file('draw'));
    w.onerror = done;
    w.onmessage = function (e) {
      if (e.data === 'ready') { drawn = true; go(); }
      else if (e.data === 'up') flying();
      else if (e.data === 'landed' || e.data === 'fail') done();
    };
    var dpr = Math.min(window.devicePixelRatio || 1, 2); dpr = Math.min(dpr, Math.sqrt(4e6 / (W * H))); // at most about 4 million pixels
    var off = cv.transferControlToOffscreen(), small = phone || W * (window.devicePixelRatio || 1) < 1000;
    bytes('map').then(function (buf) {
      w.postMessage({t: 'init', canvas: off, W: W, H: H, dpr: dpr, map: buf, pin: PIN, gain: GAIN}, [off, buf]);
      return bytes(small ? 'day-s' : 'day');
    }).then(function (buf) { w.postMessage({t: 'day', buf: buf}, [buf]); }).catch(done);
  } catch (e) { done(); }
  window.__opening = {get over() { return over; }, T0: T0};
})();
