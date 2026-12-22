/* Geodd: the Key Card: the open country's clues, Plonk It photos, routes and biomes, and the press-and-hold photo preview
   used on every screen. Uses app.js. */
'use strict';
/* ---------- KEY CARD ---------- */
// Key Card dropdowns (the language list and Visible text clues): one open at a time, floating over what is below.
// When a list reaches past the end of the card, the card grows to fit it (up to the height of the map, then it scrolls).
function ddClose(except) { document.querySelectorAll('#card details.dd[open]').forEach((d) => { if (d !== except) d.open = false; }); }
function ddFit(kb) {
  if (!kb) return; kb.style.paddingBottom = '';
  const d = kb.querySelector('details.dd[open]'), p = d && d.querySelector('.dd-p'); if (!p) return;
  let end = 0; [...kb.children].forEach((x) => { end = Math.max(end, x.getBoundingClientRect().bottom); });
  const over = p.getBoundingClientRect().bottom + 10 - end;
  if (over > 0) kb.style.paddingBottom = (10 + over) + 'px';
}
document.addEventListener('pointerdown', (e) => { if (!e.target.closest('#card details.dd')) ddClose(); });
// the Language tile's dropdown: picking a language lights up the states and regions where it is spoken
let LANG_SEL = {n: null, i: 0};
function langHighlight(c, L) {
  const toks = L && L[2] ? L[2].split(' ') : [];
  if (!toks.length) { if (S.hp && S.hp.lang) { S.hp = null; refresh(); } if (VIEW && VIEW.fitCountry) VIEW.fitCountry(c.n); return; } // spoken nationwide: back to the whole country
  const apply = () => {
    const RG = window.REGIONS; if (!RG || !window.TOWNS) return false;
    if (S.sel !== c.n) return true; // the card moved on while the map files loaded
    const ids = []; toks.forEach((t) => RG.forEach((r, i) => { if ((t.includes('-') ? r.i === t : r.n === t && r.c === c.code) && !ids.includes(i)) ids.push(i); }));
    S.hp = ids.length ? {regions: ids, towns: [], lang: c.n} : null; refresh();
    if (S.hp && VIEW && VIEW.focusOn) VIEW.focusOn([], S.hp); // zoom to where it is spoken
    return true;
  };
  if (!apply()) { loadPlaces(); let n = 0; const iv = setInterval(() => { if (apply() || ++n > 60) clearInterval(iv); }, 250); }
}
let TIPS = [], lastPT = 'mouse';
function twinsOf(c) { return TW.filter((t) => t.a === c || t.b === c).map((t) => ({o: t.a === c ? t.b : t.a, k: t.k, t: t.t})); }

/* ---------- route numbering (Key Card "Routes" tab, Europe first) ---------- */
// Draws one country's route schematic from window.ROUTES data (shared by app.js and the preview script).
const ROUTE_COL = {rad: '#D85A30', rad2: '#1D9E75', odd: '#534AB7', even: '#D85A30', oth: '#8f8d84'};
function routeSvg(R, ink) {
  const e = (t) => String(t).replace(/[&<>"]/g, (c) => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
  const k = ink || {land: 'var(--surface-3)', edge: 'var(--line-2)', text: 'var(--text)', halo: 'var(--surface)', muted: 'var(--muted)'};
  const [W, H] = R.v;
  let s = `<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" role="img">`;
  s += `<path d="${R.o}" fill="${k.land}" stroke="${k.edge}" stroke-width="0.8" stroke-linejoin="round"/>`;
  for (const [d, x, y] of R.z) s += `<circle cx="${x}" cy="${y}" r="7.5" fill="none" stroke="${k.muted}" stroke-width="0.9" stroke-dasharray="2 2"/><text x="${x}" y="${y + 3.4}" text-anchor="middle" font-size="10" font-weight="600" fill="${k.muted}">${e(d)}</text>`;
  const order = ['oth', 'rad2', 'even', 'odd', 'rad'];
  for (const g of order) for (const [, grp, p] of R.r) if (grp === g) s += `<polyline points="${p}" fill="none" stroke="${ROUTE_COL[grp]}" stroke-width="${grp === 'oth' ? 1.7 : 2.2}" stroke-linecap="round" stroke-linejoin="round"/>`;
  for (const [n, x, y, tx, ty, a] of R.h) s += `<circle cx="${x}" cy="${y}" r="3.3" fill="${k.text}"/><text x="${tx}" y="${ty}" text-anchor="${a}" font-size="10.5" font-weight="600" fill="${k.text}" stroke="${k.halo}" stroke-width="3" paint-order="stroke" stroke-linejoin="round">${e(n)}</text>`;
  for (const [lab, grp, x, y, w] of R.l) s += `<rect x="${(x - w / 2).toFixed(1)}" y="${(y - 6.5).toFixed(1)}" width="${w}" height="13" rx="3" fill="${ROUTE_COL[grp]}"/><text x="${x}" y="${(y + 3.4).toFixed(1)}" text-anchor="middle" font-size="9.5" font-weight="700" fill="#fff">${e(lab)}</text>`;
  return s + '</svg>';
}
let CARD_TAB = 'clues'; // remembered while browsing countries
/* ---------- PLONK IT PHOTOS in the Key Card (14 Dec): the country's Plonk It guide, one sub-tab per clue ----------
   shared/data/plonkit/<CODE>.js (scripts/refs/build_plonkit.py) loads when the card opens. The photos are shown from plonkit.net,
   never copied (CC BY-NC-SA 4.0, credited under the photos): 450 px wide in the grid, 600 px in the tooltip beside the card.
   They replace every drawing in the card (15 Dec: the plate drawing too); a country without a guide gets the sheet's words for
   each clue instead, and the visible-text list. Houses are left out. With a state picked on the map, the tips that name another state of the
   country are hidden and those that name the picked one come first (pkStates): what is left is that state's and the whole country's. */
const PK_CATS = [['key', 'Key tips'], ['plate', 'Plates'], ['bollard', 'Bollards'], ['pole', 'Poles'], ['road', 'Road lines'], ['sign', 'Signs'], ['rail', 'Guardrails'],
  ['lang', 'Language'], ['car', 'Car & camera'], ['land', 'Landscape'], ['region', 'Regional'], ['other', 'More']];
const PK_DESC = {key: 'The tips Plonk It marks as the quickest ways to recognise the country.', plate: 'Licence plates: colours, shapes, formats and any text on them.', bollard: 'Road-side bollards: their shape, colour and reflectors.', pole: 'Utility poles: materials, shapes and how the wires are carried.', road: 'Road markings: line colours, dashes and edge lines.', sign: 'Road signs: shapes, colours, fonts and symbols.', rail: 'Guardrails: their shape, material and posts.', lang: 'Language, scripts and words you can read on signs.', car: 'The car and camera: what the vehicle and the Street View camera look like here.', land: 'Landscape: terrain, vegetation, soil and architecture.', region: 'Clues that tell one region or state of the country from another.', other: 'More clues that do not fit the other groups.'};
const PK_IMG = (path, w) => `https://www.plonkit.net/images/resize/${w}/80/${path.split('/').map(encodeURIComponent).join('/')}`;
const PK_V = '2026-12-12a'; // version stamp of shared/data/plonkit/<CODE>.js
let PK_CAT = 'key'; // the sub-tab picked last, kept while browsing countries when the next one has it too
function pkLoad(code, done) {
  const ix = (window.PLONKIT_INDEX || {})[code];
  if (!ix) { done(null); return; }
  if (window.PLONKIT && window.PLONKIT[code]) { done(window.PLONKIT[code]); return; }
  const el = document.createElement('script'); el.src = `shared/data/plonkit/${code}.js?v=${PK_V}`;
  el.onload = () => { el.remove(); done((window.PLONKIT || {})[code] || null); };
  el.onerror = () => { el.remove(); done(null); };
  document.head.appendChild(el);
}
/* ---------- PHOTO SPEED-UPS (15 Dec): the photos a Key Card opens on are fetched before it opens ----------
   Plonk It's photos (about 10 KB of WebP at 450 px) come from Cloudflare with a one-year cache header, so a photo asked for early
   is shown from the browser's own cache when the card opens. Nothing is stored by us: they are plain <img> requests (CSP img-src).
   - pkHover: a pointer resting 250 ms on a country (map, canvas globe, a one-country search suggestion or result flag);
   - pkIdleWarm: Wi-Fi or a wired line (or a desktop where the browser does not say), browser idle: the Top 50 countries' first
     photos (up to 6 each; about 60 photos, under 1 MB, in Dec 2026), at most once every 3 days (localStorage geo.pkwarm.v1 = time of the last full run).
   Neither runs with Save-Data or on 2g/3g; the open card itself always loads its first two rows at high priority (pkPane). */
const PK_FIRST = 6; // the photos the card shows first: two rows of three
const PK_ASKED = new Set(); // photo URLs already asked for in this page
const pkSlow = () => { const cn = navigator.connection; return !!cn && (cn.saveData || /(^|-)2g$|^3g$/.test(cn.effectiveType || '')); };
function pkOpenRows(P) { // the tips the card opens on: the sub-tab picked last if the guide has it, else the first (as pkPane, before any state filter)
  const by = {}; P.tips.forEach((r) => { if (r[1] === 'house') return; (by[r[1]] = by[r[1]] || []).push(r); if (r[5]) (by.key = by.key || []).push(r); });
  const k = by[PK_CAT] ? PK_CAT : (PK_CATS.find(([x]) => by[x]) || [])[0];
  return k ? by[k].slice(0, PK_FIRST) : [];
}
function pkWarm(code, done) { // the country's guide file, then its first photos; done() once they have all answered
  pkLoad(code, (P) => {
    const urls = P ? pkOpenRows(P).map((r) => PK_IMG(r[2].split('|')[0], 450)).filter((u) => !PK_ASKED.has(u)) : [];
    let left = urls.length; if (!left) { if (done) done(); return; }
    const end = () => { if (--left === 0 && done) done(); };
    urls.forEach((u) => { PK_ASKED.add(u); const im = new Image(); im.decoding = 'async'; im.onload = end; im.onerror = end; im.src = u; });
  });
}
let pkHovT = 0, pkHovC = null;
function pkHover(name) {
  const c = name ? BY.get(name) : null, code = c ? c.code : null;
  if (code === pkHovC) return; pkHovC = code; clearTimeout(pkHovT);
  if (!code || pkSlow() || !(window.PLONKIT_INDEX || {})[code]) return;
  pkHovT = setTimeout(() => pkWarm(code), 250);
}
function pkIdleWarm() {
  const KEY = 'geo.pkwarm.v1', cn = navigator.connection;
  try { if (Date.now() - (+localStorage.getItem(KEY) || 0) < 3 * 864e5) return; } catch (e) { return; }
  const line = () => !pkSlow() && (cn && cn.type ? /^(wifi|ethernet)$/.test(cn.type) : window.matchMedia('(pointer: fine)').matches && !(navigator.deviceMemory < 4));
  if (!line()) return;
  const todo = C.filter((c) => isTop50(c) && (window.PLONKIT_INDEX || {})[c.code]).map((c) => c.code);
  const idle = window.requestIdleCallback || ((f) => setTimeout(f, 50));
  const next = () => {
    if (!line()) return; // the connection changed: stop, and try again on a later visit
    if (document.hidden) { document.addEventListener('visibilitychange', next, {once: true}); return; }
    const code = todo.shift();
    if (!code) { try { localStorage.setItem(KEY, String(Date.now())); } catch (e) { /* private mode */ } return; }
    pkWarm(code, () => setTimeout(() => idle(next, {timeout: 2000}), 300)); // one country at a time, a short pause between
  };
  setTimeout(() => idle(next, {timeout: 4000}), 8000); // after the globe and its first tiles
}
function pkSummary(c, cat) { // our own one-line text for the clue, where the sheet has one
  const T = {plate: c.plate, pole: strip(c, c.pot || c.pos), bollard: strip(c, c.bot || c.bos), road: [strip(c, c.ros), roadDesc(c)].filter(Boolean).join(' '),
    lang: [c.lang, strip(c, c.note)].filter(Boolean).join(': '), car: D.cam[c.n] || ''}[cat];
  const t = String(T || '').trim(); return t ? t.charAt(0).toUpperCase() + t.slice(1) : '';
}
const PK_STOP = new Set(['north', 'south', 'east', 'west', 'central', 'centre', 'center', 'northern', 'southern', 'eastern', 'western', 'capital', 'coast', 'island', 'islands', 'mainland']);
const PK_RX = new Map(); // country code -> {rx, ids: name -> [region ids]}: the names of its states, as written in English or Latin script
function pkStates(c) {
  if (PK_RX.has(c.code)) return PK_RX.get(c.code);
  const R = window.REGIONS; if (!R) return null;
  const ids = new Map(), add = (nm, i) => { nm = nm.trim(); if (nm.length < 4 || PK_STOP.has(nm.toLowerCase()) || nm === c.short || nm === c.n) return; if (!ids.has(nm)) ids.set(nm, []); if (!ids.get(nm).includes(i)) ids.get(nm).push(i); };
  R.forEach((r, i) => {
    if (!(r.c === c.code || (r.c === 'GB' && c.code === 'UK'))) return;
    add(r.n.replace(/ \(.*\)$/, ''), i); if (r.e) add(r.e, i);
    (r.a || '').split('|').forEach((a) => { if (/^[A-Za-z\u00C0-\u024F' .-]+$/.test(a)) add(a, i); });
  });
  const names = [...ids.keys()].sort((a, b) => b.length - a.length).map((n) => n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  const v = names.length ? {rx: new RegExp(`(?<![\\p{L}\\p{N}])(${names.join('|')})(?![\\p{L}\\p{N}])`, 'gu'), ids} : null;
  PK_RX.set(c.code, v); return v;
}
function pkPick(c) { // the state picked on the map, when it is one of this country's: its id and name
  const R = window.REGIONS, hp = S.hp;
  if (!R || !hp || hp.lang || hp.regions.length !== 1 || hp.towns.length) return null;
  const r = R[hp.regions[0]]; if (!r || !(r.c === c.code || (r.c === 'GB' && c.code === 'UK'))) return null;
  return {id: hp.regions[0], n: r.n.replace(/ \(.*\)$/, '')};
}
function pkPane(c, P, ti, tp) { // the sub-tabs (with photo counts), our one-line summary, then the open clue's photos
  const st = pkPick(c), M = st && pkStates(c);
  const where = (r) => { if (!M) return 0; const hit = new Set(); for (const m of (r[3] + ' ' + (r[4] || '')).matchAll(M.rx)) (M.ids.get(m[1]) || []).forEach((i) => hit.add(i)); return !hit.size ? 0 : hit.has(st.id) ? 2 : -1; }; // 2 names the state, 0 none, -1 others only
  const by = {}, here = new Set();
  P.tips.forEach((r) => { if (r[1] === 'house') return; const w = where(r); if (w < 0) return; if (w === 2) here.add(r); (by[r[1]] = by[r[1]] || []).push(r); if (r[5]) (by.key = by.key || []).push(r); });
  if (here.size) Object.values(by).forEach((a) => a.sort((x, y) => here.has(y) - here.has(x))); // the picked state's own tips first
  const cats = PK_CATS.filter(([k]) => by[k]);
  const strip = st ? `<div class="pk-st" role="status"><span aria-hidden="true">📍</span><span><b>${esc(st.n)}</b><span class="pk-stl"> · ${here.size ? `${here.size} tip${here.size === 1 ? '' : 's'} for this state first, then` : 'tips for'} the whole of ${esc(c.short)}; other states' tips hidden</span><span class="pk-sts"> · ${here.size ? 'its tips first' : 'and all of ' + esc(c.short)}</span></span><button type="button" class="pk-all" data-pkall="1" aria-label="Show all of ${esc(c.short)}"><span class="pk-stl">Show all of </span><span class="pk-sts">All of </span>${esc(c.short)}</button></div>` : ''; // the short wording (.pk-sts) on phones
  if (!cats.length) return strip;
  const cur = by[PK_CAT] ? PK_CAT : cats[0][0], rows = by[cur], label = (cats.find((x) => x[0] === cur) || [, ''])[1];
  const tabs = cats.map(([k, l]) => `<button type="button" class="pk-c" role="tab" id="pkt-${k}" aria-selected="${k === cur}" aria-controls="pkp" data-pkc="${k}" data-ti="${ti(tp(l + ' · ' + by[k].length + ' photo' + (by[k].length === 1 ? '' : 's'), PK_DESC[k] || ''))}">${esc(l)}<span class="pk-n">${by[k].length}</span></button>`).join('');
  const first = (t) => { const s = t.split('\n')[0]; return s.length > 70 ? s.slice(0, 69).replace(/[\s,;:.]+\S*$/, '') + '…' : s; };
  const url = (r) => `https://www.plonkit.net/${encodeURIComponent(P.slug)}#${encodeURIComponent(r[0])}`;
  const tipHtml = (r, i) => {
    const imgs = r[2].split('|'), paras = r[3].split('\n').filter(Boolean).map((x) => `<div class="tp">${esc(x)}</div>`).join('');
    return `<div class="tph"><img src="${esc(PK_IMG(imgs[0], 600))}" alt=""></div><div class="tt">${esc(r[4] || label)} · ${i + 1} of ${rows.length}</div>${paras}${imgs.length > 1 ? `<div class="tp tmore">+${imgs.length - 1} more photo${imgs.length > 2 ? 's' : ''} on Plonk It</div>` : ''}<div class="tcr">Photo and text: Plonk It contributors · CC BY-NC-SA 4.0 · click to open on Plonk It</div>`;
  };
  const grid = rows.map((r, i) => `<a class="pk-ph${here.has(r) ? ' here' : ''}" ${photoLink(url(r))} data-tside="1" data-ti="${ti(tipHtml(r, i))}" aria-label="${esc(first(r[3]))} (Plonk It, opens in a new tab)"><span class="pk-im"><img src="${esc(PK_IMG(r[2].split('|')[0], 450))}" alt=""${i < PK_FIRST ? ' fetchpriority="high"' : ' loading="lazy"'} decoding="async"></span><span class="pk-cap">${here.has(r) ? `<i class="pk-in">${esc(st.n)}</i>` : ''}${esc(first(r[3]))}</span></a>`).join('');
  const s = cur === 'key' ? '' : pkSummary(c, cur);
  return `${strip}<div class="pk-cs" role="tablist" aria-label="Clues with Plonk It photos">${tabs}</div>
    <div class="pk-col" id="pkp" role="tabpanel" aria-labelledby="pkt-${cur}"><div class="pk-hd"><b>${esc(label)}</b><span>${rows.length} photo${rows.length === 1 ? '' : 's'}</span><a href="${esc(url(rows[0]))}" target="_blank" rel="noopener noreferrer">On Plonk It ↗</a></div>
    ${s ? `<p class="pk-sum">${esc(s)}</p>` : ''}<div class="pk-g" tabindex="-1">${grid}</div></div>`;
}
let PK_DRAWN = null; // {c, st, redraw}: the photos on show, and the state they were narrowed to
function syncPkToPick() { // refresh(): a state picked or cleared on the map narrows or widens the photos at once
  if (!PK_DRAWN || PK_DRAWN.c !== S.sel) return; const c = BY.get(S.sel); if (!c) return;
  const st = pkPick(c); if ((st ? st.id : null) !== PK_DRAWN.st) PK_DRAWN.redraw();
}
function clearPickedState() { if (searchClear) searchClear(); S.hp = null; S.hl = null; refresh(); } // back to the whole country
function wirePk(el, c, ti, tp, have) { // a sub-tab redraws only the photo pane; the country's file is fetched if it is not loaded yet
  const box = el.querySelector('#kc-pk'); if (!box) return;
  const foot = () => { const f = box.querySelector('.pk-cr'); return f ? f.outerHTML : ''; };
  const draw = (P) => { const f = foot(); box.innerHTML = pkPane(c, P, ti, tp) + f; wire(P); };
  const wire = (P) => {
    const st = pkPick(c); PK_DRAWN = {c: c.n, st: st ? st.id : null, redraw: () => { if (el.contains(box)) { hideTip(); draw(P); } }};
    const all = box.querySelector('[data-pkall]'); if (all) all.onclick = () => { hideTip(); clearPickedState(); };
    const cs = [...box.querySelectorAll('.pk-c')];
    cs.forEach((b, i) => {
      b.tabIndex = b.getAttribute('aria-selected') === 'true' ? 0 : -1;
      b.onclick = () => { hideTip(); const x = box.querySelector('.pk-cs').scrollLeft; PK_CAT = b.dataset.pkc; draw(P); const row = box.querySelector('.pk-cs'); if (row) row.scrollLeft = x; const nb = box.querySelector(`.pk-c[data-pkc="${PK_CAT}"]`); if (nb) { nb.focus({preventScroll: true}); nb.scrollIntoView({block: 'nearest', inline: 'nearest'}); } };
      b.onkeydown = (ev) => { const nx = ev.key === 'ArrowRight', pv = ev.key === 'ArrowLeft'; if (nx || pv) { ev.preventDefault(); cs[(i + (nx ? 1 : cs.length - 1)) % cs.length].click(); } };
    });
  };
  if (have) { wire(have); return; }
  if (!box.querySelector('.pk-load')) return;
  pkLoad(c.code, (P) => {
    if (S.sel !== c.n || !el.contains(box)) return; // another country was opened meanwhile
    if (!P) { box.querySelector('.pk-load').textContent = 'Could not load the Plonk It photos (offline?).'; return; }
    if (pkPick(c) && !pkStates(c)) { loadRegionNames().then(() => { if (S.sel === c.n && el.contains(box)) draw(P); }); return; }
    draw(P);
  });
}
/* the Key Card's Compare tab (15 Dec, in place of the header button): the country's look-alikes, each opening the side-by-side
   comparison, and any other country from a list */
function cmpPane(c) {
  const tw = twinsOf(c);
  const pairs = tw.length ? `<div class="cx-k">Its look-alikes</div><div class="cx-l">${tw.map((x) => `<button type="button" class="cx-p" data-cmpw="${esc(x.o.n)}"><span class="fl">${x.o.flag}</span><span class="cx-n"><b>${esc(x.o.short)}</b></span><span class="cx-go" aria-hidden="true">⇄</span></button>`).join('')}</div>` : '';
  const groups = Object.keys(REGIONS).concat('Other').map((r) => { const cs = C.filter((o) => o !== c && regionOf(o) === r); return cs.length ? `<optgroup label="${esc(r)}">${cs.map((o) => `<option value="${esc(o.n)}">${esc(o.short)}</option>`).join('')}</optgroup>` : ''; }).join('');
  return `${pairs}<div class="cx-k">Or any other country</div><div class="cx-pick"><select id="kc-cmpsel" aria-label="Country to compare ${esc(c.short)} with"><option value="">Choose a country…</option>${groups}</select><button type="button" class="btn" id="kc-cmpgo" disabled>Compare</button></div>
    <p class="cx-h">Side by side, the rows where the two differ are marked. Tip: Shift-click a country on the map to compare it with this one.</p>`;
}
function routePane(c) {
  const R = (window.ROUTES || {})[c.code];
  const e = esc;
  const eroad = 'Across Europe, green E-road signs follow one grid: even numbers run east-west, odd numbers north-south.';
  if (!window.ROUTES) return `<div class="rt-k">Route numbers</div><p class="rt-s">Loading…</p>`; // routes.js arrives just after the first picture
  if (!R) return `<div class="rt-k">Route numbers</div><p class="rt-s">Route numbering for ${e(c.short)} is not drawn yet.</p>`;
  const note = R.n == null ? eroad : R.n; // Europe: E-road grid; elsewhere the entry's own footnote ('' = none)
  if (R.t) return `<div class="rt-k">Route numbers</div><p class="rt-s">${e(R.t)}</p>${note ? `<p class="rt-n">${e(note)}</p>` : ''}`;
  const lg = R.g.map(([g, t]) => `<div><span class="rt-sw${g === 'zone' ? ' zone' : ''}"${g === 'zone' ? '' : ` style="background:${ROUTE_COL[g]}"`}></span>${e(t)}</div>`).join('');
  const radial = R.g.some(([g]) => g === 'rad' || g === 'rad2');
  const hubs = R.h.length ? `<div><span class="rt-sw hub"></span>${e(R.h.map((h) => h[0]).join(' and '))}: ${radial ? 'where the numbering starts' : 'capital, for orientation'}</div>` : '';
  return `<div class="rt-k">How routes are numbered</div><div class="rt-map" aria-label="Schematic map of the main numbered routes in ${e(c.short)}">${routeSvg(R)}</div>
    <div class="rt-lg">${lg}${hubs}</div><p class="rt-s">${e(R.s)}</p>
    <p class="rt-n">Simplified: main routes only, drawn as straight lines through the real towns they pass.${note ? ' ' + e(note) : ''}</p>`;
}

/* ---------- biomes (Phase 3): each country's and region's top three biomes by share of its area, from shared/data/biome_shares.js
   (RESOLVE Ecoregions 2017, CC BY 4.0; scripts/landscape/build_biomes.py, 14 KB gzipped). Loaded with the first Key Card or comparison,
   or with the map's Biomes layer; region rows are keyed by ISO 3166-2 code ("code|name" where regions share a code) ---------- */
const BIO = (() => {
  let p = null;
  const ready = () => !!(window.BIOME_SHARES && window.BIOME_INFO);
  const load = () => p || (p = ready() ? Promise.resolve() : new Promise((ok) => { const el = document.createElement('script'); el.src = 'shared/data/biome_shares.js?v=2026-12-13a'; el.onload = ok; el.onerror = ok; document.head.appendChild(el); }));
  const hex = (c) => (/^#[0-9a-f]{6}$/i.test(c || '') ? c : '#cccccc');
  const parse = (s) => (s || '').split(',').filter(Boolean).map((x) => { const [b, v] = x.split(':'), I = window.BIOME_INFO[b] || ['?', '']; return {b: +b, p: +v, n: I[0], col: hex(I[1])}; });
  const country = (code) => (ready() ? parse(window.BIOME_SHARES.c[code]) : null);
  const region = (R) => (ready() && R ? parse(window.BIOME_SHARES.r[R.i + '|' + R.n] || window.BIOME_SHARES.r[R.i]) : null);
  const words = (L) => L.map((x) => `${x.n} ${x.p}%`).join(', ');
  // a stacked bar and the names: the Key Card line and the Compare row
  const html = (L) => (L && L.length ? `<span class="bio-bar" aria-hidden="true">${L.map((x) => `<i style="width:${x.p}%;background:${x.col}"></i>`).join('')}</span><span class="bio-t">${L.map((x) => `<span><i style="background:${x.col}"></i>${esc(x.n)} <b>${x.p}%</b></span>`).join('')}</span>` : '');
  const tip = (R) => { const L = region(R); return L && L.length ? `<div class="tp bio-tp">${L.slice(0, 2).map((x) => `<i style="background:${x.col}"></i>${esc(x.n)} ${x.p}%`).join(' · ')}</div>` : ''; };
  return {load, ready, country, region, words, html, tip};
})();
window.BIO = BIO;

function renderCard() {
  const el = $('#card'), c = S.sel ? BY.get(S.sel) : null;
  el.classList.toggle('open', !!c); el.inert = !c; el.setAttribute('aria-hidden', String(!c));
  $('#stage').classList.toggle('shrink', !!c && S.view !== 'globe');
  if (S.hp && S.hp.lang && (!c || S.hp.lang !== c.n)) S.hp = null; // a language's regions belong to its own country
  syncImmersive();
  if (!c) { LANG_APPLY = null; hideTip(); return; } // keep the content so it can slide out
  TIPS = [];
  const ti = (html) => { TIPS.push(html); return TIPS.length - 1; };
  const tp = (title, body, art) => `<div class="tt">${esc(title)}</div>${art ? `<div class="big">${art}</div>` : ''}${body ? `<div class="tp">${esc(body)}</div>` : ''}`;
  const cat = (id) => catOf(LBY[id], c);
  const sc = cat('script');

  const cam = D.cam[c.n];
  const camLab = !cam ? '' : /^sky/i.test(cam) ? 'Sky rift' : /^low/i.test(cam) ? 'Low camera' : (cam.match(/^([^:]{3,20}):/) || [, 'Camera quirk'])[1]; // label = text before the colon (Google car, Follow car, No car, Coverage)
  const camChip = cam ? `<span class="chip" tabindex="0" data-ti="${ti(tp(camLab, cam.replace(/^[^:]+:\s*/, '')))}">${camLab === 'Sky rift' ? 'Sky rift glitch' : esc(camLab)}</span>` : '';
  const dl = c.side === 'L' ? 'Drives on the left' : 'Drives on the right';
  const K = CLUES.forCountry(c.code); // its letters go in the Language tooltip
  // Language: "Welcome to <country>" in each official language; the letters to look for live in its tooltip
  const WL = (window.WELCOME || {})[c.n] || [];
  if (LANG_SEL.n !== c.n) LANG_SEL = {n: c.n, i: 0};
  const L0 = WL[LANG_SEL.i] || WL[0];
  const letTip = K.letters.length ? `<div class="tlet"><div class="tlet-k">Letters to look for</div><div class="tlet-l">${K.letters.map((ch) => { const cs = CLUES.CH.get(ch) || []; return `<span class="${cs.length <= 3 ? 'gv' : ''}">${esc(ch)}</span>`; }).join('')}</div>${K.letters.some((ch) => (CLUES.CH.get(ch) || []).length <= 3) ? '<div class="tlet-n">Bold: a giveaway, only used here or in two or three countries.</div>' : ''}</div>` : '';
  const RO = window.WELCOME_ROMAN || {};
  const langTipFor = (L) => `${tp(`${c.lang} · ${sc.label}`, strip(c, c.note) || 'Look for these letters and words on signs.')}${L ? `<div class="tlw" dir="auto">${esc(L[1])}</div>` : ''}${L && RO[L[1]] ? `<div class="tp"><b>Say it:</b> <i>${esc(RO[L[1]])}</i> (${esc(L[0])})</div>` : ''}${c.script ? `<div class="tp"><b>On signs:</b> ${esc(c.script)}</div>` : ''}${letTip}`;
  const LT = ti(langTipFor(L0));
  const chev = '<svg class="rv" viewBox="0 0 12 12" aria-hidden="true"><path d="M3 4.5 6 7.5 9 4.5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  // each language: the welcome line and how to say it | the language and where it is spoken (two lines, split by a rule)
  const lgOpt = (L, i) => { const area = L[3] || (L[2] ? '' : 'Nationwide'); return `<button type="button" class="lg-o" role="option" data-lgi="${i}" aria-selected="${L === L0}" title="${esc(L[0] + (area ? ' · ' + area : ''))}"><span class="lg-l"><b dir="auto">${esc(L[1])}</b>${RO[L[1]] ? `<em>${esc(RO[L[1]])}</em>` : ''}</span><span class="lg-r"><span class="lg-ln">${esc(L[0])}</span>${area ? `<span class="lg-a">${esc(area)}</span>` : ''}</span></button>`; };
  // the language sits in the header beside the calling code (14 Dec): a pill, or a dropdown when there are several; the welcome line,
  // how to say it and the letters to look for are in its tooltip
  const lang = !c.lang ? '' : WL.length > 1 ? `<details class="dd lg kc-lg"><summary class="lg-b pill" data-ti="${LT}" aria-label="Language: ${esc(L0[0])}. ${WL.length} languages, pick one to light up where it is spoken"><span class="lg-n">${esc(L0[0])}</span><span class="lg-c">${WL.length}</span>${chev}</summary><div class="dd-p lg-p" role="listbox" aria-label="Languages of ${esc(c.short)}">${WL.map(lgOpt).join('')}</div></details>`
    : `<span class="pill kc-lgp" tabindex="0" data-ti="${LT}"><span class="lg-n">${esc(L0 ? L0[0] : c.lang)}</span></span>`;
  // Plonk It photos: at once when the country's file is already loaded, else a placeholder until it arrives (wirePk)
  const PKX = (window.PLONKIT_INDEX || {})[c.code], PKD = (window.PLONKIT || {})[c.code];
  const pkFoot = PKX ? `<div class="pk-cr">Photos and notes: <a href="https://www.plonkit.net/${esc(PKX[0])}" target="_blank" rel="noopener noreferrer">${esc(c.short)} on Plonk It</a> by Plonk It contributors, <a href="https://creativecommons.org/licenses/by-nc-sa/4.0/" target="_blank" rel="noopener noreferrer">CC BY-NC-SA 4.0</a>. Shown from plonkit.net, not copied.</div>` : '';
  const pkBody = !PKX ? '' : PKD ? pkPane(c, PKD, ti, tp) + pkFoot : `<div class="pk-load" role="status">Loading photos from the Plonk It guide…</div>${pkFoot}`;
  el.innerHTML = `<div class="kc-h"><div class="kc-flag" role="img" tabindex="0" data-ti="${ti(tp('Flag of ' + c.short, 'Flags are on road signs and shop fronts less often than you would think, but this is the one to know.'))}" aria-label="Flag of ${esc(c.short)}">${c.flag}</div>
      <div class="kc-id"><div class="kc-l1"><span class="kc-name" title="${esc(c.short)}">${esc(c.short)}</span><span class="kc-dom" tabindex="0" data-ti="${ti(tp('Web domain ' + c.dom, 'The country-code domain: web addresses, shop signs and adverts here often end in ' + c.dom + '.'))}">${esc(c.dom)}</span></div>
      <div class="kc-l2"><span class="pill" tabindex="0" data-ti="${ti(tp(dl))}">${carSvg(c.side === 'L')}${c.side === 'L' ? 'Left' : 'Right'}</span><span class="pill call" tabindex="0" data-ti="${ti(tp('Calling code', 'Phone numbers from abroad start with ' + c.call + '.'))}">☎️ ${esc(c.call)}</span>${lang}</div></div><span class="sp"></span>
      <button class="ib" data-a="close" aria-label="Close Key Card" title="Close (Esc)">✕</button></div>
    <div class="kc-tabs" role="tablist" aria-label="Key Card sections"><button class="kc-tab" role="tab" data-tab="clues" id="kct-c" aria-controls="kcp-c" data-ti="${ti(tp('Clues', 'Photos and notes from the Plonk It guide: plates, bollards, poles, signs and more.'))}">Clues</button><button class="kc-tab" role="tab" data-tab="routes" id="kct-r" aria-controls="kcp-r" data-ti="${ti(tp('Routes', 'How road numbers are shown here: the shield shapes and the numbering pattern.'))}">Routes</button><button class="kc-tab" role="tab" data-tab="compare" id="kct-x" aria-controls="kcp-x" data-ti="${ti(tp('Compare', 'Set ' + c.short + ' beside a look-alike country, side by side.'))}">Compare</button></div>
    <div class="kc-x" id="kcp-x" role="tabpanel" aria-labelledby="kct-x" hidden>${cmpPane(c)}</div>
    <div class="kc-r" id="kcp-r" role="tabpanel" aria-labelledby="kct-r" hidden>${routePane(c)}</div>
    <div class="kc-b" id="kcp-c" role="tabpanel" aria-labelledby="kct-c">${PKX ? `<section class="kc-pk" id="kc-pk" aria-label="Photos from the Plonk It guide">${pkBody}</section>` : `<p class="kc-nog">No Plonk It guide for ${esc(c.short)} yet, so there are no photos here. Its Compare tab sets it against a look-alike side by side.</p>`}
      <div class="kc-bio" id="kc-bio" tabindex="0" data-ti="${ti(tp('Biomes', 'Share of the country\'s land in each biome (RESOLVE Ecoregions 2017). Vegetation often tells look-alikes apart. The map\'s Biomes button shows them on the globe.'))}"${BIO.ready() ? '' : ' hidden'}><span class="bio-k">Biomes</span>${BIO.html(BIO.country(c.code))}</div>
      ${camChip ? `<div class="meta">${camChip}</div>` : ''}</div>`; // (15 Dec: the look-alike lines left the Clues tab; they are in the Compare tab)
  el.scrollTop = 0;
  const kb = el.querySelector('.kc-b');
  wirePk(el, c, ti, tp, PKD);
  if (!BIO.ready()) BIO.load().then(() => { // first card: the biome line arrives a moment later
    const b = el.querySelector('#kc-bio'); if (!b || S.sel !== c.n) return;
    const L = BIO.country(c.code); if (L && L.length) { b.insertAdjacentHTML('beforeend', BIO.html(L)); b.hidden = false; }
  });
  else { const b = el.querySelector('#kc-bio'); if (b && !(BIO.country(c.code) || []).length) b.hidden = true; }
  el.querySelectorAll('details.dd').forEach((d) => d.addEventListener('toggle', () => { hideTip(); if (d.open) ddClose(d); ddFit(kb); }));
  // show language i in the tile; st names the state it was picked for (the tile then reads "Tamil · in Tamil Nadu")
  const showLang = (i, st) => {
    const L = WL[i]; if (!L) return; LANG_SEL = {n: c.n, i, st: st || null};
    const s = el.querySelector('.lg-s'), n = el.querySelector('.lg-b .lg-n'), b = el.querySelector('.lg-b');
    if (s) { s.textContent = L[1]; s.classList.remove('lg-flash'); void s.offsetWidth; if (st) s.classList.add('lg-flash'); }
    if (n) n.textContent = L[0];
    let tag = el.querySelector('.lg-st'); if (tag) tag.remove();
    if (st && b) { tag = document.createElement('span'); tag.className = 'lg-st'; tag.textContent = 'in ' + st; tag.title = L[0] + ' is spoken in ' + st; b.insertBefore(tag, b.querySelector('.lg-c')); }
    if (b) b.setAttribute('aria-label', `Language: ${L[0]}${st ? ', spoken in ' + st : ''}. ${WL.length} languages, pick one to light up where it is spoken`);
    el.querySelectorAll('.lg-o').forEach((o) => o.setAttribute('aria-selected', String(+o.dataset.lgi === i)));
    TIPS[LT] = langTipFor(L);
  };
  LANG_APPLY = WL.length > 1 ? showLang : null;
  el.querySelectorAll('.lg-o').forEach((b) => b.addEventListener('click', () => {
    const i = +b.dataset.lgi; showLang(i, null); ddClose(); langHighlight(c, WL[i]);
  }));
  if (LANG_SEL.st && WL[LANG_SEL.i]) showLang(LANG_SEL.i, LANG_SEL.st);
  const setTab = (t) => {
    CARD_TAB = t;
    el.querySelectorAll('.kc-tab').forEach((b) => { const on = b.dataset.tab === t; b.setAttribute('aria-selected', String(on)); b.tabIndex = on ? 0 : -1; });
    el.querySelector('.kc-b').hidden = t !== 'clues'; el.querySelector('.kc-r').hidden = t !== 'routes'; el.querySelector('.kc-x').hidden = t !== 'compare'; hideTip();
  };
  el.querySelectorAll('.kc-tab').forEach((b) => {
    b.onclick = () => setTab(b.dataset.tab);
    b.onkeydown = (ev) => { if (ev.key === 'ArrowRight' || ev.key === 'ArrowLeft') { ev.preventDefault(); const ks = ['clues', 'routes', 'compare'], t = ks[(ks.indexOf(CARD_TAB) + (ev.key === 'ArrowRight' ? 1 : ks.length - 1)) % ks.length]; setTab(t); el.querySelector(`.kc-tab[data-tab="${t}"]`).focus(); } };
  });
  setTab(CARD_TAB === 'compare' && el.dataset.for === c.n ? 'compare' : CARD_TAB === 'routes' ? 'routes' : 'clues'); // Compare stays open only for the same country; the Photos tab is gone (its photos are the Clues tab's)
  el.dataset.for = c.n;
  el.querySelectorAll('[data-cmpw]').forEach((b) => { b.onclick = () => { hideTip(); openCompare(c.n, b.dataset.cmpw); }; });
  const cs = el.querySelector('#kc-cmpsel'), cg = el.querySelector('#kc-cmpgo');
  if (cs && cg) { cs.onchange = () => { cg.disabled = !cs.value; }; cg.onclick = () => { if (cs.value) openCompare(c.n, cs.value); }; }
  el.querySelectorAll('[data-go]').forEach((b) => { b.onclick = (e) => { hideTip(); if (e.shiftKey) openCompare(S.sel, b.dataset.go); else select(b.dataset.go); }; });
  el.querySelectorAll('[data-a]').forEach((b) => {
    b.onclick = () => {
      const a = b.dataset.a; hideTip();
      if (a === 'close') { select(null); return; }
      if (a === 'cmp') { openCompare(S.sel); return; }
      const i = C.indexOf(BY.get(S.sel));
      select(C[(i + (a === 'next' ? 1 : -1) + C.length) % C.length].n);
    };
  });
}
(() => { // one delegated tooltip handler for the whole card
  const card = $('#card');
  const tipEl = (e) => {
    if (!e.target.closest) return null;
    const t = e.target.closest('[data-ti]'), d = e.target.closest('details.dd'), open = document.querySelector('#card details.dd[open]');
    if (open && !(t && open.querySelector('.dd-p').contains(t))) return null; // a dropdown is open: only what is inside its panel shows a tooltip
    return t && !(d && t.contains(d)) ? t : null; // the language list sits inside its tile: no tile tooltip over it
  };
  card.addEventListener('pointerdown', (e) => { lastPT = e.pointerType; });
  const showT = (t) => (t.dataset.tside ? showTipSide : showTipFor)(t, TIPS[t.dataset.ti]); // a Plonk It photo shows large beside the card
  card.addEventListener('pointerover', (e) => { if (e.pointerType !== 'mouse') return; const t = tipEl(e); if (t) showT(t); });
  card.addEventListener('pointerout', (e) => { if (e.pointerType !== 'mouse') return; const t = tipEl(e); if (t && !t.contains(e.relatedTarget)) hideTip(); });
  card.addEventListener('focusin', (e) => { const t = tipEl(e); if (t && (lastPT === 'mouse' || e.target.matches(':focus-visible'))) showT(t); }); // not on a tap: a tap on a photo opens it
  card.addEventListener('focusout', hideTip);
  card.addEventListener('scroll', hideTip, true);
  card.addEventListener('error', (e) => { const a = e.target.tagName === 'IMG' && e.target.closest('.pk-ph'); if (a) a.classList.add('bad'); }, true); // a photo that failed (offline): its caption stays
  // touch: press and hold a button (Key Card tab, clue chip) to read its tooltip; letting go hides it and the tap does nothing.
  // A short tap still works the button as before.
  let bT = 0, bHeld = false;
  const bEnd = () => { clearTimeout(bT); bT = 0; if (bHeld) hideTip(); };
  card.addEventListener('pointerdown', (e) => { if (e.pointerType === 'mouse') return; const t = tipEl(e); bHeld = false; clearTimeout(bT); if (!t || t.tagName !== 'BUTTON') return; bT = setTimeout(() => { bT = 0; bHeld = true; showT(t); tip.dataset.for = t.dataset.ti; if (navigator.vibrate) navigator.vibrate(12); }, 450); });
  card.addEventListener('pointerup', bEnd); card.addEventListener('pointercancel', () => { bHeld = false; bEnd(); });
  card.addEventListener('pointermove', (e) => { if (bT && e.pointerType !== 'mouse' && Math.abs(e.movementX || 0) + Math.abs(e.movementY || 0) > 3) { clearTimeout(bT); bT = 0; } });
  card.addEventListener('click', (e) => { if (bHeld) { e.preventDefault(); e.stopPropagation(); bHeld = false; } }, true);
  card.addEventListener('contextmenu', (e) => { if (e.target.closest && e.target.closest('button[data-ti]') && lastPT !== 'mouse') e.preventDefault(); });
  card.addEventListener('click', (e) => { // touch: tap a tile to read its tooltip, tap again to dismiss
    const t = tipEl(e); if (!t || lastPT === 'mouse' || t.tagName === 'BUTTON') return;
    if (t.tagName === 'A') return; // a photo: a tap opens it on Plonk It; a long press shows it large (see the touch handler below)
    if (!tip.hidden && tip.dataset.for === t.dataset.ti) hideTip(); else { showT(t); tip.dataset.for = t.dataset.ti; }
  });
})();

/* Press and hold (15 Dec), with a finger or the mouse: hold any Plonk It photo (Key Card, Compare, Look-alikes, Practice) to see
   it large with its whole note; the preview goes away as soon as you let go, and nothing opens. A short tap or click opens the tip
   on Plonk It in a new tab. While a photo is held its link is switched off (href moved to data-href), so a phone offers no "open in
   new tab" menu and letting go opens nothing; the short tap or click is opened by hand. Ctrl-, Cmd-, Shift- and middle-clicks and
   the keyboard keep the plain link. Hover tooltips on a desktop are unchanged. */
(() => {
  const SEL = 'a.pk-ph, .cmp-ph, a.tw-ph, .pl-ph', HOLD = 400; // Practice photos (.pl-ph, .cmp-ph in a wrong answer) have no link at all (16 Dec)
  let timer = 0, at = null, cur = null, held = false;
  const html = (a) => {
    if (a.dataset.ti && TIPS[a.dataset.ti]) return TIPS[a.dataset.ti].replace(/click to open[^<]*/g, 'let go to close');
    const c = a.dataset.c && BYC.get(a.dataset.c), h = c && a.dataset.cat ? pkTip(c, a.dataset.cat, 'tap') : '';
    if (h) return h.replace(/tap to open[^<]*/g, 'let go to close');
    const t = c && a.dataset.tid ? pkTipId(c, a.dataset.tid, 'tap') : ''; // a Practice answer's photo: that very tip
    if (t) return t.replace(/tap to open[^<]*/g, 'let go to close');
    const im = a.querySelector('img'); if (!im || !im.getAttribute('src')) return ''; // Practice: the photo only, so the question's answer is not given away
    return `<div class="tph"><img src="${esc(im.getAttribute('src').replace('/resize/450/', '/resize/600/'))}" alt=""></div><div class="tcr">Photo: Plonk It contributors · CC BY-NC-SA 4.0</div>`;
  };
  const unlink = (a) => { if (a.hasAttribute('href')) { a.dataset.href = a.getAttribute('href'); a.removeAttribute('href'); } };
  const relink = (a) => { if (!TOUCH && a && a.dataset.href && !a.hasAttribute('href')) a.setAttribute('href', a.dataset.href); }; // on a touch screen the href stays off for good (photoLink)
  const close = () => { if (tip.dataset.for === 'hold') hideTip(); };
  const end = (keepFlag) => { clearTimeout(timer); timer = 0; at = null; close(); const a = cur; if (!keepFlag) { held = false; cur = null; } setTimeout(() => relink(a), 400); };
  document.addEventListener('pointerdown', (e) => {
    if (!e.target.closest || (e.pointerType === 'mouse' && (e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey))) return;
    const a = e.target.closest(SEL); if (!a) return;
    if (e.pointerType === 'mouse' && a.matches('.cmp-ph, .pl-ph[data-tid]')) return; // Compare and Practice answers with a mouse: hover shows the photo (below), a click is a plain link; touch keeps the long press, landscape phones included
    cur = a; held = false; at = [e.clientX, e.clientY]; unlink(a); clearTimeout(timer);
    timer = setTimeout(() => { timer = 0; const h = html(a); if (!h) return; held = true; (a.dataset.tside ? showTipSide : showTipBeside)(a, h); tip.dataset.for = 'hold'; if (navigator.vibrate) navigator.vibrate(12); }, HOLD);
  }, {passive: true, capture: true});
  document.addEventListener('pointermove', (e) => { if (at && Math.hypot(e.clientX - at[0], e.clientY - at[1]) > 10) { clearTimeout(timer); timer = 0; at = null; close(); held = true; } }, {passive: true, capture: true}); // a scroll, not a tap
  document.addEventListener('pointerup', () => { if (cur) end(true); }, {passive: true, capture: true});
  document.addEventListener('pointercancel', () => { if (cur) { held = true; end(true); } }, {passive: true, capture: true});
  document.addEventListener('contextmenu', (e) => { if (e.target.closest && e.target.closest(SEL) && cur) e.preventDefault(); }, true);
  document.addEventListener('click', (e) => {
    const a = e.target.closest && e.target.closest(SEL); if (!a) return;
    if (a !== cur) { if (a.dataset.href && !a.hasAttribute('href') && !e.defaultPrevented) { e.preventDefault(); window.open(a.dataset.href, '_blank', 'noopener'); } return; } // a click with no press before it (a mouse on a tablet)
    e.preventDefault(); e.stopPropagation();
    if (!held && a.dataset.href) window.open(a.dataset.href, '_blank', 'noopener'); // a short tap: open it
    held = false; cur = null; relink(a);
  }, true);
})();

document.addEventListener('keydown', (e) => { // a photo link with no href (touch screens): Enter or Space opens it
  const a = (e.key === 'Enter' || e.key === ' ') && e.target.closest && e.target.closest('[role="link"][data-href]'); if (!a) return;
  e.preventDefault(); window.open(a.dataset.href, '_blank', 'noopener');
});

/* Compare photos with a mouse (15 Dec): hover (or keyboard focus) shows the photo large with its whole note, as on the Key Card,
   in the Compare view, and in a wrong Practice answer (its two photos and its comparison). Touch screens keep the long press
   above, so a phone in landscape (desktop layout) works as before. */
(() => {
  const SEL = '.cmp-ph, .pl-ph[data-tid]';
  const show = (a) => { const c = a.dataset.c && BYC.get(a.dataset.c), h = !c ? '' : a.dataset.tid ? pkTipId(c, a.dataset.tid, 'click') : a.dataset.cat ? pkTip(c, a.dataset.cat, 'click') : ''; if (!h) return; showTipBeside(a, h); tip.dataset.for = 'cmp'; };
  const hide = () => { if (tip.dataset.for === 'cmp') hideTip(); };
  document.addEventListener('pointerover', (e) => { if (e.pointerType !== 'mouse' || !e.target.closest) return; const a = e.target.closest(SEL); if (a && !a.contains(e.relatedTarget)) show(a); });
  document.addEventListener('pointerout', (e) => { if (e.pointerType !== 'mouse' || !e.target.closest) return; const a = e.target.closest(SEL); if (a && !a.contains(e.relatedTarget)) hide(); });
  document.addEventListener('focusin', (e) => { const a = e.target.closest && e.target.closest(SEL); if (a && a.matches(':focus-visible')) show(a); });
  document.addEventListener('focusout', (e) => { if (e.target.closest && e.target.closest(SEL)) hide(); });
  document.addEventListener('scroll', hide, {capture: true, passive: true});
})();
