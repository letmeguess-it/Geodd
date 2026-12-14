/* Layer registry and tile compositor (Phase 0 of the imagery plan).
   - Registry: an extra raster layer is a MapLibre custom protocol (name://z/x/y) whose tiles we make in the page. Its data file
     loads on first use (lazyScript), so nothing is fetched before the globe first draws. Its corner credit comes from credits.js.
     The land colours (lc://, landcover.js) were the first such layer; they were removed on 15 Dec (satellite imagery is the base).
   - Compositor: blends one or more decoded tiles pixel by pixel, with each pixel's longitude and latitude at hand, and returns
     a PNG for MapLibre. Phase 1's day/night line is built on it.
   - Tile maths: web-mercator tile pixel -> lon/lat. Longitude depends only on the column and latitude only on the row, so a
     tile needs one row of longitudes and one column of latitudes, not one per pixel.
   - ?debug=grid in the address adds a test layer: a red line every 10 degrees, drawn from the tile maths alone, to be compared
     by eye with MapLibre's own graticule-free map, and by the gate test (LAYERS.selfTest) with MapLibre's MercatorCoordinate.
   Exposes window.LAYERS. */
(function () {
  'use strict';
  const R2D = 180 / Math.PI;
  const reg = new Map(), scripts = new Map();
  let protoOK = false;

  /* ---------- tile maths ---------- */
  // pixel centres: px, py in 0..size-1; the result is in degrees
  const lonAt = (z, x, px, size) => ((x + (px + 0.5) / size) / Math.pow(2, z)) * 360 - 180;
  const latAt = (z, y, py, size) => { const n = Math.PI * (1 - 2 * ((y + (py + 0.5) / size) / Math.pow(2, z))); return R2D * Math.atan(Math.sinh(n)); };
  function tileLonLat(z, x, y, size) {
    const lon = new Float64Array(size), lat = new Float64Array(size);
    for (let i = 0; i < size; i++) { lon[i] = lonAt(z, x, i, size); lat[i] = latAt(z, y, i, size); }
    return {lon, lat};
  }

  /* ---------- loading ---------- */
  // a classic script that defines a global, added once; resolves when it has run (or failed: the layer then has no tiles)
  function lazyScript(src, ready) {
    if (ready && ready()) return Promise.resolve();
    if (scripts.has(src)) return scripts.get(src);
    const p = new Promise((ok) => { const el = document.createElement('script'); el.src = src; el.onload = ok; el.onerror = ok; document.head.appendChild(el); });
    scripts.set(src, p); return p;
  }
  const b64buf = (b64) => { const bin = atob(b64), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return u.buffer; };
  const decode = (buf) => createImageBitmap(new Blob([buf]));

  /* ---------- compositor ---------- */
  const canvas = (s) => (typeof OffscreenCanvas === 'function' ? new OffscreenCanvas(s, s) : Object.assign(document.createElement('canvas'), {width: s, height: s}));
  const toPNG = (c) => (c.convertToBlob ? c.convertToBlob({type: 'image/png'}) : new Promise((ok) => c.toBlob(ok, 'image/png'))).then((b) => b.arrayBuffer());
  // inputs: decoded images (ImageBitmap or null), each drawn to fill the tile; blend(lon, lat, ins, i, out) writes out[i..i+3]
  // from the inputs' RGBA arrays at the same index. Returns PNG bytes.
  async function compose({z, x, y, size = 256, inputs = [], blend}) {
    const c = canvas(size), g = c.getContext('2d', {willReadFrequently: true});
    const ins = inputs.map((im) => { if (!im) return null; g.clearRect(0, 0, size, size); g.drawImage(im, 0, 0, size, size); return g.getImageData(0, 0, size, size).data; });
    const img = g.createImageData(size, size), out = img.data, {lon, lat} = tileLonLat(z, x, y, size);
    for (let py = 0; py < size; py++) { const la = lat[py]; for (let px = 0; px < size; px++) blend(lon[px], la, ins, 4 * (py * size + px), out); }
    g.putImageData(img, 0, 0);
    return toPNG(c);
  }

  /* ---------- the sun (Phase 1, Night view) ---------- */
  // the point on Earth where the sun is overhead at a moment (NOAA's general solar position formulas: declination and the
  // equation of time from the fractional year; good to about half a degree, plenty for a day/night line at globe scale)
  function sun(date) {
    const d = date || new Date();
    const start = Date.UTC(d.getUTCFullYear(), 0, 1), doy = Math.floor((d.getTime() - start) / 864e5); // 0 on 1 January
    const hours = d.getUTCHours() + d.getUTCMinutes() / 60 + d.getUTCSeconds() / 3600;
    const leap = (y) => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
    const g = (2 * Math.PI / (leap(d.getUTCFullYear()) ? 366 : 365)) * (doy + (hours - 12) / 24);
    const eqt = 229.18 * (0.000075 + 0.001868 * Math.cos(g) - 0.032077 * Math.sin(g) - 0.014615 * Math.cos(2 * g) - 0.040849 * Math.sin(2 * g)); // minutes
    const dec = 0.006918 - 0.399912 * Math.cos(g) + 0.070257 * Math.sin(g) - 0.006758 * Math.cos(2 * g) + 0.000907 * Math.sin(2 * g) - 0.002697 * Math.cos(3 * g) + 0.00148 * Math.sin(3 * g);
    let lon = -15 * (hours - 12 + eqt / 60); lon = ((lon + 540) % 360) - 180;
    return {lat: dec * R2D, lon};
  }
  // the sun's height above the horizon (degrees) at lon/lat, for a sun from sun()
  const sunHeight = (s, lon, lat) => { const p = lat / R2D, d = s.lat / R2D; return R2D * Math.asin(Math.max(-1, Math.min(1, Math.sin(p) * Math.sin(d) + Math.cos(p) * Math.cos(d) * Math.cos((lon - s.lon) / R2D)))); };

  /* ---------- registry ---------- */
  // spec: {id, protocol, tileSize, maxzoom, load(): Promise, tile({z, x, y}): Promise<ArrayBuffer>}
  function register(spec) {
    reg.set(spec.id, spec);
    if (window.CREDITS) CREDITS.markShown(spec.id);
    window.dispatchEvent(new CustomEvent('geo-layers', {detail: {id: spec.id}}));
    if (protoOK) addProto(spec);
    return source(spec.id);
  }
  function addProto(spec) {
    if (spec._proto) return; spec._proto = true;
    maplibregl.addProtocol(spec.protocol, async (params) => {
      if (spec.load) await spec.load();
      const m = /^[a-z]+:\/\/(\d+)\/(\d+)\/(\d+)/.exec(params.url);
      if (!m) throw new Error('bad tile address ' + params.url);
      const data = await spec.tile({z: +m[1], x: +m[2], y: +m[3], url: params.url});
      if (!data) throw new Error('no tile ' + params.url);
      return {data};
    });
  }
  // called by map.js once MapLibre is there: every layer registered so far gets its protocol
  function ready() { if (protoOK || !window.maplibregl || !maplibregl.addProtocol) return protoOK; protoOK = true; reg.forEach(addProto); return true; }
  function source(id) {
    const s = reg.get(id); if (!s) return null;
    return {type: 'raster', tiles: [s.protocol + '://{z}/{x}/{y}'], tileSize: s.tileSize || 256, maxzoom: s.maxzoom == null ? 6 : s.maxzoom,
      attribution: window.CREDITS ? CREDITS.attr(id) : ''};
  }

  /* ---------- test grid (?debug=grid) ---------- */
  const debug = /[?&]debug=grid\b/.test(location.search);
  if (debug) {
    register({id: 'debug-grid', protocol: 'dbg', tileSize: 256, maxzoom: 8,
      tile: ({z, x, y}) => {
        const size = 256, step = 10, ppd = (size * Math.pow(2, z)) / 360; // pixels per degree of longitude
        return compose({z, x, y, size, blend: (lo, la, ins, i, out) => {
          // distance in pixels to the nearest 10° line: a degree of longitude is ppd pixels wide everywhere on a mercator tile,
          // a degree of latitude is ppd / cos(lat) pixels tall
          const dlo = Math.abs(lo / step - Math.round(lo / step)) * step * ppd;
          const dla = Math.abs(la / step - Math.round(la / step)) * step * ppd / Math.cos(la / R2D);
          if (dlo < 0.75 || dla < 0.75) { out[i] = 220; out[i + 1] = 30; out[i + 2] = 30; out[i + 3] = 230; } else { out[i + 3] = 0; }
        }});
      }});
  }

  /* ---------- gate test: our tile maths against MapLibre's own MercatorCoordinate ---------- */
  function selfTest(n = 1000) {
    if (!window.maplibregl || !maplibregl.MercatorCoordinate) return {ok: false, why: 'MapLibre not loaded'};
    let worst = 0, seed = 12345; const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
    for (let k = 0; k < n; k++) {
      const z = Math.floor(rnd() * 12), N = Math.pow(2, z), x = Math.floor(rnd() * N), y = Math.floor(rnd() * N), px = Math.floor(rnd() * 256), py = Math.floor(rnd() * 256);
      const ours = [lonAt(z, x, px, 256), latAt(z, y, py, 256)];
      const ml = new maplibregl.MercatorCoordinate((x + (px + 0.5) / 256) / N, (y + (py + 0.5) / 256) / N).toLngLat();
      worst = Math.max(worst, Math.abs(ours[0] - ml.lng), Math.abs(ours[1] - ml.lat));
    }
    return {ok: worst < 0.01, points: n, worstDegrees: worst};
  }

  // a layer served as plain tile files (no protocol): only its credit needs noting
  function shown(id) { if (window.CREDITS && !CREDITS.isShown(id)) { CREDITS.markShown(id); window.dispatchEvent(new CustomEvent('geo-layers', {detail: {id}})); } }

  window.LAYERS = {register, shown, sun, sunHeight, ready, source, all: () => Object.fromEntries(reg), has: (id) => reg.has(id), lazyScript, b64buf, decode, compose, tileLonLat, lonAt, latAt, selfTest, debug};
})();
