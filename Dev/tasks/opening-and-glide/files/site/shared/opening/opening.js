/* Geodd: the landing page. A real Earth to spin, lit by a sun that follows the pointer (draw.js, in a worker of its own),
   and the four tabs as sliding panels: one is open at a time and shows what it has inside, with a link into it. The map gets
   ready behind it, so "Open the Globe" is one move: the Earth on this page flies
   to the map's own first view and the map takes over.
   - Shows when the address has no tab in it (or #home), and again from the "Geodd" title and the browser's Back button.
     A link to a tab, a country or a search goes straight there.
   - Pointing at a panel (a tap on a phone, Enter on a keyboard) slides it open and turns the Earth to that tab's labels; a mouse
     click on it goes in. A click on a label on the Earth opens its country.
   - The links are ordinary links (#globe, #study ...): they work before, and without, the drawing.
   - Reduce motion: the Earth turns only by hand and the way in is a short fade.
   start.js calls LANDING.open() and .close() as the page's state (S.landing) says; map.js sends 'geo-first-picture' when the
   map has drawn its first complete view, and gets 'geo-opening-done' when this page leaves for the first time.
   Loaded as a plain script at the top of <body>, so it decides before the first paint and its pictures download first. */
(function () {
  'use strict';
  var root = document.documentElement, box = document.getElementById('opening'), name = box.querySelector('.op-t'), cap = box.querySelector('.op-c'), word = box.querySelector('.op-r');
  var tabs = [].slice.call(box.querySelectorAll('.op-tab')), links = tabs.map(function (t) { return t.querySelector('a'); }), heads = tabs.map(function (t) { return t.querySelector('button'); }), blank = box.querySelector('canvas').cloneNode();
  var mq = function (q) { return window.matchMedia(q).matches; };
  var stored = function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } };
  var touch = mq('(pointer: coarse)'), CLICK = touch ? 'Tap' : 'Click';
  // [text, longitude, latitude, country code, country]
  var SETS = [
    {px: 19, tint: [1, 1, 1], face: null, say: 'Drag the Earth. The words are how signs there say “street” or “road”. ' + CLICK + ' one to open its country.', tip: function (l) { return '“' + l[0] + '” is on the signs in ' + l[4] + '. ' + CLICK + ' to open it.'; },
      at: [['straße', 10.4, 51.2, 'DE', 'Germany'], ['rue', 2.4, 46.7, 'FR', 'France'], ['calle', -3.8, 40, 'ES', 'Spain'], ['via', 12.2, 43.2, 'IT', 'Italy'], ['gata', 15.4, 60, 'SE', 'Sweden'], ['ulica', 19.4, 52.2, 'PL', 'Poland'],
        ['utca', 19.3, 47, 'HU', 'Hungary'], ['strada', 25, 45.8, 'RO', 'Romania'], ['улица', 44, 56.5, 'RU', 'Russia'], ['οδός', 22.4, 39.2, 'GR', 'Greece'], ['cadde', 33.5, 39, 'TR', 'Türkiye'], ['ქუჩა', 43.6, 42.1, 'GE', 'Georgia'],
        ['شارع', 37, 31, 'JO', 'Jordan'], ['көшесі', 67.5, 48.2, 'KZ', 'Kazakhstan'], ['гудамж', 103.5, 46.8, 'MN', 'Mongolia'], ['मार्ग', 78.5, 23.5, 'IN', 'India'], ['ถนน', 101, 15.6, 'TH', 'Thailand'], ['jalan', 113.5, -1, 'ID', 'Indonesia'],
        ['đường', 107.8, 13.5, 'VN', 'Vietnam'], ['路', 121, 23.7, 'TW', 'Taiwan'], ['로', 127.8, 36.4, 'KR', 'South Korea'], ['通り', 138.4, 36.3, 'JP', 'Japan'], ['barabara', 35.5, -6.5, 'TZ', 'Tanzania'], ['rua', -52, -10, 'BR', 'Brazil'],
        ['tänav', 25.8, 58.8, 'EE', 'Estonia'], ['katu', 26.5, 63, 'FI', 'Finland'], ['calle', -64, -34, 'AR', 'Argentina'], ['calle', -102, 24, 'MX', 'Mexico'], ['street', -98, 40, 'US', 'the United States'], ['straat', 24, -30, 'ZA', 'South Africa'], ['road', 134, -25, 'AU', 'Australia']]},
    {px: 30, tint: [1, .78, .34], face: [22, 46], say: 'Study starts with the scripts and letters that give a country away.', tip: function (l) { return 'You will see “' + l[0] + '” on signs in ' + l[4] + '. ' + CLICK + ' to open it.'; },
      at: [['ß', 10.4, 51, 'DE', 'Germany'], ['ł', 19.4, 52.2, 'PL', 'Poland'], ['ő', 19.3, 47.1, 'HU', 'Hungary'], ['ț', 25, 45.8, 'RO', 'Romania'], ['ğ', 34, 39, 'TR', 'Türkiye'], ['ñ', -3.8, 40, 'ES', 'Spain'], ['ã', -8, 39.6, 'PT', 'Portugal'], ['ř', 15.3, 49.8, 'CZ', 'Czechia'],
        ['ø', 9.5, 61, 'NO', 'Norway'], ['å', 15.4, 60.5, 'SE', 'Sweden'], ['õ', 25.8, 58.8, 'EE', 'Estonia'], ['ė', 23.9, 55.2, 'LT', 'Lithuania'], ['þ', -18.5, 65, 'IS', 'Iceland'], ['ї', 31.5, 49, 'UA', 'Ukraine'], ['ў', 28, 53.5, 'BY', 'Belarus'], ['ә', 67.5, 48.2, 'KZ', 'Kazakhstan'],
        ['Ω', 22.4, 39.2, 'GR', 'Greece'], ['ა', 43.6, 42.1, 'GE', 'Georgia'], ['ก', 101, 15.6, 'TH', 'Thailand'], ['ខ', 105, 12.6, 'KH', 'Cambodia'], ['글', 127.8, 36.4, 'KR', 'South Korea'], ['あ', 138.4, 36.3, 'JP', 'Japan'], ['अ', 78.5, 23.5, 'IN', 'India'], ['ơ', 107.8, 14.5, 'VN', 'Vietnam']]},
    {px: 17, tint: [1, .72, .84], face: [104, 14], say: 'Thailand or Laos? Look-alikes puts pairs like these side by side.', tip: function (l) { return l[4] + ' is easy to mix up with ' + l[5] + '. ' + CLICK + ' to open it.'; },
      at: [['Thailand', 101, 15.6, 'TH', 'Thailand', 'Laos'], ['Laos', 103, 19.6, 'LA', 'Laos', 'Thailand'], ['Cambodia', 105, 12.4, 'KH', 'Cambodia', 'Vietnam'], ['Vietnam', 108.5, 10, 'VN', 'Vietnam', 'Cambodia'], ['Malaysia', 102.5, 4.6, 'MY', 'Malaysia', 'Indonesia'], ['Indonesia', 113.5, -2, 'ID', 'Indonesia', 'Malaysia'],
        ['Japan', 138.4, 36.6, 'JP', 'Japan', 'South Korea'], ['South Korea', 127.8, 36.4, 'KR', 'South Korea', 'Japan'], ['India', 78.5, 22, 'IN', 'India', 'Bangladesh'], ['Bangladesh', 90.2, 24.5, 'BD', 'Bangladesh', 'India'], ['Mongolia', 103.5, 46.8, 'MN', 'Mongolia', 'Russia'], ['Russia', 95, 60, 'RU', 'Russia', 'Mongolia'],
        ['Australia', 134, -25, 'AU', 'Australia', 'New Zealand'], ['New Zealand', 172, -42, 'NZ', 'New Zealand', 'Australia'], ['Norway', 9, 61, 'NO', 'Norway', 'Sweden'], ['Sweden', 16, 63, 'SE', 'Sweden', 'Norway'], ['Estonia', 25.8, 58.8, 'EE', 'Estonia', 'Latvia'], ['Latvia', 25, 56.8, 'LV', 'Latvia', 'Estonia'],
        ['Kenya', 38, 0.5, 'KE', 'Kenya', 'Uganda'], ['Uganda', 32.4, 1.4, 'UG', 'Uganda', 'Kenya'], ['Argentina', -65, -35, 'AR', 'Argentina', 'Uruguay'], ['Uruguay', -56, -32.8, 'UY', 'Uruguay', 'Argentina'], ['United States', -98, 40, 'US', 'The United States', 'Canada'], ['Canada', -105, 56, 'CA', 'Canada', 'the United States']]},
    {px: 38, tint: [1, .62, .54], face: [-62, -14], say: 'Practice shows you one real photo. Which of four countries is it?', tip: function (l) { return 'Could it be ' + l[4] + '? ' + CLICK + ' to open it.'; },
      at: [['?', -52, -10, 'BR', 'Brazil'], ['?', -65, -35, 'AR', 'Argentina'], ['?', -72, 4, 'CO', 'Colombia'], ['?', -75, -10, 'PE', 'Peru'], ['?', -102, 24, 'MX', 'Mexico'], ['?', -98, 40, 'US', 'the United States'], ['?', 8, 9.5, 'NG', 'Nigeria'], ['?', 24, -30, 'ZA', 'South Africa'], ['?', 10.4, 51, 'DE', 'Germany'],
        ['?', 78.5, 22, 'IN', 'India'], ['?', 101, 15.6, 'TH', 'Thailand'], ['?', 138.4, 36.3, 'JP', 'Japan'], ['?', 134, -25, 'AU', 'Australia'], ['?', 67.5, 48.2, 'KZ', 'Kazakhstan']]}];

  var map = null, first = true, L = null; // L: the open landing page's own state, a fresh one each time it opens
  document.addEventListener('geo-first-picture', function (e) { map = e.detail; if (L) L.go(); });

  function file(n) { return document.getElementById('opening-files').content.querySelector('[data-f="' + n + '"]').getAttribute('src'); }
  function bytes(n) { return fetch(file(n), {priority: 'high'}).then(function (r) { if (!r.ok) throw new Error(n + ' ' + r.status); return r.arrayBuffer(); }); }
  var held = [], watch = new MutationObserver(hold); // everything behind the page is out of reach while it is open, also what is added later (the phone's tab bar)
  function hold() { [].forEach.call(document.body.children, function (e) { if (e !== box && !e.inert && !/^(SCRIPT|TEMPLATE|STYLE)$/.test(e.tagName)) { e.inert = true; held.push(e); } }); }
  function lock(on) { if (on) { hold(); watch.observe(document.body, {childList: true}); } else { watch.disconnect(); held.forEach(function (e) { e.inert = false; }); held = []; } }
  function rgb() { var m = /(\d+)[, ]+(\d+)[, ]+(\d+)/.exec(getComputedStyle(document.body).backgroundColor) || [0, 252, 252, 251]; return [m[1] / 255, m[2] / 255, m[3] / 255]; }

  function open() {
    if (L) return;
    var phone = root.getAttribute('data-ui') === 'mobile', still = mq('(prefers-reduced-motion: reduce)'), net = navigator.connection || {};
    var plain = still || stored('geo.tier.v1') === 'off'; // a fade instead of the flight: Reduce motion, or a map without the satellite picture to match
    var W, H, cv = box.querySelector('canvas'), w = null, drawn = false, going = false, over = false, want = null, set = 0, keys = false, timers = [], rest = 0;
    var after = function (f, ms) { timers.push(setTimeout(f, ms)); }, tell = function (m) { if (w) w.postMessage(m); };
    var fresh = blank.cloneNode(); cv.replaceWith(fresh); cv = fresh;
    box.className = ''; name.style.transform = ''; name.classList.remove('gone'); word.textContent = ''; root.setAttribute('data-opening', ''); lock(true); slide(0); show(0);

    function show(i, l) { set = i; cap.textContent = l ? SETS[i].tip(l) : SETS[i].say; }
    function slide(i) { // panel i opens, the one that was open closes, the ones between them move along (the motion is in opening.css)
      tabs.forEach(function (t, k) { t.classList.toggle('on', k === i); t.classList.toggle('low', k > i); heads[k].setAttribute('aria-expanded', String(k === i)); t.querySelector('.op-in').inert = k !== i; });
    }
    function pick(i) { if (going || want || i === set) return; slide(i); show(i); tell({t: 'set', i: i}); }
    function leave() { // the page underneath takes over
      if (over) return; over = true; L = null; timers.forEach(clearTimeout);
      lock(false); root.removeAttribute('data-opening'); box.classList.add('out');
      if (first) { first = false; document.dispatchEvent(new CustomEvent('geo-opening-done')); }
      if (keys || box.contains(document.activeElement)) { var t = document.querySelector(phone ? '.mnav [aria-current="page"]' : '.tabs [aria-selected="true"]'); if (t) t.focus({preventScroll: true}); }
      window.removeEventListener('resize', turned); tabs.forEach(function (t) { t.classList.remove('busy'); });
      setTimeout(function () { if (w) w.terminate(); if (!L) box.className = ''; }, 460);
    }
    function enter() { // the way in: the app leaves the landing state, which calls close()
      if (over) return;
      if (typeof window.leaveLanding === 'function') window.leaveLanding(true); else leave();
      if (want && want.code && window.APP) { var c = window.APP.BYC.get(want.code); if (c) window.APP.select(c.n); }
    }
    function end() { // the map's own camera, in the words draw.js uses
      var r = map.getCanvas().getBoundingClientRect(), c = map.getCenter();
      return {R: 512 * Math.pow(2, map.getZoom()) / (2 * Math.PI * Math.cos(c.lat * Math.PI / 180)), cx: r.left + r.width / 2, cy: r.top + r.height / 2, D: r.height * 1.5, lon: c.lng, lat: c.lat};
    }
    function fly() {
      if (over || going) return; going = true;
      if (plain || !drawn || !map) { enter(); return; }
      var ms = want.code ? 1300 : 1700, to = document.querySelector('.home .hn'), a = name.getBoundingClientRect(), b = to && to.getBoundingClientRect();
      tell({t: 'go', end: end(), ms: ms}); box.style.setProperty('--op-ms', ms + 'ms');
      if (b && b.width && !phone) name.style.transform = 'translate(' + (b.left - a.left) + 'px,' + (b.top - a.top) + 'px) scale(' + b.width / a.width + ',' + b.height / a.height + ')'; // the name travels to its place in the top bar
      else name.classList.add('gone');
      box.classList.add('go'); after(enter, ms + 2500);
    }
    function go() { // the globe was asked for: wait until its picture is complete, then fly
      if (!want || going || over || !map || !document.querySelector('#gmap')) return;
      map = window.__map || map;
      if (want.ll && !want.set) { // a country: the map turns to that side of the Earth first, unseen, so it stays in view all the way
        want.set = true; var c = map.getCenter(), lat = Math.max(-45, Math.min(55, want.ll[1])), k = Math.PI / 180;
        map.jumpTo({center: [want.ll[0], lat], zoom: map.getZoom() + Math.log2(Math.cos(lat * k) / Math.cos(c.lat * k))}); want.by = performance.now() + 1600;
      }
      if ((map.isMoving() || !map.areTilesLoaded()) && performance.now() < (want.by = want.by || performance.now() + 1600)) { after(go, 60); return; }
      fly();
    }
    function ask(w2) {
      if (want) return; want = w2; tabs[set].classList.add('busy'); after(function () { if (!going && !over) word.textContent = want.name ? 'Opening ' + want.name : 'Getting the globe ready'; }, 350);
      after(function () { if (!going) enter(); }, 12000); // whatever happens, nobody is kept here
      go();
    }
    function turned() { // the window changed shape: draw the page again for the new one
      if (Math.abs(window.innerWidth - W) < 3 && Math.abs(window.innerHeight - H) < (touch ? 120 : 3)) return;
      if (going || want) { enter(); return; }
      clearTimeout(turned.t); turned.t = setTimeout(function () { if (!over) { if (w) w.terminate(); w = null; drawn = false; var n = blank.cloneNode(); cv.replaceWith(n); cv = n; draw(); } }, 160);
    }
    window.addEventListener('resize', turned);

    box.onclick = function (e) {
      var h = e.target.closest && heads.indexOf(e.target.closest('.op-tab button'));
      if (h >= 0) { if (h !== set) pick(h); else if (e.detail && e.pointerType === 'mouse') links[h].click(); return; } // a mouse has opened it on the way in: its click means "go"
      var a = e.target.closest && e.target.closest('.op-tab a'); if (!a || e.ctrlKey || e.metaKey || e.shiftKey || e.button) return;
      keys = e.detail === 0 && e.isTrusted;
      if (a === links[0]) { e.preventDefault(); ask({}); return; }
      want = {tab: true}; tabs[set].classList.add('busy'); after(function () { word.textContent = 'Opening ' + heads[set].textContent; }, 350); // the link itself changes the address; the app follows as soon as it runs
    };
    heads.forEach(function (b, i) { // opens when the pointer comes to rest on it, so one on its way past opens nothing and moves nothing out from under itself
      var at = null;
      b.onpointermove = function (e) {
        if (e.pointerType !== 'mouse' || i === set || (at && Math.hypot(e.clientX - at[0], e.clientY - at[1]) < 7)) return;
        at = [e.clientX, e.clientY]; clearTimeout(rest); rest = setTimeout(function () { at = null; if (!over) pick(i); }, 75);
      };
      b.onpointerleave = function () { at = null; clearTimeout(rest); };
    });

    function draw() {
      W = window.innerWidth; H = window.innerHeight;
      var tall = H > W * .9; box.classList.toggle('tall', tall); // first: the words and the links need it even when nothing can be drawn
      if (!W || !window.Worker || !window.OffscreenCanvas || !cv.transferControlToOffscreen) { box.classList.add('bare'); return; }
      var dpr = Math.min(window.devicePixelRatio || 1, 2); dpr = Math.min(dpr, Math.sqrt(4e6 / (W * H))); // at most about 4 million pixels
      var small = phone || net.saveData || navigator.deviceMemory < 4 || W * dpr < 1000;
      var pose = {lon: 30, lat: 24}, t = name.getBoundingClientRect(), n = box.querySelector('.op-tabs').getBoundingClientRect(), c = cap.getBoundingClientRect();
      if (tall) { var room = n.top - t.bottom; pose.limb = Math.min(W * .47, Math.max(60, (room - c.height - 36) / 2)); pose.cx = W / 2; pose.cy = t.bottom + 14 + pose.limb; } // between the words and the links
      else { var left = Math.max(t.right, n.right) + 30; pose.limb = Math.min(H * .455, (H - c.height - 32) / 2, (W - left) * .54); pose.cx = Math.min(W - pose.limb * .9, left + (W - left) / 2 + pose.limb * .06); pose.cy = Math.min(H * .47, H - c.height - 26 - pose.limb); }
      cap.style.left = tall ? '' : Math.min(pose.cx, W - c.width / 2 - 12) + 'px'; cap.style.top = pose.cy + pose.limb + 14 + 'px';
      try {
        w = new Worker(file('draw')); var me = w, off = cv.transferControlToOffscreen(), k = phone ? .82 : 1;
        me.onerror = function () { if (w === me) { w = null; box.classList.add('bare'); } };
        me.onmessage = function (e) {
          var m = e.data;
          if (m === 'first') { drawn = true; cv.classList.add('on'); }
          else if (m === 'landed') enter();
          else if (m === 'fail') { w = null; drawn = false; box.classList.add('bare'); if (going) enter(); }
          else if ('over' in m) { cv.style.cursor = m.over ? 'pointer' : ''; show(set, m.over && m.over.l); }
          else if (m.tap) ask({code: m.tap.l[3], name: m.tap.l[4], ll: [m.tap.lon, m.tap.lat]});
        };
        var sets = SETS.map(function (s) { return {px: s.px * k, tint: s.tint, face: s.face || [30, 24], items: s.at.map(function (l) { return {t: l[0], lon: l[1], lat: l[2], l: l}; })}; });
        var early = bytes('night-s'); // the small night first (44 KB), so the Earth is there at once; the sharp pictures follow
        early.then(function (night) {
          me.postMessage({t: 'init', canvas: off, W: W, H: H, dpr: dpr, D: H * 1.5, still: still, night: night, pose: pose, page: rgb(), sets: sets, hot: [1, .8, .3], font: getComputedStyle(document.body).fontFamily}, [off, night]);
          return bytes(small ? 'day-s' : 'day');
        }).then(function (buf) { me.postMessage({t: 'day', buf: buf}, [buf]); if (!small) return bytes('night').then(function (b) { me.postMessage({t: 'night', buf: b}, [b]); }); }).catch(function () { if (!drawn) box.classList.add('bare'); });
      } catch (e) { box.classList.add('bare'); }

      // the hand on the Earth
      var hold = null, on = function (n, f) { cv.addEventListener(n, f); };
      on('pointerdown', function (e) { if (e.button || hold || going) return; hold = {id: e.pointerId, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t: e.timeStamp, vx: 0, vy: 0, far: false}; cv.setPointerCapture(e.pointerId); });
      on('pointermove', function (e) {
        if (going) return;
        if (e.pointerType === 'mouse') tell({t: 'ptr', x: e.clientX, y: e.clientY, on: Math.hypot(e.clientX - pose.cx, e.clientY - pose.cy) < pose.limb});
        if (!hold || e.pointerId !== hold.id) return;
        if (!hold.far && Math.hypot(e.clientX - hold.x0, e.clientY - hold.y0) < (touch ? 9 : 5)) return;
        if (!hold.far) { hold.far = true; hold.x = e.clientX; hold.y = e.clientY; hold.t = e.timeStamp; cv.classList.add('held'); }
        var dx = e.clientX - hold.x, dy = e.clientY - hold.y, dt = Math.max(1, e.timeStamp - hold.t) / 1000, a = Math.min(1, dt * 18);
        hold.vx += (dx / dt - hold.vx) * a; hold.vy += (dy / dt - hold.vy) * a; hold.x = e.clientX; hold.y = e.clientY; hold.t = e.timeStamp; tell({t: 'drag', dx: dx, dy: dy});
      });
      var let_go = function (e) {
        if (!hold || e.pointerId !== hold.id) return; var h = hold; hold = null; cv.classList.remove('held');
        if (h.far) { var rest = e.timeStamp - h.t > 90; tell({t: 'drop', vx: rest ? 0 : h.vx, vy: rest ? 0 : h.vy}); } else if (e.type === 'pointerup') tell({t: 'tap', x: e.clientX, y: e.clientY, pad: touch ? 12 : 2});
      };
      on('pointerup', let_go); on('pointercancel', let_go);
      on('pointerleave', function () { tell({t: 'ptr'}); });
      if (set) tell({t: 'set', i: set});
    }
    L = {go: go, leave: leave, get state() { return {drawn: drawn, going: going, want: want}; }};
    draw();
    if (!first) links[0].focus({preventScroll: true}); // back from the site: the keyboard starts at the first link
  }

  window.LANDING = {open: open, close: function () { if (L) L.leave(); }, get state() { return L && L.state; }};
  if (/^#?(home)?$/.test(location.hash)) open(); // as readURL() in app.js decides, but before the first paint
})();
