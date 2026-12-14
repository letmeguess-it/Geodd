// Mobile layout: the Key Card is locked to one height over the bottom of the map (user's choice, 10 Dec; it used to snap
// to peek / half / full). The header (flag, name, ✕) stays put; everything under it scrolls inside the card, so every clue
// is reachable without enlarging it. Does nothing in the desktop layout.
// - Swipe the header left or right: next or previous country (same as the arrow keys on a keyboard).
// - The clue tiles form a row you swipe sideways (addSwipe below).
// app.js renders the card into #card; this file adds the gestures and tells app.js with two events:
// geo-card-snap (the card's height is known, so the map can re-frame) and geo-card-step (detail: +1 or -1).
// The snap machinery (SNAPS, setSnap) is kept with only 'peek' used, so heights stay in one place.
(function () {
  'use strict';
  var card = document.getElementById('card'); if (!card || !window.LAYOUT) return;
  var SNAPS = ['peek', 'half', 'full'], snap = 'peek';
  var LABEL = {peek: 'Show more of the Key Card', half: 'Show the whole Key Card', full: 'Show less of the Key Card'};
  var mobile = function () { return window.LAYOUT.mobile; };
  var tell = function () { setTimeout(function () { document.dispatchEvent(new CustomEvent('geo-card-snap')); }, 260); };
  // the map's zoom buttons and hints sit just above the sheet (mobile.css reads --sheet-h); at full height they hide
  function lift(h) {
    var open = card.classList.contains('open');
    document.documentElement.style.setProperty('--sheet-h', (open ? Math.round(h == null ? heightOf(snap) : h) : 0) + 'px');
    document.documentElement.classList.toggle('sheet-full', open && snap === 'full' && h == null);
  }
  function setSnap(s, quiet) {
    snap = s;
    SNAPS.forEach(function (k) { card.classList.toggle('snap-' + k, k === s); });
    var g = card.querySelector('.kc-grab'); if (g) g.setAttribute('aria-label', LABEL[s]);
    lift();
    if (!quiet) tell();
  }
  function addGrab() {
    if (card.querySelector('.kc-grab')) return;
    var g = document.createElement('button');
    g.type = 'button'; g.className = 'kc-grab'; g.setAttribute('aria-label', LABEL[snap]);
    g.addEventListener('click', function () { if (mobile()) setSnap(SNAPS[(SNAPS.indexOf(snap) + 1) % 3]); });
    card.insertBefore(g, card.firstChild);
  }
  // Clue tiles as one row you swipe sideways: plate and language, then a copy of each roadside drawing (poles, bollards,
  // road lines) as a tile of its own, with dots below. The copies and dots are hidden outside the mobile layout (mobile.css),
  // where the usual two-column grid and the Roadside clues panel show instead, so a turn to landscape needs no undoing.
  function addSwipe() {
    var g = card.querySelector('.kc-b .g2'); if (!g || g.classList.contains('kc-swipe')) return;
    g.classList.add('kc-swipe'); g.closest('.kc-b').classList.add('kc-swiped');
    card.querySelectorAll('.kc-b .rs .rs-th').forEach(function (th) {
      var t = document.createElement('div'), k = th.querySelector('i'), art = th.querySelector('.fr');
      t.className = 't kc-sw-x'; t.tabIndex = 0; if (th.dataset.ti != null) t.dataset.ti = th.dataset.ti;
      t.innerHTML = '<div class="th"><span class="tk">' + (k ? k.textContent : '') + '</span></div><div class="art"></div>';
      if (art) t.querySelector('.art').appendChild(art.cloneNode(true));
      g.appendChild(t);
    });
    var n = g.children.length, dots = document.createElement('div');
    dots.className = 'kc-dots'; dots.setAttribute('aria-hidden', 'true');
    for (var i = 0; i < n; i++) dots.appendChild(document.createElement('span'));
    g.after(dots);
    var mark = function () { var w = g.firstElementChild ? g.firstElementChild.offsetWidth + 8 : 1, i = Math.round(g.scrollLeft / w); Array.prototype.forEach.call(dots.children, function (d, k) { d.classList.toggle('on', k === i); }); };
    g.addEventListener('scroll', function () { requestAnimationFrame(mark); }, {passive: true}); mark();
  }
  // Dropdowns in the card (the Language list, Visible text clues): in the locked card a list hanging under its button would be
  // cut off, so mobile.css shows the open list over the card's content, under the header; this adds a title row with Done.
  card.addEventListener('toggle', function (e) {
    var d = e.target; if (!mobile() || !d.matches || !d.matches('details.dd') || !d.open) return;
    var p = d.querySelector('.dd-p'); if (!p || p.querySelector('.dd-top')) return;
    var lab = d.querySelector('.lg-n, .vt-t'), top = document.createElement('div');
    top.className = 'dd-top';
    top.innerHTML = '<span></span><button type="button" class="dd-done">Done</button>';
    top.firstChild.textContent = d.classList.contains('lg') ? 'Languages' : (lab ? lab.textContent : '');
    top.querySelector('button').addEventListener('click', function (ev) { ev.stopPropagation(); d.open = false; var sm = d.querySelector('summary'); if (sm) sm.focus({preventScroll: true}); });
    p.insertBefore(top, p.firstChild);
  }, true);
  // app.js replaces the card's content for each country: put the bar back; a card that closes opens at peek next time
  var wasOpen = card.classList.contains('open');
  new MutationObserver(function () {
    addSwipe();
    var open = card.classList.contains('open');
    if (open && !wasOpen) setSnap('peek', true);
    if (open !== wasOpen) lift();
    wasOpen = open;
  }).observe(card, {childList: true, attributes: true, attributeFilter: ['class']});
  setSnap('peek', true); addSwipe();

  var d = null, eat = false;
  // the three heights, as in mobile/mobile.css (computed, not measured: toggling classes to measure would animate the sheet)
  function heightOf(s) { var H = window.innerHeight, nav = document.querySelector('.mnav'), nh = nav ? nav.offsetHeight : 0; return s === 'peek' ? Math.min(330, H * 0.46) : s === 'half' ? H * 0.58 : nav && nh ? H - nh - 60 : H - 100; } // the bottom tab bar (nav.js) takes nh
  card.addEventListener('pointerdown', function (e) {
    if (!mobile() || !card.classList.contains('open') || e.button > 0) return;
    if (!e.target.closest('.kc-h')) return; // locked: only the header takes gestures (sideways = next / previous); the rest scrolls
    if (e.target.closest('.kc-h button, .kc-h .pill, a, input, select')) return; // Close and the chips keep their taps
    d = {x: e.clientX, y: e.clientY, t: e.timeStamp, h: card.getBoundingClientRect().height, header: !!e.target.closest('.kc-h'), id: e.pointerId, moved: false,
      hs: SNAPS.map(heightOf)};
  });
  card.addEventListener('pointermove', function (e) {
    if (!d || e.pointerId !== d.id) return;
    var dx = e.clientX - d.x, dy = e.clientY - d.y;
    if (!d.moved) {
      if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
      d.moved = true; d.axis = Math.abs(dy) >= Math.abs(dx) ? 'y' : 'x';
      if (d.axis === 'y') { d = null; return; } // locked: no resizing
      try { card.setPointerCapture(e.pointerId); } catch (err) { /* already released */ }
    }
    if (d.axis === 'y') { var nh = Math.max(d.hs[0] * 0.6, Math.min(d.hs[2], d.h - dy)); card.style.height = nh + 'px'; lift(nh); }
  });
  function end(e) {
    if (!d || e.pointerId !== d.id) return;
    var dx = e.clientX - d.x, dy = e.clientY - d.y, dt = Math.max(1, e.timeStamp - d.t), was = d; d = null;
    card.classList.remove('dragging');
    if (!was.moved) return; // a tap: the bar's own click handles it
    eat = true; setTimeout(function () { eat = false; }, 0);
    if (was.axis === 'x') {
      if (was.header && Math.abs(dx) > 60) document.dispatchEvent(new CustomEvent('geo-card-step', {detail: dx < 0 ? 1 : -1}));
      return;
    }
    var h = parseFloat(card.style.height) || was.h; card.style.height = '';
    var v = dy / dt, i; // px per ms; negative = upwards
    if (Math.abs(v) > 0.5) i = Math.max(0, Math.min(2, SNAPS.indexOf(snap) + (v < 0 ? 1 : -1)));
    else { i = 0; was.hs.forEach(function (x, k) { if (Math.abs(x - h) < Math.abs(was.hs[i] - h)) i = k; }); }
    if (i === 0 && h < was.hs[0] * 0.75 && dy > 0) { // pulled well below peek: close, like the ✕
      var x = card.querySelector('[data-a="close"]'); if (x) { setTimeout(function () { x.click(); }, 10); return; } // after the drag's own click is swallowed
    }
    setSnap(SNAPS[i]);
  }
  card.addEventListener('pointerup', end);
  card.addEventListener('pointercancel', function (e) { if (d && e.pointerId === d.id) { d = null; card.classList.remove('dragging'); card.style.height = ''; lift(); } });
  // a tap that ends a drag must not also press what is under the finger
  card.addEventListener('click', function (e) { if (eat) { e.stopPropagation(); e.preventDefault(); } }, true);
  // leaving the mobile layout (a tablet turned to landscape): drop the sheet heights
  window.LAYOUT.phone.addEventListener('change', function () { card.style.height = ''; lift(); });
  window.addEventListener('resize', function () { lift(); });
})();
