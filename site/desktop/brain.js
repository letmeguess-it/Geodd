/* World Meta Explorer: World & Brain games (14 Dec 2026). General-knowledge and logic games about the world, beside the
   GeoGuessr-meta games in the Games tab (play.js draws the menu and hands a game over to window.BRAIN.play).
   - Data: shared/data/world_facts.js (Natural Earth, World Bank, Wikidata, GeoNames; built by scripts/world/build_world.py),
     fetched when a game starts. shared/data/world_shapes.js (outlines) only for Silhouette, Pin Point and Border Hop.
   - Every question is a guess. A miss shows the right answer, the world facts of both countries side by side and, when the
     country has a Plonk It guide, its photo and the full clue comparison (play.js's own answer panel, via window.PLAY_KIT).
   - Deep Dive scores rarer right answers higher. Rarity is estimated from how well known an answer is (population and
     economy for countries, people for cities, length for rivers), not measured from other players: there is no server.
   Progress: the same localStorage record as the other games (geo.play.v1 .games). */
(function () {
  'use strict';
  const V = '2026-12-14a'; // build stamp of world_facts.js / world_shapes.js
  let K = null, A = null; // play.js kit and app.js names, bound when a game starts
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
  const fold = (t) => String(t).normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase();
  const shuffle = (a, r = Math.random) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const pick = (a, r = Math.random) => a[Math.floor(r() * a.length)];
  const fmt = (n) => Math.round(n).toLocaleString('en-GB');
  const fmtPop = (n) => (n >= 1e9 ? (n / 1e9).toFixed(2) + ' billion' : n >= 1e6 ? (n / 1e6).toFixed(n >= 1e8 ? 0 : 1) + ' million' : fmt(n));
  const script = (src, ok) => new Promise((res, rej) => {
    if (ok()) return res();
    const s = document.createElement('script'); s.src = src + '?v=' + V; s.onload = () => (ok() ? res() : rej(new Error(src))); s.onerror = rej; document.head.appendChild(s);
  });
  const needFacts = () => script('shared/data/world_facts.js', () => !!window.WORLD);
  const needShapes = () => script('shared/data/world_shapes.js', () => !!window.WORLD_SHAPES);

  /* ---------- data ---------- */
  let D = null;
  // names people type for a country, beyond Natural Earth's own (folded, no spaces)
  const ALIAS = {US: 'US', USA: 'US', AMERICA: 'US', UNITEDSTATES: 'US', UK: 'GB', BRITAIN: 'GB', GREATBRITAIN: 'GB', CZECHREPUBLIC: 'CZ', IVORYCOAST: 'CI',
    COTEDIVOIRE: 'CI', DRC: 'CD', DRCONGO: 'CD', CONGOKINSHASA: 'CD', DEMOCRATICREPUBLICOFCONGO: 'CD', CONGOBRAZZAVILLE: 'CG', REPUBLICOFTHECONGO: 'CG', REPUBLICOFCONGO: 'CG',
    CONGO: 'CG', BURMA: 'MM', SWAZILAND: 'SZ', CAPEVERDE: 'CV', EASTTIMOR: 'TL', HOLLAND: 'NL', SOUTHKOREA: 'KR', KOREA: 'KR', NORTHKOREA: 'KP', UAE: 'AE',
    VATICANCITY: 'VA', HOLYSEE: 'VA', MACEDONIA: 'MK', TURKIYE: 'TR', TURKEY: 'TR', RUSSIANFEDERATION: 'RU', VIETNAM: 'VN', BOSNIA: 'BA', MICRONESIA: 'FM',
    SAOTOME: 'ST', SAOTOMEANDPRINCIPE: 'ST', STATEOFPALESTINE: 'PS', GAMBIA: 'GM', BAHAMAS: 'BS', LAOS: 'LA', BRUNEI: 'BN', CAR: 'CF', PNG: 'PG', SAUDI: 'SA',
    NZ: 'NZ', TIMOR: 'TL', SAINTKITTS: 'KN', STKITTS: 'KN', SAINTVINCENT: 'VC', ANTIGUA: 'AG', TRINIDAD: 'TT', GUINEABISSAU: 'GW', ESWATINI: 'SZ', CZECHIA: 'CZ'};
  const RIVER_ALIAS = {AMAZONAS: 'Amazon', HUANGHE: 'Yellow River', YELLOW: 'Yellow River', CHANGJIANG: 'Yangtze', GANGA: 'Ganges', DUNA: 'Danube', DONAU: 'Danube', RHEIN: 'Rhine', RHIN: 'Rhine',
    WISLA: 'Vistula', ODRA: 'Oder', ELBA: 'Elbe', LABE: 'Elbe', DUERO: 'Duero', DOURO: 'Duero', RHONE: 'Rhône', YENISEI: 'Yenisey', SAOFRANCISCO: 'São Francisco', PARANA: 'Paraná', DNIPRO: 'Dnieper',
    DNIPER: 'Dnieper', ZAMBESI: 'Zambezi', SYRDARYA: 'Syr Darya', AMUDARYA: 'Amu Darya', IRRAWADY: 'Irrawaddy', AYEYARWADY: 'Irrawaddy'};
  const key = (s) => fold(s).replace(/&/g, ' AND ').replace(/['’`.]/g, '').replace(/\bST\b/g, 'SAINT').replace(/[^A-Z0-9]+/g, ' ').trim().replace(/^THE /, '').replace(/ RIVER$/, '').replace(/^RIVER /, '').replace(/ /g, '');
  const near = (a, b) => { // edit distance up to 2 (enough to forgive a slip of the finger)
    if (Math.abs(a.length - b.length) > 2) return 9;
    let prev = Array.from({length: b.length + 1}, (_, i) => i);
    for (let i = 1; i <= a.length; i++) { const cur = [i]; for (let j = 1; j <= b.length; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); prev = cur; }
    return prev[b.length];
  };
  function finder(entries) { // entries: [names..., value]: exact name first, then one typo (two in long names) if only one entry is that close
    const m = new Map(); entries.forEach(([names, v]) => names.forEach((n) => { const k = key(n); if (k && !m.has(k)) m.set(k, v); }));
    const keys = [...m.keys()];
    return (t) => {
      const k = key(t); if (!k) return null; if (m.has(k)) return m.get(k);
      if (k.length < 5) return null;
      const lim = k.length >= 9 ? 2 : 1, hits = new Set(keys.filter((x) => near(k, x) <= lim).map((x) => m.get(x)));
      return hits.size === 1 ? [...hits][0] : null;
    };
  }
  function prep() {
    if (D) return D;
    const W = window.WORLD, by = new Map(W.c.map((c) => [c.i, c]));
    W.c.forEach((c) => {
      const cc = toC(c);
      c.cname = cc ? cc.short : c.n;
      c.nbs = c.nb.map((i) => by.get(i)).filter(Boolean);
      c.fame = Math.log10(c.pop + 10) + 0.6 * Math.log10(c.gdp + 10);
    });
    const sov = W.c.filter((c) => c.sov), land = sov.filter((c) => c.area >= 2000);
    const findC = finder(W.c.map((c) => { const cc = toC(c); return [[c.n, c.nl, c.f, c.cname, ...(c.alt ? c.alt.split(/[|,;]/) : []), ...(cc ? [cc.n, cc.short] : [])].filter(Boolean), c]; })
      .concat(Object.entries(ALIAS).map(([k, i]) => [[k], by.get(i)]).filter((x) => x[1])));
    const capitals = []; sov.forEach((c) => { if (c.cap) capitals.push({n: c.cap[0], c, x: c.cap[1], y: c.cap[2], fame: c.fame}); (c.caps || []).forEach((n) => capitals.push({n, c, x: c.x, y: c.y, fame: c.fame - 0.3})); });
    const cities = W.ci.map(([n, i, p, x, y]) => ({n, c: by.get(i), p, x, y, fame: Math.log10(p)})).filter((t) => t.c);
    const rivers = W.rv.map(([n, km, cs]) => ({n, km, cs: cs.map((i) => by.get(i)).filter(Boolean), fame: Math.log10(km)})).filter((r) => r.cs.length);
    rivers.forEach((r) => { r.c = r.cs[0]; const p = r.c; r.x = p.x; r.y = p.y; });
    D = {W, by, sov, land, findC, capitals, cities, rivers,
      findCap: finder(capitals.map((t) => [[t.n], t])),
      findCity: finder(cities.map((t) => [[t.n], t]).concat(capitals.map((t) => [[t.n], t]))),
      findRiver: finder(rivers.map((r) => [[r.n], r]).concat(Object.entries(RIVER_ALIAS).map(([k, n]) => [[k], rivers.find((r) => r.n === n)]).filter((x) => x[1])))};
    return D;
  }
  const toC = (w) => (w && A ? A.BYC.get(w.i === 'GB' ? 'UK' : w.i) || null : null);
  const emoji = (i) => (/^[A-Z]{2}$/.test(i) ? String.fromCodePoint(...[...i].map((ch) => 0x1f1a5 + ch.charCodeAt(0))) : '🏳️');
  const flag = (w) => { const c = toC(w); return `<span class="fl">${c ? c.flag : `<span class="wb-em">${emoji(w.i)}</span>`}</span>`; };
  const nm = (w) => `${flag(w)}${esc(w.cname)}`;
  const dist = (x1, y1, x2, y2) => { const r = Math.PI / 180, a = Math.sin((y2 - y1) * r / 2) ** 2 + Math.cos(y1 * r) * Math.cos(y2 * r) * Math.sin((x2 - x1) * r / 2) ** 2; return 12742 * Math.asin(Math.min(1, Math.sqrt(a))); };
  const rhumb = (x1, y1, x2, y2) => { // bearing on a flat (Mercator) map, degrees from north
    const r = Math.PI / 180; let dx = (x2 - x1); if (dx > 180) dx -= 360; if (dx < -180) dx += 360;
    const dp = Math.log(Math.tan(Math.PI / 4 + y2 * r / 2) / Math.tan(Math.PI / 4 + y1 * r / 2));
    return (Math.atan2(dx * r, dp) / r + 360) % 360;
  };
  const DIRS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'], DIR_WORD = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'], ARROW = ['↑', '↗', '→', '↘', '↓', '↙', '←', '↖'];
  const octant = (b) => Math.round(b / 45) % 8;

  // outlines (world_shapes.js): rings of [lon, lat]
  const RINGS = new Map();
  function rings(iso) {
    if (RINGS.has(iso)) return RINGS.get(iso);
    const S = window.WORLD_SHAPES, s = S && S.s[iso]; const q = S ? S.q : 100, out = [];
    if (s) s.split(' ').forEach((str) => {
      const pts = []; let i = 0, x = 0, y = 0;
      const num = () => { let v = 0, sh = 0, ch; do { ch = str.charCodeAt(i++) - 63; v |= (ch & 31) << sh; sh += 5; } while (ch >= 32); return v & 1 ? -(v + 1) / 2 : v / 2; };
      while (i < str.length) { x += num(); y += num(); pts.push([x / q, y / q]); }
      if (pts.length > 2) out.push(pts);
    });
    RINGS.set(iso, out); return out;
  }
  const inRing = (x, y, r) => { let o = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const [xi, yi] = r[i], [xj, yj] = r[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) o = !o; } return o; };
  const countryAt = (x, y) => D.W.c.find((c) => rings(c.i).some((r) => inRing(x, y, r))) || null;

  /* ---------- facts and the answer panel ---------- */
  const FACT_ROWS = [['Continent', (c) => c.ct], ['Capital', (c) => (c.cap ? c.cap[0] + (c.caps && c.caps.length ? ' (also ' + c.caps.join(', ') + ')' : '') : '—')],
    ['Population', (c) => fmtPop(c.pop) + (c.py ? ` (${c.py})` : '')], ['Area', (c) => fmt(c.area) + ' km²'], ['Highest point', (c) => (c.hp ? `${c.hp[0]}, ${fmt(c.hp[1])} m` : '—')],
    ['Neighbours', (c) => (c.nbs.length ? `${c.nbs.length}: ${c.nbs.slice(0, 6).map((x) => x.cname).join(', ')}${c.nbs.length > 6 ? '…' : ''}` : 'None (no land border)')],
    ['Coast', (c) => (c.sea ? 'Yes' : 'Landlocked')]];
  const factsHTML = (a, b) => `<table class="wb-facts"><thead><tr><th></th><th scope="col">${nm(a)}</th>${b ? `<th scope="col">${nm(b)}</th>` : ''}</tr></thead>
    <tbody>${FACT_ROWS.map(([k, f]) => `<tr><th scope="row">${k}</th><td>${esc(f(a))}</td>${b ? `<td>${esc(f(b))}</td>` : ''}</tr>`).join('')}</tbody></table>`;
  /* o: {answer, guess, right, say, note, extra, cat, nextLabel, onNext}. With a Plonk It guide for the answer: play.js's own panel
     (its photo, your country's photo for the same clue, the full comparison) with the facts added; without one: the facts alone. */
  function answerPanel(box, o) {
    const a = o.answer, g = o.guess && o.guess !== a ? o.guess : null, ca = toC(a), cg = g ? toC(g) : null;
    const facts = `<details class="wb-fx"${o.right ? '' : ' open'}><summary>World facts${g ? `: ${esc(a.cname)} and ${esc(g.cname)} side by side` : `: ${esc(a.cname)}`}</summary>${factsHTML(a, g)}</details>`;
    const extra = (o.extra || '') + facts;
    if (ca && K) { K.feedback(box, {answer: ca, cat: o.cat || 'land', note: o.note, say: o.say, extra, nextLabel: o.nextLabel, youSaid: g && !cg ? g.cname : null}, cg, !!o.right, o.onNext); return; }
    const say = o.say || (o.right ? `<b>Right: ${nm(a)}</b>` : `<b>Not quite. It was ${nm(a)}</b>${g ? `<span class="pl-you">You said ${nm(g)}</span>` : ''}`);
    box.innerHTML = `<div class="pl-fb ${o.right ? 'ok' : 'bad'}" role="status">${say}${o.note ? `<p class="pl-note">${esc(o.note)}</p>` : ''}${extra}
      ${o.right ? '' : `<p class="muted wb-nog">${esc(a.cname)} has no Plonk It guide (no Street View to learn from), so there is no photo to show.</p>`}
      <div class="pl-acts"><button type="button" class="btn pri pl-next">${esc(o.nextLabel || 'Next')} <span class="muted">Enter</span></button>${cg ? `<button type="button" class="btn pl-card">${flag(g)}Open ${esc(g.cname)}'s Key Card</button>` : ''}</div></div>`;
    box.querySelector('.pl-next').onclick = o.onNext; box.querySelector('.pl-next').focus({preventScroll: true});
    const kc = box.querySelector('.pl-card'); if (kc) kc.onclick = () => A.select(cg.n);
  }

  /* ---------- the games ---------- */
  const GAMES = [
    {id: 'daily', name: 'Daily Dive', ico: '🌊', line: 'Seven prompts a day, the same for everyone. Name something: the rarer your right answer, the deeper you dive.', rules: '7 prompts · 20 s each · once a day · share your dive', kind: 'dive', daily: true},
    {id: 'dive', name: 'Deep Dive', ico: '🐙', line: 'Name a country, city, capital or river that fits. Rare right answers score up to 100.', rules: '10 prompts · 20 s each · unlimited', kind: 'dive', rounds: 10},
    {id: 'pin', name: 'Pin Point', ico: '📍', line: 'A city and its country. Drop a pin on the satellite globe.', rules: '8 rounds · up to 1,000 points by distance', kind: 'pin', rounds: 8, shapes: true},
    {id: 'shape', name: 'Silhouette', ico: '🖤', line: 'Just the outline. Which country is it?', rules: '10 rounds · 4 choices', kind: 'shape', rounds: 10, shapes: true},
    {id: 'hop', name: 'Border Hop', ico: '🦘', line: 'Cross the map one neighbour at a time, in as few moves as you can.', rules: '4 routes · type each next country', kind: 'hop', rounds: 4},
    {id: 'warm', name: 'Hot & Cold', ico: '🌡️', line: 'A secret country. Each guess tells you how far, and which way.', rules: '5 countries · 6 guesses each', kind: 'warm', rounds: 5},
    {id: 'odd', name: 'Odd One Out', ico: '🧩', line: 'Four countries: three share something. Find the fourth.', rules: '10 rounds · the reason is shown after', kind: 'odd', rounds: 10},
    {id: 'hilo', name: 'Higher or Lower', ico: '⚖️', line: 'People, size, highest peak. Is the next one higher or lower?', rules: 'one miss ends the run', kind: 'hilo', rounds: 50},
    {id: 'order', name: 'Line Up', ico: '📶', line: 'Put four countries in order: by people, size, peak or how far north.', rules: '8 rounds · 25 points a place', kind: 'order', rounds: 8},
    {id: 'compass', name: 'Compass & Ruler', ico: '🧭', line: 'Two capitals. Which way, and how far?', rules: '8 rounds · direction and distance', kind: 'compass', rounds: 8}];
  const GBY = Object.fromEntries(GAMES.map((g) => [g.id, g]));

  // Deep Dive: rarity tiers by where an answer falls among all right answers, best known first
  const TIERS = [{n: 'Surface', p: 10, sq: '🟦'}, {n: 'Shallows', p: 30, sq: '🟩'}, {n: 'Reef', p: 60, sq: '🟨'}, {n: 'Twilight zone', p: 85, sq: '🟧'}, {n: 'Abyss', p: 100, sq: '🟥'}];
  const tierOf = (rank, n) => { const f = n <= 1 ? 1 : rank / (n - 1); return f < 0.2 ? 0 : f < 0.45 ? 1 : f < 0.7 ? 2 : f < 0.9 ? 3 : 4; };
  const TYPE_WORD = {country: 'country', capital: 'capital city', city: 'city', river: 'river'};
  // each family makes one prompt: {k, text, type, valid: [items], sub}; items have n, c (country), fame, x, y
  function families() {
    const {sov, cities, rivers, capitals} = D;
    const asC = (cs) => cs.map((c) => ({n: c.cname, c, fame: c.fame, x: c.x, y: c.y}));
    const CONT = ['Africa', 'Asia', 'Europe', 'North America', 'South America', 'Oceania'];
    return {
      letter(r) { const L = shuffle('ABCDEGIKLMNPST'.split(''), r).find((x) => sov.filter((c) => fold(c.cname)[0] === x).length >= 5); const v = sov.filter((c) => fold(c.cname)[0] === L); return {k: 'L' + L, text: `A country whose name starts with ${L}`, type: 'country', valid: asC(v)}; },
      ending(r) { const E = pick(['STAN', 'LAND', 'IA', 'O', 'E', 'N'], r); const v = sov.filter((c) => fold(c.cname).replace(/[^A-Z]/g, '').endsWith(E)); return {k: 'E' + E, text: `A country whose name ends in “${E.toLowerCase()}”`, type: 'country', valid: asC(v)}; },
      border(r) { const x = pick(sov.filter((c) => c.nbs.filter((o) => o.sov).length >= 5), r); return {k: 'B' + x.i, text: `A country that borders ${x.cname}`, type: 'country', valid: asC(x.nbs.filter((o) => o.sov)), sub: flag(x)}; },
      region(r) { const subs = [...new Set(sov.map((c) => c.sr))].filter((s) => { const n = sov.filter((c) => c.sr === s).length; return n >= 5 && n <= 25; }); const s = pick(subs, r); return {k: 'R' + s, text: `A country in ${s.replace(/^(Southern|Northern|Eastern|Western|Central|South-Eastern)/, (m) => m)}`, type: 'country', valid: asC(sov.filter((c) => c.sr === s))}; },
      landlocked(r) { const ct = pick(['Africa', 'Asia', 'Europe', 'the world'], r); const v = sov.filter((c) => !c.sea && (ct === 'the world' || c.ct === ct)); return {k: 'LL' + ct, text: ct === 'the world' ? 'A landlocked country' : `A landlocked country in ${ct}`, type: 'country', valid: asC(v)}; },
      island(r) { const ct = pick(['Oceania', 'the world', 'North America'], r); const v = sov.filter((c) => !c.land && (ct === 'the world' || c.ct === ct)); return {k: 'IS' + ct, text: ct === 'the world' ? 'A country with no land border' : `A country in ${ct} with no land border`, type: 'country', valid: asC(v)}; },
      people(r) { const t = pick([[1e8, '100 million'], [5e7, '50 million']], r); return {k: 'P' + t[0], text: `A country with more than ${t[1]} people`, type: 'country', valid: asC(sov.filter((c) => c.pop > t[0]))}; },
      size(r) { const t = pick([[1e6, '1 million'], [5e5, '500,000']], r); return {k: 'A' + t[0], text: `A country bigger than ${t[1]} km²`, type: 'country', valid: asC(sov.filter((c) => c.area > t[0]))}; },
      peak(r) { const t = pick([4000, 5000], r); return {k: 'H' + t, text: `A country whose highest point is over ${fmt(t)} m`, type: 'country', valid: asC(sov.filter((c) => c.hp && c.hp[1] > t))}; },
      capital(r) {
        const o = pick(CONT.concat('south'), r);
        const v = capitals.filter((t) => (o === 'south' ? t.y < 0 : t.c.ct === o));
        return {k: 'C' + o, text: o === 'south' ? 'A capital city south of the equator' : `The capital of a country in ${o}`, type: 'capital', valid: v.map((t) => ({n: t.n, c: t.c, fame: t.fame, x: t.x, y: t.y}))};
      },
      city(r) {
        const opts = []; [[1e6, '1 million'], [5e5, '500,000']].forEach(([p, w]) => sov.forEach((c) => { const v = cities.filter((t) => t.c === c && t.p >= p); if (v.length >= 6 && v.length <= 60) opts.push({c, p, w, v}); }));
        const o = pick(opts, r); return {k: 'T' + o.c.i + o.p, text: `A city in ${o.c.cname} with more than ${o.w} people`, type: 'city', valid: o.v.map((t) => ({n: t.n, c: t.c, fame: t.fame, x: t.x, y: t.y})), sub: flag(o.c)};
      },
      river(r) {
        const opts = sov.filter((c) => rivers.filter((rv) => rv.cs.includes(c)).length >= 4).map((c) => ({c, v: rivers.filter((rv) => rv.cs.includes(c))}));
        CONT.forEach((ct) => { const v = rivers.filter((rv) => rv.cs.some((c) => c.ct === ct) && rv.km >= 600); if (v.length >= 6) opts.push({ct, v}); });
        const o = pick(opts, r);
        return {k: 'V' + (o.c ? o.c.i : o.ct), text: o.c ? `A river that flows through ${o.c.cname}` : `A river in ${o.ct}`, type: 'river', valid: o.v.map((rv) => ({n: rv.n, c: rv.c, fame: rv.fame, x: rv.x, y: rv.y})), sub: o.c ? flag(o.c) : '', soft: true};
      }};
  }
  // a seeded random number generator, so the Daily Dive is the same for everyone on the same day
  const seeded = (str) => { let h = 1779033703 ^ str.length; for (let i = 0; i < str.length; i++) { h = Math.imul(h ^ str.charCodeAt(i), 3432918353); h = (h << 13) | (h >>> 19); } let a = h >>> 0; return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
  function dailyPrompts(day) {
    const r = seeded('daily-dive-' + day), F = families(), names = shuffle(Object.keys(F), r).slice(0, 7);
    return names.map((f) => F[f](r));
  }

  /* ---------- the runner: one game at a time, inside play.js's Games host ---------- */
  function play(gid, host, back) {
    const g = GBY[gid];
    let dead = false, R = null, timer = 0, mapObj = null;
    const st = () => K.st(), keep = () => K.keep();
    const best = () => (st().games[g.id] || {}).best || 0;
    const qEl = () => host.querySelector('.pl-q');
    const v = host.closest('#view'); if (v) v.scrollTop = 0; host.scrollTop = 0;
    host.innerHTML = `<div class="pl pl-play wb"><div class="pl-bar"><button type="button" class="btn pl-back">← All games</button><b class="pl-gt">${g.ico} ${esc(g.name)}</b><span class="pl-meta"></span></div>
      <section class="pl-q" aria-live="polite"><div class="pl-wait">Loading the world…</div></section></div>`;
    host.querySelector('.pl-back').onclick = () => { stopAll(); back(); };
    const stopAll = () => { clearInterval(timer); timer = 0; if (mapObj) { mapObj.destroy(); mapObj = null; } };
    function meta() {
      const m = host.querySelector('.pl-meta'); if (!m || !R) return;
      m.innerHTML = [g.kind === 'hilo' ? `Streak ${R.right}` : `Round ${Math.min(R.i, R.n)} / ${R.n}`, R.clock != null ? `<span class="pl-clock${R.clock <= 5 ? ' low' : ''}">${R.clock}s</span>` : '',
        g.kind === 'dive' ? `<b>${R.score * 10}</b> m deep` : `<b>${R.score}</b> pts`].filter(Boolean).join(' · ');
    }
    const ready = Promise.all([needFacts(), g.shapes || g.kind === 'hop' ? needShapes() : null]).then(prep);
    ready.then(() => { if (!dead) begin(); }).catch(() => { if (!dead) qEl().innerHTML = '<div class="pl-empty">Could not load the world data (offline?). <button type="button" class="btn pl-skip">Try again</button></div>'; const b = qEl().querySelector('.pl-skip'); if (b) b.onclick = () => play(gid, host, back); });

    function begin() {
      R = {i: 0, n: g.rounds || 7, score: 0, right: 0, missed: [], marks: [], seen: new Set(), clock: null};
      if (g.daily) {
        const day = today(), S = st().games.daily = st().games.daily || {};
        if (S.d !== day) { S.d = day; S.i = 0; S.score = 0; S.marks = []; S.done = false; keep(); }
        R.day = day; R.prompts = dailyPrompts(day); R.n = R.prompts.length; R.i = S.i; R.score = S.score; R.marks = S.marks.slice();
        if (S.done || R.i >= R.n) { endDaily(); return; }
      }
      next();
    }
    function next() {
      if (dead) return; clearInterval(timer); timer = 0; R.clock = null;
      if (R.over || R.i >= R.n) { if (g.daily) endDaily(); else end(); return; }
      R.i++; meta();
      ({dive: askDive, pin: askPin, shape: askShape, hop: askHop, warm: askWarm, odd: askOdd, hilo: askHilo, order: askOrder, compass: askCompass})[g.kind]();
    }
    // after a question: score it, show the panel; the panel's Next goes on
    function settle(o) {
      if (dead) return; clearInterval(timer); timer = 0;
      if (o.right) { R.right++; } else { R.missed.push(o.answer); if (g.kind === 'hilo') R.over = true; }
      R.score += o.pts || 0; meta();
      const box = qEl().querySelector('.pl-fbx') || qEl().appendChild(Object.assign(document.createElement('div'), {className: 'pl-fbx'}));
      answerPanel(box, Object.assign({onNext: next}, o));
      box.scrollIntoView({block: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'});
    }
    const opts = (list, label) => `<div class="pl-opts${list.length > 4 ? ' six' : ''}">${list.map((o, i) => `<button type="button" class="pl-o" data-i="${i}"><span class="pl-key">${i + 1}</span>${label(o)}</button>`).join('')}</div>`;
    function wire(list, onPick) { // option buttons and keys 1-n
      const el = qEl(); let done = false;
      const go = (i) => { if (done || dead) return; done = true; el.querySelectorAll('.pl-o').forEach((b) => { b.disabled = true; }); onPick(i, el.querySelectorAll('.pl-o')); };
      el.querySelectorAll('.pl-o').forEach((b) => { b.onclick = () => go(+b.dataset.i); });
      R.choose = (i) => { if (i < list.length) go(i); };
    }
    const mark = (btns, okIdx, badIdx) => btns.forEach((b, j) => b.classList.add(okIdx.includes(j) ? 'ok' : j === badIdx ? 'bad' : 'dim'));
    const input = (ph, listId, values) => `<form class="wb-in" autocomplete="off"><input type="text" class="wb-txt" placeholder="${esc(ph)}" aria-label="${esc(ph)}" list="${listId}" autocapitalize="words" spellcheck="false" enterkeyhint="go">
      <button type="submit" class="btn pri">Guess</button><datalist id="${listId}">${values.map((v) => `<option value="${esc(v)}"></option>`).join('')}</datalist></form><p class="wb-msg" role="status"></p>`;
    const countryNames = () => D.W.c.filter((c) => c.sov).map((c) => c.cname).sort((a, b) => a.localeCompare(b, 'en'));
    const startClock = (secs, onOut) => { R.clock = secs; meta(); timer = setInterval(() => { if (dead) return clearInterval(timer); R.clock--; meta(); if (R.clock <= 0) { clearInterval(timer); timer = 0; onOut(); } }, 1000); };

    /* ----- Deep Dive and Daily Dive ----- */
    function askDive() {
      let P;
      if (g.daily) P = R.prompts[R.i - 1];
      else { const F = families(), names = Object.keys(F); for (let t = 0; t < 30; t++) { P = F[pick(names)](Math.random); if (!R.seen.has(P.k) && P.valid.length >= 4) break; } R.seen.add(P.k); }
      const ranked = P.valid.slice().sort((a, b) => b.fame - a.fame), N = ranked.length;
      const values = P.type === 'country' ? countryNames() : P.type === 'capital' ? [...new Set(D.capitals.map((t) => t.n))].sort() : P.type === 'river' ? D.rivers.map((r) => r.n).sort() : [...new Set(D.cities.filter((t) => P.valid.some((v) => v.c === t.c) || t.p >= 2e6).map((t) => t.n))].sort();
      qEl().innerHTML = `<div class="pl-kind">Prompt ${R.i} of ${R.n} · ${N} right answers · name one ${esc(TYPE_WORD[P.type])}</div><h3 class="pl-ask wb-prompt">${P.sub || ''}${esc(P.text)}</h3>
        <div class="wb-depth" aria-hidden="true"><i style="width:100%"></i></div>${input('Type your answer…', 'wb-dl', values)}
        <p class="wb-tiers">${TIERS.map((t) => `<span><i>${t.sq}</i>${esc(t.n)} ${t.p}</span>`).join('')}</p><div class="pl-fbx"></div>`;
      const form = qEl().querySelector('.wb-in'), inp = form.querySelector('input'), msg = qEl().querySelector('.wb-msg'), bar = qEl().querySelector('.wb-depth i');
      inp.focus({preventScroll: true});
      let done = false;
      const finish = (item, typed) => {
        if (done) return; done = true; inp.disabled = true; form.querySelector('button').disabled = true;
        const rank = item ? ranked.indexOf(item) : -1, tIdx = rank >= 0 ? tierOf(rank, N) : -1, T = TIERS[tIdx];
        const rare = ranked.slice(-3).reverse(), common = ranked.slice(0, 3);
        const lists = `<p class="wb-rare"><b>Rarest right answers:</b> ${rare.map((x) => esc(x.n) + (P.type !== 'country' ? ` <span class="muted">(${esc(x.c.cname)})</span>` : '')).join(', ')}<br><b>Most common:</b> ${common.map((x) => esc(x.n)).join(', ')}</p>`;
        R.marks.push(tIdx);
        if (g.daily) { const S = st().games.daily; S.i = R.i; S.score = R.score + (T ? T.p : 0); S.marks = R.marks.slice(); if (R.i >= R.n) S.done = true; keep(); }
        if (T) {
          settle({right: true, pts: T.p, answer: item.c, say: `<b>${T.sq} ${esc(T.n)}: ${esc(item.n)}${P.type !== 'country' ? ` <span class="muted">(${esc(item.c.cname)})</span>` : ''} · +${T.p}</b>`, extra: lists, note: 'Rarity is estimated from how well known each answer is, not from other players.'});
          return;
        }
        // a miss: the right answer nearest to what you said, and its country beside yours
        const gc = typed ? typed.c : null, gx = typed ? typed.x : null;
        const nearest = typed ? ranked.slice().sort((a, b) => dist(a.x, a.y, gx, typed.y) - dist(b.x, b.y, gx, typed.y))[0] : ranked[ranked.length - 1];
        const why = typed ? `${typed.n} isn't one.` : inp.value.trim() ? 'Time ran out.' : 'Time ran out.';
        settle({right: false, pts: 0, answer: nearest.c, guess: gc && gc !== nearest.c ? gc : null,
          say: `<b>${esc(why)} ${typed ? 'One right answer nearby' : 'A rare one'}: ${esc(nearest.n)}${P.type !== 'country' ? ` <span class="muted">(${esc(nearest.c.cname)})</span>` : ''}</b>`, extra: lists,
          note: P.soft && typed ? 'Rivers are matched against a list of major rivers (Natural Earth); a river missing from it may still be right.' : ''});
      };
      const resolve = (t) => {
        if (P.type === 'country') { const c = D.findC(t); return c ? (P.valid.find((v) => v.c === c) || {n: c.cname, c, x: c.x, y: c.y}) : null; }
        if (P.type === 'capital') { const c = D.findCap(t); return c ? (P.valid.find((v) => key(v.n) === key(c.n)) || {n: c.n, c: c.c, x: c.x, y: c.y}) : null; }
        if (P.type === 'river') { const rv = D.findRiver(t); return rv ? (P.valid.find((v) => v.n === rv.n) || {n: rv.n, c: rv.c, x: rv.x, y: rv.y}) : null; }
        const k = key(t.split(',')[0]); const inv = P.valid.find((v) => key(v.n) === k) || P.valid.find((v) => k.length >= 5 && near(key(v.n), k) <= 1);
        if (inv) return inv; const c = D.findCity(t.split(',')[0]); return c ? {n: c.n, c: c.c, x: c.x, y: c.y} : null;
      };
      form.onsubmit = (e) => {
        e.preventDefault(); if (done) return;
        const t = inp.value.trim(); if (!t) return;
        const item = resolve(t);
        if (!item) { msg.textContent = `I don't know that ${TYPE_WORD[P.type]}. Check the spelling, or pick one from the list.`; return; }
        const hit = P.valid.find((v) => v === item);
        finish(hit || null, hit ? null : item);
      };
      startClock(20, () => { const t = inp.value.trim(), item = t ? resolve(t) : null, hit = item && P.valid.find((v) => v === item); finish(hit || null, hit ? null : item); });
      const tick = setInterval(() => { if (done || dead || !bar.isConnected) return clearInterval(tick); bar.style.width = Math.max(0, (R.clock || 0) / 20 * 100) + '%'; }, 250);
    }
    function endDaily() {
      clearInterval(timer); const S = st().games.daily; const score = S.score || 0;
      const G = st().games.daily; G.best = Math.max(G.best || 0, score); G.played = (G.played || 0) + (G.counted === R.day ? 0 : 1); G.counted = R.day; keep();
      const squares = (S.marks || []).map((m) => (m >= 0 ? TIERS[m].sq : '⬛')).join('');
      const share = `🌊 World Meta Explorer · Daily Dive ${R.day}\n${squares} ${score * 10} m deep\nhttps://letmeguess-it.github.io/Geoguessr/#games`;
      host.innerHTML = `<div class="pl pl-end"><div class="pl-endc"><span class="pl-gico" aria-hidden="true">🌊</span><h2>Daily Dive · ${esc(R.day)}</h2>
        <p class="pl-final"><b>${score * 10}</b> m deep</p><p class="wb-sq" aria-label="Your seven answers by rarity">${squares}</p>
        <p class="muted">A new dive starts at midnight (your time). Rarity is estimated, not measured from other players.</p>
        <div class="pl-acts"><button type="button" class="btn pri wb-share">Copy my result</button><button type="button" class="btn wb-more">Play Deep Dive</button><button type="button" class="btn pl-menu">All games</button></div>
        <p class="wb-copied muted" role="status"></p></div></div>`;
      host.querySelector('.wb-share').onclick = () => {
        const done = () => { host.querySelector('.wb-copied').textContent = 'Copied. Paste it anywhere.'; };
        if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(share).then(done, () => fallbackCopy(share, done)); else fallbackCopy(share, done);
      };
      host.querySelector('.wb-more').onclick = () => { const b = document.querySelector('.pl-gi[data-g="dive"]'); if (b) b.click(); else play('dive', host, back); };
      host.querySelector('.pl-menu').onclick = back;
      host.querySelector('.wb-share').focus({preventScroll: true});
    }
    function fallbackCopy(t, ok) { const ta = document.createElement('textarea'); ta.value = t; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0'; document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); ok(); } catch (e) { /* the text stays selectable */ } ta.remove(); }

    /* ----- Pin Point ----- */
    function askPin() {
      const pool = D.capitals.filter((t) => t.c.sov && t.c.area >= 500).concat(D.cities.filter((t) => t.p >= 1e6));
      let t; for (let k = 0; k < 40; k++) { t = pick(pool); if (!R.seen.has(t.n + t.c.i)) break; } R.seen.add(t.n + t.c.i);
      qEl().innerHTML = `<div class="pl-kind">${D.capitals.includes(t) ? 'Capital' : 'City'} · click the globe, then Guess</div><h3 class="pl-ask wb-prompt">Where is ${esc(t.n)}? <span class="wb-sub">${flag(t.c)}${esc(t.c.cname)}</span></h3>
        <div class="wb-map" role="application" aria-label="World map: click to place your pin"></div><div class="wb-row"><button type="button" class="btn pri wb-go" disabled>Guess</button><span class="muted wb-hint">Scroll or pinch to zoom. Drag to turn the globe.</span></div><div class="pl-fbx"></div>`;
      let pin = null, done = false;
      const go = qEl().querySelector('.wb-go');
      if (mapObj) mapObj.destroy();
      mapObj = makeMap(qEl().querySelector('.wb-map'), (ll) => { if (done) return; pin = ll; mapObj.pin(ll); go.disabled = false; });
      if (mapObj.flat) qEl().querySelector('.wb-hint').textContent = 'Click the map to place your pin.';
      go.onclick = () => {
        if (!pin || done) return; done = true; go.disabled = true;
        const d = dist(pin[0], pin[1], t.x, t.y), at = countryAt(pin[0], pin[1]), pts = Math.round(1000 * Math.exp(-d / 800));
        mapObj.reveal(pin, [t.x, t.y]);
        const right = at === t.c || d <= 150;
        settle({right, pts, answer: t.c, guess: at && at !== t.c ? at : null,
          say: `<b>${right ? 'Right' : 'Not quite'}: ${fmt(d)} km from ${esc(t.n)} · +${pts}</b>${at ? `<span class="pl-you">Your pin is in ${nm(at)}</span>` : '<span class="pl-you">Your pin is in the sea</span>'}`,
          note: `${t.n} is at ${Math.abs(t.y).toFixed(1)}°${t.y >= 0 ? 'N' : 'S'}, ${Math.abs(t.x).toFixed(1)}°${t.x >= 0 ? 'E' : 'W'}.`});
      };
      R.enter = () => go.click();
    }
    /* ----- Silhouette ----- */
    function askShape() {
      const pool = D.land.filter((c) => rings(c.i).length);
      let c; for (let k = 0; k < 40; k++) { c = pick(pool); if (!R.seen.has(c.i)) break; } R.seen.add(c.i);
      const la = Math.log10(c.area), sim = pool.filter((o) => o !== c).sort((a, b) => (Math.abs(Math.log10(a.area) - la) + (a.r === c.r ? 0 : 0.6) + Math.random() * 0.5) - (Math.abs(Math.log10(b.area) - la) + (b.r === c.r ? 0 : 0.6) + Math.random() * 0.5));
      const list = shuffle([c, ...sim.slice(0, 3)]);
      qEl().innerHTML = `<div class="pl-kind">Outline (not to scale with the others)</div><h3 class="pl-ask">Which country is this?</h3><canvas class="wb-sil" width="440" height="320" role="img" aria-label="The outline of a country"></canvas>
        ${opts(list, (o) => `<span>${esc(o.cname)}</span>`)}<div class="pl-fbx"></div>`;
      drawShape(qEl().querySelector('.wb-sil'), c);
      wire(list, (i, btns) => { const right = list[i] === c; mark(btns, [list.indexOf(c)], i); settle({right, pts: right ? 100 : 0, answer: c, guess: right ? null : list[i]}); });
    }
    /* ----- Border Hop ----- */
    function askHop() {
      // neighbours for hopping: land borders between the main parts of two countries (France-Brazil through French Guiana is
      // a real border, but no one would think of it as a hop)
      const OVERSEAS = ['BR-FR', 'FR-SR']; // through French Guiana
      const hn = (c) => (c.hopNb = c.hopNb || c.nbs.filter((o) => o.sov && !OVERSEAS.includes([c.i, o.i].sort().join('-'))));
      const pool = D.sov.filter((c) => hn(c).length);
      const bfs = (a) => { const prev = new Map([[a, null]]), q = [a]; while (q.length) { const x = q.shift(); hn(x).forEach((o) => { if (!prev.has(o)) { prev.set(o, x); q.push(o); } }); } return prev; };
      const path = (prev, b) => { const p = []; for (let x = b; x; x = prev.get(x)) p.unshift(x); return p; };
      let a, b, best; for (let k = 0; k < 200; k++) { a = pick(pool); const prev = bfs(a); const far = [...prev.keys()].filter((x) => { const n = path(prev, x).length - 1; return n >= 3 && n <= 5; }); if (far.length) { b = pick(far); best = path(prev, b); if (!R.seen.has(a.i + b.i)) break; } } R.seen.add(a.i + b.i);
      const opt = best.length - 1, max = opt + 4; const chain = [a]; let moves = 0, done = false;
      const paint = (msgHTML) => {
        const cur = chain[chain.length - 1];
        qEl().innerHTML = `<div class="pl-kind">Best possible: ${opt} moves · you have ${max - moves} left</div><h3 class="pl-ask wb-prompt">From ${nm(a)} to ${nm(b)}</h3>
          <ol class="wb-chain">${chain.map((x, i) => `<li${i === chain.length - 1 ? ' class="cur"' : ''}>${nm(x)}</li>`).join('')}<li class="goal">${nm(b)}</li></ol>
          <p class="wb-now">You are in <b>${esc(cur.cname)}</b>. Type a country that borders it.</p>${input('A neighbour of ' + cur.cname + '…', 'wb-dl', countryNames())}
          <div class="wb-row"><button type="button" class="btn wb-peek">Show ${esc(cur.cname)}'s neighbours (−25)</button><button type="button" class="btn wb-give">Give up</button></div><div class="wb-hopfb"></div><div class="pl-fbx"></div>`;
        const form = qEl().querySelector('.wb-in'), inp = form.querySelector('input'), msg = qEl().querySelector('.wb-msg');
        if (msgHTML) msg.innerHTML = msgHTML;
        inp.focus({preventScroll: true});
        qEl().querySelector('.wb-peek').onclick = () => { if (done) return; R.score -= 25; meta(); msg.innerHTML = `Neighbours of ${esc(cur.cname)}: ${hn(cur).map((o) => esc(o.cname)).join(', ')}`; };
        qEl().querySelector('.wb-give').onclick = () => { if (!done) fail('You gave up.'); };
        form.onsubmit = (e) => {
          e.preventDefault(); if (done) return;
          const x = D.findC(inp.value.trim());
          if (!x) { msg.textContent = 'I don\'t know that country. Check the spelling, or pick one from the list.'; return; }
          if (chain.includes(x)) { msg.textContent = `You have already been to ${x.cname}.`; return; }
          moves++;
          if (hn(cur).includes(x)) {
            chain.push(x);
            if (x === b) { done = true; const pts = Math.max(25, 150 - 25 * (moves - opt)); settle({right: true, pts, answer: b, say: `<b>Made it in ${moves} move${moves === 1 ? '' : 's'}${moves === opt ? ', the shortest possible' : ` (best ${opt})`} · +${pts}</b>`, note: 'Shortest route: ' + best.map((y) => y.cname).join(' → ')}); return; }
            if (moves >= max) { fail('Out of moves.'); return; }
            paint(`✓ ${esc(cur.cname)} borders ${esc(x.cname)}.`); return;
          }
          if (moves >= max) { fail(`${x.cname} doesn't border ${cur.cname}, and you are out of moves.`); return; }
          // a wrong hop: the neighbour of where you are that is closest to the country you typed, with both side by side
          const near1 = hn(cur).slice().sort((p, q) => dist(p.x, p.y, x.x, x.y) - dist(q.x, q.y, x.x, x.y))[0];
          paint();
          const box = qEl().querySelector('.wb-hopfb');
          answerPanel(box, {right: false, answer: near1, guess: x, nextLabel: 'Keep going',
            say: `<b>${esc(x.cname)} doesn't border ${esc(cur.cname)}. The nearest neighbour that does: ${nm(near1)}</b>`, note: `That cost a move. ${max - moves} left.`,
            onNext: () => { box.innerHTML = ''; const i = qEl().querySelector('.wb-txt'); if (i) i.focus({preventScroll: true}); }});
        };
      };
      const fail = (why) => { done = true; const f = qEl().querySelector('.wb-in'); if (f) f.querySelectorAll('input,button').forEach((x) => { x.disabled = true; }); settle({right: false, pts: 0, answer: b, guess: chain[chain.length - 1] !== a ? chain[chain.length - 1] : null, say: `<b>${esc(why)} The shortest route: ${best.map((y) => esc(y.cname)).join(' → ')}</b>`}); };
      paint();
    }
    /* ----- Hot & Cold ----- */
    function askWarm() {
      const pool = D.sov.filter((c) => c.area >= 5000);
      let c; for (let k = 0; k < 40; k++) { c = pick(pool); if (!R.seen.has(c.i)) break; } R.seen.add(c.i);
      const tries = [], PTS = [150, 120, 100, 80, 60, 40]; let done = false;
      const paint = () => {
        qEl().innerHTML = `<div class="pl-kind">Guess ${Math.min(tries.length + 1, 6)} of 6 · distances between country centres</div><h3 class="pl-ask">Which country am I thinking of?</h3>
          <table class="wb-tries"><thead><tr><th scope="col">Guess</th><th scope="col">Distance</th><th scope="col">Way</th><th scope="col">Close</th></tr></thead><tbody>${tries.map((t) => `<tr><td>${nm(t.c)}</td><td>${fmt(t.d)} km</td><td aria-label="${t.d < 1 ? 'here' : DIR_WORD[t.o]}">${t.d < 1 ? '🎯' : ARROW[t.o]}</td><td><span class="wb-heat" style="--p:${t.p}%">${t.p}%</span></td></tr>`).join('') || '<tr><td colspan="4" class="muted">No guesses yet. Any country will do to start.</td></tr>'}</tbody></table>
          ${done ? '' : input('Type a country…', 'wb-dl', countryNames())}<div class="pl-fbx"></div>`;
        if (done) return;
        const form = qEl().querySelector('.wb-in'), inp = form.querySelector('input'), msg = qEl().querySelector('.wb-msg'); inp.focus({preventScroll: true});
        form.onsubmit = (e) => {
          e.preventDefault(); const x = D.findC(inp.value.trim());
          if (!x || !x.sov) { msg.textContent = x ? `${x.cname} is a territory; guess a country.` : 'I don\'t know that country. Check the spelling, or pick one from the list.'; return; }
          if (tries.some((t) => t.c === x)) { msg.textContent = `You have tried ${x.cname} already.`; return; }
          const d = x === c ? 0 : dist(x.x, x.y, c.x, c.y);
          tries.push({c: x, d, o: octant(rhumb(x.x, x.y, c.x, c.y)), p: Math.max(0, Math.round(100 - d / 200))});
          if (x === c) { done = true; paint(); settle({right: true, pts: PTS[tries.length - 1], answer: c, say: `<b>Right in ${tries.length}: ${nm(c)} · +${PTS[tries.length - 1]}</b>`}); return; }
          if (tries.length >= 6) { done = true; paint(); const close = tries.slice().sort((p, q) => p.d - q.d)[0].c; settle({right: false, pts: 0, answer: c, guess: close, say: `<b>Not quite. It was ${nm(c)}</b><span class="pl-you">Your closest guess: ${nm(close)}</span>`}); return; }
          paint();
        };
      };
      paint();
    }
    /* ----- Odd One Out ----- */
    function props() {
      const P = [
        {t: 'are landlocked', f: (c) => !c.sea}, {t: 'have no land border', f: (c) => !c.land},
        {t: 'drive on the left', f: (c) => { const x = toC(c); return x ? x.side === 'L' : null; }},
        {t: 'have more than 100 million people', f: (c) => c.pop > 1e8}, {t: 'are bigger than 1 million km²', f: (c) => c.area > 1e6},
        {t: 'have a peak over 4,000 m', f: (c) => (c.hp ? c.hp[1] > 4000 : null)}, {t: 'lie mostly south of the equator', f: (c) => c.y < 0},
        {t: 'have a name ending in “-stan”', f: (c) => /STAN$/.test(fold(c.cname))}];
      ['CN', 'RU', 'BR', 'DE', 'FR', 'IN', 'TR', 'CD', 'TZ', 'SA', 'AR', 'ZA'].forEach((i) => { const x = D.by.get(i); P.push({t: `border ${x.cname}`, f: (c) => c.nb.includes(i)}); });
      ['Africa', 'Asia', 'Europe', 'North America', 'South America', 'Oceania'].forEach((ct) => P.push({t: `are in ${ct}`, f: (c) => c.ct === ct}));
      return P;
    }
    function askOdd() {
      const P = props(), pool = D.sov.filter((c) => c.area >= 1000);
      for (let k = 0; k < 400; k++) {
        const p = pick(P), yes = pool.filter((c) => p.f(c) === true), no = pool.filter((c) => p.f(c) === false);
        if (yes.length < 3 || !no.length) continue;
        const odd = pick(no), three = shuffle(yes.filter((c) => c.r === odd.r).length >= 3 && Math.random() < 0.7 ? yes.filter((c) => c.r === odd.r) : yes).slice(0, 3), four = shuffle([...three, odd]);
        if (R.seen.has(four.map((c) => c.i).sort().join())) continue;
        // fair: no other property may single out a different country
        const clash = P.some((q) => { if (q === p) return false; const v = four.map((c) => q.f(c)); if (v.includes(null)) return false; const n = v.filter(Boolean).length; if (n !== 1 && n !== 3) return false; const lone = four[v.indexOf(n === 1)]; return lone !== odd; });
        if (clash) continue;
        R.seen.add(four.map((c) => c.i).sort().join());
        qEl().innerHTML = `<div class="pl-kind">Three of these share something</div><h3 class="pl-ask">Which is the odd one out?</h3>${opts(four, (o) => `${flag(o)}<span>${esc(o.cname)}</span>`)}<div class="pl-fbx"></div>`;
        wire(four, (i, btns) => {
          const right = four[i] === odd; mark(btns, [four.indexOf(odd)], i);
          settle({right, pts: right ? 100 : 0, answer: odd, guess: right ? null : four[i], note: `${three.map((c) => c.cname).join(', ')} ${p.t}; ${odd.cname} doesn't.`});
        });
        return;
      }
      R.i--; R.n--; next();
    }
    /* ----- Higher or Lower ----- */
    const METRICS = [
      {id: 'pop', t: 'people', q: (a, b) => `Does ${b.cname} have more or fewer people than ${a.cname}?`, v: (c) => c.pop, s: (c) => fmtPop(c.pop) + ' people'},
      {id: 'area', t: 'size', q: (a, b) => `Is ${b.cname} bigger or smaller than ${a.cname}?`, v: (c) => c.area, s: (c) => fmt(c.area) + ' km²'},
      {id: 'hp', t: 'highest point', q: (a, b) => `Is ${b.cname}'s highest point higher or lower than ${a.cname}'s?`, v: (c) => (c.hp ? c.hp[1] : null), s: (c) => (c.hp ? `${fmt(c.hp[1])} m (${c.hp[0]})` : '—')}];
    function askHilo() {
      const pool = D.sov.filter((c) => c.area >= 1000 && c.hp);
      const m = pick(METRICS); if (!R.cur) R.cur = pick(pool);
      const a = R.cur; let b;
      for (let k = 0; k < 100; k++) { b = pick(pool); const r = m.v(b) / m.v(a); if (b !== a && !R.seen.has(b.i) && (r > 1.08 || r < 0.92)) break; }
      R.seen.add(b.i);
      const higher = m.v(b) > m.v(a), list = [{t: '▲ Higher', up: true}, {t: '▼ Lower', up: false}];
      qEl().innerHTML = `<div class="pl-kind">${esc(m.t)}</div><div class="wb-vs"><div class="wb-card">${nm(a)}<b>${esc(m.s(a))}</b></div><span class="wb-vsx">vs</span><div class="wb-card q">${nm(b)}<b>?</b></div></div>
        <h3 class="pl-ask">${esc(m.q(a, b))}</h3>${opts(list, (o) => `<span>${o.t}</span>`)}<div class="pl-fbx"></div>`;
      wire(list, (i, btns) => {
        const right = list[i].up === higher; mark(btns, [higher ? 0 : 1], i);
        qEl().querySelector('.wb-card.q b').textContent = m.s(b);
        R.cur = b;
        settle({right, pts: right ? 100 : 0, answer: b, guess: a, say: right ? `<b>Right: ${nm(b)} has ${esc(m.s(b))}</b>` : `<b>Not quite: ${nm(b)} has ${esc(m.s(b))}, ${nm(a)} ${esc(m.s(a))}</b>`, nextLabel: right ? 'Next' : 'See your score'});
      });
    }
    /* ----- Line Up ----- */
    const ORDERS = [
      {t: 'most people first', v: (c) => c.pop, s: (c) => fmtPop(c.pop)}, {t: 'biggest first', v: (c) => c.area, s: (c) => fmt(c.area) + ' km²'},
      {t: 'highest peak first', v: (c) => (c.hp ? c.hp[1] : null), s: (c) => (c.hp ? fmt(c.hp[1]) + ' m' : '—')}, {t: 'furthest north first (by capital)', v: (c) => (c.cap ? c.cap[2] : null), s: (c) => (c.cap ? `${c.cap[0]}, ${Math.abs(c.cap[2]).toFixed(1)}°${c.cap[2] >= 0 ? 'N' : 'S'}` : '—')}];
    function askOrder() {
      const m = pick(ORDERS), pool = D.sov.filter((c) => c.area >= 1000 && m.v(c) != null);
      let four; for (let k = 0; k < 200; k++) { four = shuffle(pool).slice(0, 4); const v = four.map(m.v).sort((x, y) => x - y); if (v.every((x, i) => i === 0 || (m === ORDERS[3] ? x - v[i - 1] > 1.5 : x / v[i - 1] > 1.12))) break; }
      const right = four.slice().sort((x, y) => m.v(y) - m.v(x)), picked = [];
      const paint = (shown) => {
        qEl().innerHTML = `<div class="pl-kind">Tap them in order: ${esc(m.t)}</div><h3 class="pl-ask">Line them up</h3>
          <ol class="wb-slots">${[0, 1, 2, 3].map((i) => `<li class="${shown ? (picked[i] === right[i] ? 'ok' : 'bad') : ''}">${picked[i] ? `${nm(picked[i])}${shown ? ` <span class="muted">${esc(m.s(picked[i]))}</span>` : ''}` : '<span class="muted">…</span>'}</li>`).join('')}</ol>
          ${opts(four, (o) => `${flag(o)}<span>${esc(o.cname)}</span>`)}<div class="wb-row"><button type="button" class="btn wb-undo"${picked.length && !shown ? '' : ' disabled'}>Undo</button></div><div class="pl-fbx"></div>`;
        qEl().querySelectorAll('.pl-o').forEach((b, j) => { if (picked.includes(four[j]) || shown) b.disabled = true; b.onclick = () => add(j); });
        qEl().querySelector('.wb-undo').onclick = () => { picked.pop(); paint(); };
      };
      const add = (j) => {
        if (picked.includes(four[j]) || picked.length >= 4) return; picked.push(four[j]);
        if (picked.length < 4) { paint(); return; }
        paint(true);
        const n = picked.filter((c, i) => c === right[i]).length, bad = picked.findIndex((c, i) => c !== right[i]);
        settle({right: n === 4, pts: n * 25, answer: bad >= 0 ? right[bad] : right[0], guess: bad >= 0 ? picked[bad] : null,
          say: n === 4 ? `<b>All four in place · +100</b>` : `<b>${n} of 4 in place · +${n * 25}</b>`,
          note: 'The right order: ' + right.map((c) => `${c.cname} (${m.s(c)})`).join(', ') + '.'});
      };
      R.choose = (i) => { if (i < 4) add(i); };
      paint();
    }
    /* ----- Compass & Ruler ----- */
    function askCompass() {
      const pool = D.sov.filter((c) => c.cap && c.area >= 2000);
      let a, b; for (let k = 0; k < 100; k++) { a = pick(pool); b = pick(pool); if (a !== b && dist(a.cap[1], a.cap[2], b.cap[1], b.cap[2]) >= 800 && !R.seen.has(a.i + b.i)) break; } R.seen.add(a.i + b.i);
      const d = dist(a.cap[1], a.cap[2], b.cap[1], b.cap[2]), o = octant(rhumb(a.cap[1], a.cap[2], b.cap[1], b.cap[2]));
      const round = (x) => (x < 2000 ? Math.round(x / 50) * 50 : Math.round(x / 100) * 100);
      const ds = [round(d)]; for (const f of shuffle([0.5, 0.65, 1.4, 1.75, 2.2])) { const v = round(d * f); if (ds.every((y) => Math.abs(y - v) / v > 0.18) && ds.length < 4) ds.push(v); }
      const dlist = shuffle(ds); let dirPick = null, pts = 0;
      qEl().innerHTML = `<div class="pl-kind">On a flat map · distance as the crow flies</div><h3 class="pl-ask wb-prompt">From ${esc(a.cap[0])} ${flag(a)} to ${esc(b.cap[0])} ${flag(b)}</h3>
        <p class="wb-step">1. Which way is ${esc(b.cap[0])}?</p><div class="wb-rose" role="group" aria-label="Directions">${[7, 0, 1, 6, -1, 2, 5, 4, 3].map((k) => (k < 0 ? '<span class="wb-mid">✦</span>' : `<button type="button" class="wb-dir" data-o="${k}" aria-label="${DIR_WORD[k]}">${DIRS[k]}</button>`)).join('')}</div>
        <p class="wb-step">2. How far?</p><div class="wb-dist"></div><div class="pl-fbx"></div>`;
      qEl().querySelectorAll('.wb-dir').forEach((btn) => {
        btn.onclick = () => {
          if (dirPick != null) return; dirPick = +btn.dataset.o; const off = Math.min((dirPick - o + 8) % 8, (o - dirPick + 8) % 8); pts += off === 0 ? 50 : off === 1 ? 25 : 0;
          qEl().querySelectorAll('.wb-dir').forEach((x) => { x.disabled = true; const k = +x.dataset.o; x.classList.add(k === o ? 'ok' : k === dirPick ? 'bad' : 'dim'); });
          const dEl = qEl().querySelector('.wb-dist'); dEl.innerHTML = opts(dlist, (v) => `<span>${fmt(v)} km</span>`);
          wire(dlist, (i, btns) => {
            const okI = dlist.indexOf(round(d)); mark(btns, [okI], i); if (i === okI) pts += 50;
            const right = pts === 100;
            settle({right, pts, answer: b, guess: a, say: `<b>${right ? 'Spot on' : pts ? 'Close' : 'Not quite'} · +${pts}</b>`,
              note: `${b.cap[0]} is ${fmt(d)} km ${DIR_WORD[o]} of ${a.cap[0]} (on a flat map).`});
          });
        };
      });
      R.choose = null;
    }

    function end() {
      stopAll(); if (dead) return;
      const G = st().games[g.id] = st().games[g.id] || {}, prev = G.best || 0, score = Math.max(0, R.score);
      G.best = Math.max(prev, score); G.played = (G.played || 0) + 1; keep();
      const missed = [...new Set(R.missed)].filter(Boolean);
      host.innerHTML = `<div class="pl pl-end"><div class="pl-endc"><span class="pl-gico" aria-hidden="true">${g.ico}</span><h2>${esc(g.name)}</h2>
        <p class="pl-final"><b>${g.kind === 'dive' ? score * 10 + '</b> m deep' : score + '</b> points'}${score > prev && prev ? ' · <span class="pl-new">new best!</span>' : prev ? ` · best ${g.kind === 'dive' ? prev * 10 + ' m' : prev}` : ''}</p>
        <p class="muted">${g.kind === 'hilo' ? `A streak of ${R.right}` : `${R.right} right · ${missed.length} missed`}</p>
        ${missed.length ? `<div class="pl-k">To look at again</div><div class="pl-chips">${missed.map((c) => (toC(c) ? `<button type="button" class="chip" data-n="${esc(toC(c).n)}">${flag(c)}${esc(c.cname)}</button>` : `<span class="chip">${flag(c)}${esc(c.cname)}</span>`)).join('')}</div>` : ''}
        <div class="pl-acts"><button type="button" class="btn pri pl-again">Play again</button><button type="button" class="btn pl-menu">All games</button></div></div></div>`;
      host.querySelector('.pl-again').onclick = () => play(gid, host, back); host.querySelector('.pl-menu').onclick = back;
      host.querySelectorAll('[data-n]').forEach((b) => { b.onclick = () => A.select(b.dataset.n); });
      host.querySelector('.pl-again').focus({preventScroll: true});
    }
    const onKey = (e) => {
      if (dead || !R || e.metaKey || e.ctrlKey || e.altKey) return;
      const nb = qEl() && qEl().querySelector('.pl-next');
      const inInput = e.target.closest('input, select, textarea') && !e.target.disabled;
      if (e.key === 'Enter' && nb && !inInput) { e.preventDefault(); nb.click(); return; }
      if (inInput) return;
      if (e.key === 'Enter' && R.enter) { e.preventDefault(); R.enter(); return; }
      if (/^[1-6]$/.test(e.key) && R.choose) { e.preventDefault(); R.choose(+e.key - 1); }
      if (g.kind === 'hilo' && (e.key === 'ArrowUp' || e.key === 'ArrowDown') && R.choose) { e.preventDefault(); R.choose(e.key === 'ArrowUp' ? 0 : 1); }
    };
    document.addEventListener('keydown', onKey);
    const ctl = {destroy() { dead = true; stopAll(); document.removeEventListener('keydown', onKey); }};
    if (play.cur && play.cur !== ctl) play.cur.destroy(); play.cur = ctl;
    return ctl;
  }

  /* ---------- drawing ---------- */
  function drawShape(cv, c) {
    const rs = rings(c.i); if (!rs.length) return;
    // keep the main landmass and what lies near it: far-off islands and overseas parts would shrink the outline to a dot
    const area = (r) => { let s = 0; for (let i = 0, j = r.length - 1; i < r.length; j = i++) s += (r[j][0] + r[i][0]) * (r[j][1] - r[i][1]); return Math.abs(s / 2); };
    const span = (r) => { const xs = r.map((p) => p[0]); return Math.max(...xs) - Math.min(...xs); };
    let rr = rs.map((r) => (span(r) > 180 ? r.map(([x, y]) => [x < 0 ? x + 360 : x, y]) : r));
    const big = rr.slice().sort((p, q) => area(q) - area(p))[0], [bx, by] = [big.reduce((s, p) => s + p[0], 0) / big.length, big.reduce((s, p) => s + p[1], 0) / big.length];
    rr = rr.filter((r) => { const [cx, cy] = [r[0][0], r[0][1]]; let dx = Math.abs(cx - bx); if (dx > 180) dx = 360 - dx; return r === big || area(r) > area(big) * 0.05 || (dx < 18 && Math.abs(cy - by) < 14); })
      .map((r) => r.map(([x, y]) => { let dx = x - bx; if (dx > 180) dx -= 360; if (dx < -180) dx += 360; return [bx + dx, y]; }));
    const k = Math.cos(by * Math.PI / 180);
    const pts = rr.flat(), x0 = Math.min(...pts.map((p) => p[0] * k)), x1 = Math.max(...pts.map((p) => p[0] * k)), y0 = Math.min(...pts.map((p) => p[1])), y1 = Math.max(...pts.map((p) => p[1]));
    const W = cv.width, H = cv.height, pad = 18, s = Math.min((W - 2 * pad) / Math.max(x1 - x0, 1e-6), (H - 2 * pad) / Math.max(y1 - y0, 1e-6));
    const ox = (W - (x1 - x0) * s) / 2, oy = (H - (y1 - y0) * s) / 2, ctx = cv.getContext('2d');
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = getComputedStyle(cv).color || '#222'; ctx.beginPath();
    rr.forEach((r) => r.forEach(([x, y], i) => { const px = ox + (x * k - x0) * s, py = oy + (y1 - y) * s; if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py); }));
    ctx.fill('evenodd');
  }
  // the Pin Point map: MapLibre with the dashboard's own satellite tiles and outlines, no names; a flat canvas map without WebGL2
  function makeMap(el, onPick) {
    const tiles = window.SAT_TILES && window.SAT_TILES();
    if (window.maplibregl && tiles && window.TIER && window.TIER.get() !== 'off') {
      try { return glMap(el, onPick, tiles); } catch (e) { /* fall through to the flat map */ }
    }
    return flatMap(el, onPick);
  }
  const outlinesGeoJSON = () => ({type: 'FeatureCollection', features: D.W.c.map((c) => ({type: 'Feature', properties: {}, geometry: {type: 'MultiLineString', coordinates: rings(c.i)}}))});
  const arc = (a, b) => { // the great circle from a to b, as points, for the line between your pin and the answer
    const r = Math.PI / 180, [l1, p1, l2, p2] = [a[0] * r, a[1] * r, b[0] * r, b[1] * r];
    const d = 2 * Math.asin(Math.sqrt(Math.sin((p2 - p1) / 2) ** 2 + Math.cos(p1) * Math.cos(p2) * Math.sin((l2 - l1) / 2) ** 2)); if (d < 1e-6) return [a, b];
    const out = []; for (let i = 0; i <= 64; i++) { const f = i / 64, A1 = Math.sin((1 - f) * d) / Math.sin(d), B1 = Math.sin(f * d) / Math.sin(d);
      const x = A1 * Math.cos(p1) * Math.cos(l1) + B1 * Math.cos(p2) * Math.cos(l2), y = A1 * Math.cos(p1) * Math.sin(l1) + B1 * Math.cos(p2) * Math.sin(l2), z = A1 * Math.sin(p1) + B1 * Math.sin(p2);
      out.push([Math.atan2(y, x) / r, Math.atan2(z, Math.sqrt(x * x + y * y)) / r]); }
    for (let i = 1; i < out.length; i++) { while (out[i][0] - out[i - 1][0] > 180) out[i][0] -= 360; while (out[i][0] - out[i - 1][0] < -180) out[i][0] += 360; }
    return out;
  };
  function glMap(el, onPick, tiles) {
    const ml = window.maplibregl;
    const map = new ml.Map({container: el, attributionControl: {compact: true}, dragRotate: false, pitchWithRotate: false, renderWorldCopies: false, center: [10, 20], zoom: 1.1, maxZoom: 7,
      style: {version: 8, projection: {type: 'globe'}, sources: {sat: {type: 'raster', tiles: [tiles.url], tileSize: 256, maxzoom: tiles.maxzoom, attribution: tiles.attribution},
        lines: {type: 'geojson', data: outlinesGeoJSON()}, guess: {type: 'geojson', data: {type: 'FeatureCollection', features: []}}},
      layers: [{id: 'bg', type: 'background', paint: {'background-color': '#0c2036'}}, {id: 'sat', type: 'raster', source: 'sat'},
        {id: 'lines', type: 'line', source: 'lines', paint: {'line-color': 'rgba(255,255,255,.5)', 'line-width': 0.7}},
        {id: 'arc', type: 'line', source: 'guess', paint: {'line-color': '#ffd166', 'line-width': 2.5, 'line-dasharray': [2, 1.5]}}]}});
    map.addControl(new ml.NavigationControl({showCompass: false}), 'top-right');
    let mine = null, truth = null;
    const dot = (cls) => Object.assign(document.createElement('div'), {className: 'wb-pin ' + cls});
    map.on('click', (e) => onPick([e.lngLat.lng, e.lngLat.lat]));
    return {
      pin(ll) { if (!mine) mine = new ml.Marker({element: dot('me'), anchor: 'bottom'}).setLngLat(ll).addTo(map); else mine.setLngLat(ll); },
      reveal(p, t) {
        truth = new ml.Marker({element: dot('it'), anchor: 'bottom'}).setLngLat(t).addTo(map);
        const line = arc(p, t); const src = map.getSource('guess'); if (src) src.setData({type: 'Feature', properties: {}, geometry: {type: 'LineString', coordinates: line}});
        const xs = line.map((q) => q[0]), ys = line.map((q) => q[1]);
        map.fitBounds([[Math.min(...xs), Math.min(...ys)], [Math.max(...xs), Math.max(...ys)]], {padding: 60, maxZoom: 5, duration: matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 900});
      },
      destroy() { try { map.remove(); } catch (e) { /* already gone */ } }};
  }
  function flatMap(el, onPick) { // equirectangular, drawn from our outlines
    const cv = document.createElement('canvas'); cv.className = 'wb-flat'; el.appendChild(cv); el.classList.add('flat');
    let me = null, line = null;
    const size = () => { const w = el.clientWidth || 600; cv.width = w * (window.devicePixelRatio || 1); cv.height = w / 2 * (window.devicePixelRatio || 1); cv.style.height = w / 2 + 'px'; draw(); };
    const P = (x, y) => [(x + 180) / 360 * cv.width, (90 - y) / 180 * cv.height];
    function draw() {
      const ctx = cv.getContext('2d'); ctx.fillStyle = '#163a5c'; ctx.fillRect(0, 0, cv.width, cv.height); ctx.fillStyle = '#5d7d4b'; ctx.strokeStyle = 'rgba(255,255,255,.45)'; ctx.lineWidth = 0.6;
      D.W.c.forEach((c) => rings(c.i).forEach((r) => { ctx.beginPath(); r.forEach(([x, y], i) => { const [px, py] = P(x, y); if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py); }); ctx.fill(); ctx.stroke(); }));
      if (line) { ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 2.5; ctx.setLineDash([6, 4]); ctx.beginPath(); line.forEach(([x, y], i) => { const [px, py] = P(((x + 540) % 360) - 180, y); if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py); }); ctx.stroke(); ctx.setLineDash([]); }
      const pinAt = (ll, col) => { const [px, py] = P(ll[0], ll[1]); ctx.fillStyle = col; ctx.beginPath(); ctx.arc(px, py, 6 * (window.devicePixelRatio || 1), 0, 7); ctx.fill(); };
      if (me) pinAt(me, '#e0533d'); if (line) pinAt(line[line.length - 1], '#1f8a4c');
    }
    cv.addEventListener('click', (e) => { const b = cv.getBoundingClientRect(); onPick([(e.clientX - b.left) / b.width * 360 - 180, 90 - (e.clientY - b.top) / b.height * 180]); });
    const ro = new ResizeObserver(size); ro.observe(el);
    return {flat: true, pin(ll) { me = ll; draw(); }, reveal(p, t) { line = arc(p, t); draw(); }, destroy() { ro.disconnect(); cv.remove(); }};
  }

  window.BRAIN = {GAMES, play(id, host, back) { K = window.PLAY_KIT; A = window.APP; return play(id, host, back); }, _test: {prep: () => needFacts().then(prep), families: () => families(), dailyPrompts, key}};
})();
