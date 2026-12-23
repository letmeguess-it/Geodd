/* Geodd: starts the page once every screen file above has loaded: wires the buttons and keys, hands Practice (play.js)
   what it needs (window.APP) and opens the view the address bar names. Loaded last. */
'use strict';
/* ---------- wiring ---------- */
buildChrome();
placeChrome();
// the layout switched (a phone or tablet turned): move the tabs, redo the glass panels and re-frame the map, as a resize does
if (PHONE.addEventListener) PHONE.addEventListener('change', () => { placeChrome(); syncImmersive(); if (VIEW && VIEW.update) VIEW.update(); showActiveTab(); });
// mobile/keycard.js (mobile layout): the Key Card sheet changed height, or was swiped to the next / previous country
document.addEventListener('geo-card-snap', () => { if (VIEW && VIEW.update) VIEW.update(); });
document.addEventListener('geo-relayout', () => { syncImmersive(); if (VIEW && VIEW.update) VIEW.update(); }); // the page around the map changed size
document.addEventListener('geo-card-step', (e) => { if (!S.sel || S.cmp) return; const i = C.indexOf(BY.get(S.sel)); select(C[(i + (e.detail > 0 ? 1 : -1) + C.length) % C.length].n); });
mountSearch();
setTimeout(() => { // the route schematics (Key Card, Routes tab) are not needed for the first picture
  const el = document.createElement('script'); el.src = 'shared/data/routes.js?v=2026-11-24a'; el.onload = () => { if (S.sel) renderCard(); }; document.head.appendChild(el);
}, 150);
$('#sq').addEventListener('focus', loadPlaces);
$('#sbox').addEventListener('pointerenter', loadPlaces); // a pointer heading for the search line: start fetching its index
const about = $('#about');
document.addEventListener('click', (e) => {
  const t = e.target.closest('button');
  if (!about.hidden && !e.target.closest('#about') && !(t && t.id === 'info')) { about.hidden = true; $('#info').setAttribute('aria-expanded', 'false'); }
  if (!t) return;
  if (t.classList.contains('tab')) { setView(t.dataset.v); return; }
  if (t.dataset.d) { S.drive = S.drive === t.dataset.d ? null : t.dataset.d; refresh(); return; }
  if (t.dataset.fd != null) { S.drive = t.dataset.fd || null; gfiltOpen(false); refresh(); $('#gfilt-b').focus(); return; }
  if (t.id === 'gfilt-b') { gfiltOpen($('#gfilt-m').hidden); return; }
  if (t.id === 'fclr') { S.drive = null; refresh(); return; }
  if (t.id === 't3d') { // the 3D view of the map: saved, and passed to a map that is open (map.js)
    const on = t.getAttribute('aria-pressed') !== 'true'; t.setAttribute('aria-pressed', String(on));
    try { localStorage.setItem('geo.3d.v1', on ? '1' : '0'); } catch (err) { /* storage off: this visit only */ }
    window.dispatchEvent(new CustomEvent('geo-3d', {detail: on})); return;
  }
  if (t.id === 'info') { about.hidden = !about.hidden; t.setAttribute('aria-expanded', String(!about.hidden)); }
});
// the title is the way home: the landing page over the globe, turned back to its starting view, with no country open,
// no comparison, no search and no filter
function goHome() {
  if (!about.hidden) { about.hidden = true; $('#info').setAttribute('aria-expanded', 'false'); }
  hideTip();
  urlMute++;
  try {
    S.drive = null; S.sel = null; S.cmp = null;
    if (S.q && searchSet) searchSet('');
    if (S.view !== 'globe') { S.view = 'globe'; mountView(); } else { renderCard(); if (VIEW && VIEW.home) VIEW.home(); }
    renderCompare();
    S.landing = !!window.LANDING; // back to the landing page, with the whole globe again behind it
    refresh();
  } finally { urlMute--; }
  syncURL(true);
  window.scrollTo(0, 0);
}
$('#home').addEventListener('click', (e) => { if (e.button || e.ctrlKey || e.metaKey || e.shiftKey) return; e.preventDefault(); goHome(); });
const onNav = () => { if (location.hash !== stateHash() && !(!location.hash && S.landing)) applyURL(); }; // Back and Forward fire both events
window.addEventListener('popstate', onNav);
window.addEventListener('hashchange', onNav);
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    if (!about.hidden) { about.hidden = true; return; }
    if (document.querySelector('#card details.dd[open]')) { ddClose(); return; } // Esc closes an open dropdown first, then the Key Card
    if (S.cmp) { closeCompare(); return; }
    if (S.landing) { S.landing = false; syncChrome(); syncURL(true); return; }
    if (S.sel) select(null); return;
  }
  if (['INPUT', 'TEXTAREA', 'SELECT'].includes((e.target.tagName || ''))) return;
  if (e.key === '/' && !e.ctrlKey && !e.metaKey) { e.preventDefault(); $('#sq').focus(); return; }
  if (S.sel && !S.cmp && !S.landing && (e.key === 'ArrowRight' || e.key === 'ArrowLeft') && !e.target.closest('svg, [role="tab"], .maplibregl-canvas')) { // tabs and the map use the arrow keys themselves
    const i = C.indexOf(BY.get(S.sel)); select(C[(i + (e.key === 'ArrowRight' ? 1 : -1) + C.length) % C.length].n);
  }
});
// what Practice (desktop/play.js) uses from this file; set before the first view is mounted
// a Key Card photo that loaded (or failed) shows; until then its slot pulses (index.html .pk-im img.ld)
document.addEventListener('load', (e) => { const t = e.target; if (t.tagName === 'IMG' && t.parentNode && t.parentNode.classList && t.parentNode.classList.contains('pk-im')) t.classList.add('ld'); }, true);
document.addEventListener('error', (e) => { const t = e.target; if (t.tagName === 'IMG' && t.parentNode && t.parentNode.classList && t.parentNode.classList.contains('pk-im')) t.classList.add('ld'); }, true);
// Plonk It photos unreachable (offline, or plonkit.net down): after two photos fail and none loads, one notice for the
// whole site (tips stay as text; Practice pauses itself). A photo that loads hides it again.
const PKNET = (() => {
  let fails = 0, el = null, closed = false;
  const isPk = (t) => t && t.tagName === 'IMG' && (t.currentSrc || t.src || '').startsWith('https://www.plonkit.net/');
  const show = () => {
    if (closed) return;
    if (!el) {
      el = document.createElement('div'); el.className = 'pk-down'; el.setAttribute('role', 'status');
      el.innerHTML = '<span>Plonk It photos can\'t be reached right now (you may be offline, or plonkit.net is down). Tips are still shown as text; Practice is paused until the photos are back.</span><button type="button" class="pk-down-x" aria-label="Hide this notice">×</button>';
      el.querySelector('button').onclick = () => { closed = true; el.hidden = true; };
      document.body.appendChild(el);
    }
    el.hidden = false;
  };
  const fail = () => { if (++fails >= 2) show(); };
  const ok = () => { fails = 0; if (el) el.hidden = true; };
  document.addEventListener('error', (e) => { if (isPk(e.target)) fail(); }, true);
  document.addEventListener('load', (e) => { if (isPk(e.target)) ok(); }, true);
  return {fail, ok};
})();
pkIdleWarm();
window.APP = {PKNET, C, BYC, TW, esc, twinsOf, regionOf, sideOf, isTop50, select, loadRegionNames, pkLoad, pkBest, PK_IMG, KIND_PK, KIND_LABEL, cmpRows, photoLink, pkUrl, pkBy};
applyURL();
window.__app = {S, C, select, setView, GEO, pickRegion: (id) => { if (searchRegion) searchRegion(id); }, refresh, get view() { return VIEW; }}; // handy for debugging (view.stat: recent globe frame times)
