/* Geodd: the Globe screen (the map view and its controls). Uses app.js. */
'use strict';
/* ---------- GLOBE ---------- */
// fixed spots for the small European states (so their dots sit where people expect); every other small country gets its dot from its own shape
const MICRO = {'Andorra': [1.58, 42.55], 'Monaco': [7.42, 43.74], 'San Marino': [12.46, 43.94], 'Liechtenstein': [9.55, 47.14], 'Malta': [14.4, 35.9], 'Luxembourg': [6.13, 49.81], 'Gibraltar': [-5.35, 36.14], 'Jersey': [-2.13, 49.21], 'Isle of Man': [-4.55, 54.24], 'Åland Islands': [19.94, 60.1], 'Faroe Islands': [-6.78, 62.02]}; // dots sit on land (Mariehamn, Tórshavn) so a click at the dot finds the islands
const LABEL_AT = {'Russia': [45, 60], 'Croatia': [16.3, 45.3], 'Norway': [9.2, 61.6], 'Türkiye (Turkey)': [34.5, 39.0], 'Greece': [22.2, 39.4], 'Italy': [12.4, 42.7], 'France': [2.4, 46.7], 'United Kingdom': [-2.3, 53.3], 'Sweden': [15.5, 61.5], 'Finland': [26.5, 63.5], 'Kosovo': [20.9, 42.6],
  'United States': [-98.5, 39.5], 'Canada': [-101, 58], 'Chile': [-71.2, -35.5], 'Indonesia': [113.5, -1.2], 'Japan': [138.5, 36.5], 'Philippines': [121.0, 15.6], 'New Zealand': [172.5, -41.5], 'Malaysia': [102.2, 4.2], 'Denmark': [9.4, 56], 'Antarctica': [60, -78],
  'Vietnam': [108.0, 14.0], 'Israel': [34.85, 30.9], 'Hong Kong': [114.17, 22.40], 'Macau': [113.55, 22.17]}; // label points that must sit inside the country (Vietnam's biggest-piece centre fell in Laos, Israel's in the West Bank)
const GLOBE_HOME = [-68, -38]; // the rotation that faces Europe and Asia together (centre near the Caspian, 68°E 38°N)
const MICRO_AREA = 2e-4; // steradians, about 8,000 km²: smaller countries also get a dot so they can be found and clicked
const REGION_PX = 40; // a country shows its region lines (and answers region hovers) once its shape is about this many pixels in radius
let GLOBE_SEEN = false; // the spin-in plays on the first visit only
const flagUri = (c) => 'data:image/svg+xml;utf8,' + encodeURIComponent(c.flag);

/* Geometry. geo.js (split into borders/<CC>.js for the page) holds the 2,100 region shapes of the covered countries in ONE topology, so every border is stored once:
   countries are merged from their regions, the lines between regions are the arcs two regions share. world.js is the whole world (50 m) underneath.
   Every point also says how coarse a view may still skip it (levels 0 to 4), so a zoomed-out globe draws a few thousand points, not a few hundred thousand.
   The drawing itself is in globe.js (canvas): points are unit vectors made once, a frame only multiplies them by the rotation. */
const GEO = (() => {
  const FG = window.FastGlobe;
  const UT = new FG.Topo(window.UNIT_TOPO), WT = new FG.Topo(window.WORLD_TOPO), TOP = UT.TOP;
  // geo_lite.js holds countries only (each one's outline, its region count in properties.n); the regions themselves
  // (geometries and the lines between them) come country by country, see load below
  const nat = !!window.UNIT_TOPO.nat;
  const byCountry = new Map(), regsOf = new Map(), byRegion = new Map(), nRegions = new Map();
  const addRegions = (geoms) => {
    geoms.forEach((g) => {
      const {c, r} = g.properties;
      if (!regsOf.has(c)) regsOf.set(c, []); regsOf.get(c).push(g);
      if (r >= 0) { if (!byRegion.has(r)) byRegion.set(r, []); byRegion.get(r).push(g); }
    });
    regsOf.forEach((gs, c) => nRegions.set(c, new Set(gs.map((g) => g.properties.r).filter((r) => r >= 0)).size));
  };
  UT.objects.u.geometries.forEach((g) => { const c = g.properties.c; if (!byCountry.has(c)) byCountry.set(c, []); byCountry.get(c).push(g); if (nat) nRegions.set(c, g.properties.n || 0); });
  if (!nat) addRegions(UT.objects.u.geometries);
  const worldGeoms = WT.objects.w.geometries;
  const cShape = new Map(), rShape = new Map(), wShape = new Map(), rGeo = new Map(), regionLists = new Map(), iLines = new Map();
  const memo = (m, k, f) => { if (!m.has(k)) m.set(k, f()); return m.get(k); };
  const countryShape = (n) => memo(cShape, n, () => (byCountry.has(n) ? UT.shape(byCountry.get(n)) : null));
  const regionShape = (r) => (byRegion.has(r) ? memo(rShape, r, () => UT.shape(byRegion.get(r))) : null);
  const NONE = new Int32Array(0);
  const innerOf = (n) => (regsOf.has(n) ? memo(iLines, n, () => UT.shape(regsOf.get(n)).inner) : NONE); // the lines between a country's regions
  const baseShape = (i) => memo(wShape, i, () => WT.shape([worldGeoms[i]]));
  const smallest = (c) => { let a = 1e9, b = -1e9, e = 1e9, f = -1e9; for (const p of c) { if (p[0] < a) a = p[0]; if (p[0] > b) b = p[0]; if (p[1] < e) e = p[1]; if (p[1] > f) f = p[1]; } return b - a <= 2 && f - e <= 2; };
  const small = (c) => { let a = 1e9, b = -1e9, e = 1e9, f = -1e9; for (const p of c) { if (p[0] < a) a = p[0]; if (p[0] > b) b = p[0]; if (p[1] < e) e = p[1]; if (p[1] > f) f = p[1]; } return b - a <= 8 && f - e <= 8; };
  // lon/lat rings, each turned so its inside is the small side (d3's convention); hole: true for a hole of a bigger shape
  const rings = (T, sh, L) => sh.rings.map((r) => {
    let c = T.ringCoords(r, L); if (c.length < 4 && L < T.TOP) c = T.ringCoords(r, T.TOP); if (c.length < 4) return null;
    const a = d3.geoArea({type: 'Polygon', coordinates: [c]});
    if (a <= 2 * Math.PI) return {c, a, hole: false};
    return {c: c.slice().reverse(), a: 4 * Math.PI - a, hole: !small(c)};
  }).filter(Boolean);
  const D2R = Math.PI / 180, toLL = (cp) => [Math.atan2(cp[1], cp[0]) / D2R, Math.asin(Math.max(-1, Math.min(1, cp[2]))) / D2R];
  const info = (T, geoms, sh) => { // size and position of a shape: its biggest piece (polygons joined by a shared border), its total area, a circle that holds it
    const L = Math.min(1, T.TOP), polys = [];
    geoms.forEach((g) => (g.type === 'Polygon' ? [g.arcs] : g.type === 'MultiPolygon' ? g.arcs : []).forEach((p) => polys.push(p)));
    const par = polys.map((_, i) => i), find = (i) => (par[i] === i ? i : (par[i] = find(par[i]))), owner = new Map();
    polys.forEach((p, i) => p.forEach((ring) => ring.forEach((a) => { const k = a < 0 ? ~a : a; if (owner.has(k)) par[find(i)] = find(owner.get(k)); else owner.set(k, i); })));
    const pieces = new Map(); let tot = 0;
    polys.forEach((p, i) => {
      let pl = p.map((r) => { const c = T.ringCoords(r, L); return c.length >= 4 ? c : T.ringCoords(r, T.TOP); }).filter((c) => c.length >= 4);
      if (!pl.length) return;
      if (L < T.TOP && small(pl[0]) && smallest(pl[0])) pl = p.map((r) => T.ringCoords(r, T.TOP)).filter((c) => c.length >= 4); // islands and micro-states: every point
      let a = d3.geoArea({type: 'Polygon', coordinates: pl});
      if (a > 2 * Math.PI && small(pl[0])) { pl = pl.map((c) => c.slice().reverse()); a = d3.geoArea({type: 'Polygon', coordinates: pl}); } // rounding turned a tiny ring inside out
      tot += a; const k = find(i); if (!pieces.has(k)) pieces.set(k, {a: 0, polys: []}); const q = pieces.get(k); q.a += a; q.polys.push(pl);
    });
    let best = null; pieces.forEach((q) => { if (!best || q.a > best.a) best = q; });
    // the frame to zoom to when the country opens: its biggest piece and every piece of at least 1% of the area within ~30° of it
    // (Japan's four islands, Indonesia's, Papua included; Alaska, Hawaii and far-off islands left out)
    let fb = null;
    if (best) {
      const bc = d3.geoCentroid({type: 'MultiPolygon', coordinates: best.polys}), keep = [];
      pieces.forEach((q) => { if (q === best || (q.a >= 0.01 * tot && d3.geoDistance(d3.geoCentroid({type: 'MultiPolygon', coordinates: q.polys}), bc) < 0.55)) keep.push(...q.polys); });
      fb = d3.geoBounds({type: 'MultiPolygon', coordinates: keep});
    }
    return {area: best ? best.a : 0, tot, fb, cb: toLL(sh.cap), cr: sh.cap[3] + 0.04, ll: best ? d3.geoCentroid({type: 'MultiPolygon', coordinates: best.polys}) : toLL(sh.cap)};
  };
  const regionGeom = (id) => memo(rGeo, id, () => { // outline of one region at full detail: one polygon per ring, each turned outward
    const sh = regionShape(id); if (!sh) return null;
    const rs = rings(UT, sh, TOP); if (!rs.length) return null;
    return {type: 'MultiPolygon', coordinates: rs.map((r) => [r.c])};
  });
  // the page starts from geo_lite.js (every level but the finest). A country's own file, borders/<CC>.js, brings its lines with
  // every point and its regions: fetched when it is opened, rested on or zoomed in close, decoded in small slices, then swapped in
  const lite = !!window.UNIT_TOPO.lite, full = new Set(), loads = new Map(), failed = new Set(), onFull = []; // onFull: called with (country, every country whose outline got finer)
  const isLite = (n) => lite && byCountry.has(n) && !full.has(n);
  const wants = (n) => isLite(n) && !failed.has(n); // a file that failed (offline) is asked for again after 15 s
  const arcsOf = (g) => (g.type === 'Polygon' ? [g.arcs] : g.type === 'MultiPolygon' ? g.arcs : []).flat(2).map((a) => (a < 0 ? ~a : a));
  let users = null; // line number -> the countries it borders
  const usersOf = (ids) => {
    if (!users) { users = new Map(); byCountry.forEach((gs, n) => gs.forEach((g) => arcsOf(g).forEach((a) => { if (!users.has(a)) users.set(a, new Set()); users.get(a).add(n); }))); }
    const out = new Set(); ids.forEach((a) => { const u = users.get(a); if (u) u.forEach((n) => out.add(n)); }); return out;
  };
  const recap = (sh) => { if (!sh) return; sh.ringCap.forEach((c, i) => c.splice(0, 6, ...UT.capOf(sh.rings[i]))); sh.cap.splice(0, 6, ...UT.capOf(Array.from(sh.border.length ? sh.border : sh.inner))); };
  const load = (n) => { // resolves when the country is in, or when it could not be fetched
    if (!wants(n)) return Promise.resolve();
    if (!loads.has(n)) {
      const cc = BY.get(n).code, file = () => (window.BORDERS || {})[cc];
      loads.set(n, loadStamped(`shared/geo/borders/${cc}.js`, () => !!file() && file().build === BUILD).then(() => {
        const b = file(); delete window.BORDERS[cc]; // the decoded copy is all the page needs
        return UT.patch(b.i, b.arcs).then(() => {
          full.add(n); addRegions(b.g);
          b.g.forEach((g) => rGeo.delete(g.properties.r)); regionLists.delete(n);
          const finer = usersOf(b.i); finer.forEach((m) => recap(cShape.get(m)));
          return finer;
        });
      }).then((finer) => { loads.delete(n); onFull.forEach((f) => f(n, finer)); }, () => { loads.delete(n); failed.add(n); setTimeout(() => failed.delete(n), 15000); }));
    }
    return loads.get(n);
  };
  return {
    UT, WT, TOP, info, countryShape, countryGeoms: (n) => byCountry.get(n) || [], baseGeoms: (i) => [worldGeoms[i]], regionShape, baseShape, regionGeom, innerOf, load, wants, onFull, isLite,
    levelFor: (rpx) => UT.levelFor(rpx), hasRegions: (name) => regsOf.has(name),
    regionCount: (name) => nRegions.get(name) || 0,
    world: () => worldGeoms.map((g, i) => ({i, n: g.properties.n})),
    warm: (done) => { // build the coarser copies of the points while the page is idle, one per tick
      const todo = []; for (let L = 0; L <= TOP; L++) todo.push(() => UT.lev(L), () => WT.lev(L));
      const step = () => { const f = todo.shift(); if (!f || done()) return; f(); setTimeout(step, 30); };
      setTimeout(step, 600);
    },
    regionAt: (name, ll) => { // which region of this country holds the point (each ring counted, so holes work)
      if (!regsOf.has(name)) return null;
      const list = memo(regionLists, name, () => [...new Set(regsOf.get(name).map((g) => g.properties.r).filter((r) => r >= 0))]
        .map((r) => { const g = regionGeom(r); return g ? {r, g, bb: d3.geoBounds(g)} : null; }).filter(Boolean));
      for (const q of list) {
        const [[w, so], [e, n]] = q.bb;
        if (ll[1] < so || ll[1] > n || (w <= e ? ll[0] < w || ll[0] > e : ll[0] < w && ll[0] > e)) continue;
        let k = 0; for (const pl of q.g.coordinates) if (d3.geoContains({type: 'Polygon', coordinates: pl}, ll)) k++;
        if (k % 2) return q;
      }
      return null;
    }
  };
})();

// the globe: the real map (map.js, MapLibre) where WebGL works, else the canvas globe below
function mountGlobe(host) {
  if (window.mountMapGlobe) {
    const X = {$, esc, GEO, C, BY, BYC, S, MICRO, LABEL_AT, GLOBE_HOME, MICRO_AREA, REGION_PX, CARD_W, CLUES, sideOf, level, pick, select, hideTip, showTip, openCountryData, placesFor, isMobile, reduceMotion, clamp, immersive, freeSpace, resetAll, goBack, onHover: pkHover, onCam: (k) => { if (histCur && !restoring) histCur.cam = k; }, pickRegion: (id) => { if (searchRegion) searchRegion(id); },
      clearRegion: clearPickedState, // the map's pin left the picked state
      get seen() { return GLOBE_SEEN; }, set seen(v) { GLOBE_SEEN = v; }};
    try { const v = window.mountMapGlobe(host, X); if (v) return v; } catch (e) { console.warn('Map failed, using the canvas globe', e); } }
  return mountCanvasGlobe(host);
}
function mountCanvasGlobe(host) {
  host.innerHTML = `<div class="globewrap" id="gwrap"><canvas class="globe" id="globecv" role="img" aria-label="Globe. Drag to rotate and click a country to open its Key Card. The search line above the map gives keyboard access."></canvas>
    <div class="gctl"><button class="ib" id="g-globe" aria-label="Back to the whole globe" title="The whole globe"><svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="7.6" fill="none" stroke="currentColor" stroke-width="1.5"/><ellipse cx="10" cy="10" rx="3.4" ry="7.6" fill="none" stroke="currentColor" stroke-width="1.3"/><path d="M2.6 7.4h14.8M2.6 12.6h14.8" stroke="currentColor" stroke-width="1.3"/></svg></button><button class="ib" id="g-out" aria-label="Zoom out" title="Zoom out">−</button><label class="gzs" title="Zoom: drag, or use the arrow keys"><input type="range" id="g-zs" min="0" max="100" step="0.1" value="0" aria-label="Zoom level, in percent"><output id="g-zp" for="g-zs">0%</output></label><button class="ib" id="g-in" aria-label="Zoom in" title="Zoom in">+</button><button class="ib" id="g-eu" aria-label="Back: undo the last step" title="Back (undo the last step)"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M8 5 3.5 9.5 8 14" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/><path d="M4 9.5h7.5a4.5 4.5 0 0 1 0 9H9" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg></button></div>
    <div class="gmsg hide" id="gmsg" role="status" aria-live="polite"></div></div>`;
  const FG = window.FastGlobe;
  const wrap = $('#gwrap'), cv = $('#globecv'), sel3 = d3.select(cv), msgEl = $('#gmsg'), ctx = cv.getContext('2d');
  let GW = 800, GH = 700, R0 = 330, DPR = 1, shift = {x: 0, y: 0}, shiftTarget = {x: 0, y: 0}, rot = GLOBE_HOME.slice(), K = 1;
  let dragging = false, raf = 0, lastSel = null, dead = false, msgT = 0, lastW = 0, lastH = 0, hrg = null, lastWheel = 0, settleT = 0, lastAnim = -1e9;
  const msg = (t, ms = 5000) => { msgEl.textContent = t; msgEl.classList.remove('hide'); clearTimeout(msgT); msgT = setTimeout(() => msgEl.classList.add('hide'), ms); };

  // colours come from the page's CSS variables (light or dark), read once and again when the system theme changes
  let COL = {}, FONT = 'sans-serif';
  const readColors = () => {
    const cs = getComputedStyle(document.documentElement), v = (n) => cs.getPropertyValue(n).trim();
    COL = {sea: v('--sea'), line: v('--line'), line2: v('--line-2'), ctx: v('--ctx'), surface: v('--surface'), s1: v('--s1'), s2: v('--s2'), focus: v('--focus'), text: v('--text')};
    FONT = getComputedStyle(document.body).fontFamily || 'sans-serif';
  };
  readColors();
  const mq = window.matchMedia('(prefers-color-scheme: dark)'), onScheme = () => { readColors(); schedule(); };
  if (mq.addEventListener) mq.addEventListener('change', onScheme);

  const proj = d3.geoOrthographic().clipAngle(90).precision(0); // for single points (dots, labels) and for turning the pointer into lon/lat
  const d3path = d3.geoPath(proj); // only for rings bigger than a quarter of the globe (none in today's data)
  function layout() {
    GW = Math.max(300, wrap.clientWidth); GH = Math.max(300, wrap.clientHeight); lastW = wrap.clientWidth; lastH = wrap.clientHeight;
    R0 = Math.min(GW, GH) / 2 - 8;
    DPR = Math.min(2, window.devicePixelRatio || 1);
    cv.width = Math.round(GW * DPR); cv.height = Math.round(GH * DPR); cv.style.width = GW + 'px'; cv.style.height = GH + 'px';
  }
  layout();
  const GRAT = FG.lineSet(d3.geoGraticule10().coordinates, 2);
  let SHADE = null; // the light and shadow over the globe, drawn once into a small image and stretched over the disc each frame (cheaper than a gradient)
  const shadeImg = () => {
    if (SHADE) return SHADE;
    const n = 1024, c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d');
    const gr = g.createRadialGradient(0.38 * n, 0.32 * n, 0, 0.38 * n, 0.32 * n, 0.78 * n);
    gr.addColorStop(0, 'rgba(255,255,255,.14)'); gr.addColorStop(0.68, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,.2)');
    g.beginPath(); g.arc(n / 2, n / 2, n / 2, 0, 2 * Math.PI); g.fillStyle = gr; g.fill();
    return (SHADE = c);
  };

  // what is on the globe: the rest of the world underneath (names for hover), the covered countries on top, one dot for each small one
  const baseF = GEO.world().filter((f) => !BY.has(f.n)).map((f) => ({i: f.i, n: f.n, sh: GEO.baseShape(f.i)}));
  const baseOf = new Map(GEO.world().map((f) => [f.n, f.i]));
  const dotAt = (window.WORLD_EXTRA && window.WORLD_EXTRA.dots) || {};
  const setD = [], mkD = [];
  C.forEach((c) => {
    const own = GEO.countryShape(c.n), T = own ? GEO.UT : GEO.WT, sh = own || (baseOf.has(c.n) ? GEO.baseShape(baseOf.get(c.n)) : null);
    if (!sh || !sh.rings.length) { const ll = MICRO[c.n] || dotAt[c.n]; if (ll) mkD.push({n: c.n, c, ll, geom: false}); return; }
    const i = GEO.info(T, own ? GEO.countryGeoms(c.n) : GEO.baseGeoms(baseOf.get(c.n)), sh), d = {n: c.n, sh, T, own: !!own, c, area: i.area, tot: i.tot, fb: i.fb, cb: i.cb, cr: i.cr, ll: MICRO[c.n] || LABEL_AT[c.n] || i.ll, rad: Math.sqrt(i.area / Math.PI), nreg: GEO.regionCount(c.n)};
    setD.push(d);
    if (MICRO[c.n] || i.tot < MICRO_AREA) mkD.push({n: c.n, c, ll: d.ll, geom: true, rad: d.rad});
  });
  const byN = new Map(setD.map((d) => [d.n, d]));
  const labD = setD.map((d) => ({c: d.c, ll: d.ll, r: Math.sqrt(d.area), micro: !!MICRO[d.n] || d.tot < MICRO_AREA}));
  mkD.filter((d) => !d.geom).forEach((d) => labD.push({c: d.c, ll: d.ll, r: 0, micro: true}));
  labD.sort((a, b) => b.r - a.r);
  const unit = (ll) => { const l = ll[0] * Math.PI / 180, p = ll[1] * Math.PI / 180; return [Math.cos(p) * Math.cos(l), Math.cos(p) * Math.sin(l), Math.sin(p)]; };
  [...setD, ...baseF].forEach((d) => { d.u = d.sh.cap; });

  // searched regions (outline) and towns (dots), drawn above the countries
  const KMAX = 28;
  let plD = {regions: [], towns: []}, plFor = null;
  const popTxt = (n) => (n >= 1e6 ? (n / 1e6).toFixed(1) + 'M' : n >= 1000 ? Math.round(n / 1000) + 'k' : '');
  const tipPlace = (d) => { const i = CLUES.pinfo(d.kind, d.id), c = BYC.get(d.code); return `<div class="h">${c ? `<span class="fl">${c.flag}</span>` : ''}${esc(d.name)}</div><div class="tp">${d.kind === 'region' ? 'Region' : 'Town'} · ${esc(i ? i.sub : c ? c.short : '')}${i && i.area && d.kind === 'town' ? ' · ☎ ' + esc(i.area) : ''}</div>`; }; // no calling code on a state, no population
  function buildPlaces() {
    plFor = S.hp; const R = window.REGIONS, T = window.TOWNS;
    plD = {regions: [], towns: []};
    if (S.hp && R && (T || !S.hp.towns.length)) {
      plD.regions = S.hp.regions.map((id) => { const r = R[id]; return {kind: 'region', id, name: r.n, code: r.c, ll: [r.x, r.y], sh: GEO.regionShape(id)}; });
      plD.towns = S.hp.towns.map((id) => ({kind: 'town', id, name: T.n[id], code: T.cc[T.c[id]], ll: [T.x[id], T.y[id]], pop: T.p[id]})).filter((d) => Number.isFinite(d.ll[0])); // a town without its position yet joins when its country's file is in
      const hp = S.hp, w = placesFor(hp); if (w) w.then(() => { if (!dead && plFor === hp) { plFor = undefined; schedule(); } });
    }
  }

  /* ---------- drawing ---------- */
  const F = new FG.Frame();
  const STAT = {ms: [], last: 0};
  let mkVis = [], hitBase = [], hitSet = [];
  const strokeWith = (style, w, alpha, draw) => { ctx.beginPath(); draw(); ctx.strokeStyle = style; ctx.lineWidth = w; ctx.globalAlpha = alpha; ctx.stroke(); ctx.globalAlpha = 1; };
  function render() {
    if (dead) return;
    const t0 = performance.now();
    const s = R0 * K, tx = GW / 2 - shift.x, ty = GH / 2 - shift.y;
    proj.translate([tx, ty]).rotate(rot).scale(s);
    F.set(rot, s, tx, ty, GW, GH, 6);
    const ctr = [-rot[0], -rot[1]];
    const moving = dragging || pinch || t0 - lastWheel < 180;
    const fast = moving || t0 - lastAnim < 60; // the globe is moving: one sharp frame follows once it stops
    const L = Math.max(0, GEO.levelFor(s) - (moving ? 1 : 0)); // the level of detail the zoom needs (one coarser while moving)
    const UT = GEO.UT, WT = GEO.WT, VU = UT.lev(L), VW = WT.lev(L);
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    ctx.clearRect(0, 0, GW, GH);
    ctx.lineJoin = 'bevel'; ctx.lineCap = 'butt';
    // sea and graticule
    ctx.beginPath(); ctx.arc(tx, ty, s, 0, 2 * Math.PI); ctx.fillStyle = COL.sea; ctx.fill(); ctx.strokeStyle = COL.line2; ctx.lineWidth = 1; ctx.stroke();
    strokeWith(COL.line, 0.5, 0.6, () => FG.drawLineSet(GRAT, F, ctx));
    // the rest of the world, grey
    ctx.fillStyle = COL.ctx; hitBase = []; hitSet = [];
    const baseOn = baseF.filter((d) => FG.capVis(F, d.sh.cap));
    for (const d of baseOn) { const p = new Path2D(); if (FG.shapePath(WT, VW, F, d.sh, p, d3path)) { ctx.fill(p, 'evenodd'); hitBase.push([d, p]); } }
    const pb = FG.newPass();
    strokeWith(COL.surface, 0.5, 1, () => { for (const d of baseOn) FG.arcLines(WT, VW, F, d.sh.border, ctx, pb); });
    // the covered countries, coloured by driving side; dimmed ones fainter
    const groups = new Map();
    for (const d of setD) {
      if (!FG.capVis(F, d.sh.cap)) continue;
      if (d.own && !fast && GEO.levelFor(s) >= GEO.TOP) GEO.load(d.n); // zoomed in far: the finest borders of the countries in view
      const a = d.off ? 0.2 : d.wk ? 0.5 : 1, key = (sideOf(d.c) === 'L' ? 'L' : 'R') + a;
      if (!groups.has(key)) groups.set(key, {col: '#cfe6d3', a, list: []});
      groups.get(key).list.push([d, null, d.own ? VU : VW]);
    }
    for (const g of groups.values()) {
      ctx.fillStyle = g.col; ctx.globalAlpha = g.a;
      for (const it of g.list) { const p = new Path2D(); if (FG.shapePath(it[0].T, it[2], F, it[0].sh, p, d3path)) { ctx.fill(p, 'evenodd'); hitSet.push([it[0], p]); } }
    }
    ctx.globalAlpha = 1;
    // region lines: only for the open country, once it is big enough on screen (faint); then country borders, thicker (1.5) around a country showing its regions
    const lined = (d) => d.own && d.n === S.sel && d.nreg > 1 && d.rad * s > REGION_PX && GEO.hasRegions(d.n);
    const pr = FG.newPass();
    strokeWith(COL.surface, 0.55, 0.6, () => { for (const g of groups.values()) for (const [d] of g.list) if (lined(d)) FG.arcLines(UT, VU, F, GEO.innerOf(d.n), ctx, pr); });
    for (const a of [1, 0.5, 0.2]) for (const w of [0.8, 1.5]) {
      const pu = FG.newPass(), pw = FG.newPass();
      strokeWith(COL.surface, w, a, () => { for (const g of groups.values()) if (g.a === a) for (const [d, , V] of g.list) if ((lined(d) ? 1.5 : 0.8) === w) FG.arcLines(d.T, V, F, d.sh.border, ctx, d.own ? pu : pw); });
    }
    // shading
    ctx.drawImage(shadeImg(), tx - s, ty - s, 2 * s, 2 * s);
    // hover and selection outlines, hovered region
    ctx.lineJoin = 'round';
    const outline = (d, w) => { if (d && FG.capVis(F, d.sh.cap)) strokeWith(COL.focus, w, 1, () => FG.arcLines(d.T, d.own ? VU : VW, F, d.sh.border, ctx, 0)); };
    const hd = byN.get(S.hover), sd = byN.get(S.sel);
    if (hd && S.hover !== S.sel) outline(hd, 1.8);
    outline(sd, 3);
    if (hrg) { const sh = GEO.regionShape(hrg.r); if (sh) { const p = new Path2D(); if (FG.shapePath(UT, VU, F, sh, p, d3path)) { ctx.fillStyle = 'rgba(255,255,255,.28)'; ctx.fill(p, 'evenodd'); strokeWith(COL.focus, 1.6, 1, () => FG.arcLines(UT, VU, F, sh.border, ctx, 0)); } } }
    // searched regions and towns
    for (const d of plD.regions) {
      d.p = null;
      if (d.sh) { const p = new Path2D(); if (FG.shapePath(UT, VU, F, d.sh, p, d3path)) { d.p = p; strokeWith(COL.text, 2.2, 1, () => FG.arcLines(UT, VU, F, d.sh.border, ctx, 0)); } } // a selected state: its own border, no fill
      else if (d3.geoDistance(d.ll, ctr) < 1.5) { const q = proj(d.ll); if (q) { const p = new Path2D(); p.arc(q[0], q[1], 4.5, 0, 2 * Math.PI); d.p = p; ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.fill(p); ctx.strokeStyle = COL.text; ctx.lineWidth = 1.7; ctx.stroke(p); } }
    }
    for (const d of plD.towns) {
      d.x = null; const q = d3.geoDistance(d.ll, ctr) < 1.5 ? proj(d.ll) : null; if (!q) continue;
      d.x = q[0]; d.y = q[1]; d.r = d.pop >= 100000 ? 5 : 4;
      ctx.beginPath(); ctx.arc(d.x, d.y, d.r, 0, 2 * Math.PI); ctx.fillStyle = '#fff'; ctx.fill(); ctx.strokeStyle = COL.text; ctx.lineWidth = 2; ctx.stroke();
    }
    // dots for the small countries
    mkVis = [];
    for (const d of mkD) {
      const q = d3.geoDistance(d.ll, ctr) < 1.5 && (!d.geom || K < 3 || d.rad * s < 7) ? proj(d.ll) : null; if (!q) continue; // keep the dot while the shape itself is too small to click
      d.x = q[0]; d.y = q[1]; mkVis.push(d);
      ctx.globalAlpha = d.off ? 0.2 : d.wk ? 0.5 : 1;
      ctx.beginPath(); ctx.arc(d.x, d.y, 4.6, 0, 2 * Math.PI); ctx.fillStyle = '#ffffff'; ctx.fill(); ctx.strokeStyle = '#5f6368'; ctx.lineWidth = 1.4; ctx.stroke();
    }
    ctx.globalAlpha = 1;
    // names: searched places first, then countries biggest first; skip anything that would overlap an earlier one
    const boxes = [];
    const fits = (x, y, w) => !boxes.some((b) => Math.abs(b.x - x) < (b.w + w) / 2 + 5 && Math.abs(b.y - y) < 13);
    const named = new Set(); let nl = 0;
    const nk = isMobile() ? 0.82 : 1, nfs = Math.round(11 * nk * 10) / 10; // every name one size (as map.js), smaller on a phone
    const text = (t, x, y, font, sw, a) => { ctx.font = font; ctx.globalAlpha = a; ctx.lineWidth = sw; ctx.strokeText(t, x, y); ctx.fillText(t, x, y); };
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.strokeStyle = COL.surface; ctx.fillStyle = COL.text;
    plD.regions.concat(plD.towns).forEach((d) => {
      if (nl >= 16 || (d.kind === 'town' && named.has(d.name)) || d3.geoDistance(d.ll, ctr) > 1.2) return; // a town named like its region is labelled once
      const p = proj(d.ll); if (!p) return;
      const w = d.name.length * 6.8 * nk, y = d.kind === 'town' ? p[1] - 12 : p[1];
      if (fits(p[0], y, w)) { text(d.name, p[0], y, `700 ${nfs}px ${FONT}`, 3.5, 1); boxes.push({x: p[0], y, w}); if (d.kind === 'region') named.add(d.name); nl++; }
    });
    labD.forEach((d) => {
      if (d3.geoDistance(d.ll, ctr) > 1.15) return;
      const p = proj(d.ll); if (!p) return;
      const nm = labelName(d.c.n), w = nm.length * 6.1 * nk, px = d.r * s * 1.1;
      if (d.micro ? K < 2.4 : px * 1.45 < w) return;
      const x = d.micro ? p[0] + 9 + w / 2 : p[0];
      if (fits(x, p[1], w)) { text(nm, x, p[1], `600 ${nfs}px ${FONT}`, 3, d.off ? 0.3 : d.wk ? 0.6 : 0.92); boxes.push({x, y: p[1], w}); }
    });
    ctx.globalAlpha = 1;
    STAT.last = performance.now() - t0; STAT.ms.push(STAT.last); if (STAT.ms.length > 400) STAT.ms.shift();
    if (fast) { clearTimeout(settleT); settleT = setTimeout(schedule, 200); } // one sharp frame once the movement stops (and paths for the pointer)
    window.__globeReady = true;
    syncZoomUI();
  }
  let syncZoomUI = () => {}, stopGlide = () => {}; // set by the zoom slider below
  const schedule = () => { if (!raf && !dead) raf = requestAnimationFrame(() => { raf = 0; render(); }); };
  let pend = false; // animations (d3 timers already run inside the frame): draw once at the end of this frame's callbacks
  const now = () => { lastAnim = performance.now(); if (!pend) { pend = true; queueMicrotask(() => { pend = false; if (raf) { cancelAnimationFrame(raf); raf = 0; } render(); }); } };

  // movement: drag to rotate, zoom buttons, Ctrl/⌘ + wheel
  function fly(lon, lat, k2, ms) {
    sel3.interrupt(); stopGlide();
    const r0 = rot.slice(), tgt = [-lon, -lat, 0];
    const dl = ((((tgt[0] - r0[0] + 540) % 360) + 360) % 360) - 180;
    const ir = d3.interpolate(r0, [r0[0] + dl, tgt[1], 0]), ik = d3.interpolateNumber(K, k2);
    if (ms <= 0 || reduceMotion()) { rot = ir(1); K = ik(1); schedule(); return; }
    sel3.transition().duration(ms).ease(d3.easeCubicInOut).tween('globe', () => (t) => { rot = ir(t); K = ik(t); now(); });
  }
  function slide(t, ms) { // makes room for the Key Card (beside it on desktop, above it on phones)
    sel3.interrupt('shift');
    if (ms <= 0 || reduceMotion()) { shift = {x: t.x, y: t.y}; schedule(); return; }
    const ix = d3.interpolateNumber(shift.x, t.x), iy = d3.interpolateNumber(shift.y, t.y);
    sel3.transition('shift').duration(ms).ease(d3.easeCubicInOut).tween('shift', () => (u) => { shift = {x: ix(u), y: iy(u)}; now(); });
  }
  const wantShift = () => {
    if (!S.sel) return {x: 0, y: 0};
    if (isMobile() && sideCard()) return {x: Math.round(($('#card').offsetWidth + 16) / 2), y: 0};
    if (isMobile()) return {x: 0, y: Math.round(Math.min($('#card').offsetHeight, innerHeight * 0.55) / 2)};
    if (immersive()) { const f = freeSpace(); return {x: Math.round((f.r - f.l) / 2), y: 0}; } // between the glass sidebar and the Key Card
    return {x: Math.min(CARD_W / 2, Math.max(0, GW / 2 - R0 * 0.7)), y: 0};
  };
  const kFor = (area) => (area < 0.0004 ? 4.8 : area < 0.002 ? 3.4 : area < 0.008 ? 2.3 : area < 0.03 ? 1.8 : area < 0.1 ? 1.4 : 1.1);
  function flyToCountry(name) { // turn and zoom until the whole country fills the space beside the Key Card, its region lines showing
    const d = byN.get(name) || mkD.find((x) => x.n === name); if (!d) return;
    if (!d.fb || MICRO[d.n]) { fly(d.ll[0], d.ll[1], d.area == null ? 4.8 : kFor(d.area), 750); return; }
    let [[w, so], [e, n]] = d.fb; if (e < w) e += 360; // across the date line
    const ctr = [((w + e) / 2 + 540) % 360 - 180, (so + n) / 2];
    let th = 0; [[w, so], [e, n], [w, n], [e, so], [ctr[0], so], [ctr[0], n]].forEach((q) => { th = Math.max(th, d3.geoDistance(ctr, q)); });
    const f = freeSpace(), room = isMobile() && sideCard() ? Math.min(GW - 2 * wantShift().x, GH) / 2 : isMobile() ? Math.min(GW, GH - 2 * wantShift().y) / 2 : immersive() ? Math.min(GW - f.l - f.r, GH) / 2 : Math.min(GW - 2 * wantShift().x, GH) / 2; // pixels from the centre of the free space to its nearest edge
    fly(ctr[0], ctr[1], clamp(0.86 * room / (R0 * Math.sin(Math.min(th, 1.45))), 1, KMAX), 750);
  }
  const home = () => fly(-GLOBE_HOME[0], -GLOBE_HOME[1], 1, 750);
  let d0 = null;
  let pinch = null; // two fingers on the globe: {d: finger distance at the start, k: zoom at the start}
  const fingerGap = (t) => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
  cv.addEventListener('touchstart', (e) => {
    if (e.touches.length === 2) { sel3.interrupt(); pinch = {d: fingerGap(e.touches) || 1, k: K}; dragging = true; hideTip(); setRegion(null); }
  }, {passive: true});
  cv.addEventListener('touchmove', (e) => {
    if (!pinch || e.touches.length !== 2) return;
    e.preventDefault();
    stopGlide(); K = clamp(pinch.k * fingerGap(e.touches) / pinch.d, 0.85, KMAX); schedule();
  }, {passive: false});
  const endPinch = (e) => { if (pinch && e.touches.length < 2) { pinch = null; dragging = false; schedule(); } };
  cv.addEventListener('touchend', endPinch); cv.addEventListener('touchcancel', endPinch);
  sel3.call(d3.drag().clickDistance(5)
    .filter((e) => !e.button && !(e.touches && e.touches.length > 1)) // a second finger is a pinch, not a drag
    .on('start', (e) => { sel3.interrupt(); d0 = {x: e.x, y: e.y, rot: rot.slice()}; })
    .on('drag', (e) => {
      if (pinch) { d0 = {x: e.x, y: e.y, rot: rot.slice()}; return; } // the globe holds still while zooming
      if (!dragging) { dragging = true; hideTip(); setHover(null); setRegion(null); cv.classList.add('grabbing'); }
      const k = 57.3 / (R0 * K);
      rot = [d0.rot[0] + (e.x - d0.x) * k, clamp(d0.rot[1] - (e.y - d0.y) * k, -85, 85), 0];
      schedule();
    })
    .on('end', () => { if (!pinch) dragging = false; cv.classList.remove('grabbing'); schedule(); }));
  cv.addEventListener('wheel', (e) => {
    if (!(e.ctrlKey || e.metaKey)) return;
    e.preventDefault(); stopGlide(); lastWheel = performance.now(); K = clamp(K * Math.exp(-e.deltaY * 0.01), 0.85, KMAX); schedule();
  }, {passive: false});
  const zoomBy = (f) => fly(-rot[0], -rot[1], clamp(K * f, 0.85, KMAX), 220);
  // zoom slider: 0% = the whole globe, 100% = the closest zoom; log scale, glided towards the thumb frame by frame
  const ZS = $('#g-zs'), ZP = $('#g-zp'), kLo = 0.85, toPct = (k) => clamp(100 * Math.log(k / kLo) / Math.log(KMAX / kLo), 0, 100), toK = (p) => kLo * Math.pow(KMAX / kLo, p / 100);
  let kTarget = null, kRaf = 0, kDrag = false, lastPct = -1, kAnchor = null;
  const kFocus = () => { const RG = window.REGIONS; if (S.hp && RG && S.hp.regions.length) { const r = RG[S.hp.regions[0]]; return [r.x, r.y]; } const d = S.sel && (byN.get(S.sel) || mkD.find((x) => x.n === S.sel)); return d ? d.ll : null; };
  const showPct = (p) => { ZS.value = p.toFixed(1); ZP.textContent = Math.round(p) + '%'; ZS.style.setProperty('--p', p.toFixed(1) + '%'); lastPct = p; document.getElementById('stage').classList.toggle('zoomed', p >= 6); }; // the title only shows at the whole-globe view, 0–5% (index.html)
  const kStep = () => {
    kRaf = 0; if (kTarget == null) return; const d = kTarget - K;
    if (kAnchor) { const t0 = [-kAnchor[0], -kAnchor[1]], dl = ((((t0[0] - rot[0] + 540) % 360) + 360) % 360) - 180; rot = [rot[0] + dl * 0.38, rot[1] + (t0[1] - rot[1]) * 0.38, 0]; }
    if (Math.abs(d) < K * 0.002 || reduceMotion()) { K = kTarget; kTarget = null; } else { K += d * 0.38; kRaf = requestAnimationFrame(kStep); }
    lastAnim = performance.now(); render();
  };
  ZS.addEventListener('input', () => { const p = +ZS.value; showPct(p); sel3.interrupt(); if (kTarget == null) kAnchor = kFocus(); kTarget = toK(p); if (!kRaf) kRaf = requestAnimationFrame(kStep); });
  ZS.addEventListener('keydown', (e) => { // keys move in useful steps (the fine 0.1% step is for dragging)
    const st = {ArrowRight: 5, ArrowUp: 5, ArrowLeft: -5, ArrowDown: -5, PageUp: 20, PageDown: -20, Home: -100, End: 100}[e.key]; if (st == null) return;
    e.preventDefault(); e.stopPropagation(); ZS.value = clamp(+ZS.value + st, 0, 100); ZS.dispatchEvent(new Event('input'));
  });
  ZS.addEventListener('pointerdown', () => { kDrag = true; });
  ['pointerup', 'pointercancel', 'change'].forEach((t) => ZS.addEventListener(t, () => { kDrag = false; }));
  stopGlide = () => { kTarget = null; cancelAnimationFrame(kRaf); kRaf = 0; };
  syncZoomUI = () => { if (kDrag || kTarget != null) return; const p = toPct(K); if (Math.abs(p - lastPct) > 0.05) showPct(p); }; // called after every frame
  $('#g-in').onclick = () => zoomBy(1.5);
  $('#g-out').onclick = () => zoomBy(1 / 1.5);
  $('#g-eu').onclick = () => goBack();
  $('#g-globe').onclick = () => { resetAll(); home(); };

  // hover and click: the canvas is one element, so the pointer is matched against what the last frame drew (topmost first)
  function setRegion(q) { if ((q && q.r) !== (hrg && hrg.r)) { hrg = q; schedule(); } else if (q) hrg = q; }
  function setHover(n) { if (S.hover !== n) { S.hover = n; schedule(); pkHover(n); } }
  const regionLine = (q) => { // what the sheet says about the region under the pointer
    const R = window.REGIONS && window.REGIONS[q.r]; if (!R || (q.c && R.c !== q.c)) return ''; // never label a region of another country
    return `<div class="tp">${esc(R.n)}${R.e && R.e !== R.n ? ' (' + esc(R.e) + ')' : ''}${R.i ? ' · ' + esc(R.i) : ''}</div>${BIO.tip(R)}`;
  };
  const tipOf = (c, q) => `<div class="h"><span class="fl">${c.flag}</span>${esc(c.short)}</div>${q ? regionLine(q) : ''}${S.why && S.why.get(c.n) ? `<div class="tp">${esc(S.why.get(c.n))}</div>` : ''}`;
  const regionUnder = (ll, d) => { // the region under the pointer: only in the open country, once it is big enough on screen for regions to be readable
    if (d.n !== S.sel || !window.REGIONS || !(d.nreg > 1) || d.rad * R0 * K <= REGION_PX) return null;
    const q = GEO.regionAt(d.n, ll);
    return q ? Object.assign({c: d.c.code}, q) : null;
  };
  const inPath = (p, x, y) => ctx.isPointInPath(p, x * DPR, y * DPR, 'evenodd');
  function hitAt(x, y) {
    if (Math.hypot(x - F.tx, y - F.ty) > F.s) return null;
    for (let i = mkVis.length - 1; i >= 0; i--) { const d = mkVis[i]; if ((x - d.x) ** 2 + (y - d.y) ** 2 <= 31) return {k: 'mk', d}; }
    for (const d of plD.towns) if (d.x != null && (x - d.x) ** 2 + (y - d.y) ** 2 <= (d.r + 2) ** 2) return {k: 'pl', d};
    for (const d of plD.regions) if (d.p && inPath(d.p, x, y)) return {k: 'pl', d};
    const ll = proj.invert([x, y]); if (!ll || !isFinite(ll[0])) return null;
    const u = unit(ll), near = (d) => u[0] * d.u[0] + u[1] * d.u[1] + u[2] * d.u[2] >= d.u[5] - 1e-6;
    for (const [d, p] of hitSet) if (near(d) && inPath(p, x, y)) return {k: 'set', d, ll};
    for (const [d, p] of hitBase) if (near(d) && inPath(p, x, y)) return {k: 'base', d};
    return null;
  }
  const local = (e) => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  let lastHit = null, intent = 0, intentN = null;
  cv.addEventListener('pointermove', (e) => {
    if (dragging || pinch || e.pointerType === 'touch') return;
    const [x, y] = local(e), h = hitAt(x, y); lastHit = h;
    cv.classList.toggle('pt', !!h && h.k !== 'base');
    if (!h || (h.k !== 'mk' && h.k !== 'set')) { clearTimeout(intent); intentN = null; }
    if (!h) { setHover(null); setRegion(null); hideTip(); return; }
    if (h.k === 'mk' || h.k === 'set') {
      if (intentN !== h.d.c.n) { const n = intentN = h.d.c.n; clearTimeout(intent); intent = setTimeout(() => openCountryData(n), 200); } // resting on a country: fetch its region data now, so it is there when it is opened
      setHover(h.d.c.n);
      const q = h.k === 'set' ? regionUnder(h.ll, h.d) : null; setRegion(q);
      if (e.pointerType === 'mouse') showTip(tipOf(h.d.c, q), e);
    } else {
      setHover(null); setRegion(null);
      if (e.pointerType === 'mouse') showTip(h.k === 'pl' ? tipPlace(h.d) : `<div class="h">${esc(h.d.n)}</div><div class="tp">Not on the list of ${C.length} destinations</div>`, e);
    }
  });
  cv.addEventListener('pointerleave', () => { lastHit = null; setHover(null); setRegion(null); hideTip(); });
  cv.addEventListener('click', (e) => {
    const [x, y] = local(e), h = hitAt(x, y);
    if (!h) { if (S.sel) { hideTip(); select(null); } return; } // a click off the globe or on the open sea closes the Key Card
    if (h.k === 'mk' || h.k === 'set') pick(h.d.c.n, e);
    else if (h.k === 'pl') { const c = BYC.get(h.d.code); if (c) pick(c.n, e); }
    else { hideTip(); msg(`${h.d.n} isn't one of the ${C.length} countries on the sheet.`); }
  });

  function paint() {
    if (S.hp !== plFor) buildPlaces();
    setD.forEach((d) => { const l = level(d.c); d.off = l === 0; d.wk = l === 1; });
    mkD.forEach((d) => { const l = level(d.c); d.off = l === 0; d.wk = l === 1; });
    labD.forEach((d) => { const l = level(d.c); d.off = l === 0; d.wk = l === 1; });
    schedule();
  }
  const selHasPlaces = () => !!S.sel && plD.regions.concat(plD.towns).some((d) => { const c = BYC.get(d.code); return c && c.n === S.sel; }); // keep the zoomed place in view when its country opens
  function update() {
    const ws = wantShift(); if (Math.abs(ws.x - shiftTarget.x) + Math.abs(ws.y - shiftTarget.y) > 0.5) { shiftTarget = ws; slide(ws, 450); }
    paint();
    if (S.sel !== lastSel) { lastSel = S.sel; if (S.sel && !selHasPlaces()) flyToCountry(S.sel); }
  }

  GEO.warm(() => dead); // the finer and coarser copies of the map are made quietly once the page is up
  const onFull = () => { if (!dead) { plFor = undefined; paint(); } }; GEO.onFull.push(onFull); // region shapes for searched regions arrive with their country's file
  // arrival: spin in from the Americas on the first visit
  shiftTarget = wantShift(); shift = {x: shiftTarget.x, y: shiftTarget.y};
  if (!GLOBE_SEEN && !S.sel && !reduceMotion()) { rot = [95, -12, 0]; K = 0.9; render(); fly(-GLOBE_HOME[0], -GLOBE_HOME[1], 1, 1900); }
  if (!GLOBE_SEEN) msg(window.matchMedia('(pointer: coarse)').matches ? 'Drag to turn · pinch to zoom · tap a country' : 'Drag to rotate · click a country · Ctrl/⌘ + scroll to zoom', 6500);
  GLOBE_SEEN = true;
  let ro = null;
  if (window.ResizeObserver) { ro = new ResizeObserver(() => { if (wrap.clientWidth !== lastW || wrap.clientHeight !== lastH) { layout(); shiftTarget = wantShift(); shift = {x: shiftTarget.x, y: shiftTarget.y}; render(); } }); ro.observe(wrap); }
  let focused = false; // true while the globe is zoomed to fit search results
  let focusTok = 0;
  function focusOn(names, pl, go) { // turn and zoom so every match is in view: regions and towns when there are some, else countries
    const tok = ++focusTok, w = go ? null : placesFor(pl);
    if (w) { w.then(() => { if (!dead && tok === focusTok && S.hp === pl) focusOn(names, pl, true); }); return; } // first their countries' files
    const pts = [];
    if (pl) {
      const R = window.REGIONS, T = window.TOWNS;
      pl.regions.forEach((id) => { const g = GEO.regionGeom(id); if (g) { const [[w, so], [e, n]] = d3.geoBounds(g); pts.push([w, so], [e, n], [w, n], [e, so]); } else pts.push([R[id].x, R[id].y]); });
      pl.towns.forEach((id) => { if (Number.isFinite(T.x[id])) pts.push([T.x[id], T.y[id]]); });
    }
    const ds = pts.length ? [] : names.map((n) => byN.get(n) || mkD.find((x) => x.n === n)).filter(Boolean);
    if (!pts.length && !ds.length) { if (focused) { focused = false; if (!S.sel) home(); } return; }
    focused = true;
    const all = pts.length ? pts : ds.map((d) => d.ll);
    const ctr = all.length === 1 ? all[0] : d3.geoCentroid({type: 'MultiPoint', coordinates: all});
    let th = 0; all.forEach((q) => { th = Math.max(th, d3.geoDistance(ctr, q)); });
    const pad = pts.length ? 0.025 : ds.length === 1 && ds[0].area ? Math.sqrt(ds[0].area / Math.PI) + 0.04 : 0.07;
    const k = clamp((pts.length ? 1.15 : 0.76) / Math.sin(Math.min(th + pad, 1.45)), 1, pts.length ? (pl.regions.length ? 16 : 9) * Math.min(2, 380 / R0) : 4.4); // small screens can zoom further for the same picture
    fly(ctr[0], ctr[1], k, 800);
  }
  const camera = () => ({rot: rot.slice(), k: K}), flyCam = (q) => { if (q && q.rot) fly(-q.rot[0], -q.rot[1], q.k, 700); };
  return {update, focusOn, home, fitCountry: flyToCountry, camera, flyCam, stat: STAT, destroy() { dead = true; GEO.onFull.splice(GEO.onFull.indexOf(onFull), 1); if (ro) ro.disconnect(); if (mq.removeEventListener) mq.removeEventListener('change', onScheme); sel3.interrupt(); sel3.interrupt('shift'); clearTimeout(msgT); clearTimeout(settleT); if (raf) cancelAnimationFrame(raf); hideTip(); }};
}
