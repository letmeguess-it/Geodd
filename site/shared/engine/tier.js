/* Device tier: how much imagery this device should load (Phase 0 of the imagery plan).
   - off:    no imagery layers at all; the map looks exactly as it does today.
   - medium: 2,048 px textures (phones, tablets, small screens).
   - high:   4,096 px textures (large screens with room to spare).
   The automatic choice comes from the browser's own signals; the person can override it in About, and the choice is
   remembered in this browser (localStorage key geo.tier.v1). A change fires a 'geo-tier' event on window.
   Exposes window.TIER = {get, pref, set, auto, info, size}. */
(function () {
  'use strict';
  const KEY = 'geo.tier.v1', PREFS = ['auto', 'off', 'medium', 'high'];
  const SIZE = {off: 0, medium: 2048, high: 4096};
  const mq = (q) => { try { return window.matchMedia(q).matches; } catch (e) { return false; } };

  // what the browser tells us, read fresh each time (settings can change while the page is open)
  function signals() {
    const n = navigator, c = n.connection || {};
    let webgl2 = false;
    try { const g = document.createElement('canvas').getContext('webgl2'); webgl2 = !!g; if (g) { const x = g.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); } } catch (e) { webgl2 = false; }
    return {
      webgl2,
      saveData: c.saveData === true || mq('(prefers-reduced-data: reduce)'),
      reducedMotion: mq('(prefers-reduced-motion: reduce)'),
      memory: typeof n.deviceMemory === 'number' ? n.deviceMemory : null, // GB, rounded down by the browser; null where not reported (Safari, Firefox)
      coarse: mq('(pointer: coarse)'),
      screen: Math.max(window.screen ? window.screen.width : 0, window.screen ? window.screen.height : 0)
    };
  }
  // the automatic tier and the reason, in words the About popover can show
  function decide(s) {
    if (!s.webgl2) return ['off', 'this browser cannot draw WebGL2 maps'];
    if (s.saveData) return ['off', 'Data Saver is on'];
    if (s.reducedMotion) return ['off', 'Reduce motion is on'];
    if (s.memory !== null && s.memory < 4) return ['off', 'this device reports under 4 GB of memory'];
    if (s.coarse) return ['medium', 'this is a touch screen'];
    if (s.screen < 1280) return ['medium', 'the screen is under 1,280 px'];
    if (s.memory !== null && s.memory < 8) return ['medium', 'this device reports under 8 GB of memory'];
    return ['high', 'this device has room for it'];
  }
  let cache = null;
  const auto = () => (cache || (cache = decide(signals())));
  const pref = () => { try { const v = localStorage.getItem(KEY); return PREFS.includes(v) ? v : 'auto'; } catch (e) { return 'auto'; } };
  const get = () => { const p = pref(); return p === 'auto' ? auto()[0] : p; };
  function set(p) {
    if (!PREFS.includes(p)) return;
    try { if (p === 'auto') localStorage.removeItem(KEY); else localStorage.setItem(KEY, p); } catch (e) { /* storage off: this visit only */ }
    cache = null;
    window.dispatchEvent(new CustomEvent('geo-tier', {detail: {tier: get(), pref: p}}));
  }
  const info = () => { const [t, why] = auto(); return {tier: get(), pref: pref(), auto: t, why, size: SIZE[get()]}; };
  window.addEventListener('storage', (e) => { if (e.key === KEY) { cache = null; window.dispatchEvent(new CustomEvent('geo-tier', {detail: {tier: get(), pref: pref()}})); } });
  window.TIER = {get, pref, set, auto: () => auto()[0], info, size: () => SIZE[get()], PREFS, _decide: decide};
})();
