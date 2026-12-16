// Picks the layout before the page is drawn: sets <html data-ui="mobile"> or "desktop", which the styles and scripts follow.
// - A mouse or trackpad (primary pointer fine): always desktop, even in a narrow window.
// - A touch screen: mobile in portrait; in landscape, mobile too when it is a phone (the screen is 500px tall or less; 16 Dec), desktop on a tablet.
//   <html data-orient="landscape"> marks a mobile layout that is wider than tall (a slim rail on the left instead of the bottom tab bar).
// - "Switch to desktop / mobile view" (About) stores a choice in localStorage geo.layout.v1 that wins over all of this.
// Loaded as a plain, blocking script in <head> so the first paint already has the right layout. Links (#globe/jp…) are the
// same in both layouts. <html data-touch> marks a touch screen. window.LAYOUT.phone looks like a MediaQueryList (matches, addEventListener('change', fn)).
(function () {
  'use strict';
  var KEY = 'geo.layout.v1', root = document.documentElement, subs = [];
  var mm = function (q) { return !!(window.matchMedia && window.matchMedia(q).matches); };
  var stored = function () { try { var v = localStorage.getItem(KEY); return v === 'mobile' || v === 'desktop' ? v : null; } catch (e) { return null; } };
  function auto() {
    if (!mm('(pointer: coarse)')) return 'desktop';
    if (window.innerHeight > window.innerWidth) return 'mobile';
    return window.innerHeight <= 500 ? 'mobile' : 'desktop'; // a phone on its side; a tablet on its side keeps the desktop layout
  }
  var cur = stored() || auto();
  root.setAttribute('data-ui', cur);
  var landscape = function () { return cur === 'mobile' && window.innerWidth > window.innerHeight; };
  var orient = function () { if (landscape()) root.setAttribute('data-orient', 'landscape'); else root.removeAttribute('data-orient'); };
  orient();
  var touch = function () { if (mm('(pointer: coarse)')) root.setAttribute('data-touch', ''); else root.removeAttribute('data-touch'); }; // phones and tablets
  touch();
  function update() {
    touch();
    var was = landscape(), next = stored() || auto();
    if (next === cur) { orient(); if (was !== landscape()) document.dispatchEvent(new CustomEvent('geo-orient')); return; } // turned sideways inside the mobile layout
    cur = next; root.setAttribute('data-ui', cur); orient();
    var ev = {matches: cur === 'mobile'};
    subs.slice().forEach(function (f) { try { f(ev); } catch (e) { setTimeout(function () { throw e; }); } });
  }
  var t = 0;
  var later = function () { cancelAnimationFrame(t); t = requestAnimationFrame(update); };
  window.addEventListener('resize', later);
  window.addEventListener('orientationchange', later);
  window.LAYOUT = {
    get ui() { return cur; },
    get mobile() { return cur === 'mobile'; },
    get landscape() { return landscape(); },
    get auto() { return auto(); },
    get chosen() { return stored(); },
    // pick a layout by hand (null = automatic); a choice equal to the automatic one is not stored
    set: function (ui) {
      try { if (!ui || ui === auto()) localStorage.removeItem(KEY); else localStorage.setItem(KEY, ui); } catch (e) { /* private mode */ }
      update();
    },
    phone: {
      get matches() { return cur === 'mobile'; },
      addEventListener: function (type, f) { if (type === 'change') subs.push(f); },
      removeEventListener: function (type, f) { var i = subs.indexOf(f); if (i >= 0) subs.splice(i, 1); }
    }
  };
})();
