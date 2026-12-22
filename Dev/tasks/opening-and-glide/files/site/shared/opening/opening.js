/* Geodd: the opening screen, shown while the globe gets ready. A sunrise over the Earth (draw.js, in a worker of its own)
   that ends as the map's own first view, so there is nothing to see loading. It leaves as soon as the map is ready.
   - Only when the page opens on the plain globe: a link to a country, a search or another tab goes straight there.
   - A click, a tap or a key says "I'm in a hurry": the rest plays faster, as soon as the map is ready.
   - Not with Reduce motion, Data Saver, the imagery switched off, or a browser that cannot draw from a worker.
   map.js sends 'geo-first-picture' when the map has drawn its first complete view; 'geo-opening-done' is sent back at the end.
   Loaded as a plain script at the top of <body>, so it decides before the first paint and its pictures download first. */
(function () {
  'use strict';
  var root = document.documentElement, box = document.getElementById('opening'), T0 = performance.now();
  var mq = function (q) { return window.matchMedia(q).matches; }, get = function (s, k) { try { return s.getItem(k); } catch (e) { return null; } };
  var net = navigator.connection || {}, cv = document.getElementById('opening-cv');
  var show = /^#?(home|globe)?$/.test(location.hash) && !mq('(prefers-reduced-motion: reduce)') && !mq('(prefers-reduced-data: reduce)') && !net.saveData &&
    get(localStorageSafe(), 'geo.tier.v1') !== 'off' && !(navigator.deviceMemory < 4) && !!window.Worker && !!window.OffscreenCanvas && !!cv.transferControlToOffscreen && window.innerWidth > 0;
  function localStorageSafe() { try { return window.localStorage; } catch (e) { return {getItem: function () { return null; }}; } }
  if (!show) { box.remove(); return; }

  // "street", as street signs write it, where they write it
  var WORDS = [['straße', 10.4, 51.2], ['rue', 2.4, 46.7], ['calle', -3.8, 40], ['via', 12.2, 43.2], ['gata', 15.4, 60], ['ulica', 19.4, 52.2], ['utca', 19.3, 47], ['strada', 25, 45.8], ['улица', 44, 56.5], ['οδός', 22.4, 39.2],
    ['cadde', 33.5, 39], ['ქუჩა', 43.6, 42.1], ['خیابان', 54.5, 32.6], ['شارع', 45, 24], ['көшесі', 67.5, 48.2], ['гудамж', 103.5, 46.8], ['मार्ग', 78.5, 23.5], ['ถนน', 101, 15.6], ['jalan', 113.5, -1], ['đường', 107.8, 13.5],
    ['路', 104.5, 34], ['로', 127.8, 36.4], ['通り', 138.4, 36.3], ['barabara', 35.5, -6.5], ['rua', -8.2, 39.6], ['tänav', 25.8, 58.8], ['katu', 26.5, 63]];
  var phone = root.getAttribute('data-ui') === 'mobile', again = get(safeSession(), 'geo.opening.v1') === '1';
  function safeSession() { try { return window.sessionStorage; } catch (e) { return {getItem: function () { return null; }}; } }
  try { sessionStorage.setItem('geo.opening.v1', '1'); } catch (e) { /* storage off: the full opening each time */ }
  var small = phone || window.innerWidth * (window.devicePixelRatio || 1) < 1000;
  var file = function (n) { return document.getElementById('opening-files').content.querySelector('[data-f="' + n + '"]').getAttribute('src'); };
  var bytes = function (n) { return fetch(file(n), {priority: 'high'}).then(function (r) { if (!r.ok) throw new Error(n + ' ' + r.status); return r.arrayBuffer(); }); };
  root.setAttribute('data-opening', '');

  var W = window.innerWidth, H = window.innerHeight, wide = W > H * 1.1, title = box.querySelector('.op-t'), w = null, map = null, on = false, over = false, going = false, hurry = false, shown = 0;
  var MIN = again ? 500 : 2500, PULL = again ? 1300 : 1900; // the shortest wait and the pull-back, ms (a reload in the same visit plays a shorter one)
  var app = function (off) { var a = document.querySelector('.app'); if (a) a.inert = off; };
  var rgb = function () { var m = /(\d+)[, ]+(\d+)[, ]+(\d+)/.exec(getComputedStyle(document.body).backgroundColor) || [0, 252, 252, 251]; return [m[1] / 255, m[2] / 255, m[3] / 255]; };
  function done() { // the map takes over: the last frame looks just like it, so a short fade is enough
    if (over) return; over = true; clearTimeout(cap);
    app(false); root.removeAttribute('data-opening'); box.classList.add('out');
    document.dispatchEvent(new CustomEvent('geo-opening-done'));
    setTimeout(function () { if (w) w.terminate(); box.remove(); }, 460);
    ['pointerdown', 'keydown'].forEach(function (t) { window.removeEventListener(t, quick, true); }); window.removeEventListener('resize', turned);
  }
  function end() { // the map's own camera, in the words draw.js uses
    var r = map.getCanvas().getBoundingClientRect(), c = map.getCenter();
    return {R: 512 * Math.pow(2, map.getZoom()) / (2 * Math.PI * Math.cos(c.lat * Math.PI / 180)), cx: r.left + r.width / 2, cy: r.top + r.height / 2, D: r.height * 1.5, lon: c.lng, lat: c.lat};
  }
  function go() {
    if (over || going || !map || !on) return;
    var left = shown + (hurry ? 0 : MIN) - performance.now(); if (left > 0) { setTimeout(go, left); return; }
    going = true; var ms = hurry ? 900 : PULL;
    w.postMessage({t: 'go', end: end(), ms: ms});
    var to = document.querySelector('.home .hn'), a = title.getBoundingClientRect(), b = to && to.getBoundingClientRect(); // the name travels to its place in the top bar
    box.style.setProperty('--op-ms', ms + 'ms');
    if (b && b.width && !phone) title.style.transform = 'translate(' + (b.left - a.left) + 'px,' + (b.top - a.top) + 'px) scale(' + b.width / a.width + ',' + b.height / a.height + ')';
    else title.classList.add('gone');
    box.classList.add('go');
  }
  function quick(e) { if (e.type === 'keydown' && (e.ctrlKey || e.metaKey || e.altKey)) return; e.preventDefault(); e.stopPropagation(); hurry = true; if (going) w.postMessage({t: 'go', ms: 900}); else go(); }
  function turned() { if (Math.abs(window.innerWidth - W) > 40 || Math.abs(window.innerHeight - H) > 120) done(); } // the window changed shape: no matching view to land on
  ['pointerdown', 'keydown'].forEach(function (t) { window.addEventListener(t, quick, true); }); window.addEventListener('resize', turned);
  var cap = setTimeout(done, 12000); // whatever happens, the site is never kept behind this screen
  document.addEventListener('DOMContentLoaded', function () { if (!over) { app(true); say(0.55); if (!window.__map) done(); } });
  document.addEventListener('geo-first-picture', function (e) { map = e.detail; say(1); go(); }, {once: true});
  var say = function (p) { if (w) w.postMessage({t: 'progress', p: p}); };

  try {
    w = new Worker(file('draw'));
    w.onerror = done;
    w.onmessage = function (e) {
      if (e.data === 'first') { on = true; shown = performance.now(); box.classList.add('on'); say(0.3); go(); }
      else if (e.data === 'landed' || e.data === 'fail') done();
    };
    var top = phone ? 0 : 56, dpr = Math.min(window.devicePixelRatio || 1, 2); dpr = Math.min(dpr, Math.sqrt(4e6 / (W * H))); // at most about 4 million pixels
    var off = cv.transferControlToOffscreen(), page = rgb();
    var est = {D: (H - top) * 1.5, cx: W / 2, cy: top + (H - top) / 2};
    var wait = wide ? {wide: 0.66, x: 0.6, top: 0.5, lon: 14, lat: 6, sun: 24} : {wide: 0.95, x: 0.5, top: 0.46, lon: 14, lat: 6, sun: 16};
    var early = bytes('night-s'); // the small night first (44 KB), so the Earth is there at once; the sharp pictures follow
    var day = early.then(function () { return bytes(small ? 'day-s' : 'day'); });
    if (!small) early.then(function () { return bytes('night'); }).then(function (buf) { if (!over) w.postMessage({t: 'night', buf: buf}, [buf]); }).catch(function () { /* the small one stays */ });
    early.then(function (night) {
      w.postMessage({t: 'init', canvas: off, W: W, H: H, dpr: dpr, end: est, night: night, wait: wait, page: page, words: WORDS, wordPx: phone ? 14 : 19, font: getComputedStyle(document.body).fontFamily}, [off, night]);
      return day;
    }).then(function (buf) { w.postMessage({t: 'day', buf: buf}, [buf]); }).catch(done);
  } catch (e) { done(); }
  window.__opening = {get over() { return over; }, T0: T0};
})();
