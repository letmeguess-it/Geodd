/* The globe on MapLibre GL: a real map underneath (OpenStreetMap data from OpenFreeMap, styled to look like the
   GeoGuessr result map), our countries, regions, searched places and selection drawn on top.
   - Zoomed out it is a clean globe; zoomed in it turns into a flat street map. Colours follow Google Maps (the map GeoGuessr shows), with
     NASA satellite imagery as the base (14 Dec: our own land colours are gone). Countries the search or the Right / Left filter leaves out are greyed.
   - Our shapes come from the same topology as before (geo_lite.js / borders/<CC>.js through GEO in globe-view.js), turned into GeoJSON once
     and cut at the date line.
   - If the map tiles cannot be reached (offline), the page still works: our own country shapes are drawn as land on a blue sea.
   - 3D view ("3D view" in the sidebar, off by default): the camera tilts as you zoom in (flat at globe zoom), the ground is raised from
     a second elevation source, buildings stand up from zoom 14, and the globe gets an atmosphere.
   - MapLibre 6 is an ES module: maplibre-boot.js puts it on window.maplibregl before this file's code runs (index.html).
   Exposes window.mountMapGlobe(host) with the same interface as the canvas globe: {update, focusOn, home, stat, destroy}. */
(function () {
  'use strict';
  const TILES = 'https://tiles.openfreemap.org/planet';
  const GLYPHS = 'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf';
  // colours of the base map, close to the map GeoGuessr shows after a guess
  // colours sampled from Google Maps (the map GeoGuessr shows): sea #6ad1e5, land #faf7f2, desert #f4efe3, greens #d9eddc → #90e0bc
  const P = {
    // water and land cover in strong colours (seas deep blue, forests green, deserts sand-yellow, ice blue-white), so each reads at a glance
    land: '#faf7f2', water: '#17375c', waterText: '#1d5f86', wood: '#86d39c', forest: '#4fb878', grass: '#a9e2a2', park: '#7fd396', sand: '#f0d68f',
    ice: '#e6f4ff', wet: '#7fcdb7', farm: '#e3edc6', res: '#f2efea', bld: '#e9e6e1', bldLine: '#dcd8d1',
    mw: '#fde293', mwCase: '#f0c464', trunk: '#fff1c2', trunkCase: '#ead9a8', road: '#ffffff', roadCase: '#dedad2', rail: '#c3c0ba',
    border: '#9aa0a6', state: '#c1c4c9', text: '#3c4043', textSoft: '#5f6368', halo: '#ffffff', ink: '#202124', other: '#b9b6ae'
  };
  const NAME = ['coalesce', ['get', 'name:en'], ['get', 'name_en'], ['get', 'name:latin'], ['get', 'name']];
  const REG = ['Noto Sans Regular'], BOLD = ['Noto Sans Bold'], ITAL = ['Noto Sans Italic'];
  const Z = (...stops) => ['interpolate', ['linear'], ['zoom'], ...stops];
  // names of countries, states, provinces, districts, islands and capitals: the same size for all at a given zoom (8 at the globe
  // view), growing as you zoom. In the mobile layout (shared/engine/layout.js) every name is smaller, and each kind of name only shows
  // from a closer zoom (NAME_MINZ), so the small screen never fills with names it cannot hold
  const NAME_STOPS = [1.5, 8, 3, 9, 4.5, 10, 6, 11, 8, 12, 11, 13.5, 14, 15];
  const PHONE = window.LAYOUT ? window.LAYOUT.phone : window.matchMedia('(max-width: 760px)'), PHONE_SCALE = 0.82; // the mobile layout (layout.js)
  let nameScale = PHONE.matches ? PHONE_SCALE : 1;
  const nameSize = () => Z(...NAME_STOPS.map((v, i) => (i % 2 ? Math.round(v * nameScale * 10) / 10 : v)));
  const sizeAt = (z) => { const a = NAME_STOPS; let v = a[a.length - 1]; if (z <= a[0]) v = a[1]; else for (let i = 2; i < a.length; i += 2) if (z <= a[i]) { v = a[i - 1] + (a[i + 1] - a[i - 1]) * (z - a[i - 2]) / (a[i] - a[i - 2]); break; } return v * nameScale; };
  const NAME_MINZ = {'o-cname': [0, 2.4], 'b-country-name': [4, 4], 'b-state-name': [4, 5.5], 'b-island-name': [6, 8]}; // [desktop, phone]
  const minZ = (id) => NAME_MINZ[id][nameScale === 1 ? 0 : 1];
  // city names in tiers, as Google Maps does: national capitals and the biggest cities (OpenMapTiles rank 1-3) largest, bold and first
  // to appear; big cities (rank 4-6) next; other cities smaller and lighter. Sizes follow the phone scale too
  const CITY = {1: [4, 12, 8, 15, 14, 19], 2: [4, 10.5, 8, 13, 14, 16.5], 3: [4, 9.5, 8, 12, 14, 15]};
  const citySize = (t) => Z(...CITY[t].map((v, i) => { // zoom must stay the outermost expression: a national capital's extra size goes inside each stop
    if (!(i % 2)) return v; const s = Math.round(v * nameScale * 10) / 10; return t === 1 ? ['case', ['==', ['get', 'capital'], 2], s + 1, s] : s; }));
  const RANK = ['coalesce', ['get', 'rank'], 10], CAP2 = ['==', ['get', 'capital'], 2];
  const TIER = {1: ['any', CAP2, ['<=', RANK, 3]], 2: ['all', ['!', CAP2], ['>', RANK, 3], ['<=', RANK, 6]], 3: ['all', ['!', CAP2], ['>', RANK, 6]]};
  const CITY_LAYERS = {'b-city': 1, 'b-city-2': 2, 'b-city-3': 3};
  // terrain: mountains shaded and land tinted by height, both read from one elevation source (AWS Terrain Tiles) that loads only for
  // what is on screen, from zoom 2.5, a large country selected (MapLibre fetches nothing below a layer's minzoom; the opening globe is ~2). On by default; the Terrain
  // button switches it off and the choice is remembered. Off by default when the browser asks to save data.
  const TKEY = 'geo.terrain.v1', TERRAIN_LAYERS = ['b-hill'];
  const saveData = () => { try { return !!(navigator.connection && navigator.connection.saveData) || matchMedia('(prefers-reduced-data: reduce)').matches; } catch (e) { return false; } };
  let terrainOn = (() => { try { const v = localStorage.getItem(TKEY); return v == null ? !saveData() : v === '1'; } catch (e) { return !saveData(); } })();
  // satellite view (Phase 1): NASA Blue Marble cut into tiles by scripts/imagery/build_tiles.py (site/shared/imagery/day). Off by default;
  // the Satellite button switches it and the choice is remembered (geo.sat.v1). Only offered when the device tier (tier.js) is not off;
  // medium devices stop at zoom 3 (a 2,048 px world), high ones at zoom 4 (4,096 px). Like terrain, switching off removes the source.
  const SAT_V = '2026-12-13a';
  const IMG_BASE = location.href.replace(/[#?].*$/, '').replace(/[^/]*$/, '') + 'shared/imagery/';
  const satAllowed = () => !!window.TIER && window.TIER.get() !== 'off'; // window.: map.js has its own TIER (city name tiers)
  // 14 Dec: the imagery is the map's base at every zoom (our own land colours are gone), so it is always on; there is no Satellite
  // switch any more. On a device whose tier is off there is no imagery: plain land, sea, roads and names
  const satOn = true;
  // Night (Phase 1): the satellite view with a live day/night line. Each tile is the Blue Marble day tile and the Black Marble
  // night tile (site/shared/imagery/night) blended pixel by pixel by the sun's height there (layers.js: sun, compose): full day
  // above 2 degrees, full night below -6 degrees (civil twilight), smooth between. The sun is taken every 10 minutes; the source's
  // tile address carries that moment (?t=), so a new moment re-blends the tiles on screen from images already decoded.
  const NKEY = 'geo.night.v1', NIGHT_STEP = 6e5, TW_LO = Math.sin(-6 / 57.29578), TW_HI = Math.sin(2 / 57.29578);
  let nightOn = (() => { try { return localStorage.getItem(NKEY) === '1'; } catch (e) { return false; } })();
  const nightBucket = () => Math.floor(Date.now() / NIGHT_STEP);
  let nightReg = false;
  const nightProtocol = () => { // registered on first use, so Black Marble is credited only once Night has been shown
    if (nightReg || !window.LAYERS || !window.maplibregl) return; nightReg = true;
    const cache = new Map(); // decoded day and night tiles, most recent last, at most 400
    const img = (kind, z, x, y) => {
      const k = kind + '/' + z + '/' + x + '/' + y;
      if (cache.has(k)) { const v = cache.get(k); cache.delete(k); cache.set(k, v); return v; }
      const p = fetch(IMG_BASE + k + '.webp?v=' + SAT_V).then((r) => { if (!r.ok) throw new Error('tile ' + r.status); return r.arrayBuffer(); }).then(LAYERS.decode);
      p.catch(() => cache.delete(k)); cache.set(k, p); if (cache.size > 400) cache.delete(cache.keys().next().value);
      return p;
    };
    LAYERS.register({id: 'blackmarble', protocol: 'nt', tileSize: 256, maxzoom: 4, tile: async ({z, x, y, url}) => {
      const m = /[?&]t=(\d+)/.exec(url), sun = LAYERS.sun(new Date((m ? +m[1] : nightBucket()) * NIGHT_STEP));
      const [day, night] = await Promise.all([img('day', z, x, y), img('night', z, x, y)]);
      const sd = Math.sin(sun.lat / 57.29578), cd = Math.cos(sun.lat / 57.29578), colCos = new Float64Array(256).fill(NaN);
      let lastLa = NaN, sp = 0, cp = 0;
      return LAYERS.compose({z, x, y, size: 256, inputs: [day, night], blend: (lo, la, ins, i, out) => {
        if (la !== lastLa) { lastLa = la; sp = Math.sin(la / 57.29578) * sd; cp = Math.cos(la / 57.29578) * cd; }
        const px = (i >> 2) & 255; let c = colCos[px]; if (c !== c) c = colCos[px] = Math.cos((lo - sun.lon) / 57.29578);
        const h = sp + cp * c; // sine of the sun's height
        let w = (h - TW_LO) / (TW_HI - TW_LO); w = w <= 0 ? 0 : w >= 1 ? 1 : w * w * (3 - 2 * w);
        const a = ins[0], b = ins[1];
        out[i] = a[i] * w + b[i] * (1 - w); out[i + 1] = a[i + 1] * w + b[i + 1] * (1 - w); out[i + 2] = a[i + 2] * w + b[i + 2] * (1 - w); out[i + 3] = 255;
      }});
    }});
    LAYERS.ready();
  };
  const dayAttr = () => (window.CREDITS ? CREDITS.attr('bluemarble') : 'Imagery: NASA Blue Marble');
  const satSource = () => (nightOn ? (nightProtocol(), {type: 'raster', tiles: ['nt://{z}/{x}/{y}?t=' + nightBucket()], tileSize: 256, minzoom: 0, maxzoom: window.TIER.get() === 'high' ? 4 : 3,
      attribution: dayAttr() + (window.CREDITS ? ' | ' + CREDITS.attr('blackmarble') : '')})
    : {type: 'raster', tiles: [IMG_BASE + 'day/{z}/{x}/{y}.webp?v=' + SAT_V], tileSize: 256, minzoom: 0, maxzoom: window.TIER.get() === 'high' ? 4 : 3, attribution: dayAttr()});
  // above the land and sea colours and the terrain tint, below our greyed countries, roads, borders and every name; it fades out
  // between zoom 5.5 and 7.5, where the street map takes over (the imagery is about 10 km a pixel at zoom 4)
  const SAT_LAYER = {id: 'b-sat', type: 'raster', source: 'sat', paint: {'raster-fade-duration': 250, 'raster-resampling': 'linear'}}; // the base: right above the background, under the hill shading, water, roads and names
  // the same picture for street level: on the raised ground (3D view) MapLibre 6 stops drawing a picture whose tiles are 14 or more
  // zoom steps coarser than the ground's, and the sea blue underneath flooded the land past 100% (Munnar, 24 Dec). So from zoom 14
  // it is cut into zoom 6 pieces here, on the device; nothing more is downloaded
  const NEAR_Z = 6, satDepth = () => (window.TIER.get() === 'high' ? 4 : 3);
  const nearTiles = () => ['near://{z}/{x}/{y}?d=' + satDepth() + (nightOn ? '&t=' + nightBucket() : '')];
  let nearReg = false;
  const nearProtocol = () => {
    if (nearReg) return; nearReg = true;
    maplibregl.addProtocol('near', async (q) => {
      const [, z, x, y, d, t] = /^near:\/\/(\d+)\/(\d+)\/(\d+)\?d=(\d)(&t=\d+)?/.exec(q.url), k = z - d, n = 2 ** k, X = x >> k, Y = y >> k;
      let buf;
      if (t) buf = await LAYERS.all().blackmarble.tile({z: +d, x: X, y: Y, url: 'nt://?' + t});
      else { const r = await fetch(IMG_BASE + 'day/' + [d, X, Y].join('/') + '.webp?v=' + SAT_V); if (!r.ok) throw new Error('tile ' + r.status); buf = await r.arrayBuffer(); }
      const im = await createImageBitmap(new Blob([buf])), c = Object.assign(document.createElement('canvas'), {width: 256, height: 256});
      c.getContext('2d').drawImage(im, -(x - X * n) * 256, -(y - Y * n) * 256, 256 * n, 256 * n); im.close();
      return {data: await createImageBitmap(c)};
    });
  };
  const nearSource = () => (nearProtocol(), {type: 'raster', tiles: nearTiles(), tileSize: 256, minzoom: NEAR_Z, maxzoom: NEAR_Z}); // credited by the 'sat' source
  const NEAR_LAYER = {...SAT_LAYER, id: 'b-sat-near', source: 'satnear', minzoom: 14};
  // the sharp photo (24 Dec): Sentinel-2 cloudless 2021 by EOX, about 10 m a pixel, streamed for the area on screen. It fades in over
  // Blue Marble between zoom 3 and 4.5 (nothing is fetched before zoom 3), which stays underneath: a tile still on its way, or a
  // service that is down, shows today's softer photo. Not with Day and night on (the photo would cover the night side)
  const SHARP_URL = 'https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless-2021_3857/default/g/', SHARP_SEA_Z = 8;
  let sharpGot = false, sharpBad = 0, sharpReg = false, sharpDown = null; // sharpDown: set by the map, drops the layer when the service does not answer
  const sharpWanted = () => satAllowed() && !nightOn && !(sharpBad >= 6 && !sharpGot);
  // its open sea is a flat dark blue: up to tile zoom 8 (closer in, the street map's own water covers it) each sea pixel, told by
  // its strong blue, is moved to Blue Marble's lighter blue at the same depth (a straight-line fit over six sea tiles)
  function sharpSea(d) {
    for (let i = 0; i < d.length; i += 4) {
      const r = d[i], g = d[i + 1], b = d[i + 2], s = Math.min(1, (b / (g || 1) - 1.35) * 5, (b / (r || 1) - 1.7) * 2, (140 - b) / 30);
      if (s <= 0) continue;
      d[i] = r + (Math.max(0, 0.85 * b - 51) - r) * s; d[i + 1] = g + (Math.max(8, 2.12 * b - 104) - g) * s; d[i + 2] = b + (Math.max(40, 3.35 * b - 139) - b) * s;
    }
  }
  const sharpProtocol = () => {
    if (sharpReg) return; sharpReg = true;
    maplibregl.addProtocol('sharp', async (q, ac) => {
      const [z, x, y] = q.url.slice(8).split('/');
      let buf;
      try {
        const r = await fetch(SHARP_URL + z + '/' + y + '/' + x + '.jpg', {signal: ac && ac.signal}); if (!r.ok) throw new Error('tile ' + r.status);
        buf = await r.arrayBuffer(); sharpGot = true;
      } catch (e) { if (e.name !== 'AbortError' && ++sharpBad === 6 && !sharpGot && sharpDown) sharpDown(); throw e; }
      if (+z > SHARP_SEA_Z) return {data: buf};
      const im = await createImageBitmap(new Blob([buf])), c = Object.assign(document.createElement('canvas'), {width: im.width, height: im.height}), g = c.getContext('2d', {willReadFrequently: true});
      g.drawImage(im, 0, 0); im.close(); const px = g.getImageData(0, 0, c.width, c.height); sharpSea(px.data); g.putImageData(px, 0, 0);
      return {data: await createImageBitmap(c)};
    });
  };
  const sharpSource = () => (sharpProtocol(), {type: 'raster', tiles: ['sharp://{z}/{x}/{y}'], tileSize: 256, minzoom: 0, maxzoom: 14, attribution: window.CREDITS ? CREDITS.attr('s2cloudless') : 'EOxCloudless https://cloudless.eox.at'});
  const SHARP_LAYER = {id: 'b-sharp', type: 'raster', source: 'sharp', minzoom: 3, paint: {'raster-opacity': ['interpolate', ['linear'], ['zoom'], 3, 0, 4.5, 1], 'raster-brightness-min': 0.05, 'raster-fade-duration': 250}};
  const sharpNoted = () => { if (window.LAYERS && LAYERS.shown) LAYERS.shown('s2cloudless'); };
  const satNoted = () => { if (window.LAYERS && LAYERS.shown) LAYERS.shown('bluemarble'); };
  // relief at globe zoom (Phase 1): hill shading on land and a depth tint at sea from NOAA ETOPO1 (scripts/imagery/build_relief.py),
  // drawn above the water and fading out by zoom 3.5, where the AWS terrain shading (from 2.5) has taken over. Part of Terrain:
  // the Terrain button switches it with the rest; not drawn when the device tier is off
  // not with Satellite on (the imagery covers it and has its own relief); added only after the map's first idle (reliefApply), so it
  // never competes with the first picture
  let reliefLate = false;
  const reliefWanted = () => reliefLate && terrainOn && satAllowed() && !satOn;
  const reliefSource = () => ({type: 'raster', tiles: [IMG_BASE + 'relief/{z}/{x}/{y}.webp?v=' + SAT_V], tileSize: 256, minzoom: 0, maxzoom: 2,
    attribution: window.CREDITS ? CREDITS.attr('etopo') : 'Relief: NOAA ETOPO1'});
  const RELIEF_LAYER = {id: 'b-relief0', type: 'raster', source: 'relief0', maxzoom: 4, paint: {'raster-opacity': ['interpolate', ['linear'], ['zoom'], 0, 1, 2.5, 1, 3.5, 0], 'raster-fade-duration': 0, 'raster-resampling': 'linear'}};
  const reliefNoted = () => { if (window.LAYERS && LAYERS.shown) LAYERS.shown('etopo'); };
  // major rivers (Phase 3): Natural Earth 1:10m (public domain; scripts/landscape/build_rivers.py), off by default, switched by the
  // Rivers button (geo.rivers.v1). The data (shared/data/rivers.js, about 150 KB gzipped) loads the first time it is switched on.
  // Biggest rivers on the whole globe, smaller ones as you zoom in (Natural Earth's own ranks); fades out by zoom 8.5, where the
  // street map's own waterways (b-river, from zoom 8) take over
  const RKEY = 'geo.rivers.v1', RIV_SRC = 'shared/data/rivers.js?v=2026-12-13a';
  let rivOn = (() => { try { return localStorage.getItem(RKEY) === '1'; } catch (e) { return false; } })();
  const rivNoted = () => { if (window.LAYERS && LAYERS.shown) LAYERS.shown('nerivers'); };
  let rivGeo = null;
  function riversGeo() { // window.RIVERS -> GeoJSON, once (same line encoding as geo.js: zig-zag deltas, 5 bits a character, +63)
    if (rivGeo) return rivGeo;
    const R = window.RIVERS, q = R.q;
    const line = (s) => { const o = []; let cur = 0, sh = 0, half = 0, have = false, x = 0, y = 0;
      for (let j = 0; j < s.length; j++) { const b = s.charCodeAt(j) - 63; cur |= (b & 31) << sh; if (b >= 32) { sh += 5; continue; }
        const v = cur & 1 ? -((cur + 1) >> 1) : cur >> 1; cur = 0; sh = 0; if (!have) { half = v; have = true; continue; } have = false; x += half; y += v; o.push([x / q, y / q]); }
      return o; };
    return (rivGeo = {type: 'FeatureCollection', features: R.l.map((l, i) => ({type: 'Feature', properties: {n: R.n[i], r: R.r[i]},
      geometry: {type: 'MultiLineString', coordinates: l.split(' ').map(line)}}))});
  }
  const RK = (a, b, c, d) => ['case', ['<=', ['get', 'r'], 2], a, ['<=', ['get', 'r'], 4], b, ['<=', ['get', 'r'], 6], c, d]; // by rank: 0-2, 3-4, 5-6, 7+
  const RIV_LINE = {id: 'o-riv', type: 'line', source: 'riv', maxzoom: 9, layout: {'line-join': 'round', 'line-cap': 'round'},
    paint: {'line-color': P.water, 'line-width': Z(1, RK(1.4, 0.9, 0.6, 0.5), 5, RK(2.2, 1.5, 1.1, 0.8), 8, RK(3, 2.2, 1.6, 1.2)),
      'line-opacity': Z(0, RK(0.95, 0, 0, 0), 2, RK(0.95, 0.85, 0, 0), 3.5, RK(0.95, 0.9, 0.8, 0), 5, RK(0.95, 0.9, 0.9, 0.75), 7.5, 0.9, 8.5, 0)}};
  const RIV_LAB = {id: 'o-riv-lab', type: 'symbol', source: 'riv', minzoom: 4, maxzoom: 9, filter: ['all', ['!=', ['get', 'n'], ''], ['<=', ['get', 'r'], 7]],
    layout: {'text-field': ['get', 'n'], 'text-font': ITAL, 'text-size': Z(4, 10, 8, 12), 'symbol-placement': 'line', 'symbol-spacing': 420, 'text-max-angle': 30,
      'text-letter-spacing': 0.05, 'text-rotation-alignment': 'map', 'text-pitch-alignment': 'viewport'},
    paint: {'text-color': P.waterText, 'text-halo-color': 'rgba(255,255,255,.85)', 'text-halo-width': 1.4,
      'text-opacity': Z(4, RK(1, 1, 0, 0), 5.5, RK(1, 1, 1, 0), 6.5, 1, 8, 1, 8.8, 0)}};
  // biomes (Phase 3): RESOLVE Ecoregions 2017 merged into 15 biomes (CC BY 4.0; scripts/landscape/build_biomes.py), off by default,
  // switched by the Biomes button (geo.biomes.v1). The shapes (shared/data/biomes.js, about 235 KB gzipped) load the first time it is
  // switched on. Drawn over the land colours, the imagery and the greyed countries, under roads and names, in RESOLVE's own colours;
  // faded at street zoom. A legend beside the buttons names the colours
  const BKEY = 'geo.biomes.v1', BIO_SRC = 'shared/data/biomes.js?v=2026-12-13a';
  let bioOn = (() => { try { return localStorage.getItem(BKEY) === '1'; } catch (e) { return false; } })();
  const bioNoted = () => { if (window.LAYERS && LAYERS.shown) LAYERS.shown('resolve'); };
  let bioGeo = null;
  function biomesGeo() { // window.BIOMES -> GeoJSON, once: one MultiPolygon per biome
    if (bioGeo) return bioGeo;
    const B = window.BIOMES, q = B.q;
    const ring = (s) => { const o = []; let cur = 0, sh = 0, half = 0, have = false, x = 0, y = 0;
      for (let j = 0; j < s.length; j++) { const b = s.charCodeAt(j) - 63; cur |= (b & 31) << sh; if (b >= 32) { sh += 5; continue; }
        const v = cur & 1 ? -((cur + 1) >> 1) : cur >> 1; cur = 0; sh = 0; if (!have) { half = v; have = true; continue; } have = false; x += half; y += v; o.push([x / q, y / q]); }
      if (o.length && (o[0][0] !== o[o.length - 1][0] || o[0][1] !== o[o.length - 1][1])) o.push(o[0].slice());
      return o; };
    return (bioGeo = {type: 'FeatureCollection', features: Object.keys(B.s).map((b) => ({type: 'Feature', properties: {b: +b},
      geometry: {type: 'MultiPolygon', coordinates: B.s[b].split(';').map((p) => p.split(' ').map(ring))}}))});
  }
  const bioColor = () => { const B = window.BIOMES, m = ['match', ['get', 'b']]; Object.keys(B.b).forEach((k) => m.push(+k, B.b[k].c)); m.push('#cccccc'); return m; };
  const BIO_LAYER = () => ({id: 'o-bio', type: 'fill', source: 'bio', maxzoom: 10, paint: {'fill-color': bioColor(), 'fill-antialias': false,
    'fill-opacity': Z(0, 0.62, 5, 0.55, 7, 0.4, 9, 0)}});
  // switched off, the source and both layers are removed (a merely hidden layer could still fetch tiles), and added back when switched on
  const demSource = () => ({type: 'raster-dem', tiles: ['https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png'], encoding: 'terrarium',
    tileSize: 512, maxzoom: 11, // 512: one 256 px tile covers a 512 px square, a quarter of the downloads; past zoom 11 the zoom-11 tiles are stretched
    attribution: 'Terrain: <a href="https://registry.opendata.aws/terrain-tiles/">Terrain Tiles</a> (Mapzen, AWS Open Data)'});
  const hillX = () => (sharpWanted() ? Z(2.5, 0, 3.2, 0.5, 5, 0.25, 12, 0.2) : Z(2.5, 0, 3.2, 0.5, 8, 0.6, 12, 0.55)); // lighter over the sharp photo, which has its own shadows
  const terrainLayers = () => [ // height as a soft tint (lowlands left alone, highlands tan, high peaks pale), faded out by zoom 10 where the
    // vegetation tiles take over; shading for the relief from zoom 2.5 on
    // strong colour by height: foothills tan, highlands brown, high ground grey-brown, snow peaks white (lowlands keep the land colours)
    {id: 'b-hill', type: 'hillshade', source: 'dem', minzoom: 2.5,
      paint: {'hillshade-exaggeration': hillX(), 'hillshade-shadow-color': 'rgba(50,36,22,0.7)', 'hillshade-highlight-color': 'rgba(255,255,255,0.45)',
        'hillshade-accent-color': 'rgba(0,0,0,0)', 'hillshade-illumination-anchor': 'viewport'}}];
  // 3D view: its own elevation source for the raised ground (finer tiles than the shading's, fetched only while 3D is on),
  // buildings stood up from their OpenMapTiles heights, and a sky with an atmosphere round the globe
  const K3D = 'geo.3d.v1';
  const dem3dSource = () => ({type: 'raster-dem', tiles: ['https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png'], encoding: 'terrarium',
    tileSize: 512, maxzoom: 12, attribution: 'Terrain: <a href="https://registry.opendata.aws/terrain-tiles/">Terrain Tiles</a> (Mapzen, AWS Open Data)'});
  const TERRAIN_3D = {source: 'dem3d', exaggeration: 1.4};
  // the raised ground is drawn only from zoom 3.6 (let go below 3.2): zoomed out it cannot be seen, and it would cost every frame
  // of the globe and fetch elevation tiles for the whole planet (lag test, 7 Dec)
  const TERRAIN_ON_Z = 3.6, TERRAIN_OFF_Z = 3.2;
  const BLD3D = {id: 'b-bld3d', type: 'fill-extrusion', source: 'omt', 'source-layer': 'building', minzoom: 14.5, // standing buildings cost the most to draw: from street level only
    paint: {'fill-extrusion-color': '#e4e0d8', 'fill-extrusion-height': ['coalesce', ['get', 'render_height'], 6], 'fill-extrusion-base': ['coalesce', ['get', 'render_min_height'], 0],
      'fill-extrusion-opacity': Z(14.5, 0, 15.3, 0.9)}};
  const SKY_FLAT = {'atmosphere-blend': 0};
  const SKY_3D = {'sky-color': '#8fcbef', 'horizon-color': '#e2f1fb', 'fog-color': '#f2f7fa', 'sky-horizon-blend': 0.55, 'horizon-fog-blend': 0.6, 'fog-ground-blend': 0.85,
    'atmosphere-blend': Z(0, 0.85, 3, 0.6, 6, 0.25, 9, 0)};
  const NAME_LAYERS = ['o-cname', 'o-rname', 'o-dname', 'o-cap-lab', 'o-pl-label', 'b-country-name', 'b-state-name', 'b-island-name'];
  const ZX = (...stops) => ['interpolate', ['exponential', 1.6], ['zoom'], ...stops];
  // dimmed by the search or the Right / Left filter: feature-state lv (0 dimmed, 1 half, 2 or unset full)
  const LV = ['case', ['==', ['feature-state', 'lv'], 0], 0.3, ['==', ['feature-state', 'lv'], 1], 0.6, 1];
  const EMPTY = {type: 'FeatureCollection', features: []};
  const gj = () => ({type: 'geojson', data: EMPTY});

  const cls = (layer, list) => ['match', ['get', 'class'], list, true, false];
  const road = (id, list, minzoom, color, caseColor, w) => [
    {id: id + '-case', type: 'line', source: 'omt', 'source-layer': 'transportation', minzoom, filter: ['all', cls('', list), ['!=', ['get', 'brunnel'], 'tunnel']],
      layout: {'line-join': 'round', 'line-cap': 'round'}, paint: {'line-color': caseColor, 'line-width': ZX(...w.map((v, i) => (i % 2 ? v + 1.2 : v)))}},
    {id, type: 'line', source: 'omt', 'source-layer': 'transportation', minzoom, filter: ['all', cls('', list), ['!=', ['get', 'brunnel'], 'tunnel']],
      layout: {'line-join': 'round', 'line-cap': 'round'}, paint: {'line-color': color, 'line-width': ZX(...w)}}
  ];

  function style() {
    const L = [
      {id: 'b-bg', type: 'background', paint: {'background-color': satAllowed() ? P.water : P.land}}, // under the imagery: sea blue, so a tile still on its way is not a pale hole
      // our own country shapes as land: only shown when the tiles cannot be reached
      {id: 'o-land-c', type: 'fill', source: 'cov', layout: {visibility: 'none'}, paint: {'fill-color': P.land}},
      {id: 'o-land-b', type: 'fill', source: 'base', layout: {visibility: 'none'}, paint: {'fill-color': P.land}},
      {id: 'b-res', type: 'fill', source: 'omt', 'source-layer': 'landuse', minzoom: 9, filter: cls('', ['residential', 'suburb', 'neighbourhood', 'commercial', 'industrial', 'retail']), paint: {'fill-color': P.res, 'fill-opacity': Z(9, 0, 11, 1)}},
      // 14 Dec: no land colours of our own (climate colours, forests, grass, sand, ice, parks): the satellite imagery is the base
      ...(terrainOn ? terrainLayers() : []), // terrain shading: above the imagery, below water, roads and every name
      {id: 'b-water', type: 'fill', source: 'omt', 'source-layer': 'water', filter: ['!=', ['get', 'brunnel'], 'tunnel'], paint: {'fill-color': P.water, 'fill-opacity': satOn && satAllowed() ? Z(5, 0, 7.5, 1) : 1}}, // over the imagery only where it is too coarse to show the shore
      {id: 'b-river', type: 'line', source: 'omt', 'source-layer': 'waterway', minzoom: 8, filter: ['!=', ['get', 'brunnel'], 'tunnel'], paint: {'line-color': P.water, 'line-width': ZX(8, 0.6, 12, 1.5, 18, 6)}},
      // our layers: not-covered countries washed grey, covered ones tinted by driving side (fading as the streets come in)
      {id: 'o-base', type: 'fill', source: 'base', paint: {'fill-color': P.other, 'fill-opacity': 0}},
      {id: 'o-cov', type: 'fill', source: 'cov', paint: {'fill-color': P.other,
        'fill-opacity': Z(1, ['case', ['==', ['feature-state', 'lv'], 0], 0.42, ['==', ['feature-state', 'lv'], 1], 0.18, 0], 6, ['case', ['==', ['feature-state', 'lv'], 0], 0.25, ['==', ['feature-state', 'lv'], 1], 0.1, 0], 9, 0)}},
      {id: 'o-hover-fill', type: 'fill', source: 'cov', filter: ['==', ['get', 'n'], ''], paint: {'fill-color': P.ink, 'fill-opacity': Z(1, 0.08, 8, 0.04)}},
      {id: 'b-building', type: 'fill', source: 'omt', 'source-layer': 'building', minzoom: 13, paint: {'fill-color': P.bld, 'fill-outline-color': P.bldLine, 'fill-opacity': Z(13, 0, 15, 1)}},
      {id: 'b-rail', type: 'line', source: 'omt', 'source-layer': 'transportation', minzoom: 10, filter: cls('', ['rail', 'transit']), paint: {'line-color': P.rail, 'line-width': Z(10, 0.6, 16, 1.6)}},
      ...road('b-minor', ['minor', 'service', 'track'], 12, P.road, P.roadCase, [12, 0.6, 14, 3, 18, 18]),
      ...road('b-sec', ['secondary', 'tertiary'], 8, P.road, P.roadCase, [8, 0.5, 12, 2.2, 14, 5, 18, 24]),
      ...road('b-pri', ['primary', 'trunk'], 5, P.trunk, P.trunkCase, [5, 0.4, 9, 1.4, 12, 3.4, 14, 7, 18, 30]),
      ...road('b-mw', ['motorway'], 4, P.mw, P.mwCase, [4, 0.5, 8, 1.4, 12, 4, 14, 8, 18, 32]),
      {id: 'b-path', type: 'line', source: 'omt', 'source-layer': 'transportation', minzoom: 14, filter: cls('', ['path']), paint: {'line-color': '#c9c2b4', 'line-width': 1, 'line-dasharray': [2, 1.5]}},
      {id: 'b-state', type: 'line', source: 'omt', 'source-layer': 'boundary', minzoom: 3, filter: ['all', ['==', ['get', 'admin_level'], 4], ['==', ['get', 'maritime'], 0]],
        paint: {'line-color': P.state, 'line-width': Z(3, 0.5, 10, 1.4), 'line-dasharray': [3, 2]}},
      {id: 'b-country', type: 'line', source: 'omt', 'source-layer': 'boundary', filter: ['all', ['==', ['get', 'admin_level'], 2], ['==', ['get', 'maritime'], 0]],
        layout: {'line-join': 'round'}, paint: {'line-color': P.border, 'line-width': Z(1, 0.6, 4, 0.9, 10, 1.8)}},
      // our lines: country borders (zoomed out), the open country's regions, the hovered region, hover and selection outlines (hidden since
      // 20 Dec: drawn from our coarse world shapes, they strayed off the street map's coastline when zoomed in), searched places
      {id: 'o-cov-line', type: 'line', source: 'cov', maxzoom: 8, layout: {'line-join': 'round', visibility: 'none'}, paint: {'line-color': P.border, 'line-width': Z(1, 0.6, 5, 1)}},
      {id: 'o-reg', type: 'line', source: 'reg', layout: {'line-join': 'round', visibility: 'none'}, paint: {'line-color': '#4a4e53', 'line-width': Z(3, 0.9, 10, 1.6), 'line-opacity': 0.85, 'line-dasharray': [3, 2]}},
      {id: 'o-hreg-fill', type: 'fill', source: 'hreg', paint: {'fill-color': '#ffffff', 'fill-opacity': 0.32}},
      {id: 'o-hreg-line', type: 'line', source: 'hreg', layout: {'line-join': 'round'}, paint: {'line-color': P.ink, 'line-width': 1.6}},
      {id: 'o-hover-line', type: 'line', source: 'cov', filter: ['==', ['get', 'n'], ''], layout: {'line-join': 'round', visibility: 'none'}, paint: {'line-color': P.ink, 'line-width': 1.8, 'line-opacity': 0.85}},
      {id: 'o-sel-halo', type: 'line', source: 'cov', filter: ['==', ['get', 'n'], ''], layout: {'line-join': 'round', visibility: 'none'}, paint: {'line-color': '#ffffff', 'line-width': Z(2, 5, 10, 6.5), 'line-opacity': 0.8}},
      {id: 'o-sel-line', type: 'line', source: 'cov', filter: ['==', ['get', 'n'], ''], layout: {'line-join': 'round', visibility: 'none'}, paint: {'line-color': P.ink, 'line-width': Z(2, 2.6, 10, 3.4)}},
      {id: 'o-pl-fill', type: 'fill', source: 'pl', filter: ['==', ['geometry-type'], 'Polygon'], paint: {'fill-color': '#ffffff', 'fill-opacity': 0}}, // regions picked (a language, a clue, a search) are zoomed to, not coloured; the fill only answers the pointer
      // the selected state's districts: the borders between them (its own outline is o-pl-line, just above)
      {id: 'o-dist-fill', type: 'fill', source: 'dfill', paint: {'fill-color': '#ffffff', 'fill-opacity': 0}}, // hover and click target
      {id: 'o-dist-line', type: 'line', source: 'dist', layout: {'line-join': 'round'}, paint: {'line-color': '#5f6368', 'line-width': Z(4, 0.4, 8, 0.9, 12, 1.4), 'line-opacity': 0.8}},
      {id: 'o-dhov-line', type: 'line', source: 'dhov', layout: {'line-join': 'round'}, paint: {'line-color': P.ink, 'line-width': Z(4, 1, 10, 1.8), 'line-opacity': 0.75}},
      {id: 'o-dsel-halo', type: 'line', source: 'dsel', layout: {'line-join': 'round'}, paint: {'line-color': '#ffffff', 'line-width': Z(4, 4, 10, 6), 'line-opacity': 0.85}},
      {id: 'o-dsel-line', type: 'line', source: 'dsel', layout: {'line-join': 'round'}, paint: {'line-color': P.ink, 'line-width': Z(4, 2, 10, 3)}},
      {id: 'o-pl-line', type: 'line', source: 'pl', filter: ['==', ['geometry-type'], 'Polygon'], layout: {'line-join': 'round'}, paint: {'line-color': P.ink, 'line-width': Z(3, 1.8, 8, 2.6)}}, // a state selected: its own border, no fill
      {id: 'o-micro', type: 'circle', source: 'micro', filter: ['any', ['==', ['get', 'g'], 0], ['<', ['zoom'], 4.6]],
        paint: {'circle-radius': 4, 'circle-color': '#ffffff', 'circle-stroke-color': '#5f6368', 'circle-stroke-width': 1.6,
          'circle-opacity': ['step', ['zoom'], 0, 4, LV], 'circle-stroke-opacity': ['step', ['zoom'], 0, 4, LV]}}, // hidden at globe zoom; still hover- and clickable
      // labels of the base map
      // the selected state's district names, one size with every other name. Below the map's own labels in this list, so a city's
      // name always wins over a district's; among districts the biggest keep theirs
      {id: 'o-dname', type: 'symbol', source: 'dlab', layout: {'text-field': ['get', 'n'], 'text-font': REG, 'text-size': nameSize(), 'text-max-width': 7, 'text-line-height': 1.1,
          'text-padding': 1, 'symbol-sort-key': ['get', 'o'], 'text-pitch-alignment': 'viewport', 'text-rotation-alignment': 'viewport'},
        paint: {'text-color': '#3d3a4a', 'text-halo-color': 'rgba(255,255,255,.92)', 'text-halo-width': 1.5}},
      {id: 'b-water-name', type: 'symbol', source: 'omt', 'source-layer': 'water_name', filter: ['==', ['geometry-type'], 'Point'],
        layout: {'text-field': NAME, 'text-font': ITAL, 'text-size': Z(1, 10, 6, 13), 'text-max-width': 6, 'text-letter-spacing': 0.08, 'text-pitch-alignment': 'viewport', 'text-rotation-alignment': 'viewport'}, paint: {'text-color': P.waterText, 'text-halo-color': 'rgba(255,255,255,.6)', 'text-halo-width': 1}},
      {id: 'b-road-name', type: 'symbol', source: 'omt', 'source-layer': 'transportation_name', minzoom: 13,
        layout: {'text-field': NAME, 'text-font': REG, 'text-size': Z(13, 10, 17, 13), 'symbol-placement': 'line', 'text-rotation-alignment': 'map'}, paint: {'text-color': P.textSoft, 'text-halo-color': P.halo, 'text-halo-width': 1.5}},
      {id: 'b-village', type: 'symbol', source: 'omt', 'source-layer': 'place', minzoom: 11, filter: cls('', ['village', 'hamlet', 'suburb', 'neighbourhood']),
        layout: {'text-field': NAME, 'text-font': REG, 'text-size': Z(11, 10, 16, 13), 'text-max-width': 8, 'text-pitch-alignment': 'viewport', 'text-rotation-alignment': 'viewport'}, paint: {'text-color': P.textSoft, 'text-halo-color': P.halo, 'text-halo-width': 1.4}},
      {id: 'b-town', type: 'symbol', source: 'omt', 'source-layer': 'place', minzoom: 8, filter: cls('', ['town']),
        layout: {'text-field': NAME, 'text-font': ['case', ['in', ['get', 'capital'], ['literal', [2, 3, 4]]], ['literal', BOLD], ['literal', REG]], 'text-size': Z(8, 10.5, 14, 14), 'text-max-width': 8, 'text-pitch-alignment': 'viewport', 'text-rotation-alignment': 'viewport'}, paint: {'text-color': P.text, 'text-halo-color': P.halo, 'text-halo-width': 1.5}},
      // capitals in bold, every other place in regular type: national capitals (capital 2) also larger and darker, state and
      // province capitals (3, 4) bold at their usual size
      {id: 'b-city-3', type: 'symbol', source: 'omt', 'source-layer': 'place', minzoom: 6.5, filter: ['all', cls('', ['city']), TIER[3]],
        layout: {'text-field': NAME, 'text-font': ['case', ['in', ['get', 'capital'], ['literal', [3, 4]]], ['literal', BOLD], ['literal', REG]], 'text-size': citySize(3), 'text-max-width': 8, 'symbol-sort-key': RANK, 'text-pitch-alignment': 'viewport', 'text-rotation-alignment': 'viewport'},
        paint: {'text-color': P.textSoft, 'text-halo-color': P.halo, 'text-halo-width': 1.5}},
      {id: 'b-city-2', type: 'symbol', source: 'omt', 'source-layer': 'place', minzoom: 5, filter: ['all', cls('', ['city']), TIER[2]],
        layout: {'text-field': NAME, 'text-font': ['case', ['in', ['get', 'capital'], ['literal', [3, 4]]], ['literal', BOLD], ['literal', REG]], 'text-size': citySize(2), 'text-max-width': 8, 'symbol-sort-key': RANK, 'text-pitch-alignment': 'viewport', 'text-rotation-alignment': 'viewport'},
        paint: {'text-color': P.text, 'text-halo-color': P.halo, 'text-halo-width': 1.6}},
      // the biggest cities and national capitals: bold and darkest, placed before every other city (national capitals a size up)
      {id: 'b-city', type: 'symbol', source: 'omt', 'source-layer': 'place', minzoom: 3.5, filter: ['all', cls('', ['city']), TIER[1]],
        layout: {'text-field': NAME, 'text-font': BOLD, 'text-size': citySize(1), 'text-max-width': 8, 'symbol-sort-key': RANK, 'text-pitch-alignment': 'viewport', 'text-rotation-alignment': 'viewport'},
        paint: {'text-color': ['case', CAP2, P.ink, '#2b2e31'], 'text-halo-color': P.halo, 'text-halo-width': ['case', CAP2, 2, 1.7]}},
      {id: 'b-state-name', type: 'symbol', source: 'omt', 'source-layer': 'place', minzoom: minZ('b-state-name'), maxzoom: 8, filter: cls('', ['state', 'province']),
        layout: {'text-field': NAME, 'text-font': REG, 'text-size': nameSize(), 'text-transform': 'uppercase', 'text-letter-spacing': 0.1, 'text-max-width': 8, 'text-pitch-alignment': 'viewport', 'text-rotation-alignment': 'viewport'}, paint: {'text-color': '#8a8299', 'text-halo-color': P.halo, 'text-halo-width': 1.2}},
      {id: 'b-island-name', type: 'symbol', source: 'omt', 'source-layer': 'place', minzoom: minZ('b-island-name'), filter: cls('', ['island']),
        layout: {'text-field': NAME, 'text-font': ITAL, 'text-size': nameSize(), 'text-max-width': 8, 'text-pitch-alignment': 'viewport', 'text-rotation-alignment': 'viewport'}, paint: {'text-color': P.textSoft, 'text-halo-color': P.halo, 'text-halo-width': 1.4}},
      // every country's name at globe zoom: our own layer (o-cname, below) shows only the names that sit fully inside the globe's
      // circle, so none spill past its edge; from zoom 4 the map's own names take over
      {id: 'o-cname', type: 'symbol', source: 'cname', minzoom: minZ('o-cname'), maxzoom: 4,
        layout: {'text-field': ['get', 't'], 'text-font': REG, 'text-size': nameSize(), 'text-max-width': ['get', 'mw'], 'text-line-height': 1.1, 'symbol-sort-key': ['get', 'o'], 'text-padding': 2,
          'text-pitch-alignment': 'viewport', 'text-rotation-alignment': 'viewport'},
        paint: {'text-color': '#1f2328', 'text-halo-color': 'rgba(255,255,255,.92)', 'text-halo-width': 1.5}},
      // the open country's states and provinces, named (and nothing else) while the country fills the view
      {id: 'o-rname', type: 'symbol', source: 'rname', layout: {visibility: 'none', 'text-field': ['get', 't'], 'text-font': REG, 'text-size': nameSize(), 'text-transform': 'uppercase', 'text-line-height': 1.1,
          'text-letter-spacing': 0.04, 'text-max-width': ['get', 'mw'], 'symbol-sort-key': ['get', 'o'], 'text-padding': 0, 'text-allow-overlap': true, /* each name already fits inside its own border: show them all */ 'text-pitch-alignment': 'viewport', 'text-rotation-alignment': 'viewport'},
        paint: {'text-color': '#3d3a4a', 'text-halo-color': 'rgba(255,255,255,.92)', 'text-halo-width': 1.6}},
      {id: 'b-country-name', type: 'symbol', source: 'omt', 'source-layer': 'place', minzoom: minZ('b-country-name'), maxzoom: 8, filter: cls('', ['country']),
        layout: {'text-field': NAME, 'text-font': BOLD, 'text-size': nameSize(), 'text-max-width': 7, 'symbol-sort-key': ['get', 'rank'], 'text-pitch-alignment': 'viewport', 'text-rotation-alignment': 'viewport'},
        paint: {'text-color': '#202124', 'text-halo-color': 'rgba(255,255,255,.9)', 'text-halo-width': 1.6}},
      // the capital of the open country, and of a state or province picked (a language, a region clue, a search): a ringed
      // dot and the name larger, bolder and darker than every other name. Placed first, so the map's own label for it gives way
      {id: 'o-cap-dot', type: 'circle', source: 'cap',
        paint: {'circle-radius': ['case', ['get', 'nat'], 4.5, 3.8], 'circle-color': '#ffffff', 'circle-stroke-color': P.ink, 'circle-stroke-width': ['case', ['get', 'nat'], 2.2, 1.9]}},
      {id: 'o-cap-lab', type: 'symbol', source: 'cap',
        layout: {'text-field': ['get', 'name'], 'text-font': BOLD, 'text-size': nameSize(), 'text-anchor': 'bottom', 'text-offset': [0, -0.7], 'text-max-width': 10,
          'text-allow-overlap': true, 'text-pitch-alignment': 'viewport', 'text-rotation-alignment': 'viewport', 'symbol-z-order': 'source'},
        paint: {'text-color': '#000000', 'text-halo-color': 'rgba(255,255,255,.96)', 'text-halo-width': 2.6}},
      // our dots and names, on top: small countries, searched towns, names of searched places
      {id: 'o-plt', type: 'circle', source: 'pl', filter: ['==', ['get', 'kind'], 'town'],
        paint: {'circle-radius': ['case', ['>=', ['get', 'pop'], 100000], 5, 4], 'circle-color': '#ffffff', 'circle-stroke-color': P.ink, 'circle-stroke-width': 2}},
      {id: 'o-pl-label', type: 'symbol', source: 'pllab',
        layout: {'text-field': ['get', 'name'], 'text-font': REG, 'text-size': nameSize(), 'text-offset': ['case', ['==', ['get', 'kind'], 'town'], ['literal', [0, -1.1]], ['literal', [0, 0]]],
          'symbol-sort-key': ['get', 'k'], 'text-max-width': 9, 'text-pitch-alignment': 'viewport', 'text-rotation-alignment': 'viewport'},
        paint: {'text-color': P.ink, 'text-halo-color': '#ffffff', 'text-halo-width': 2}}
    ];
    if (satOn && satAllowed()) { L.splice(1, 0, SAT_LAYER, NEAR_LAYER, ...(sharpWanted() ? [SHARP_LAYER] : [])); satNoted(); if (sharpWanted()) sharpNoted(); } // right above the background
    if (window.LAYERS && LAYERS.has('debug-grid')) L.push({id: 'dbg-grid', type: 'raster', source: 'dbg', paint: {'raster-fade-duration': 0, 'raster-resampling': 'nearest'}}); // ?debug=grid: the tile test grid, on top
    return {
      version: 8, glyphs: GLYPHS,
      projection: {type: 'globe'},
      sky: SKY_FLAT, // the 3D view swaps in SKY_3D
      sources: {
        omt: {type: 'vector', url: TILES, attribution: '<a href="https://openfreemap.org" target="_blank" rel="noopener">OpenFreeMap</a> © <a href="https://www.openmaptiles.org/" target="_blank" rel="noopener">OpenMapTiles</a> Data from <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>'},
        ...(terrainOn ? {dem: demSource()} : {}),
        ...(satOn && satAllowed() ? {sat: satSource(), satnear: nearSource()} : {}),
        ...(sharpWanted() ? {sharp: sharpSource()} : {}),
        ...(window.LAYERS && LAYERS.has('debug-grid') ? {dbg: LAYERS.source('debug-grid')} : {}),
        cov: gj(), base: gj(), micro: gj(), reg: gj(), hreg: gj(), pl: gj(), pllab: gj(),
        cap: gj(), cname: gj(), rname: gj(), dist: gj(), dlab: gj(), dfill: gj(), dhov: gj(), dsel: gj()
      },
      layers: L
    };
  }

  /* ---------- our shapes as GeoJSON ---------- */
  const R2D = 180 / Math.PI;
  const smallBox = (c, d) => { let a = 1e9, b = -1e9, e = 1e9, f = -1e9; for (const p of c) { if (p[0] < a) a = p[0]; if (p[0] > b) b = p[0]; if (p[1] < e) e = p[1]; if (p[1] > f) f = p[1]; } return b - a <= d && f - e <= d; };
  const area2 = (r) => { let a = 0; for (let i = 0, n = r.length; i < n; i++) { const p = r[i], q = r[(i + 1) % n]; a += p[0] * q[1] - q[0] * p[1]; } return a / 2; };
  const inRing = (pt, r) => { let k = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const a = r[i], b = r[j]; if ((a[1] > pt[1]) !== (b[1] > pt[1]) && pt[0] < ((b[0] - a[0]) * (pt[1] - a[1])) / (b[1] - a[1]) + a[0]) k = !k; } return k; };
  let EQ = null;
  // a spherical (d3) polygon → flat lon/lat polygons, cut at the date line (d3 does the cutting); exterior rings come out with negative area
  function flat(geom) {
    if (!EQ) EQ = d3.geoEquirectangular().scale(R2D).translate([0, 0]).precision(0);
    const rings = []; let r = null;
    d3.geoStream(geom, EQ.stream({point(x, y) { r.push([x, -y]); }, lineStart() { r = []; }, lineEnd() { if (r.length > 2) { r.push(r[0].slice()); rings.push(r); } r = null; }, polygonStart() {}, polygonEnd() {}, sphere() {}}));
    const outs = [], holes = [];
    rings.forEach((q) => { const a = area2(q); if (a < 0) outs.push({q, a: -a, h: []}); else if (a > 0) holes.push(q); });
    holes.forEach((h) => { let best = null; for (const o of outs) if ((!best || o.a < best.a) && inRing(h[0], o.q)) best = o; if (best) best.h.push(h); });
    if (!outs.length) return null;
    return {type: 'MultiPolygon', coordinates: outs.map((o) => [o.q, ...o.h])};
  }
  // a shape from the topology (rings of arc numbers) → spherical polygons with their holes → flat GeoJSON
  function shapeGeo(T, sh, L) {
    const outs = [], holes = [];
    sh.rings.forEach((ring) => {
      let c = T.ringCoords(ring, L); if (c.length < 4 && L < T.TOP) c = T.ringCoords(ring, T.TOP); if (c.length < 4) return;
      const a = d3.geoArea({type: 'Polygon', coordinates: [c]});
      if (a <= 2 * Math.PI) outs.push({c, a, h: []});
      else if (smallBox(c, 8)) outs.push({c: c.slice().reverse(), a: 4 * Math.PI - a, h: []}); // rounding turned a tiny ring inside out
      else holes.push(c);
    });
    holes.forEach((h) => { const p = h[0]; let best = null; for (const o of outs) if ((!best || o.a < best.a) && d3.geoContains({type: 'Polygon', coordinates: [o.c]}, p)) best = o; if (best) best.h.push(h); });
    if (!outs.length) return null;
    return flat({type: 'MultiPolygon', coordinates: outs.map((o) => [o.c, ...o.h])});
  }
  // lines between a country's regions (arc numbers) → flat lines, split where they cross the date line
  function arcLines(T, arcs, L) {
    const V = T.lev(L), lines = [];
    for (const a of arcs) {
      const i = a < 0 ? ~a : a; let line = [], last = null;
      for (let q = V.off[i]; q < V.off[i + 1]; q++) {
        const X = V.xyz[3 * q], Y = V.xyz[3 * q + 1], Zc = V.xyz[3 * q + 2], p = [Math.atan2(Y, X) * R2D, Math.asin(Math.max(-1, Math.min(1, Zc))) * R2D];
        if (last && Math.abs(p[0] - last[0]) > 180) { if (line.length > 1) lines.push(line); line = []; }
        line.push(p); last = p;
      }
      if (line.length > 1) lines.push(line);
    }
    return {type: 'MultiLineString', coordinates: lines};
  }

  const webgl = () => { try { return !!document.createElement('canvas').getContext('webgl2'); } catch (e) { return false; } }; // MapLibre 6 needs WebGL2; without it the canvas globe loads

  window.mountMapGlobe = function (host, X) {
    if (!window.maplibregl || !webgl()) return null;
    const {$, esc, GEO, C, BY, BYC, S, MICRO, LABEL_AT, GLOBE_HOME, MICRO_AREA, REGION_PX, CARD_W, CLUES, sideOf, level, pick, select, hideTip, showTip, openCountryData, placesFor, isMobile, reduceMotion, clamp, immersive, freeSpace} = X;
    host.innerHTML = `<div class="globewrap" id="gwrap"><div class="gmap" id="gmap" role="application" aria-label="Map. Drag to move, scroll or pinch to zoom, click a country to open its Key Card. The search line above the map gives keyboard access."></div>
      <div class="gctl"><button class="ib" id="g-globe" aria-label="Back to the whole globe" title="The whole globe"><svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="7.6" fill="none" stroke="currentColor" stroke-width="1.5"/><ellipse cx="10" cy="10" rx="3.4" ry="7.6" fill="none" stroke="currentColor" stroke-width="1.3"/><path d="M2.6 7.4h14.8M2.6 12.6h14.8" stroke="currentColor" stroke-width="1.3"/></svg></button><button class="ib" id="g-out" aria-label="Zoom out" title="Zoom out">−</button><label class="gzs" title="Zoom: drag, or use the arrow keys"><input type="range" id="g-zs" min="0" max="100" step="0.1" value="0" aria-label="Zoom level, in percent"><output id="g-zp" for="g-zs">0%</output></label><button class="ib" id="g-in" aria-label="Zoom in" title="Zoom in">+</button><button class="ib" id="g-eu" aria-label="Back: undo the last step" title="Back (undo the last step)"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M8 5 3.5 9.5 8 14" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/><path d="M4 9.5h7.5a4.5 4.5 0 0 1 0 9H9" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg></button><button class="ib" id="g-lay" type="button" aria-expanded="false" aria-controls="g-lays" aria-label="Map layers: terrain, 3D, day and night, rivers, biomes" title="Map layers"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 3 2.5 7 10 11l7.5-4z" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/><path d="m2.5 10.2 7.5 4 7.5-4M2.5 13.4l7.5 4 7.5-4" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/></svg><i class="lyr-dot" hidden></i></button><div class="lyrs" id="g-lays" role="group" aria-label="Map layers" hidden><b class="lyrs-h">Map layers</b><button class="ib lyr" id="g-ter" type="button" aria-pressed="true" aria-label="Terrain: shade the mountains" title="Terrain (mountain shading): on"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M2 16 7.5 7l3 4.6L13 8l5 8z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><path d="m6.3 9 1.2.9 1.1-1" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/></svg><span class="lyr-n">Terrain</span><span class="lyr-sw" aria-hidden="true"></span></button><button class="ib lyr" id="g-3d" type="button" aria-pressed="false" aria-label="3D view: tilt the map as you zoom in, raise mountains and buildings" title="3D view: off"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 2.8 16.4 6.4v7.2L10 17.2l-6.4-3.6V6.4z" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/><path d="M3.6 6.4 10 10l6.4-3.6M10 10v7.2" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/></svg><span class="lyr-n">3D view</span><span class="lyr-sw" aria-hidden="true"></span></button><button class="ib lyr" id="g-night" type="button" aria-pressed="false" aria-label="Day and night: the satellite view with the live day and night line and city lights" title="Day and night: off" hidden><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M15.6 12.6A6.6 6.6 0 0 1 7.4 4.4a6.6 6.6 0 1 0 8.2 8.2z" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/><circle cx="13.6" cy="5.2" r=".9" fill="currentColor"/><circle cx="16" cy="8.4" r=".7" fill="currentColor"/></svg><span class="lyr-n">Day and night</span><span class="lyr-sw" aria-hidden="true"></span></button><button class="ib lyr" id="g-riv" type="button" aria-pressed="false" aria-label="Rivers: the major rivers of the world, with their names" title="Rivers: off"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M5 2.5c3 2.2-2.4 4.6.6 7.3 2.6 2.4 7.8.4 8.5 4.4.3 1.6-.6 2.6-1.4 3.3" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/><path d="M14.5 3.2c-1.3 1.6-.2 3 1.6 3.3" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/></svg><span class="lyr-n">Rivers</span><span class="lyr-sw" aria-hidden="true"></span></button><button class="ib lyr" id="g-bio" type="button" aria-pressed="false" aria-label="Biomes: the world's biomes in colour (forest, savanna, desert, tundra and more)" title="Biomes: off"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 17.5V9.6" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/><path d="M10 10.4C6.4 10.6 4.2 8.4 4.3 4.6 8 4.4 10.2 6.6 10 10.4zM10 12.6c3.1.1 5.2-1.8 5.3-5.2-3.3-.1-5.3 1.9-5.3 5.2z" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/></svg><span class="lyr-n">Biomes</span><span class="lyr-sw" aria-hidden="true"></span></button></div><details class="bio-leg" id="g-bioleg" hidden open><summary>Biomes</summary><ul></ul><p>RESOLVE Ecoregions 2017</p></details></div>
      <div class="gmsg hide" id="gmsg" role="status" aria-live="polite"></div></div>`;
    const wrap = $('#gwrap'), msgEl = $('#gmsg');
    const Z_TOP = 16; // the zoom at 100% on the zoom slider
    let dead = false, msgT = 0, lastSel = null, hrg = null, intent = 0, intentN = null, fallback = false, tilesOK = false;
    const msg = (t, ms = 5000) => { msgEl.textContent = t; msgEl.classList.remove('hide'); clearTimeout(msgT); msgT = setTimeout(() => msgEl.classList.add('hide'), ms); };

    /* ----- data: covered countries, the rest of the world, dots for small countries ----- */
    const T0 = performance.now();
    const baseOf = new Map(GEO.world().map((f) => [f.n, f.i]));
    const dotAt = (window.WORLD_EXTRA && window.WORLD_EXTRA.dots) || {};
    const setD = [], mkD = [];
    C.forEach((c) => {
      const own = GEO.countryShape(c.n), T = own ? GEO.UT : GEO.WT, sh = own || (baseOf.has(c.n) ? GEO.baseShape(baseOf.get(c.n)) : null);
      if (!sh || !sh.rings.length) { const ll = MICRO[c.n] || dotAt[c.n]; if (ll) mkD.push({n: c.n, c, ll, geom: false}); return; }
      const i = GEO.info(T, own ? GEO.countryGeoms(c.n) : GEO.baseGeoms(baseOf.get(c.n)), sh);
      const d = {n: c.n, c, sh, T, own: !!own, area: i.area, tot: i.tot, fb: i.fb, ll: MICRO[c.n] || LABEL_AT[c.n] || i.ll, rad: Math.sqrt(i.area / Math.PI), nreg: GEO.regionCount(c.n)};
      setD.push(d);
      if (MICRO[c.n] || i.tot < MICRO_AREA) mkD.push({n: c.n, c, ll: d.ll, geom: true, rad: d.rad});
    });
    const byN = new Map(setD.map((d) => [d.n, d]));
    const covId = new Map(setD.map((d, i) => [d.n, i])), mkId = new Map(mkD.map((d, i) => [d.n, i]));
    const covData = () => ({type: 'FeatureCollection', features: setD.map((d, i) => { const g = shapeGeo(d.T, d.sh, d.T.TOP); return g ? {type: 'Feature', id: i, properties: {n: d.n, s: sideOf(d.c)}, geometry: g} : null; }).filter(Boolean)});
    const baseData = () => ({type: 'FeatureCollection', features: GEO.world().filter((f) => !BY.has(f.n)).map((f) => { const g = shapeGeo(GEO.WT, GEO.baseShape(f.i), GEO.WT.TOP); return g ? {type: 'Feature', id: f.i, properties: {n: f.n}, geometry: g} : null; }).filter(Boolean)});
    const microData = () => ({type: 'FeatureCollection', features: mkD.map((d, i) => ({type: 'Feature', id: i, properties: {n: d.n, s: sideOf(d.c), g: d.geom ? 1 : 0}, geometry: {type: 'Point', coordinates: d.ll}}))});
    const COV = covData(), BASE = baseData(), MICROS = microData();
    // every country's name and label spot (ours and the rest of the world), biggest first (they win when names collide)
    const NAMES = (() => {
      const out = setD.map((d) => ({t: d.c.short, ll: d.ll, a: d.tot || d.area || 0, bb: d.fb}));
      GEO.world().filter((f) => !BY.has(f.n)).forEach((f) => { const sh = GEO.baseShape(f.i); if (!sh || !sh.rings.length) return; const i = GEO.info(GEO.WT, GEO.baseGeoms(f.i), sh); out.push({t: f.n, ll: i.ll, a: i.tot || 0, bb: i.fb}); });
      return out.sort((a, b) => b.a - a.a);
    })();
    const STAT = {ms: [], last: 0, build: performance.now() - T0};

    /* ----- the 3D view's tilt: flat at globe zoom, rising to the tilt between zoom 3 and 6. Every camera update passes through
       transformCameraUpdate, so flights, the wheel and the slider all tilt alike; amp eases the tilt in and out when 3D is
       switched. A tilt the user drags (right-drag, Ctrl-drag, two fingers) becomes the new tilt. Off, the map always stays flat. ----- */
    let on3d = (() => { try { return localStorage.getItem(K3D) === '1'; } catch (e) { return false; } })();
    let tilt = 48, amp = on3d ? 1 : 0, userTilt = false; // a steeper tilt loads many more tiles towards the horizon
    const TILT_MAX = 68, ramp = (z) => clamp((z - 3) / 3, 0, 1);
    const tiltAt = (z) => tilt * amp * ramp(z);

    /* ----- the map ----- */
    const map = new maplibregl.Map({
      container: 'gmap', style: style(), center: [-GLOBE_HOME[0], -GLOBE_HOME[1]], zoom: 1.2, minZoom: 0, maxZoom: 18.5, maxPitch: 70,
      attributionControl: false, dragRotate: false, pitchWithRotate: false, renderWorldCopies: false, fadeDuration: 150,
      transformCameraUpdate: (st) => { if (userTilt) return {}; const p = tiltAt(st.zoom); return Math.abs(st.pitch - p) > 0.01 ? {pitch: p} : {}; }
    });
    map.touchZoomRotate.disableRotation(); map.keyboard.disableRotation();
    map.scrollZoom.disable(); // the wheel and the trackpad zoom through glide() too (see "one glide" below)
    map.dragPan.enable(reduceMotion() ? {maxSpeed: 0} : {linearity: 0.25, easing: (t) => 1 - Math.pow(1 - t, 3), maxSpeed: 1400, deceleration: 2200}); // a drag glides to a stop
    map.addControl(new maplibregl.AttributionControl({compact: true}), 'bottom-right');
    // phones and tablets: the credits open at first, then fold into their (i) button so they stop covering the zoom controls
    if (document.documentElement.hasAttribute('data-touch')) setTimeout(() => { const a = wrap.querySelector('.maplibregl-ctrl-attrib.maplibregl-compact-show'); if (a && !dead) a.classList.remove('maplibregl-compact-show'); }, 6000);
    map.getCanvas().setAttribute('tabindex', '0');
    window.__map = map; // handy for debugging

    // radius of the globe on screen (px) at the current zoom and centre; and the zoom that gives the old globe's "k" (1 = fills the view)
    let R0 = 330, padNow = {top: 0, bottom: 0, left: 0, right: 0};
    const layout = () => { R0 = Math.max(50, Math.min(wrap.clientWidth, wrap.clientHeight) / 2 - 8); }; // never zero or negative: the map can start in a panel that is still opening
    let sized = wrap.clientWidth > 0 && wrap.clientHeight > 0;
    layout();
    const pxPerRad = () => { const c = map.getCenter(), lat = Math.max(-80, Math.min(80, c.lat)), a = map.project([c.lng, lat]), b = map.project([c.lng + 0.5 / Math.cos(lat / R2D), lat]); return Math.hypot(a.x - b.x, a.y - b.y) / (0.5 / R2D); }; // measured east-west, which the 3D view's tilt leaves unchanged
    const zoomFor = (k, lat) => { // the globe keeps the scale of a flat map at its centre latitude, so the same radius needs less zoom further from the equator
      const c = map.getCenter(), now = pxPerRad(), cosr = Math.cos(Math.min(85, Math.abs(lat)) / R2D);
      let z = now > 0 && isFinite(now) ? map.getZoom() + Math.log2((R0 * k) / now) + Math.log2(cosr / Math.cos(Math.min(85, Math.abs(c.lat)) / R2D))
        : Math.log2((2 * Math.PI * R0 * k * cosr) / 512); // no size on screen yet: the globe's radius is about 512 * 2^zoom / 2π pixels
      if (!isFinite(z)) z = isFinite(map.getZoom()) ? map.getZoom() : 1.5;
      return Math.max(0, Math.min(18, z));
    };
    const syncMinZoom = () => { const z = zoomFor(0.85, map.getCenter().lat); if (isFinite(z)) map.setMinZoom(Math.max(0, z)); };

    function fly(lon, lat, k, ms) {
      const zoom = Math.max(map.getMinZoom(), Math.min(18, zoomFor(k, lat)));
      if (ms <= 0 || reduceMotion()) { glideStop(); map.jumpTo({center: [lon, lat], zoom, padding: padNow}); } else goTo({center: [lon, lat], zoom});
    }
    const wantPad = () => {
      if (!S.sel) return {top: 0, bottom: 0, left: 0, right: 0};
      if (isMobile() && window.LAYOUT && window.LAYOUT.landscape) return {top: 0, bottom: 0, left: 0, right: $('#card').offsetWidth + 16}; // phone on its side: card panel on the right
      if (isMobile()) return {top: 0, bottom: Math.round(Math.min($('#card').offsetHeight, innerHeight * 0.55)), left: 0, right: 0};
      if (immersive && immersive()) { const f = freeSpace(); return {top: 0, bottom: 0, left: f.l, right: f.r}; } // the map runs under the glass panels: frame between them
      return {top: 0, bottom: 0, left: 0, right: Math.round(2 * Math.min(CARD_W / 2, Math.max(0, wrap.clientWidth / 2 - R0 * 0.7)))};
    };
    const syncPad = (ms) => {
      const p = wantPad(); if (Math.abs(p.right - padNow.right) + Math.abs(p.bottom - padNow.bottom) + Math.abs(p.left - padNow.left) < 1) return; padNow = p; // left: the Key Card and the page around the map can change
      if (ms <= 0 || reduceMotion()) { if (G) G.pad1 = p; else map.setPadding(p); } else glide({padding: p}); // joins a glide already under way
    };

    /* ----- one glide: every zoom, pin drop and flight to a place in view moves the camera through here. A critically damped spring
       pulls it to the target: it starts softly, never overshoots, and a new target (another press of +, a state found while the map
       is already on its way to the country) bends the motion instead of stopping and starting it. One jumpTo a frame, marked
       {glide: true}: the heavy end-of-move work waits for the plain jumpTo that closes the glide. -----
       What is followed: zs, the zoom with the latitude taken out (the size of the globe on screen); the centre, as a distance and
       direction from the target. Zooming in, that distance shrinks in screen pixels, so a clicked place slides steadily to the
       middle while it grows; zooming out it is the same path backwards. */
    let G = null, gRaf = 0;
    const cosLat = (lat) => Math.cos(Math.min(85, Math.abs(lat)) / R2D), PADS = ['top', 'bottom', 'left', 'right'];
    const offsetFrom = (t, c) => { // where c lies seen from t: [east, north] in radians along the surface
      const dl = (c[0] - t[0]) / R2D, a = t[1] / R2D, b = c[1] / R2D, d = d3.geoDistance(t, c); if (d < 1e-9) return [0, 0];
      const y = Math.sin(dl) * Math.cos(b), x = Math.cos(a) * Math.sin(b) - Math.sin(a) * Math.cos(b) * Math.cos(dl), h = Math.hypot(x, y) || 1; return [d * y / h, d * x / h];
    };
    const placeAtOffset = (t, v) => { // and back
      const d = Math.hypot(v[0], v[1]); if (d < 1e-9) return t.slice();
      const a = t[1] / R2D, sb = v[0] / d, cb = v[1] / d, la = Math.asin(clamp(Math.sin(a) * Math.cos(d) + Math.cos(a) * Math.sin(d) * cb, -1, 1));
      const lo = t[0] / R2D + Math.atan2(sb * Math.sin(d) * Math.cos(a), Math.cos(d) - Math.sin(a) * Math.sin(la)); return [((lo * R2D + 540) % 360) - 180, la * R2D];
    };
    const spring = (x, v, w, dt) => { const e = Math.exp(-w * dt), t = (v + w * x) * dt; return [(x + t) * e, (v - w * t) * e]; };
    function zoomAround(zoom, ll, zs, out) { // zoom, then turn the map so ll is back under the pointer (whPt); zooming out to the whole globe it lets go, so the globe is not spun away
      map.jumpTo({zoom}, {glide: true}); if (!whPt || !onGlobe(whPt)) return;
      const u = map.unproject([whPt.x, whPt.y]), c = map.getCenter(), f = out ? clamp((zoom - 1.6) / 2, 0, 1) : 1, dl = ((ll[0] - u.lng + 540) % 360) - 180, lat = clamp(c.lat + clamp(ll[1] - u.lat, -20, 20) * f, -80, 80);
      map.jumpTo({center: [c.lng + clamp(dl, -30, 30) * f, lat], zoom: zs + Math.log2(cosLat(lat))}, {glide: true});
    }
    function glideStop() { if (!G) return; G = null; cancelAnimationFrame(gRaf); gRaf = 0; roadsBack(); }
    // o: {center?, zoom?, padding?, around? (a place that stays under the pointer), w? (how quick, 1/s), own? (the slider's thumb is not moved back)}
    function glide(o) {
      if (dead) return;
      const c = map.getCenter(), z = map.getZoom(), old = G, at = [c.lng, c.lat];
      const target = o.center || (old && !o.around && old.t) || null, lat1 = target ? target[1] : c.lat;
      const z1 = clamp(o.zoom == null ? (old ? old.z1 : z) : o.zoom, map.getMinZoom(), map.getMaxZoom());
      const pad1 = o.padding || padNow;
      if (reduceMotion()) { glideStop(); if (o.around) { zoomAround(z1, o.around, z1 - Math.log2(cosLat(c.lat)), z1 < z); map.jumpTo({}); } else map.jumpTo(Object.assign({zoom: z1, padding: pad1}, target ? {center: target} : {})); return; }
      const zs1 = z1 - Math.log2(cosLat(lat1)), x = z - Math.log2(cosLat(c.lat)) - zs1, pn = map.getPadding();
      const g = {t: target, z1, zs1, x, vx: old ? old.vx : 0, around: o.around || null, pad1, pad: PADS.map((k) => (pn[k] || 0) - pad1[k]), vp: old ? old.vp : [0, 0, 0, 0], own: !!o.own,
        w: o.w || (o.zoom == null && old ? old.w : clamp(6.6 - Math.abs(x) * 0.4, 3.7, 6.6)), vd: [0, 0], last: old ? old.last : 0};
      if (target) {
        g.d = offsetFrom(target, at); g.out = x > 0.3;
        if (g.out) { g.D = g.d; g.X = x; g.k = 1; g.vk = 0; } // leaving: the way in, backwards
        else { const S = Math.pow(2, x), v = old ? old.vd : [0, 0]; g.q = g.d.map((d) => d * S); g.vq = g.d.map((d, i) => v[i] * S + d * S * Math.LN2 * g.vx); }
      }
      G = g; if (!gRaf) gRaf = requestAnimationFrame(glideStep);
    }
    function glideStep(now) {
      gRaf = 0; const g = G; if (!g || dead) return;
      const dt = g.last ? clamp((now - g.last) / 1000, 0.001, 0.1) : 1 / 60; g.last = now;
      [g.x, g.vx] = spring(g.x, g.vx, g.w, dt);
      for (let i = 0; i < 4; i++) [g.pad[i], g.vp[i]] = spring(g.pad[i], g.vp[i], g.w, dt);
      let far = 0, ctr = null;
      if (g.t) {
        const was = g.d;
        if (g.out) { [g.k, g.vk] = spring(g.k, g.vk, g.w, dt); const f = 1 - (1 - g.k) * Math.pow(2, -g.x); g.d = g.D.map((d) => d * f); }
        else { const S = Math.pow(2, g.x); for (let i = 0; i < 2; i++) [g.q[i], g.vq[i]] = spring(g.q[i], g.vq[i], g.w, dt); g.d = g.q.map((q) => q / S); }
        g.vd = g.d.map((d, i) => (d - was[i]) / dt); far = Math.hypot(g.d[0], g.d[1]) * 81.5 * Math.pow(2, g.z1); ctr = placeAtOffset(g.t, g.d);
      }
      const pad = {}; PADS.forEach((k, i) => { pad[k] = Math.max(0, g.pad1[k] + g.pad[i]); });
      const rest = Math.abs(g.x) < 0.002 && Math.abs(g.vx) < 0.02 && far < 0.4 && g.pad.every((v) => Math.abs(v) < 0.4);
      if (rest) { // the last step lands exactly, as an ordinary move: the map's handlers see one finished movement
        G = null; const o = {padding: g.pad1}; if (!g.around) o.zoom = g.z1; else o.zoom = map.getZoom(); if (g.t) o.center = g.t; map.jumpTo(o); map.fire('zoomend'); roadsBack(); return;
      }
      const zoom = g.zs1 + g.x + Math.log2(cosLat(ctr ? ctr[1] : map.getCenter().lat));
      if (g.around) zoomAround(zoom, g.around, g.zs1 + g.x, g.x > 0);
      else map.jumpTo(Object.assign({zoom, padding: pad}, ctr ? {center: ctr} : {}), {glide: true});
      if (G === g && !gRaf) gRaf = requestAnimationFrame(glideStep);
    }
    // a hand on the map takes over at once
    map.on('dragstart', glideStop); map.getCanvasContainer().addEventListener('pointerdown', glideStop, true); map.getCanvasContainer().addEventListener('touchstart', glideStop, {capture: true, passive: true});
    /* the wheel and the trackpad: each turn moves the target, the glide follows, and the place under the pointer stays there */
    let whPt = null, whLL = null;
    const onWheel = (e) => {
      if (!styleReady || (e.target.closest && e.target.closest('.maplibregl-ctrl'))) return;
      e.preventDefault();
      const dy = e.deltaMode === 1 ? e.deltaY * 40 : e.deltaMode === 2 ? e.deltaY * 300 : e.deltaY; if (!dy) return;
      const notch = !e.ctrlKey && Math.abs(dy) >= 60, dz = -clamp(dy, -240, 240) / (e.ctrlKey ? 90 : notch ? 230 : 170); // a notch of a mouse wheel (100): 0.43 of a zoom level; Ctrl: a pinch on a trackpad
      const r = map.getCanvasContainer().getBoundingClientRect(), pt = {x: e.clientX - r.left, y: e.clientY - r.top}, z = map.getZoom(), on = G && G.around;
      if (!on || !whPt || Math.hypot(pt.x - whPt.x, pt.y - whPt.y) > 4) { whPt = pt; const ll = onGlobe(pt) ? map.unproject([pt.x, pt.y]) : map.getCenter(); whLL = [ll.lng, ll.lat]; }
      glide({zoom: clamp((on ? G.z1 : z) + dz, z - 2.5, z + 2.5), around: whLL, w: notch ? 11 : 20});
    };
    map.getCanvasContainer().addEventListener('wheel', onWheel, {passive: false});
    /* arriving close up: the streets are asked for the moment the flight starts, and fade in when they are there */
    const ROADS = ['b-minor-case', 'b-minor', 'b-sec-case', 'b-sec', 'b-pri-case', 'b-pri', 'b-mw-case', 'b-mw', 'b-rail', 'b-path'];
    let roadsOff = false, roadsT = 0;
    const roads = (v, ms) => ROADS.forEach((id) => { if (map.getLayer(id)) { map.setPaintProperty(id, 'line-opacity-transition', {duration: ms, delay: 0}); map.setPaintProperty(id, 'line-opacity', v); } });
    const roadsBack = () => { // once the flight is over and the street tiles are in (or after 2 s)
      if (!roadsOff) return; clearInterval(roadsT); const t = performance.now();
      roadsT = setInterval(() => { if (dead) { clearInterval(roadsT); return; } if (G || (!map.isSourceLoaded('omt') && performance.now() - t < 2000)) return; clearInterval(roadsT); roadsOff = false; roads(1, 450); }, 60);
    };
    const warmed = new Set();
    function warmTiles(cam) { // the target's street tiles, straight into the browser's cache: the flight's own passing tiles are dropped on the way, these are not
      const src = map.getSource('omt'), url = src && src.tiles && src.tiles[0], net = navigator.connection; if (!url || (net && net.saveData)) return;
      const z = Math.min(14, Math.floor(cam.zoom)), n = 2 ** z, la = clamp(cam.center[1], -85, 85) / R2D, px = 512 * 2 ** (cam.zoom - z);
      const x = (cam.center[0] + 180) / 360 * n, y = (1 - Math.asinh(Math.tan(la)) / Math.PI) / 2 * n, hw = (wrap.clientWidth - padNow.left - padNow.right) / 2 / px, hh = (wrap.clientHeight - padNow.top - padNow.bottom) / 2 / px, list = [];
      for (let i = Math.floor(x - hw); i <= Math.floor(x + hw); i++) for (let j = Math.max(0, Math.floor(y - hh)); j <= Math.min(n - 1, Math.floor(y + hh)); j++) list.push([((i % n) + n) % n, j, Math.hypot(i + 0.5 - x, j + 0.5 - y)]);
      list.sort((a, b) => a[2] - b[2]).slice(0, 6).forEach(([i, j]) => { const u = url.replace('{z}', z).replace('{x}', i).replace('{y}', j); if (!warmed.has(u)) { warmed.add(u); fetch(u).catch(() => warmed.delete(u)); } });
    }
    const kFor = (area) => (area < 0.0004 ? 4.8 : area < 0.002 ? 3.4 : area < 0.008 ? 2.3 : area < 0.03 ? 1.8 : area < 0.1 ? 1.4 : 1.1);
    function flyToCountry(name, ll) { // (ll: the spot clicked, kept in the middle while its state is looked up) frame the whole country beside the Key Card, close enough for its region lines to show
      const d = byN.get(name) || mkD.find((x) => x.n === name); if (!d) return;
      if (d.fb && !MICRO[d.n]) {
        const [[w, so], [e, n]] = d.fb, cap = capOf(d.n);
        let cam = frameCam(w, so, e, n, 11, isMobile() ? 0.9 : 0.96, true); // north and south borders at the page's edges
        if (cap && !inView(cap, cam)) cam = frameCam(w, so, e, n, 11); // the capital would be out of view: the whole country, as before
        selZoom = cam.zoom; viewMode = null; goTo(ll ? {center: ll, zoom: Math.max(cam.zoom, map.getZoom())} : cam); return;
      }
      fly(d.ll[0], d.ll[1], d.area == null ? 4.8 : kFor(d.area), 900);
    }
    const home = () => fly(-GLOBE_HOME[0], -GLOBE_HOME[1], 1, 900);

    /* ----- zoom slider: 0% = the whole globe, 100% = street level. Dragging sets the glide's target,
       so the zoom follows the thumb without lag ----- */
    const ZS = $('#g-zs'), ZP = $('#g-zp'); // Z_TOP (100%) is set with the other constants above
    const zLo = () => map.getMinZoom(), toPct = (z) => clamp(100 * (z - zLo()) / (Z_TOP - zLo()), 0, 100), toZoom = (p) => zLo() + (Z_TOP - zLo()) * p / 100;
    let zDrag = false;
    // what the slider zooms into: the search pin, else the highlighted regions or towns (a language, a region, a search),
    // else the open country, else a single highlighted country; with none of these, the middle of the view
    function focusPoint() {
      if (pin) { const q = pin.getLngLat(); return [q.lng, q.lat]; }
      const sp = selPinLL(); if (sp) return sp; // the pin on the open district, state or country
      const P = S.hp, RG = window.REGIONS, T = window.TOWNS, pts = [];
      if (P && RG && (T || !P.towns.length)) { P.regions.forEach((id) => { const g = GEO.regionGeom(id); if (g) { const [[w, so], [e, n]] = d3.geoBounds(g); pts.push([w, so], [e, n]); } else pts.push([RG[id].x, RG[id].y]); }); P.towns.forEach((id) => { if (Number.isFinite(T.x[id])) pts.push([T.x[id], T.y[id]]); }); }
      if (pts.length) { let w = 999, e = -999, so = 90, n = -90; pts.forEach(([x, y]) => { w = Math.min(w, x); e = Math.max(e, x); so = Math.min(so, y); n = Math.max(n, y); }); return [(w + e) / 2, (so + n) / 2]; }
      const one = S.sel || (S.hl && S.hl.size === 1 ? [...S.hl][0] : null), d = one && (byN.get(one) || mkD.find((x) => x.n === one));
      if (d && d.fb && !MICRO[d.n]) { let [[w, so], [e, n]] = d.fb; if (e < w) e += 360; return [((w + e) / 2 + 540) % 360 - 180, (so + n) / 2]; }
      return d ? d.ll : null;
    }
    const showPct = (p) => { ZS.value = p.toFixed(1); ZP.textContent = Math.round(p) + '%'; ZS.style.setProperty('--p', p.toFixed(1) + '%'); document.getElementById('stage').classList.toggle('zoomed', p >= 6); }; // the title only shows at the whole-globe view, 0–5% (index.html)
    ZS.addEventListener('input', () => { const p = +ZS.value; showPct(p); glide({zoom: toZoom(p), center: G && G.own ? G.t : focusPoint(), w: 10, own: true}); }); // the selected place glides to the middle as it grows
      ZS.addEventListener('keydown', (e) => { // keys move in useful steps (the fine 0.1% step is for dragging)
      const st = {ArrowRight: 5, ArrowUp: 5, ArrowLeft: -5, ArrowDown: -5, PageUp: 20, PageDown: -20, Home: -100, End: 100}[e.key]; if (st == null) return;
      e.preventDefault(); e.stopPropagation(); ZS.value = clamp(+ZS.value + st, 0, 100); ZS.dispatchEvent(new Event('input'));
    });
    ZS.addEventListener('pointerdown', () => { zDrag = true; });
    const zEnd = () => { zDrag = false; };
    ZS.addEventListener('pointerup', zEnd); ZS.addEventListener('pointercancel', zEnd); ZS.addEventListener('change', zEnd);
    map.on('zoom', () => { if (!zDrag && !(G && G.own)) showPct(toPct(map.getZoom())); }); // buttons, wheel, pinch and flights move the thumb too
    map.once('load', () => showPct(toPct(map.getZoom())));
    const zoomBy = (dz) => { // + and −: towards the pin (or the open place) when there is one, else the middle of the view
      const a = dz > 0 ? focusPoint() : null, z = (G ? G.z1 : map.getZoom()) + dz; // pressed again on the way: one level further than the last press
      glide({zoom: z, center: a, w: 6.5});
    };
    $('#g-in').onclick = () => zoomBy(1);
    $('#g-out').onclick = () => zoomBy(-1);
    $('#g-eu').onclick = () => { if (dSel) { backToState(); return; } if (X.goBack) X.goBack(); }; // one step back (from a district: its state)
    const terBtn = $('#g-ter');
    const syncTerrainBtn = () => { terBtn.setAttribute('aria-pressed', String(terrainOn)); terBtn.title = 'Terrain (mountains and heights): ' + (terrainOn ? 'on' : 'off'); };
    syncTerrainBtn();
    terBtn.onclick = () => { // off removes the elevation source, so no more tiles are fetched; on adds it back under the water
      terrainOn = !terrainOn; try { localStorage.setItem(TKEY, terrainOn ? '1' : '0'); } catch (e) { /* storage off: this visit only */ }
      syncTerrainBtn(); if (!styleReady) return;
      if (terrainOn) { if (!map.getSource('dem')) map.addSource('dem', demSource()); terrainLayers().forEach((l) => { if (!map.getLayer(l.id)) map.addLayer(l, 'b-water'); }); }
      else { TERRAIN_LAYERS.forEach((id) => { if (map.getLayer(id)) map.removeLayer(id); }); if (map.getSource('dem')) map.removeSource('dem'); }
      reliefApply();
    };
    const reliefApply = () => { // the globe-zoom relief follows Terrain and the device tier; it sits under the satellite layer
      if (!styleReady) return;
      const want = reliefWanted(), has = !!map.getLayer('b-relief0');
      if (want && !has) { if (!map.getSource('relief0')) map.addSource('relief0', reliefSource()); map.addLayer(RELIEF_LAYER, map.getLayer('b-sat') ? 'b-sat' : 'o-base'); reliefNoted(); }
      else if (!want && has) { map.removeLayer('b-relief0'); if (map.getSource('relief0')) map.removeSource('relief0'); }
    };
    const satApply = () => { // add or remove the imagery to match satOn and the device tier; a tier change re-adds it at the new depth
      if (!styleReady) return;
      if (map.getLayer('b-sat')) map.removeLayer('b-sat'); if (map.getSource('sat')) map.removeSource('sat');
      if (map.getLayer('b-sat-near')) map.removeLayer('b-sat-near'); if (map.getSource('satnear')) map.removeSource('satnear');
      if (map.getLayer('b-sharp')) map.removeLayer('b-sharp'); if (map.getSource('sharp')) map.removeSource('sharp');
      if (satOn && satAllowed()) { map.addSource('sat', satSource()); map.addLayer(SAT_LAYER, 'o-land-c'); map.addSource('satnear', nearSource()); map.addLayer(NEAR_LAYER, 'o-land-c'); satNoted(); } // right above the background, as at the start
      if (sharpWanted()) { map.addSource('sharp', sharpSource()); map.addLayer(SHARP_LAYER, 'o-land-c'); sharpNoted(); }
      if (map.getLayer('b-hill')) map.setPaintProperty('b-hill', 'hillshade-exaggeration', hillX());
      reliefApply();
    };
    sharpDown = () => { if (!dead) satApply(); }; // six failed tiles and none that worked: today's photo and full shading for the rest of the visit
    map.once('idle', () => { reliefLate = true; reliefApply(); }); // the globe-zoom relief comes after the first picture
    const nightBtn = $('#g-night');
    const hhmm = () => { const d = new Date(nightBucket() * NIGHT_STEP); return String(d.getUTCHours()).padStart(2, '0') + ':' + String(d.getUTCMinutes()).padStart(2, '0'); };
    const syncNightBtn = () => { const on = nightOn && satOn && satAllowed(); nightBtn.hidden = !satAllowed(); nightBtn.setAttribute('aria-pressed', String(on));
      nightBtn.title = 'Day and night: ' + (on ? `on, the sun as at ${hhmm()} UTC (updates every 10 minutes)` : 'off'); };
    const keep = (k, v) => { try { localStorage.setItem(k, v ? '1' : '0'); } catch (e) { /* storage off: this visit only */ } };
    syncNightBtn();
    nightBtn.onclick = () => { nightOn = !nightOn; keep(NKEY, nightOn); syncNightBtn(); satApply(); }; // Day and night: the imagery with the live day/night line
    let nightAt = nightBucket();
    const nightTick = setInterval(() => { // a new 10-minute step: the tiles on screen are blended again for the new sun
      const b = nightBucket(); if (b === nightAt) return; nightAt = b;
      if (nightOn && satOn && styleReady && map.getSource('sat') && map.getSource('sat').setTiles) { map.getSource('sat').setTiles(['nt://{z}/{x}/{y}?t=' + b]); map.getSource('satnear').setTiles(nearTiles()); syncNightBtn(); }
    }, 30000);
    const onTier = () => { syncNightBtn(); reliefApply(); satApply(); };
    window.addEventListener('geo-tier', onTier);
    const rivBtn = $('#g-riv');
    const syncRivBtn = () => { rivBtn.setAttribute('aria-pressed', String(rivOn)); rivBtn.title = 'Rivers: ' + (rivOn ? 'on' : 'off'); };
    const rivApply = () => { // add or remove the rivers to match rivOn; the data loads the first time
      if (!styleReady) return;
      if (rivOn && !map.getLayer('o-riv')) {
        LAYERS.lazyScript(RIV_SRC, () => !!window.RIVERS).then(() => {
          if (dead || !rivOn || !window.RIVERS || map.getLayer('o-riv')) return;
          if (!map.getSource('riv')) map.addSource('riv', {type: 'geojson', data: riversGeo(), attribution: window.CREDITS ? CREDITS.attr('nerivers') : 'Rivers: Natural Earth'});
          map.addLayer(RIV_LINE, 'b-building'); map.addLayer(RIV_LAB, 'b-water-name'); rivNoted();
        });
      } else if (!rivOn && map.getLayer('o-riv')) { map.removeLayer('o-riv-lab'); map.removeLayer('o-riv'); map.removeSource('riv'); }
    };
    syncRivBtn();
    rivBtn.onclick = () => { rivOn = !rivOn; keep(RKEY, rivOn); syncRivBtn(); rivApply(); };
    const bioBtn = $('#g-bio'), bioLeg = $('#g-bioleg');
    const legend = () => { const B = window.BIOMES; if (!B || !bioLeg || bioLeg.dataset.built) return; bioLeg.dataset.built = '1';
      const hex = (c) => (/^#[0-9a-f]{6}$/i.test(c) ? c : '#cccccc');
      if (document.documentElement.dataset.ui === 'mobile') bioLeg.open = false; // folded on phones: the open list would cover the map
      bioLeg.querySelector('ul').innerHTML = Object.keys(B.b).map((k) => `<li><i style="background:${hex(B.b[k].c)}"></i>${esc(B.b[k].n)}</li>`).join(''); };
    const syncBioBtn = () => { bioBtn.setAttribute('aria-pressed', String(bioOn)); bioBtn.title = 'Biomes: ' + (bioOn ? 'on' : 'off'); if (bioLeg) bioLeg.hidden = !(bioOn && map.getLayer('o-bio')); };
    const bioApply = () => { // add or remove the biomes to match bioOn; the shapes load the first time
      if (!styleReady) return;
      if (bioOn && !map.getLayer('o-bio')) {
        LAYERS.lazyScript(BIO_SRC, () => !!window.BIOMES).then(() => {
          if (dead || !bioOn || !window.BIOMES || map.getLayer('o-bio')) return;
          if (!map.getSource('bio')) map.addSource('bio', {type: 'geojson', data: biomesGeo(), tolerance: 0.5, attribution: window.CREDITS ? CREDITS.attr('resolve') : 'Biomes: RESOLVE Ecoregions 2017'});
          map.addLayer(BIO_LAYER(), 'o-cov'); bioNoted(); legend(); syncBioBtn();
          if (window.BIO) BIO.load(); // the region tooltips name the biomes too
        });
      } else if (!bioOn && map.getLayer('o-bio')) { map.removeLayer('o-bio'); map.removeSource('bio'); }
      syncBioBtn();
    };
    syncBioBtn();
    bioBtn.onclick = () => { bioOn = !bioOn; keep(BKEY, bioOn); bioApply(); };
    // one Layers button holds every map toggle (2026-12-14): a panel of named switches; a dot on the button while anything beyond
    // Terrain is on. Esc or a click elsewhere closes it
    const layBtn = $('#g-lay'), lays = $('#g-lays'), layDot = layBtn.querySelector('.lyr-dot');
    const layOpen = (on) => { lays.hidden = !on; layBtn.setAttribute('aria-expanded', String(on)); if (on) (lays.querySelector('.lyr:not([hidden])') || layBtn).focus(); };
    layBtn.onclick = () => layOpen(lays.hidden);
    const layAway = (e) => { if (!lays.hidden && !e.target.closest('#g-lays') && !e.target.closest('#g-lay')) layOpen(false); };
    const layKey = (e) => { if (e.key === 'Escape' && !lays.hidden) { layOpen(false); layBtn.focus(); } };
    document.addEventListener('pointerdown', layAway); document.addEventListener('keydown', layKey);
    const layMark = () => { layDot.hidden = ![...lays.querySelectorAll('.lyr')].some((b) => !b.hidden && b.id !== 'g-ter' && b.getAttribute('aria-pressed') === 'true'); };
    const layObs = new MutationObserver(layMark); layObs.observe(lays, {subtree: true, attributes: true, attributeFilter: ['aria-pressed', 'hidden']}); layMark();
    $('#g-globe').onclick = () => { if (X.resetAll) X.resetAll(); home(); }; // the whole globe, nothing open

    /* ----- the 3D view: raised ground, standing buildings, sky and atmosphere, turning and tilting by hand. Switched by
       the 3D button above Terrain on the map (saved in localStorage geo.3d.v1); a 'geo-3d' event switches it too ----- */
    const sync3dBtn = () => { const b = $('#g-3d'); if (b) { b.setAttribute('aria-pressed', String(on3d)); b.title = '3D view: ' + (on3d ? 'on' : 'off'); } };
    const handsFree = (on) => { // turning by hand only in 3D
      if (on) { map.dragRotate.enable(); map.touchZoomRotate.enableRotation(); map.keyboard.enableRotation(); }
      else { map.dragRotate.disable(); map.touchZoomRotate.disableRotation(); map.keyboard.disableRotation(); }
    };
    let terrainNow = false;
    function syncTerrain3d() { // raised ground only where it shows (see TERRAIN_ON_Z); the elevation tiles load only while it is on
      if (!styleReady) return;
      const z = map.getZoom(), want = on3d && (terrainNow ? z >= TERRAIN_OFF_Z : z >= TERRAIN_ON_Z);
      if (want === terrainNow) return; terrainNow = want;
      map.setTerrain(want ? TERRAIN_3D : null);
    }
    map.on('moveend', (e) => { if (!e.glide) syncTerrain3d(); }); // switched only while the camera is still: switching mid-flight made a ~100 ms hitch
    function add3d() {
      if (!styleReady) return;
      if (!map.getSource('dem3d')) map.addSource('dem3d', dem3dSource());
      syncTerrain3d();
      if (!map.getLayer('b-bld3d')) map.addLayer(BLD3D, 'o-dname'); // under every name
      map.setSky(SKY_3D);
    }
    function drop3d() {
      if (!styleReady) return;
      terrainNow = false; map.setTerrain(null); if (map.getLayer('b-bld3d')) map.removeLayer('b-bld3d'); if (map.getSource('dem3d')) map.removeSource('dem3d');
      map.setSky(SKY_FLAT);
    }
    let ampRaf = 0;
    function set3d(on) {
      on3d = on; try { localStorage.setItem(K3D, on ? '1' : '0'); } catch (e) { /* storage off: this visit only */ }
      sync3dBtn(); handsFree(on); cancelAnimationFrame(ampRaf);
      if (on) add3d();
      const from = amp, to = on ? 1 : 0, b0 = map.getBearing(), t0 = performance.now(), ms = reduceMotion() ? 0 : 750;
      const step = () => { // ease the tilt (and, switching off, the turn) in or out; jumpTo runs the camera through transformCameraUpdate
        const k = ms ? Math.min(1, (performance.now() - t0) / ms) : 1, e = easeIO(k);
        amp = from + (to - from) * e; map.jumpTo(on ? {} : {bearing: b0 * (1 - e)});
        if (k < 1) { ampRaf = requestAnimationFrame(step); return; }
        ampRaf = 0; if (!on) drop3d();
      };
      step();
      if (on && map.getZoom() < 3) msg('3D on: zoom in to tilt the map · right-drag or two fingers to turn and tilt', 6000);
    }
    sync3dBtn(); handsFree(on3d);
    $('#g-3d').onclick = () => set3d(!on3d);
    const on3dEvt = (e) => { if (!!e.detail !== on3d) set3d(!!e.detail); };
    window.addEventListener('geo-3d', on3dEvt);
    map.on('pitchstart', (e) => { if (on3d && e.originalEvent) userTilt = true; }); // the user tilts by hand
    map.on('pitchend', () => {
      if (!userTilt) return; userTilt = false;
      const r = ramp(map.getZoom()) * amp; if (r > 0.05) tilt = clamp(map.getPitch() / r, 0, TILT_MAX); // that tilt is kept as you zoom
    });

    /* ----- searched regions and towns ----- */
    let plFor = null;
    const regionGeo = new Map();
    const regionPoly = (id) => { if (!regionGeo.has(id)) { const sh = GEO.regionShape(id); regionGeo.set(id, sh ? shapeGeo(GEO.UT, sh, GEO.UT.TOP) : null); } return regionGeo.get(id); };
    let plD = {regions: [], towns: []};
    function buildPlaces() {
      plFor = S.hp; const R = window.REGIONS, T = window.TOWNS;
      plD = {regions: [], towns: []};
      if (S.hp && R && (T || !S.hp.towns.length)) {
        plD.regions = S.hp.regions.map((id) => { const r = R[id]; return {kind: 'region', id, name: r.n, code: r.c, ll: [r.x, r.y]}; });
        plD.towns = S.hp.towns.map((id) => ({kind: 'town', id, name: T.n[id], code: T.cc[T.c[id]], ll: [T.x[id], T.y[id]], pop: T.p[id]}));
        const hp = S.hp, w = placesFor(hp); if (w) w.then(() => { if (!dead && plFor === hp) { plFor = undefined; paint(); } }); // outlines or town positions still on their way: drawn again with them
      }
      const feats = [], labs = [], named = new Set();
      plD.regions.forEach((d, i) => {
        const g = regionPoly(d.id);
        feats.push({type: 'Feature', properties: {kind: 'region', i, lang: !!(S.hp && S.hp.lang)}, geometry: g || {type: 'Point', coordinates: d.ll}});
        if (!g) feats.push({type: 'Feature', properties: {kind: 'town', i: -1, pop: 0}, geometry: {type: 'Point', coordinates: d.ll}});
        const rc = (window.REGION_CAPITALS || {})[d.id]; // a region named like its capital (Puducherry): its name once, on the capital
        if (!rc || rc[0] !== d.name) labs.push({type: 'Feature', properties: {name: d.name, kind: 'region', k: i}, geometry: {type: 'Point', coordinates: d.ll}}); named.add(d.name);
      });
      plD.towns.forEach((d, i) => {
        if (!Number.isFinite(d.ll[0])) return;
        feats.push({type: 'Feature', properties: {kind: 'town', i, pop: d.pop}, geometry: {type: 'Point', coordinates: d.ll}});
        if (!named.has(d.name)) labs.push({type: 'Feature', properties: {name: d.name, kind: 'town', k: 1000 + i}, geometry: {type: 'Point', coordinates: d.ll}});
      });
      if (map.getSource('pl')) { map.getSource('pl').setData({type: 'FeatureCollection', features: feats}); map.getSource('pllab').setData({type: 'FeatureCollection', features: labs.slice(0, 40)}); }
    }

    /* ----- the selected state's districts (names and the borders between them), from districts/<CC>.js: one file per country,
       fetched the first time one of its states is selected. districts/index.js comes first, so a country without districts costs no
       request. Region numbers point into regions.js, so a file from another build (its stamp differs) is not drawn ----- */
    const loadJS = (src) => new Promise((ok, no) => { const el = document.createElement('script'); el.src = src; el.onload = () => { el.remove(); ok(); }; el.onerror = () => { el.remove(); no(); }; document.head.appendChild(el); });
    const dRecent = [];
    function trimDistricts(cc) { // memory: decoded borders only for the open country; files for the last 3 countries (others come back from the browser cache)
      const all = window.DISTRICTS || {}, i = dRecent.indexOf(cc); if (i >= 0) dRecent.splice(i, 1); dRecent.push(cc);
      Object.keys(all).forEach((k) => { if (k !== cc) delete all[k].ll; });
      while (dRecent.length > 3) { const old = dRecent.shift(); delete all[old]; dFiles.delete(old); }
    }
    let dIndexP = null; const dFiles = new Map();
    function loadDistricts(cc) {
      dIndexP = dIndexP || loadJS('shared/geo/districts/index.js?v=' + (window.REGIONS_BUILD || '')).catch(() => null);
      return dIndexP.then(() => {
        const I = window.DISTRICT_INDEX; if (!I || I.build !== window.REGIONS_BUILD || !I.n[cc]) return null;
        if (!dFiles.has(cc)) dFiles.set(cc, loadJS(`shared/geo/districts/${cc}.js?v=${I.build}`).then(() => { const D = (window.DISTRICTS || {})[cc]; return D && D.build === window.REGIONS_BUILD ? D : null; }).catch(() => null));
        return dFiles.get(cc);
      });
    }
    function districtArcs(D) { // decoded once per country: [lon, lat] points of each arc (same encoding as geo.js)
      if (D.ll) return D.ll;
      const [kx, ky, ox, oy] = D.t;
      return (D.ll = D.a.map((s) => {
        const o = []; let cur = 0, sh = 0, half = 0, have = false, x = 0, y = 0;
        for (let j = 0; j < s.length; j++) {
          const b = s.charCodeAt(j) - 63; cur |= (b & 31) << sh; if (b >= 32) { sh += 5; continue; }
          const v = cur & 1 ? -((cur + 1) >> 1) : cur >> 1; cur = 0; sh = 0;
          if (!have) { half = v; have = true; continue; } have = false; x += half; y += v; o.push([x * kx + ox, y * ky + oy]);
        }
        return o;
      }));
    }
    const distState = () => { const P = S.hp; return P && !P.lang && P.regions.length === 1 && !P.towns.length ? P.regions[0] : null; }; // one state picked
    let dFor = null, distD = [], dSel = null, dHov = null;
    const ringLL = (A, ring) => { const out = []; for (const i of ring) { const p = i < 0 ? A[~i].slice().reverse() : A[i]; out.push(...(out.length ? p.slice(1) : p)); } return out; };
    function setDistrictHover(d) {
      if (d === dHov) return; dHov = d; if (!map.getSource('dhov')) return;
      map.getSource('dhov').setData(d && d !== dSel ? {type: 'Feature', properties: {}, geometry: d.g} : EMPTY);
    }
    function frameDistrict(d, ms) { const [w, so, e, n] = d.bb; goTo(frameCam(w, so, e, n, 12.5, 0.8), ms); }
    function selectDistrict(d, stay) { // a district clicked: its outline drawn (stay: where the map is; else turned and zoomed to fit it)
      dSel = d; setDistrictHover(null);
      if (map.getSource('dsel')) map.getSource('dsel').setData(d ? {type: 'Feature', properties: {}, geometry: d.g} : EMPTY);
      if (d && !stay) frameDistrict(d);
      syncSelPin();
    }
    function backToState() { // one step back from a district: the whole state again
      const r = dFor; selectDistrict(null); if (r == null) return;
      const g = GEO.regionGeom(r); if (!g) return; const [[w, so], [e, n]] = d3.geoBounds(g);
      goTo(frameCam(w, so, e, n, pctZoom(50), 0.9));
    }
    const tipDistrict = (d) => { const c = BYC.get(d.cc), R = window.REGIONS && window.REGIONS[d.r];
      const k = d.k && d.k[0] === '≈' ? '≈ ' + esc(d.k.slice(1)) + ' (a nearby town’s code)' : esc(d.k); // ≈: taken from the nearest town with a known code
      return `<div class="h">${c ? `<span class="fl">${c.flag}</span>` : ''}${esc(d.n)}</div><div class="tp">District${R ? ' of ' + esc(R.n) : ''}${d.k ? ' · ☎ ' + k : ''}</div>`; };
    function syncDistricts() {
      if (!map.getSource('dist')) return;
      const r = distState(), RG = window.REGIONS;
      if (r === dFor) return; dFor = r; distD = []; selectDistrict(null); setDistrictHover(null);
      ['dist', 'dlab', 'dfill'].forEach((s) => map.getSource(s).setData(EMPTY));
      if (r == null || !RG || !RG[r]) return;
      loadDistricts(RG[r].c).then((D) => {
        if (dead || dFor !== r || !D) return;
        trimDistricts(D.cc);
        const A = districtArcs(D), use = new Map(), labs = [], fills = [];
        D.d.forEach(([dr, n, x, y, polys, k]) => {
          if (dr !== r) return;
          let w = 999, e = -999, so = 99, no = -99; // the district's extent, so the biggest are placed first
          polys.forEach((p) => p.forEach((ring, k) => ring.forEach((i) => {
            const a = i < 0 ? ~i : i; use.set(a, (use.get(a) || 0) + 1);
            if (!k) A[a].forEach(([px, py]) => { if (px < w) w = px; if (px > e) e = px; if (py < so) so = py; if (py > no) no = py; });
          })));
          const g = {type: 'MultiPolygon', coordinates: polys.map((p) => p.map((ring) => ringLL(A, ring)))};
          const d = {n, k: k || '', r, cc: D.cc, g, bb: [w, so, e, no], ll: [x, y]}; fills.push({type: 'Feature', properties: {i: distD.length}, geometry: g}); distD.push(d);
          if (!capNames.includes(n)) labs.push({type: 'Feature', properties: {n, a: (e - w) * (no - so)}, geometry: {type: 'Point', coordinates: [x, y]}}); // Chennai under its capital: named once
        });
        labs.sort((p, q) => q.properties.a - p.properties.a).forEach((f, o) => { f.properties.o = o; });
        const inner = [...use].filter(([, c]) => c > 1).map(([a]) => A[a]); // arcs between two of its districts
        map.getSource('dist').setData({type: 'Feature', properties: {}, geometry: {type: 'MultiLineString', coordinates: inner}});
        map.getSource('dlab').setData({type: 'FeatureCollection', features: labs});
        map.getSource('dfill').setData({type: 'FeatureCollection', features: fills});
      });
    }

    /* ----- the open country's region lines (once it is big enough on screen) and the hovered region ----- */
    let regFor = null, regOn = false;
    const regionsWanted = () => { const d = byN.get(S.sel); return !!d && d.own && d.nreg > 1 && GEO.hasRegions(S.sel) && d.rad * pxPerRad() > REGION_PX; };
    function syncRegions() {
      if (!map.getSource('reg')) return;
      const want = regionsWanted();
      if (want && regFor !== S.sel) { regFor = S.sel; map.getSource('reg').setData({type: 'Feature', properties: {}, geometry: arcLines(GEO.UT, GEO.innerOf(S.sel), GEO.UT.TOP)}); }
      if (want !== regOn) { regOn = want; map.setLayoutProperty('o-reg', 'visibility', want ? 'visible' : 'none'); if (!want) setRegion(null); }
    }
    function setRegion(q) {
      if ((q && q.r) === (hrg && hrg.r)) { if (q) hrg = q; return; }
      hrg = q; if (!map.getSource('hreg')) return;
      const g = q ? regionPoly(q.r) : null;
      map.getSource('hreg').setData(g ? {type: 'Feature', properties: {}, geometry: g} : EMPTY);
    }

    /* ----- dimming, hover and selection ----- */
    let hoverN = null;
    function setHover(n) {
      if (S.hover === n && hoverN === n) return; S.hover = n; hoverN = n;
      if (X.onHover) X.onHover(n); // app.js: a country rested on starts loading its Key Card photos
      if (map.getLayer('o-hover-line')) { const f = ['==', ['get', 'n'], n && n !== S.sel ? n : '']; map.setFilter('o-hover-line', f); map.setFilter('o-hover-fill', f); }
    }
    function paint() {
      if (!styleReady) return;
      syncCaps(); syncCountryView(); queueNames();
      if (S.hp !== plFor) buildPlaces();
      syncDistricts();
      setD.forEach((d) => map.setFeatureState({source: 'cov', id: covId.get(d.n)}, {lv: level(d.c)}));
      mkD.forEach((d) => map.setFeatureState({source: 'micro', id: mkId.get(d.n)}, {lv: level(d.c)}));
      const sf = ['==', ['get', 'n'], S.sel || ''];
      map.setFilter('o-sel-line', sf); map.setFilter('o-sel-halo', sf);
      const hf = ['==', ['get', 'n'], S.hover && S.hover !== S.sel ? S.hover : '']; map.setFilter('o-hover-line', hf); map.setFilter('o-hover-fill', hf);
      syncRegions();
    }
    const selHasPlaces = () => !!S.sel && plD.regions.concat(plD.towns).some((d) => { const c = BYC.get(d.code); return c && c.n === S.sel; });
    function update() {
      const pr = map.getPixelRatio ? map.getPixelRatio() : (window.devicePixelRatio || 1), cv = map.getCanvas();
      if (Math.abs(cv.width / pr - wrap.clientWidth) > 1.5 || Math.abs(cv.height / pr - wrap.clientHeight) > 1.5 || Math.abs(cv.clientWidth - wrap.clientWidth) > 1) { layout(); map.resize(); } // the drawing itself must match the container (else it stretches and clicks land wrong): resize before framing
      syncPad(450);
      paint();
      if (S.sel !== lastSel) { lastSel = S.sel; regFor = null; if (S.sel && !selHasPlaces()) flyToCountry(S.sel); }
      syncSelPin();
    }

    /* ----- pointer ----- */
    const popTxt = (n) => (n >= 1e6 ? (n / 1e6).toFixed(1) + 'M' : n >= 1000 ? Math.round(n / 1000) + 'k' : '');
    const tipPlace = (d) => { const i = CLUES.pinfo(d.kind, d.id), c = BYC.get(d.code); return `<div class="h">${c ? `<span class="fl">${c.flag}</span>` : ''}${esc(d.name)}</div><div class="tp">${d.kind === 'region' ? 'Region' : 'Town'} · ${esc(i ? i.sub : c ? c.short : '')}${i && i.area && d.kind === 'town' ? ' · ☎ ' + esc(i.area) : ''}</div>`; }; // a state shows no calling code (it is only one of its towns'); no population
    const regionLine = (q) => {
      const R = window.REGIONS && window.REGIONS[q.r]; if (!R || (q.c && R.c !== q.c)) return '';
      return `<div class="tp">${esc(R.n)}${R.e && R.e !== R.n ? ' (' + esc(R.e) + ')' : ''}${R.i ? ' · ' + esc(R.i) : ''}</div>${window.BIO ? BIO.tip(R) : ''}`; // no calling code for a state: districts will carry their own
    };
    const tipOf = (c, q) => `<div class="h"><span class="fl">${c.flag}</span>${esc(c.short)}</div>${q ? regionLine(q) : ''}${S.why && S.why.get(c.n) ? `<div class="tp">${esc(S.why.get(c.n))}</div>` : ''}`;
    const HIT = ['o-micro', 'o-plt', 'o-dist-fill', 'o-pl-fill', 'o-cov', 'o-base'];
    const onGlobe = (pt) => { // past the globe's edge MapLibre still answers with the nearest point on the horizon: a point on the surface
      // maps back to itself, one off the globe lands on the horizon, away from the pointer (MapLibre 6 has no public surface test)
      if (map.getZoom() > 5) return true; // zoomed in, the globe fills the view
      const q = map.project(map.unproject(pt)); return Math.hypot(q.x - pt.x, q.y - pt.y) < 3;
    };
    function hitAt(pt) {
      if (!styleReady || !onGlobe(pt)) return null;
      const fs = map.queryRenderedFeatures(pt, {layers: HIT}); if (!fs.length) return null;
      const by = (id) => fs.find((f) => f.layer.id === id);
      let f = by('o-micro'); if (f) { const d = mkD[f.id]; return d ? {k: 'mk', d} : null; }
      f = by('o-plt'); if (f && f.properties.i >= 0) return {k: 'pl', d: plD.towns[f.properties.i]};
      f = by('o-dist-fill'); if (f && distD[f.properties.i]) return {k: 'dist', d: distD[f.properties.i]};
      f = by('o-pl-fill'); if (f) return {k: 'pl', d: plD.regions[f.properties.i]};
      f = by('o-cov'); if (f) { const d = setD[f.id]; return d ? {k: 'set', d} : null; }
      f = by('o-base'); if (f) return {k: 'base', d: {n: f.properties.n}};
      return null;
    }
    const regionUnder = (ll, d) => {
      if (d.n !== S.sel || !regOn || !window.REGIONS) return null;
      const q = GEO.regionAt(d.n, ll); return q ? Object.assign({c: d.c.code}, q) : null;
    };
    let moving = false;
    map.on('movestart', () => { moving = true; }); map.on('moveend', (e) => { if (e.glide) return; moving = false; syncRegions(); syncCountryView(); queueNames(); });
    map.on('move', () => { queueNames(); }); map.on('zoomend', (e) => { if (e.glide) return; syncCountryView(); if (viewMode && Math.abs(map.getZoom() - rnZoom) > 0.15) fitStateNames(); }); // (defined further down)
    map.on('moveend', (e) => { if (X.onCam && !e.glide) { const c = map.getCenter(); X.onCam({c: [c.lng, c.lat], z: map.getZoom()}); } }); // the Back button returns here
    map.on('dragstart', () => { hideTip(); setHover(null); setRegion(null); });
    map.on('mousemove', (e) => {
      if (G || (moving && e.originalEvent.buttons)) return;
      const h = hitAt(e.point), cv = map.getCanvas();
      cv.style.cursor = h && h.k !== 'base' ? 'pointer' : '';
      if (!h || (h.k !== 'mk' && h.k !== 'set')) { clearTimeout(intent); intentN = null; }
      if (!h) { setHover(null); setRegion(null); setDistrictHover(null); hideTip(); return; }
      if (h.k === 'dist') { setHover(null); setRegion(null); setDistrictHover(h.d); showTip(tipDistrict(h.d), e.originalEvent); return; }
      setDistrictHover(null);
      if (h.k === 'mk' || h.k === 'set') {
        if (intentN !== h.d.c.n) { const n = intentN = h.d.c.n; clearTimeout(intent); intent = setTimeout(() => openCountryData(n), 200); } // resting on a country: fetch its region data now
        setHover(h.d.c.n);
        const q = h.k === 'set' ? regionUnder([e.lngLat.lng, e.lngLat.lat], h.d) : null; setRegion(q);
        showTip(tipOf(h.d.c, q), e.originalEvent);
      } else {
        setHover(null); setRegion(null);
        showTip(h.k === 'pl' ? tipPlace(h.d) : `<div class="h">${esc(h.d.n)}</div><div class="tp">Not on the list of ${C.length} destinations</div>`, e.originalEvent);
      }
    });
    map.getCanvas().addEventListener('mouseleave', () => { setHover(null); setRegion(null); setDistrictHover(null); hideTip(); });
    // a click (14 Dec): no country -> state -> district steps any more. The pin drops where the click landed, the Key Card opens for
    // the country under it and the map zooms to the state or province under the pin, filling the space beside the card; the card's
    // clues follow that state. A click on a district of the picked state outlines it in place (its calling code is in its tooltip).
    // Shift-click with a country open still compares the two.
    map.on('click', (e) => {
      const h = hitAt(e.point), ll = [e.lngLat.lng, e.lngLat.lat];
      if (!h) { if (S.sel) { hideTip(); select(null); } return; } // a click on the open sea or off the globe closes the Key Card
      const c = h.k === 'mk' || h.k === 'set' ? h.d.c : h.k === 'dist' ? BYC.get(h.d.cc) : h.k === 'pl' ? BYC.get(h.d.code) : null;
      if (!c) { hideTip(); msg(`${h.d.n} isn't one of the ${C.length} countries on the sheet.`); return; }
      if (e.originalEvent.shiftKey && S.sel && S.sel !== c.n) { pick(c.n, e.originalEvent); return; } // compare
      hideTip(); clickAt = {ll, t: performance.now()}; setTimeout(syncSelPin, 0); // the pin goes where the click landed
      if (h.k === 'dist') { selectDistrict(h.d, true); return; } // inside the picked state: that district outlined, no new zoom
      if (h.k === 'pl') { pick(c.n, e.originalEvent); return; } // a searched place's own pin
      placeAt(c, ll);
    });
    let pendPick = 0;
    function placeAt(c, ll) { // the country under the pin, and its state when it has states
      clearInterval(pendPick);
      const d = byN.get(c.n) || mkD.find((x) => x.n === c.n), hasRegions = !!(d && d.nreg > 1);
      const ready = () => window.REGIONS && !GEO.isLite(c.n);
      const pickState = () => { const q = GEO.regionAt(c.n, ll); if (q && X.pickRegion) { X.pickRegion(q.r); return true; } return false; };
      if (hasRegions && ready() && pickState()) { if (S.sel !== c.n) select(c.n); return; } // the state first, so opening the country does not fly to the whole country
      if (S.hp) X.clearRegion(); // the state picked before (maybe in another country) no longer applies
      if (S.sel !== c.n) { if (hasRegions) { lastSel = c.n; regFor = null; } select(c.n); } // no fly to the whole country while its state is found
      else if (!hasRegions) flyToCountry(c.n);
      if (!hasRegions) return;
      openCountryData(c.n); const t0 = performance.now(); flyToCountry(c.n, ll); // set off at once: the state, when found, only bends the flight
      pendPick = setInterval(() => { // its state shapes are still on their way: the state is picked as soon as they arrive
        if (dead || S.sel !== c.n) { clearInterval(pendPick); return; }
        const late = performance.now() - t0 > 10000;
        if (!ready() && !late) return;
        clearInterval(pendPick);
        if (late || !pickState()) flyToCountry(c.n); // no state there (a lake, a gap in the shapes): the whole country
      }, 120);
    }
    map.on('moveend', (e) => { // zoomed in far: fetch the finest borders of the countries in view
      if (e.glide || !styleReady || map.getZoom() <= 5.5) return;
      new Set(map.queryRenderedFeatures({layers: ['o-cov']}).map((f) => f.id)).forEach((i) => { const d = setD[i]; if (d && d.own) GEO.load(d.n); });
    });
    map.on('render', () => { STAT.last = performance.now(); });

    /* ----- tiles unreachable (offline): our own shapes become the land on a blue sea ----- */
    map.on('sourcedata', (e) => { if (e.sourceId === 'omt' && e.tile) tilesOK = true; });
    map.on('error', (e) => {
      if (window.__mapDebug) console.warn('map error', e && e.sourceId, e && e.error && e.error.message);
      if (dead || fallback || tilesOK || !e) return;
      if (e.sourceId === 'omt' || /openfreemap/.test(String(e.error && e.error.message))) {
        fallback = true;
        map.setLayoutProperty('o-cov-line', 'visibility', 'visible');
        if (!map.getLayer('b-sat')) { // no imagery (tier off): our own shapes as land on a blue sea; with it, the imagery is land and sea enough
          map.setPaintProperty('b-bg', 'background-color', P.water);
          map.setLayoutProperty('o-land-c', 'visibility', 'visible'); map.setLayoutProperty('o-land-b', 'visibility', 'visible');
        }
      }
    });

    let styleReady = false;
    const onLoad = () => {
      if (dead) return; styleReady = true;
      if (rivOn) rivApply(); if (bioOn) bioApply(); // remembered from an earlier visit
      map.getSource('cov').setData(COV); map.getSource('base').setData(BASE); map.getSource('micro').setData(MICROS);
      syncMinZoom(); paint(); buildPlaces();
      if (on3d) add3d();
      window.__globeReady = true;
      // Fetch the region names (0.4 MB) before the first click. A country's region lines are a small file of their own,
      // fetched when the pointer rests on it or it is clicked:
      // - desktops and laptops (a mouse or trackpad, and 4 GB of memory or more where the browser says): in the background,
      //   2.5 s after the globe is up;
      // - phones and tablets: on the first touch or drag of the globe (someone turning it is about to pick a country), so a
      //   quick look costs no data or memory;
      // - Save-Data or a 2g/3g connection: only when a country is opened, as before.
      const cn = navigator.connection, slow = cn && (cn.saveData || /(^|-)2g$|^3g$/.test(cn.effectiveType || ''));
      const desk = window.matchMedia('(pointer: fine)').matches && !(navigator.deviceMemory < 4);
      const prefetch = () => { if (!dead) openCountryData(); };
      if (slow) { /* on click only */ }
      else if (desk) setTimeout(() => { const later = window.requestIdleCallback || ((f) => setTimeout(f, 30)); later(prefetch, {timeout: 3000}); }, 2500); // not 'idle': a turning globe or slow tiles may never be idle
      else { const cv = map.getCanvasContainer(), first = () => { cv.removeEventListener('touchstart', first); cv.removeEventListener('pointerdown', first); prefetch(); };
        cv.addEventListener('touchstart', first, {passive: true}); cv.addEventListener('pointerdown', first, {passive: true}); }
    };
    map.once('style.load', onLoad); // not 'load': that waits for the tiles, which may be slow or offline
    const onPhone = () => { // the window crossed the phone breakpoint: every name takes the other size and zoom range
      nameScale = PHONE.matches ? PHONE_SCALE : 1; if (dead || !styleReady) return;
      NAME_LAYERS.forEach((id) => { const L = map.getLayer(id); if (!L) return; map.setLayoutProperty(id, 'text-size', nameSize()); if (NAME_MINZ[id]) map.setLayerZoomRange(id, minZ(id), L.maxzoom); });
      Object.entries(CITY_LAYERS).forEach(([id, t]) => { if (map.getLayer(id)) map.setLayoutProperty(id, 'text-size', citySize(+t)); });
      cnKey = ''; queueNames(); if (rnFeats.length) fitStateNames();
    };
    PHONE.addEventListener('change', onPhone);

    const onFull = (n, finer) => { // a country's finest borders and regions arrived (finer: it and its neighbours along them)
      if (dead) return;
      regionGeo.clear(); plFor = undefined;
      if (n === S.sel) { regFor = null; rnFor = null; viewMode = null; } // the state names are rebuilt, now with their shapes to size them by
      const later = window.requestIdleCallback || ((f) => setTimeout(f, 30));
      // rebuilt one country at a time in idle moments (lag test, 7 Dec: all in one go it froze the map, longer on phones)
      const todo = [...finer].map((x) => covId.get(x)).filter((i) => i != null), diff = [];
      const step = (dl) => {
        if (dead) return; const end = performance.now() + Math.min(8, dl && dl.timeRemaining ? dl.timeRemaining() : 8);
        do {
          const i = todo.pop(), d = setD[i], g = d && shapeGeo(d.T, d.sh, d.T.TOP), f = g && COV.features.find((x) => x.id === i);
          if (f) { f.geometry = g; diff.push({id: i, newGeometry: g}); } // COV too: a style still loading starts from it
        } while (todo.length && performance.now() < end);
        if (todo.length) { later(step); return; }
        later(() => { if (dead || !styleReady) return; if (diff.length) map.getSource('cov').updateData({update: diff}); paint(); }); // handing them to the map: a frame of its own
      };
      later(step);
    };
    GEO.onFull.push(onFull);
    GEO.warm(() => dead);


    let ro = null;
    const arrive = () => { // the starting view: the open country, else the home view
      const d = S.sel && (byN.get(S.sel) || mkD.find((x) => x.n === S.sel));
      if (d) fly(d.ll[0], d.ll[1], d.area == null ? 4.8 : kFor(d.area), 0); else map.jumpTo({center: [-GLOBE_HOME[0], -GLOBE_HOME[1]], zoom: zoomFor(1, -GLOBE_HOME[1])});
    };
    if (window.ResizeObserver) { ro = new ResizeObserver(() => {
      layout(); map.resize();
      const has = wrap.clientWidth > 0 && wrap.clientHeight > 0;
      if (has && !sized) { sized = true; padNow = wantPad(); map.setPadding(padNow); if (!focused) arrive(); } // first real size: place the view now
      if (styleReady && has) syncMinZoom(); syncPad(0);
    }); ro.observe(wrap); }

    // arrival: the home view at once (the spin in from the Americas is gone, 23 Dec: it loaded two sides of the Earth in patches)
    padNow = wantPad(); map.setPadding(padNow);
    map.jumpTo({zoom: zoomFor(1, -GLOBE_HOME[1])});
    if (S.sel) { lastSel = S.sel; arrive(); }
    else map.once('style.load', () => { if (!dead && !S.sel && !lastSel && !G) arrive(); }); // again as a globe: before its style loads the map is flat, and a wide window pushes the centre west
    if (!X.seen) {
      const hint = () => { if (!dead) msg(window.matchMedia('(pointer: coarse)').matches ? 'Drag to move · pinch to zoom · tap anywhere on land' : 'Drag to move · scroll to zoom · click anywhere on land', 6500); };
      if (document.documentElement.hasAttribute('data-opening')) { // the opening screen (shared/opening/) covers the map: tell it when the first picture is complete
        document.addEventListener('geo-opening-done', hint, {once: true});
        let t = 0; const T = performance.now(), tell = () => { if (dead || t < 0) return; t = -1; document.dispatchEvent(new CustomEvent('geo-first-picture', {detail: map})); };
        map.once('load', () => map.once('idle', tell)); // everything, the street map's names too
        const w = setInterval(() => { // the imagery alone will do when the street map is slow or offline
          if (dead || t < 0) { clearInterval(w); return; }
          if (!t && styleReady && map.getLayer('b-sat') && map.isSourceLoaded('sat') && performance.now() - T > 400) t = performance.now();
          if (t && performance.now() - t > 1200) tell();
        }, 100);
      } else hint();
    }
    X.seen = true;

    let focused = false; // true while the map is zoomed to fit search results
    var pin = null; // the red pin on a searched place (var: read by handlers that can run before this line)
    const dropPin = (ll, name) => {
      if (pin) { pin.remove(); pin = null; }
      if (!ll) { syncSelPin(); return; }
      const el = document.createElement('div'); el.className = 'gpin';
      el.innerHTML = `<svg viewBox="0 0 27 41" aria-hidden="true"><path d="M13.5 0C6 0 0 5.9 0 13.3 0 23.3 13.5 41 13.5 41S27 23.3 27 13.3C27 5.9 21 0 13.5 0z" fill="#ea4335"/><path d="M13.5 1.2c6.8 0 12.3 5.4 12.3 12.1 0 8.5-10.4 22.9-12.3 25.5C11.6 36.2 1.2 21.8 1.2 13.3 1.2 6.6 6.7 1.2 13.5 1.2z" fill="none" stroke="#b31412" stroke-width="1"/><circle cx="13.5" cy="13.5" r="4.8" fill="#b31412"/></svg>${name ? `<span>${esc(name)}</span>` : ''}`;
      pin = new maplibregl.Marker({element: el, anchor: 'bottom'}).setLngLat(ll).addTo(map);
      syncSelPin(); // one pin at a time: the searched place's
    };
    /* ----- the selection pin: a red pin exactly where the map was clicked or tapped to open a country, state or district.
       A place opened any other way (search, a link, Back, a list) gets it at the point its name is drawn (always inside it).
       The zoom slider, the typed zoom and the + button aim at it. A searched place's pin takes its place while it is shown. ----- */
    var selPin = null, selPinKey = '', selPinLLNow = null, clickAt = null; // var: read by handlers set up above this line. clickAt: {ll, t} of the last map click that opens a place
    function selPinAt() { // [lon, lat, name] of the most specific place open, or null
      if (dSel && dSel.ll) return [dSel.ll[0], dSel.ll[1], dSel.n];
      const r = distState(), RG = window.REGIONS;
      if (r != null && RG && RG[r] && S.sel) return [RG[r].x, RG[r].y, RG[r].n];
      if (S.sel) { const d = byN.get(S.sel) || mkD.find((x) => x.n === S.sel); if (d && d.ll) return [d.ll[0], d.ll[1], S.sel]; }
      return null;
    }
    function selPinLL() { return selPin && !pin ? selPinLLNow : null; }
    function syncSelPin() {
      const a = pin ? null : selPinAt(), key = a ? a[2] + '|' + a[0] + '|' + a[1] : '';
      const c = a && clickAt && performance.now() - clickAt.t < 2000 ? clickAt : null, clk = c && c.ll; // a fresh click opened this place: pin it where it landed
      if (key === selPinKey && (!c || c.used)) return;
      if (c) { c.used = true; if (key !== selPinKey) clickAt = null; } // kept until the place it opens has opened (a state can open a moment after the click)
      selPinKey = key;
      if (!a) { if (selPin) { selPin.remove(); selPin = null; } selPinLLNow = null; return; }
      const ll = clk || [a[0], a[1]]; selPinLLNow = ll;
      if (!selPin) {
        const el = document.createElement('div'); el.className = 'gpin spin';
        el.innerHTML = `<svg viewBox="0 0 27 41" aria-hidden="true"><path d="M13.5 0C6 0 0 5.9 0 13.3 0 23.3 13.5 41 13.5 41S27 23.3 27 13.3C27 5.9 21 0 13.5 0z" fill="#ea4335"/><path d="M13.5 1.2c6.8 0 12.3 5.4 12.3 12.1 0 8.5-10.4 22.9-12.3 25.6C11.6 36.2 1.2 21.8 1.2 13.3 1.2 6.6 6.7 1.2 13.5 1.2z" fill="none" stroke="#a50e0e" stroke-width="1.2"/><circle cx="13.5" cy="13.5" r="4.6" fill="#7a0b0b"/></svg>`;
        selPin = new maplibregl.Marker({element: el, anchor: 'bottom'}).setLngLat(ll).addTo(map);
      } else selPin.setLngLat(ll);
      const el = selPin.getElement(); el.title = a[2]; el.classList.remove('drop'); void el.offsetWidth; el.classList.add('drop'); // drops in again at each new spot
    }
    // Framing. The camera is worked out from the box's own size, in the space the panels leave (padNow):
    // the globe's cameraForBounds misjudges a box on the far side of the globe, so it is not used.
    const pctZoom = (p) => map.getMinZoom() + (Z_TOP - map.getMinZoom()) * p / 100;
    function frameCam(w, so, e, n, maxZoom, fill, nsOnly) {
      if (e < w) e += 360; // across the date line
      const lat = (so + n) / 2, lon = ((w + e) / 2 + 540) % 360 - 180;
      const hw = Math.min(1.45, ((e - w) / 2 / R2D) * Math.cos(lat / R2D)), hh = Math.min(1.45, (n - so) / 2 / R2D); // half width and height, radians
      const m = fill || (isMobile() ? 0.86 : 0.8), aw = wrap.clientWidth - padNow.left - padNow.right, ah = wrap.clientHeight - padNow.top - padNow.bottom;
      const kh = ah * m / 2 / (R0 * Math.sin(Math.max(hh, 0.0003))); // north to south only: east and west may run behind the glass panels
      const k = nsOnly ? kh : Math.min(aw * m / 2 / (R0 * Math.sin(Math.max(hw, 0.0003))), kh);
      return {center: [lon, lat], zoom: Math.max(map.getMinZoom(), Math.min(maxZoom, zoomFor(Math.max(0.85, k), lat)))};
    }
    const kAt = (z, lat) => Math.pow(2, z - zoomFor(1, lat)); // the inverse of zoomFor: how big the globe is at zoom z
    function inView(ll, cam, margin = 28) { // would this spot be in the space the panels leave, with that camera?
      const k = kAt(cam.zoom, cam.center[1]), aw = wrap.clientWidth - padNow.left - padNow.right, ah = wrap.clientHeight - padNow.top - padNow.bottom;
      const dx = ((((ll[0] - cam.center[0]) + 540) % 360) - 180) / R2D * Math.cos(cam.center[1] / R2D), dy = (ll[1] - cam.center[1]) / R2D;
      return Math.abs(R0 * k * Math.sin(dx)) <= aw / 2 - margin && Math.abs(R0 * k * Math.sin(dy)) <= ah / 2 - margin;
    }
    const capOf = (n) => { const c = (window.CAPITALS || []).find((x) => x[0] === n); return c ? [c[2], c[3]] : null; };
    const rcapOf = (id) => { const c = (window.REGION_CAPITALS || {})[id]; return c ? [c[1], c[2]] : null; };
    function syncCaps() { // the capitals layer: the open country's, and that of each state or province picked
      if (!map.getSource('cap')) return;
      const f = [], add = (name, ll, nat) => f.push({type: 'Feature', properties: {name, nat}, geometry: {type: 'Point', coordinates: ll}});
      if (S.sel) { const c = (window.CAPITALS || []).find((x) => x[0] === S.sel); if (c) add(c[1], [c[2], c[3]], true); }
      if (S.hp && S.hp.regions.length && S.hp.regions.length <= 12) S.hp.regions.forEach((id) => { const c = (window.REGION_CAPITALS || {})[id]; if (c && !f.some((x) => x.properties.name === c[0])) add(c[0], [c[1], c[2]], false); });
      const key = JSON.stringify(f.map((x) => x.properties.name)); if (key === capKey) return; capKey = key;
      capNames = f.map((x) => x.properties.name); rnFor = null;
      map.getSource('cap').setData({type: 'FeatureCollection', features: f});
      const not = ['!', ['in', NAME, ['literal', capNames]]]; // the map's own label for a capital we draw gives way: each name once
      Object.entries(CITY_LAYERS).forEach(([id, t]) => { if (map.getLayer(id)) map.setFilter(id, ['all', cls('', ['city']), TIER[t], not]); });
      if (map.getLayer('b-town')) map.setFilter('b-town', ['all', cls('', ['town']), not]);
    }
    var capKey = '';
    var capNames = [];
    /* ----- country names at globe zoom: only those whose whole label sits inside the globe's circle ----- */
    var cnRaf = 0, cnKey = '', cnMw = []; // var: the map's first move events can arrive before this point runs
    function syncCountryNames() {
      cnRaf = 0; if (!map.getSource('cname')) return;
      const z = map.getZoom(); if (z >= 4) { if (cnKey !== '-') { cnKey = '-'; map.getSource('cname').setData(EMPTY); } return; }
      const c = map.getCenter(), cp = map.project(c), Rp = pxPerRad(), keep = [], fs = sizeAt(z), mws = [];
      NAMES.forEach((q, o) => {
        if (d3.geoDistance([c.lng, c.lat], q.ll) > 1.45) return; // round the back, or right at the edge
        let mw = 8; // wrap within the country's width on screen
        if (q.bb) { let [[w0], [e0]] = q.bb; if (e0 < w0) e0 += 360; mw = Math.max(1, Math.min(10, (e0 - w0) / R2D * Math.cos(q.ll[1] / R2D) * Rp * 0.9 / fs / 0.8)); }
        const full = q.t.length * fs * 0.55, lineW = Math.min(full, mw * fs * 0.8 + fs), lines = Math.ceil(full / Math.max(lineW, 1));
        const p = map.project(q.ll), w = lineW / 2 + 2, h = lines * fs * 0.6 + 2;
        if (Math.hypot(Math.abs(p.x - cp.x) + w, Math.abs(p.y - cp.y) + h) <= Rp - 4) { keep.push(o); mws[o] = moving && cnMw[o] ? cnMw[o] : Math.round(mw * 4) / 4; } // on the move a name keeps its line breaks, or it would flicker
      });
      const key = keep.map((o) => o + ':' + mws[o]).join(','); cnMw = mws; if (key === cnKey) return; cnKey = key;
      map.getSource('cname').setData({type: 'FeatureCollection', features: keep.map((o) => ({type: 'Feature', properties: {t: NAMES[o].t, o, mw: mws[o]}, geometry: {type: 'Point', coordinates: NAMES[o].ll}}))});
    }
    function queueNames() { if (!cnRaf) cnRaf = requestAnimationFrame(syncCountryNames); }
    /* ----- the open country fills the view: only its states' and provinces' names (and its capital) ----- */
    var selZoom = 0, rnFor = null, viewMode = null;
    // union territories and federal capital districts: not named in the country view (they sit over the states around them)
    var TERRITORIES = new Set(['IN-AN', 'IN-CH', 'IN-DH', 'IN-DL', 'IN-JK', 'IN-LA', 'IN-LD', 'IN-PY', 'US-DC', 'BR-DF', 'MX-CMX', 'AU-ACT', 'MY-14', 'MY-15', 'MY-16',
      'NG-FC', 'AR-C', 'PK-IS', 'RU-MOW', 'RU-SPE', 'CO-DC', 'PE-CAL']);
    // each state's name sized and wrapped to its border's width on screen (recomputed when the zoom changes)
    var rnFeats = [], rnZoom = -1;
    function fitStateNames() {
      if (!rnFeats.length || !map.getSource('rname')) return;
      rnZoom = map.getZoom();
      rnFeats.forEach((ft) => {
        const p = ft.properties, b = p.bb; if (!b) return;
        let w = b[0], e = b[2]; if (e < w) e += 360; const lat = ft.geometry.coordinates[1];
        const a = map.project([w, lat]), c = map.project([e, lat]), n = map.project([ft.geometry.coordinates[0], b[3]]), so = map.project([ft.geometry.coordinates[0], b[1]]);
        const pw = Math.abs(c.x - a.x) * 0.82, ph = Math.abs(so.y - n.y) * 0.82; // the border's width and height on screen, with a margin
        const fs = sizeAt(rnZoom); p.mw = Math.max(1, pw / fs / 0.8); // one size for all: a name longer than its state's width wraps onto more lines (width in ems)
        if (nameScale === 1) { p.hide = false; return; } // on a phone, a name its state cannot hold yet waits for a closer zoom
        const em = fs * 0.66, word = Math.max(...p.t.split(/\s+/).map((x) => x.length)) * em, lines = Math.ceil(p.t.length * em / Math.max(pw, 1));
        p.hide = word > pw || lines * fs * 1.1 > ph;
      });
      map.getSource('rname').setData({type: 'FeatureCollection', features: rnFeats.filter((ft) => !ft.properties.hide)});
    }
    var BASE_LABELS = ['b-water-name', 'b-road-name', 'b-village', 'b-town', 'b-city-3', 'b-city-2', 'b-city', 'b-state-name', 'b-island-name', 'b-country-name', 'o-cname'];
    function syncCountryView() {
      if (!map.getLayer('o-rname')) return;
      const d = S.sel && byN.get(S.sel), RG = window.REGIONS;
      const on = !!(d && d.nreg > 1 && RG && !(S.hp && (S.hp.regions.length || S.hp.towns.length)) && !pin && map.getZoom() < selZoom + 1.6);
      if (on && rnFor !== S.sel) {
        rnFor = S.sel; const code = d.c.code, caps = new Set(capNames), f = [];
        const capTxt = capNames.join(' | ').toLowerCase();
        RG.forEach((r, i) => {
          if (r.c !== code) return;
          const t = r.n.replace(/ \(.*\)$/, ''); if (caps.has(t) || capTxt.includes(t.toLowerCase())) return; // Delhi under New Delhi: named once
          const g = GEO.regionGeom(i), bb = g ? d3.geoBounds(g) : null;
          f.push({type: 'Feature', properties: {t, a: g ? d3.geoArea(g) : 0, bb: bb ? [bb[0][0], bb[0][1], bb[1][0], bb[1][1]] : null, fs: 11, mw: 8}, geometry: {type: 'Point', coordinates: [r.x, r.y]}});
        });
        f.sort((x, y) => y.properties.a - x.properties.a).forEach((x, o) => { x.properties.o = o; }); // the biggest states are placed first, so every state keeps its name
        rnFeats = f; fitStateNames();
      }
      if (on === viewMode) return; viewMode = on;
      BASE_LABELS.forEach((id) => { if (map.getLayer(id)) map.setLayoutProperty(id, 'visibility', on ? 'none' : 'visible'); });
      map.setLayoutProperty('o-rname', 'visibility', on ? 'visible' : 'none');
    }
    const easeIO = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
    function goTo(cam, ms) { // one smooth flight. In view, or zooming out, or from the whole globe: a glide; else (a far place, close up) up, over and down again
      const o = {center: cam.center, zoom: cam.zoom, padding: padNow};
      if (ms === 0 || reduceMotion()) { glideStop(); map.jumpTo(o); return; }
      const z = map.getZoom(), dz = cam.zoom - z;
      if (dz > 1) warmTiles(cam);
      if (dz > 2.5 && cam.zoom > 4.5 && styleReady) { clearInterval(roadsT); roadsOff = true; roads(0, 0); }
      if (dz < -1 || z < 3 || map.getBounds().contains(cam.center)) { glide(o); return; }
      const c = map.getCenter(), d = d3.geoDistance([c.lng, c.lat], cam.center); glideStop();
      map.flyTo(Object.assign(o, {duration: ms || clamp(1100 + d * 700 + Math.abs(dz) * 110, 1200, 2800), curve: 1.42, easing: easeIO, essential: true}));
      if (roadsOff) map.once('moveend', roadsBack);
    }
    const fitTo = (pts, maxZoom, ms, fill) => { // frame points (lon, lat) in the space left by the panels
      let w = 180, e = -180, so = 90, n = -90; pts.forEach(([x, y]) => { w = Math.min(w, x); e = Math.max(e, x); so = Math.min(so, y); n = Math.max(n, y); });
      if (e - w > 180) { // maybe across the date line: try again with the western longitudes moved east
        let w2 = 540, e2 = -540; pts.forEach(([x]) => { const x2 = x < 0 ? x + 360 : x; w2 = Math.min(w2, x2); e2 = Math.max(e2, x2); });
        if (e2 - w2 > 180) return false; w = w2; e = e2;
      }
      goTo(frameCam(w, so, e, n, maxZoom, fill), ms); return true;
    };
    function focusPlace(p) { // one place from the map search: its own outline if it has one (a town, a park), else close up on the spot
      focused = true; dropPin(p.ll, p.name);
      const ok = p.ext && p.ext.length === 4 && fitTo([[p.ext[0], p.ext[1]], [p.ext[2], p.ext[3]]], Math.max(p.zoom, 13));
      if (!ok) goTo({center: p.ll, zoom: p.zoom});
    }
    let focusTok = 0;
    function focusOn(names, pl, go) { // turn and zoom so every match is in view: regions and towns when there are some, else countries
      const tok = ++focusTok, wait = go ? null : placesFor(pl);
      if (wait) { wait.then(() => { if (!dead && tok === focusTok && S.hp === pl) focusOn(names, pl, true); }); return; } // first their countries' files
      const pts = [];
      if (pl) {
        const R = window.REGIONS, T = window.TOWNS;
        pl.regions.forEach((id) => { const g = GEO.regionGeom(id); if (g) { const [[w, so], [e, n]] = d3.geoBounds(g); pts.push([w, so], [e, n], [w, n], [e, so]); } else pts.push([R[id].x, R[id].y]); });
        pl.towns.forEach((id) => { if (Number.isFinite(T.x[id])) pts.push([T.x[id], T.y[id]]); });
      }
      const ds = pts.length ? [] : names.map((n) => byN.get(n) || mkD.find((x) => x.n === n)).filter(Boolean);
      if (!pts.length && !ds.length) { dropPin(null); if (focused) { focused = false; if (!S.sel) home(); } return; }
      focused = true;
      if (pts.length && pl.towns.length === 1 && !pl.regions.length) { // one town: close up, with a pin
        const T = window.TOWNS, id = pl.towns[0], pop = T.p[id] || 0;
        dropPin([T.x[id], T.y[id]], T.n[id]);
        goTo({center: [T.x[id], T.y[id]], zoom: pop >= 1e6 ? 10.5 : pop >= 1e5 ? 11.5 : 13});
        return;
      }
      dropPin(null);
      if (pts.length && pl.click && pl.regions.length === 1) { // a state or province clicked on the map: centred at 50%, or further out so all of it fits
        let w = 999, e = -999, so = 90, n = -90; pts.forEach(([x, y]) => { w = Math.min(w, x); e = Math.max(e, x); so = Math.min(so, y); n = Math.max(n, y); });
        goTo(frameCam(w, so, e, n, pctZoom(50), 0.9)); return;
      }
      if (pts.length && pl.regions.length && !pl.towns.length) { // regions (a language's, a region clue, a search): centred, at 70% if small, 40% if big
        let w = 999, e = -999, so = 90, n = -90; pts.forEach(([x, y]) => { w = Math.min(w, x); e = Math.max(e, x); so = Math.min(so, y); n = Math.max(n, y); });
        if (e - w > 180) { w = 999; e = -999; pts.forEach(([x]) => { const x2 = x < 0 ? x + 360 : x; w = Math.min(w, x2); e = Math.max(e, x2); }); }
        const lat = (so + n) / 2, lon = ((w + e) / 2 + 540) % 360 - 180;
        const km = 6371 * 2 * Math.max(((e - w) / 2 / R2D) * Math.cos(lat / R2D), (n - so) / 2 / R2D); // its longer side
        let cam = {center: [lon, lat], zoom: pctZoom(km < 220 ? 70 : 40)};
        const cap = pl.regions.length <= 3 ? rcapOf(pl.regions[0]) : null; // the main region's capital (a language lists its main region first)
        if (cap && !inView(cap, cam)) cam = frameCam(w, so, e, n, 11, 0.92); // that capital would be out of view: the regions fitted, as before
        goTo(cam); return;
      }
      if (pts.length && fitTo(pts, 11)) return; // several towns: framed by their outlines
      const all = pts.length ? pts : ds.map((d) => d.ll);
      const ctr = all.length === 1 ? all[0] : d3.geoCentroid({type: 'MultiPoint', coordinates: all});
      let th = 0; all.forEach((q) => { th = Math.max(th, d3.geoDistance(ctr, q)); });
      const pad = pts.length ? 0.025 : ds.length === 1 && ds[0].area ? Math.sqrt(ds[0].area / Math.PI) + 0.04 : 0.07;
      const k = clamp((pts.length ? 1.15 : 0.76) / Math.sin(Math.min(th + pad, 1.45)), 1, pts.length ? 16 * Math.min(2, 380 / R0) : 4.4);
      fly(ctr[0], ctr[1], k, 900);
    }

    const bias = () => { const z = map.getZoom(); if (z < 3) return null; const c = map.getCenter(); return [c.lng, c.lat, Math.min(14, z)]; }; // for the place search: what the map is looking at
    const camera = () => { const c = map.getCenter(); return {c: [c.lng, c.lat], z: map.getZoom()}; };
    const flyCam = (k) => { if (k && k.c) goTo({center: k.c, zoom: k.z}); };
    return {update, focusOn, focusPlace, home, fitCountry: flyToCountry, bias, camera, flyCam, stat: STAT, map, destroy() {
      if (pin) pin.remove(); if (selPin) selPin.remove();
      dead = true; GEO.onFull.splice(GEO.onFull.indexOf(onFull), 1); if (ro) ro.disconnect(); PHONE.removeEventListener('change', onPhone); clearInterval(pendPick);
      clearTimeout(msgT); clearTimeout(intent); cancelAnimationFrame(ampRaf); window.removeEventListener('geo-3d', on3dEvt); window.removeEventListener('geo-tier', onTier); clearInterval(nightTick); document.removeEventListener('pointerdown', layAway); document.removeEventListener('keydown', layKey); layObs.disconnect(); hideTip(); map.remove(); if (window.__map === map) window.__map = null;
    }};
  };
})();
