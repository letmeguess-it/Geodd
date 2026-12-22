// Used by test_country_split.py: node country_split.cjs <site/shared folder>. Exit code 1 and a message on a difference.
const fs = require('fs'), path = require('path'), vm = require('vm');
const dir = process.argv[2], bad = [];
const load = (files) => { const c = {performance, setTimeout, console}; c.window = c; vm.createContext(c); files.forEach((f) => vm.runInContext(fs.readFileSync(path.join(dir, f), 'utf8'), c)); return c; };
const list = (d) => fs.readdirSync(path.join(dir, 'geo', d)).map((f) => `geo/${d}/${f}`);
(async () => {
  // the lines: geo_lite.js with every country patched in, in any order, is geo.js point for point
  const A = load(['engine/globe.js', 'geo/geo.js']), full = new A.FastGlobe.Topo(A.UNIT_TOPO);
  const B = load(['engine/globe.js', 'geo/geo_lite.js', ...list('borders')]), T = new B.FastGlobe.Topo(B.UNIT_TOPO);
  const files = Object.values(B.BORDERS).reverse();
  await Promise.all(files.map((b) => T.patch(b.i, b.arcs)));
  if (T.N !== full.N) bad.push(`${T.N} points after patching, geo.js has ${full.N}`);
  for (const k of ['xyz', 'lv', 'off', 'sk', 'ek', 'cap']) { const x = T[k], y = full[k]; let n = 0; for (let i = 0; i < Math.max(x.length, y.length); i++) if (x[i] !== y[i]) n++; if (n) bad.push(`${k}: ${n} values differ from geo.js`); }
  const key = (g) => JSON.stringify(g), gs = files.flatMap((b) => b.g).map(key).sort(), want = A.UNIT_TOPO.objects.u.geometries.map(key).sort();
  if (gs.length !== want.length || gs.some((g, i) => g !== want[i])) bad.push('the regions of the country files are not those of geo.js');
  let refused = false; await T.patch([T.n], [['', '']]).catch(() => { refused = true; }); if (!refused) bad.push('a line number outside the map was accepted');
  // the towns: the positions, put back in order, are those of places.js
  const P = load(['geo/places.js']).TOWNS, L = load(['geo/places_lite.js', ...list('towns')]), at = {};
  L.TOWNS.c.forEach((c, id) => { const cc = L.TOWNS.cc[c], j = at[cc] = (at[cc] == null ? -1 : at[cc]) + 1, f = L.TOWN_XY[cc]; if (!f || f.x[j] !== P.x[id] || f.y[j] !== P.y[id]) at.bad = (at.bad || 0) + 1; });
  if (at.bad) bad.push(at.bad + ' towns are not where places.js puts them');
  if (bad.length) { console.log(bad.join('\n')); process.exit(1); }
})().catch((e) => { console.log(e.stack); process.exit(1); });
