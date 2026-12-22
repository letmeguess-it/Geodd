// Splits the two big map files into one small file per country, so the page fetches only the countries it shows:
//   site/shared/geo/borders/<CC>.js   from geo.js: the country's border lines at full detail and its regions. Fetched when
//                                     the country is opened, rested on or zoomed in close (GEO.load in globe-view.js).
//   site/shared/geo/towns/<CC>.js     from places.js: where the country's towns are. Fetched when a town is shown.
//   site/shared/geo/places_lite.js    from places.js: every town without its position, for the search line's index.
// geo.js and places.js stay the masters: the other scripts read them, the page no longer does.
// Line numbers are those of geo.js and geo_lite.js, so one country's lines drop into the page's topology. A line two
// countries share is in both files, exactly the same. Every file carries the build stamp of geo.js / places.js.
// Usage: node split_countries.cjs <folder holding geo.js, normally site/shared/geo>   (run after make_geo_lite.cjs)
const fs = require('fs'), path = require('path'), vm = require('vm');
const dir = path.resolve(process.argv[2] || path.join(__dirname, '..', '..', 'site', 'shared', 'geo'));
const ctx = {}; ctx.window = ctx; vm.createContext(ctx);
for (const f of ['geo.js', 'places.js', 'regions.js', '../data/data.js']) vm.runInContext(fs.readFileSync(path.join(dir, f), 'utf8'), ctx);
const topo = ctx.UNIT_TOPO, T = ctx.TOWNS, R = ctx.REGIONS, BUILD = topo.build;
if (ctx.TOWNS_BUILD !== BUILD || ctx.REGIONS_BUILD !== BUILD) throw new Error('geo.js, places.js and regions.js are from different builds');
const code = new Map(ctx.GEO_DATA.countries.map((c) => [c.n, c.code || c.dom.slice(1).toUpperCase()])); // as app.js does

const fresh = (name) => { const d = path.join(dir, name); fs.rmSync(d, {recursive: true, force: true}); fs.mkdirSync(d); return d; };
const write = (d, cc, v, body) => { const s = `window.${v}=window.${v}||{};window.${v}[${JSON.stringify(cc)}]=${JSON.stringify(body)};\n`; fs.writeFileSync(path.join(d, cc + '.js'), s); return s.length; };
const ok = (cc) => { if (!/^[A-Z]{2}$/.test(cc || '')) throw new Error('not a country code: ' + cc); return cc; };

// borders
const by = new Map();
topo.objects.u.geometries.forEach((g) => { const c = g.properties.c; if (!by.has(c)) by.set(c, []); by.get(c).push(g); });
let d = fresh('borders'), total = 0; const used = new Set(), done = new Set();
by.forEach((geoms, name) => {
  const cc = ok(code.get(name)), lines = new Set();
  if (done.has(cc)) throw new Error('two countries share the code ' + cc); done.add(cc);
  geoms.forEach((g) => {
    const r = g.properties.r; if (r >= 0 && !R[r]) throw new Error(`${name}: no region ${r}`);
    (g.type === 'Polygon' ? [g.arcs] : g.type === 'MultiPolygon' ? g.arcs : []).forEach((p) => p.forEach((ring) => ring.forEach((a) => lines.add(a < 0 ? ~a : a))));
  });
  const i = [...lines].sort((a, b) => a - b); i.forEach((k) => used.add(k));
  total += write(d, cc, 'BORDERS', {build: BUILD, i, arcs: i.map((k) => topo.arcs[k]), g: geoms});
});
if (used.size !== topo.arcs.length) throw new Error(`${topo.arcs.length - used.size} lines of geo.js belong to no country`);
console.log(`borders: ${by.size} countries, ${(total / 1e6).toFixed(2)} MB`);

// towns: positions in the order of the town numbers, so the page finds them from places_lite.js alone
d = fresh('towns'); total = 0; const xy = T.cc.map(() => ({x: [], y: []}));
T.c.forEach((c, id) => { xy[c].x.push(T.x[id]); xy[c].y.push(T.y[id]); });
xy.forEach((p, c) => { if (p.x.length) total += write(d, ok(T.cc[c]), 'TOWN_XY', Object.assign({build: BUILD}, p)); });
const lite = Object.assign({}, T); delete lite.x; delete lite.y;
const s = 'window.TOWNS=' + JSON.stringify(lite) + ';\nwindow.TOWNS_BUILD=' + JSON.stringify(BUILD) + ';\n';
fs.writeFileSync(path.join(dir, 'places_lite.js'), s);
console.log(`towns: ${T.c.length} in ${xy.filter((p) => p.x.length).length} countries, ${(total / 1e6).toFixed(2)} MB; places_lite.js ${(Buffer.byteLength(s) / 1e6).toFixed(2)} MB; build ${BUILD}`);
