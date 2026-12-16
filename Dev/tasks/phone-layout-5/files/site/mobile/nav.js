// Mobile layout: a tab bar fixed to the bottom of the screen, within thumb reach. Globe, Study, Look-alikes and Practice (16 Dec: Study has its own tab), then
// More: GitHub, Sign in (coming soon) and About & help (15 Dec: Table removed; Practice on Plonk It photos). The top keeps only the search line;
// the driving-side filter is a button on the map, as on desktop.
// The buttons press the views' own tabs (app.js), so links, history and progress work exactly as before; this file only
// draws the bar, mirrors which view is open, and runs the More menu. Shown only by mobile/mobile.css.
(function () {
  'use strict';
  var tabs = document.getElementById('tabs'); if (!tabs) return;
  var tabOf = function (v) { return tabs.querySelector('.tab[data-v="' + v + '"]'); };
  var iconOf = function (v) { var t = tabOf(v), s = t && t.querySelector('svg'); return s ? s.outerHTML : ''; };
  var esc = function (s) { return String(s).replace(/[&<>"']/g, function (c) { return {'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]; }); };
  var DOTS = '<svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="5" cy="10" r="1.6" fill="currentColor"/><circle cx="10" cy="10" r="1.6" fill="currentColor"/><circle cx="15" cy="10" r="1.6" fill="currentColor"/></svg>';
  var MAIN = [['globe', 'Globe'], ['study', 'Study'], ['look-alikes', 'Look-alikes'], ['practice', 'Practice']], MORE = [];

  var nav = document.createElement('nav');
  nav.className = 'mnav'; nav.setAttribute('aria-label', 'Views');
  nav.innerHTML = MAIN.map(function (x) { return '<button type="button" class="mn" data-v="' + x[0] + '">' + iconOf(x[0]) + '<span>' + x[1] + '</span></button>'; }).join('')
    + '<button type="button" class="mn mn-more" aria-expanded="false" aria-controls="mnav-more">' + DOTS + '<span>More</span></button>';
  var gh = tabs.querySelector('.tab-link'), ghIcon = gh && gh.querySelector('svg');
  var more = document.createElement('div');
  more.className = 'mnav-more'; more.id = 'mnav-more'; more.hidden = true; more.setAttribute('role', 'group'); more.setAttribute('aria-label', 'More');
  more.innerHTML = MORE.map(function (x) { return '<button type="button" class="mm" data-v="' + x[0] + '">' + iconOf(x[0]) + '<span>' + x[1] + '</span></button>'; }).join('')
    + (gh ? '<a class="mm mm-gh" href="' + esc(gh.getAttribute('href')) + '" target="_blank" rel="noopener noreferrer">' + (ghIcon ? ghIcon.outerHTML : '') + '<span>GitHub</span><small aria-hidden="true">↗</small></a>' : '')
    + '<button type="button" class="mm mm-sgn" aria-expanded="false"><svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="7" r="3.2" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M3.8 16.5c1.2-2.9 3.5-4.3 6.2-4.3s5 1.4 6.2 4.3" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg><span>Sign in</span><small>coming soon</small></button>'
    + '<p class="mm-note" hidden>Sign-in is coming soon. Your Study and Practice progress is kept in this browser.</p>'
    + '<button type="button" class="mm mm-abt"><svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="7.5" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M10 9v5M10 6.2v.1" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg><span>About &amp; help</span></button>';
  document.body.appendChild(more); document.body.appendChild(nav);
  var moreBtn = nav.querySelector('.mn-more');

  function setMore(open) { more.hidden = !open; moreBtn.setAttribute('aria-expanded', String(open)); if (!open) { more.querySelector('.mm-note').hidden = true; more.querySelector('.mm-sgn').setAttribute('aria-expanded', 'false'); } }
  function sync() { // which view is open: the bar marks it (More, for the views inside it)
    var sel = tabs.querySelector('.tab[aria-selected="true"]'), v = sel ? sel.dataset.v : '';
    nav.querySelectorAll('.mn[data-v]').forEach(function (b) { if (b.dataset.v === v) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
    moreBtn.classList.toggle('on', MORE.some(function (x) { return x[0] === v; }));
    more.querySelectorAll('.mm[data-v]').forEach(function (b) { if (b.dataset.v === v) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
  }
  new MutationObserver(sync).observe(tabs, {subtree: true, attributes: true, attributeFilter: ['aria-selected']});
  sync();

  var press = function (v) { var t = tabOf(v); if (t) t.click(); };
  nav.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    if (b === moreBtn) { e.stopPropagation(); setMore(more.hidden); return; }
    setMore(false); press(b.dataset.v);
  });
  more.addEventListener('click', function (e) {
    var b = e.target.closest('button, a'); if (!b) return;
    if (b.classList.contains('mm-gh')) { setMore(false); return; }
    e.stopPropagation(); // app.js closes About on any other click; open it after this one
    if (b.dataset.v) { setMore(false); press(b.dataset.v); return; }
    if (b.classList.contains('mm-sgn')) { var n = more.querySelector('.mm-note'); n.hidden = !n.hidden; b.setAttribute('aria-expanded', String(!n.hidden)); return; }
    if (b.classList.contains('mm-abt')) { setMore(false); setTimeout(function () { var i = document.getElementById('info'), a = document.getElementById('about'); if (i && a && a.hidden) i.click(); }, 0); }
  });
  document.addEventListener('pointerdown', function (e) { if (!more.hidden && !more.contains(e.target) && !moreBtn.contains(e.target)) setMore(false); }, true);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !more.hidden) { setMore(false); moreBtn.focus(); } });
  // On the Globe (upright phone), the tab bar slides away while the map is being dragged or pinched, and comes back a moment
  // after the finger lifts, so the map gets the whole screen. CSS: html.nav-away (mobile.css). Not on the other tabs, not sideways.
  var away = false, backT = 0, d0 = null, root = document.documentElement;
  function onGlobe() { var s = document.getElementById('stage'); return !!s && s.classList.contains('on-globe') && !s.classList.contains('landing') && root.getAttribute('data-ui') === 'mobile' && !root.hasAttribute('data-orient'); }
  function setAway(on) { if (on === away) return; away = on; root.classList.toggle('nav-away', on); if (on) setMore(false); }
  document.addEventListener('pointerdown', function (e) { var w = document.getElementById('gwrap'); d0 = w && w.contains(e.target) ? {x: e.clientX, y: e.clientY} : null; clearTimeout(backT); }, true);
  document.addEventListener('pointermove', function (e) { if (d0 && !away && onGlobe() && Math.abs(e.clientX - d0.x) + Math.abs(e.clientY - d0.y) > 12) setAway(true); }, true);
  function back() { d0 = null; clearTimeout(backT); backT = setTimeout(function () { setAway(false); }, 900); }
  document.addEventListener('pointerup', back, true); document.addEventListener('pointercancel', back, true);
  new MutationObserver(function () { if (away && !onGlobe()) setAway(false); }).observe(document.getElementById('stage') || document.body, {attributes: true, attributeFilter: ['class']});
  document.addEventListener('geo-orient', function () { if (away && !onGlobe()) setAway(false); });
  if (window.LAYOUT) window.LAYOUT.phone.addEventListener('change', function () { setMore(false); });
})();
