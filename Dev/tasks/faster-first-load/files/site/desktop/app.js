/* Geodd: the core of the page, loaded first. The countries and look-alike pairs, the clue lenses, the page state, the
   sidebar and top bar, Back, the address bar, the tooltip, the data loaders and the phone tab row. Every screen file uses these.
   The screen files are plain scripts that share one scope: what one file declares at the top, the files after it can use.
   Load order (index.html): app.js, globe-view.js, search-ui.js, keycard.js, compare.js, start.js, boot.js;
   lookalikes.js and study.js load the first time their screen opens (loadScreen). */
'use strict';
const D = window.GEO_DATA;
const $ = (s, r = document) => r.querySelector(s);
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const parse = geo2d.parse;

/* ---------- data ---------- */
const SHORT = (n) => n.replace(/ \(.*\)$/, '');
const LABEL = {'Bosnia and Herzegovina': 'Bosnia', 'North Macedonia': 'N. Macedonia', 'Åland Islands': 'Åland', 'Faroe Islands': 'Faroes', 'Czechia (Czech Republic)': 'Czechia', 'Türkiye (Turkey)': 'Türkiye',
  'United Arab Emirates': 'UAE', 'Dominican Republic': 'Dominican Rep.', 'British Indian Ocean Territory': 'BIOT', 'Northern Mariana Islands': 'N. Mariana Is.', 'Saint Pierre and Miquelon': 'St Pierre & Miquelon', 'São Tomé and Príncipe': 'São Tomé',
  'South Georgia and the South Sandwich Islands': 'S. Georgia', 'U.S. Virgin Islands': 'US Virgin Is.', 'Cocos (Keeling) Islands': 'Cocos Is.', 'United States': 'United States'};
const C = D.countries.map((c) => {
  c.short = SHORT(c.n); c.id = c.n; c.code = c.code || c.dom.slice(1).toUpperCase();
  c.pS = parse(c.ps); c.pO = parse(c.po); c.bO = parse(c.bo); c.rO = parse(c.ro);
  c.flag = geoFlag(c.n);
  return c;
});
C.sort((a, b) => a.short.localeCompare(b.short, 'en'));
const BY = new Map(C.map((c) => [c.n, c]));
const find = (n) => BY.get(n) || C.find((c) => c.short === n);
const TW = D.twins.map(([a, b, k, t]) => ({a: find(a), b: find(b), k, t})).filter((t) => t.a && t.b);
const labelName = (n) => LABEL[n] || SHORT(n);
const KIND_LABEL = {script: 'Script & words', plate: 'Number plates', boll: 'Bollards', pole: 'Utility poles', road: 'Road lines', car: 'Google car'};
const KIND_PK = {script: 'lang', plate: 'plate', boll: 'bollard', pole: 'pole', road: 'road', car: 'car'}; // a pair's kind -> its Plonk It clue
// continents (from Plonk It's guide index) and the 50 most-played countries; used by Look-alikes and Study
const REGIONS = {
  Europe: 'ax al ad at by be ba bg hr cy cz dk ee fo fi fr de gi gr hu is ie im it je xk lv li lt lu mt mc me nl mk no pl pt ro ru sm rs sk si es sj se ch tr ua uk',
  Asia: 'af am bd bt io kh cn ge hk in id iq il jp jo kz kg la lb mo my mv mn np om pk ps ph qa sg kr lk tw th ae vn',
  Africa: 'bw eg sz gh ke ls mg ml na ng re rw st sn za tz tn ug',
  Americas: 'ar aw bz bm bo br ca cl co cr cw do ec fk gl gt mq mx pa py pe pr pm gs us vi uy',
  Oceania: 'as aq au cx cc gu nz mp pn vu'};
const REGION_BY = new Map(); Object.entries(REGIONS).forEach(([r, l]) => l.split(' ').forEach((d) => REGION_BY.set(d, r)));
const regionOf = (c) => (c.n === 'Midway Atoll' ? 'Oceania' : REGION_BY.get(c.dom.slice(1)) || 'Other');
// the 50 most-played countries (community country-streak frequency log), for the "Top 50" filter
const TOP50 = new Set('hu de au ca ar mx pl th bg ro sg no ru jp es fi za it us at br nl se nz uk lt cz fr pt dk ch my id lv be ie cl il hr kr is ee tr pe gr sk gh co rs bw'.split(' '));
const isTop50 = (c) => c.n !== 'Midway Atoll' && TOP50.has(c.dom.slice(1));
const BYC = new Map(C.map((c) => [c.code, c]));
CLUES.init(C);

const SCRIPT_OF = {'Belarus': 'cyr', 'Bulgaria': 'cyr', 'North Macedonia': 'cyr', 'Russia': 'cyr', 'Ukraine': 'cyr', 'Bosnia and Herzegovina': 'mix', 'Montenegro': 'mix', 'Serbia': 'mix', 'Greece': 'greek', 'Cyprus': 'greek', 'Singapore': 'latin', 'Christmas Island': 'latin', 'Cocos (Keeling) Islands': 'latin', 'Maldives': 'thaana'};
// outside Europe: the alphabet of the sample text in the Language Clues tab when there is one, else the main script of the country (a short list in clues_world.js), else Latin
const SCRIPT_RX = [['cyr', /\p{Script=Cyrillic}/u], ['greek', /\p{Script=Greek}/u], ['arabic', /\p{Script=Arabic}/u], ['cauc', /[\p{Script=Hebrew}\p{Script=Armenian}\p{Script=Georgian}]/u], ['sea', /[\p{Script=Thai}\p{Script=Lao}\p{Script=Khmer}]/u],
  ['cjk', /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]/u], ['indic', /[\p{Script=Devanagari}\p{Script=Bengali}\p{Script=Tamil}\p{Script=Sinhala}\p{Script=Tibetan}]/u]];
const SCRIPT_CAT = {Cyrillic: 'cyr', Greek: 'greek', Arabic: 'arabic', Hebrew: 'cauc', Armenian: 'cauc', Georgian: 'cauc', Thai: 'sea', Lao: 'sea', Khmer: 'sea', Hangul: 'cjk', Japanese: 'cjk', Han: 'cjk', Devanagari: 'indic', Bengali: 'indic', Tamil: 'indic', Sinhala: 'indic', Tibetan: 'indic'};
const scriptCat = (c) => {
  if (SCRIPT_OF[c.n]) return SCRIPT_OF[c.n];
  const hit = SCRIPT_RX.find(([, rx]) => rx.test(c.script || ''));
  if (hit) return hit[0];
  return SCRIPT_CAT[((window.WORLD_EXTRA && window.WORLD_EXTRA.primary) || {})[c.code]] || 'latin';
};

function roadDesc(c) {
  const r = c.rO; const parts = [];
  const col = (v) => (String(v).indexOf('yellow') === 0 ? 'yellow' : 'white');
  const CEN = {'yellow-double': 'double yellow centre line', 'yellow-white': 'solid yellow centre line beside white dashes', triple: 'triple centre line (yellow, white dashes, yellow)'};
  if (r.center) parts.push(CEN[r.center] || `${col(r.center)} ${/dashed/.test(r.center) ? 'dashed ' : ''}centre line`);
  if (r.edge) parts.push(`${/dashed/.test(r.edge) ? 'dashed' : 'solid'} ${col(r.edge)} outer edges`);
  if (r.warn) parts.push({'tri-white': 'white warning triangles with a red border', 'tri-yellow': 'warning triangles on a yellow background', 'diamond-yellow': 'yellow diamond warning signs'}[r.warn] || '');
  if (r.word) parts.push(`street names use '${r.word}'`);
  const s = parts.filter(Boolean).join('; ');
  return s ? s.charAt(0).toUpperCase() + s.slice(1) + '.' : '';
}

const carSvg = (left) => `<svg viewBox="0 0 26 16" aria-hidden="true"><rect width="26" height="16" rx="3" fill="#5b5f63"/><line x1="13" y1="1" x2="13" y2="15" stroke="#f5f5f2" stroke-dasharray="3 2"/><rect x="${left ? 4 : 16}" y="4" width="6" height="9" rx="1.5" fill="#f2c230"/></svg>`;

/* ---------- lenses: how each meta groups the countries ---------- */
// hue 0/1/2 = the three validated categorical colours; pat 0/1/2 = solid / stripes / dots (secondary encoding).
const LENSES = [
  {id: 'drive', label: 'Driving side', cats: [
    {id: 'R', label: 'Right-hand traffic', hue: 0, pat: 0},
    {id: 'L', label: 'Left-hand traffic', hue: 1, pat: 0}],
   cls: (c) => (c.side === 'L' ? 'L' : 'R'),
   view: (c) => `<div class="car">${carSvg(c.side === 'L')}</div><div class="txt-tile">${c.side === 'L' ? 'Drives on the left' : 'Drives on the right'}</div>`,
   cap: (c) => (c.side === 'L' ? 'Drives on the left.' : 'Drives on the right.')},
  {id: 'script', label: 'Script', note: 'From the Language Clues tab; countries without a sample use their main script.', cats: [
    {id: 'latin', label: 'Latin', hue: 0, pat: 0},
    {id: 'cyr', label: 'Cyrillic', hue: 1, pat: 0},
    {id: 'mix', label: 'Latin + Cyrillic', hue: 1, pat: 1},
    {id: 'greek', label: 'Greek', hue: 2, pat: 0},
    {id: 'arabic', label: 'Arabic', hue: 2, pat: 1},
    {id: 'cjk', label: 'Chinese, Japanese or Korean', hue: 0, pat: 1},
    {id: 'indic', label: 'Indic or Tibetan', hue: 0, pat: 2},
    {id: 'sea', label: 'Thai, Lao or Khmer', hue: 1, pat: 2},
    {id: 'cauc', label: 'Armenian, Georgian or Hebrew', hue: 2, pat: 2},
    {id: 'thaana', label: 'Thaana (Dhivehi)', hue: 1, pat: 1}],
   cls: scriptCat,
   view: (c) => `<div class="txt-tile">${esc(c.script || '')}<small>${esc(c.lang || '')}</small></div>`,
   cap: (c) => c.note || ''},
  {id: 'plate', label: 'Number plate', cats: [
    {id: 'eu', label: 'Blue EU strip with stars', hue: 0, pat: 0},
    {id: 'double', label: 'Strips on both sides', hue: 0, pat: 1},
    {id: 'blue', label: 'Blue strip, no stars', hue: 0, pat: 2},
    {id: 'flag', label: 'Flag strip', hue: 1, pat: 0},
    {id: 'compact', label: 'Compact, with crest', hue: 1, pat: 1},
    {id: 'plain', label: 'Plain, no strip', hue: 1, pat: 2},
    {id: 'yellow', label: 'Yellow front and rear', hue: 2, pat: 0},
    {id: 'rear', label: 'White front, yellow rear', hue: 2, pat: 1},
    {id: 'color', label: 'Coloured side strip', hue: 2, pat: 2},
    {id: 'na', label: 'US-size plate', hue: 0, pat: 1},
    {id: 'dark', label: 'Black or coloured plate', hue: 1, pat: 1},
    {id: 'short', label: 'Short two-line plate', hue: 1, pat: 2},
    {id: 'top', label: 'Coloured band across the top', hue: 2, pat: 0}],
   cls: (c) => {
     const s = c.pS; if (!c.ps) return null;
     if (s.rear === 'yellow') return 'rear'; if (s.bg === 'yellow') return 'yellow'; if (s.topbar) return 'top';
     if (s.band === 'eu-double') return 'double'; if (s.band === 'eu') return 'eu';
     if (s.band === 'blue') return 'blue'; if (s.band === 'flag') return 'flag';
     if (s.band && s.band !== 'none') return 'color';
     if (s.crest === 'yes' || (s.size === 'short' && !s.txt)) return 'compact';
     if (s.size === 'na') return 'na';
     if (s.bg && s.bg !== 'white') return 'dark';
     if (s.size === 'short') return 'short';
     return 'plain';
   },
   cap: (c) => (c.plate || '').replace(/^[^:]+:\s*/, '')},
  {id: 'boll', label: 'Bollards', cats: [
    {id: 'angRed', label: 'Angled top, red reflector', hue: 0, pat: 0},
    {id: 'angWhite', label: 'Angled top, white strip', hue: 0, pat: 1},
    {id: 'angWarm', label: 'Angled top, orange or yellow', hue: 0, pat: 2},
    {id: 'flatRed', label: 'Flat top, red reflector', hue: 1, pat: 0},
    {id: 'thin', label: 'Flat or thin, white, yellow or blue reflector', hue: 1, pat: 1},
    {id: 'diag', label: 'Black diagonal stripe', hue: 2, pat: 0},
    {id: 'round', label: 'Round post, red band', hue: 2, pat: 1},
    {id: 'roundOther', label: 'Round post, black or white marks', hue: 2, pat: 0},
    {id: 'black', label: 'Black post', hue: 2, pat: 2},
    {id: 'striped', label: 'Striped, stone or coloured-top post', hue: 1, pat: 2},
    {id: 'none', label: 'No standard bollard', hue: 0, pat: 1}],
   cls: (c) => {
     const b = c.bO; if (!c.bo) return null;
     if (b.none === 'yes') return 'none';
     // front reflector colour: new f=kind:colour, else the legacy refl=colour-shape
     const fc = b.f ? (b.f.split(':')[1] || '') : (b.refl || '').split('-')[0];
     if (b.body === 'black') return 'black';
     if (/^stripes-/.test(b.band || '') || /^(red|yellow)/.test(b.cap || '') || b.body === 'stone' || b.body === 'yellow') return 'striped';
     if (b.band === 'black-diag') return 'diag';
     if (b.top === 'round' || b.top === 'pointed' || b.cyl === 'yes' || b.top === 'disc') return (/red/.test(b.band || '') || /^red/.test(b.refl || '')) ? 'round' : 'roundOther';
     if (b.top === 'angled') return /^(white|silver|grey)$/.test(fc) ? 'angWhite' : /^(orange|yellow)$/.test(fc) ? 'angWarm' : 'angRed';
     return (/^(yellow|blue|orange|silver|grey|white)$/.test(fc) || b.refl === 'yellow-band') ? 'thin' : 'flatRed';
   },
   cap: (c) => c.bot || c.bos || ''},
  {id: 'pole', label: 'Utility poles', cats: [
    {id: 'holey', label: 'Holey concrete', hue: 0, pat: 0},
    {id: 'slots', label: 'Slotted concrete', hue: 0, pat: 1},
    {id: 'ladder', label: 'Ladder or waffle concrete', hue: 0, pat: 2},
    {id: 'octo', label: 'Octagonal concrete', hue: 1, pat: 0},
    {id: 'wood', label: 'Plain wood', hue: 2, pat: 0},
    {id: 'woodStay', label: 'Wood, H-pole or stay wire', hue: 2, pat: 1},
    {id: 'sqholes', label: 'Square concrete with small holes', hue: 0, pat: 0},
    {id: 'striped', label: 'Concrete with hazard stripes', hue: 1, pat: 1},
    {id: 'steel', label: 'Steel, lattice or Stobie pole', hue: 1, pat: 2},
    {id: 'concrete', label: 'Plain concrete', hue: 2, pat: 2},
    {id: 'painted', label: 'Painted base (red, black, yellow or white)', hue: 1, pat: 0},
    {id: 'none', label: 'No street poles (cables underground)', hue: 2, pat: 1}],
   cls: (c) => {
     const p = c.pO; if (!c.po) return null;
     if (p.none === 'yes') return 'none';
     if (p.holes === 'full' || p.holes === 'above-base' || p.holes === 'slits') return 'holey'; if (p.holes === 'slots' || p.holes === 'slots-low') return 'slots';
     if (p.holes === 'steps' || p.holes === 'ladder' || p.holes === 'waffle' || p.holes === 'steps-high') return 'ladder';
     if (p.holes === 'square-holes' || p.holes === 'pin-upper' || p.holes === 'pin') return 'sqholes'; if (p.stripes) return 'striped';
     if (p.form === 'octagonal') return 'octo'; if (p.base) return 'painted';
     if (p.mat === 'steel' || p.form === 'segments' || p.form === 'stobie' || p.form === 'lattice') return 'steel';
     if (p.mat === 'concrete' || p.mat === 'black') return 'concrete';
     return (p.form === 'H' || p.stay === 'yes') ? 'woodStay' : 'wood';
   },
   cap: (c) => c.pot || c.pos || ''},
  {id: 'road', label: 'Road lines', cats: [
    {id: 'white', label: 'White centre, solid white edges', hue: 0, pat: 0},
    {id: 'dashedEdge', label: 'White centre, dashed edges', hue: 0, pat: 1},
    {id: 'yellowCenter', label: 'Yellow centre line', hue: 1, pat: 0},
    {id: 'mixedCenter', label: 'Yellow and white centre lines', hue: 1, pat: 1},
    {id: 'yellowEdge', label: 'Dashed yellow edges', hue: 2, pat: 0},
    {id: 'yellowSolid', label: 'Solid yellow edges', hue: 2, pat: 1}],
   cls: (c) => {
     const r = c.rO; if (!r.center && !r.edge) return null;
     if (r.edge === 'yellow-solid') return 'yellowSolid'; if ((r.edge || '').indexOf('yellow') === 0) return 'yellowEdge'; if (r.center === 'triple' || r.center === 'yellow-white') return 'mixedCenter'; if ((r.center || '').indexOf('yellow') === 0) return 'yellowCenter';
     return /dashed/.test(r.edge || '') ? 'dashedEdge' : 'white';
   },
   cap: (c) => roadDesc(c)},
  {id: 'warn', label: 'Warning signs', cats: [
    {id: 'white', label: 'White triangle, red border', hue: 0, pat: 0},
    {id: 'yellow', label: 'Triangle on yellow', hue: 1, pat: 0},
    {id: 'diamond', label: 'Yellow diamond', hue: 2, pat: 0}],
   cls: (c) => ({'tri-white': 'white', 'tri-yellow': 'yellow', 'diamond-yellow': 'diamond'}[c.rO.warn] || null),
   cap: (c) => roadDesc(c)}
];
const LBY = Object.fromEntries(LENSES.map((l) => [l.id, l]));
LENSES.forEach((l) => { l.catById = Object.fromEntries(l.cats.map((k) => [k.id, k])); });
const catOf = (lens, c) => { const k = lens.cls(c); return k ? lens.catById[k] : null; };
const swHTML = (cat) => `<span class="sw ${cat ? `h${cat.hue} p${cat.pat}` : 'nd'}"></span>`;

/* ---------- state ---------- */
const S = {view: 'globe', sel: null, hover: null, drive: null, tsort: {col: 0, dir: 1}, q: '', hl: null, hw: null, hlq: '', why: null, hp: null, cmp: null, landing: false}; // cmp: two country names side by side; landing: the start screen is showing // hp: the regions and towns a search points to // hl: countries a search points to, hw: weaker matches
const VIEWS = [['globe', 'Globe'], ['study', 'Study'], ['look-alikes', 'Look-alikes'], ['practice', 'Practice']]; // 15 Dec: Table removed; Practice (desktop/play.js) uses Plonk It photos
const sideOf = (c) => (c.side === 'L' ? 'L' : 'R');
const matches = (c) => !S.drive || sideOf(c) === S.drive;
const level = (c) => (!matches(c) ? 0 : !S.hl ? 2 : S.hl.has(c.n) ? 2 : (S.hw && S.hw.has(c.n)) ? 1 : 0); // 2 full, 1 half, 0 dimmed
const CARD_W = 537; // card width (521 px since 14 Dec, 40% wider) plus its margin
const isMobile = () => (window.LAYOUT ? window.LAYOUT.mobile : window.matchMedia('(max-width:760px)').matches); // the layout picked by shared/engine/layout.js
const TOUCH = !!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches); // a touch screen (phones, tablets): photo links carry NO href, so a long press can never offer "open in new tab / copy link"; a short tap opens them by hand (16 Dec)
const photoLink = (u) => (TOUCH ? `data-href="${esc(u)}" role="link" tabindex="0"` : `href="${esc(u)}" target="_blank" rel="noopener noreferrer"`);
const sideCard = () => !!(window.LAYOUT && window.LAYOUT.landscape); // a phone on its side: the Key Card is a panel on the right, so the map frames beside it (16 Dec)
const reduceMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const strip = (c, t) => String(t || '').replace(new RegExp('^' + c.short.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ':\\s*'), '');
let VIEW = null; // mounted view {update, destroy?}

/* ---------- header ---------- */
const ic = (d) => `<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const REPO_URL = 'https://github.com/letmeguess-it/Geodd';
const TAB_ICON = { // small line icons for the sidebar
  code: ic('<path d="M7 6 3 10l4 4M13 6l4 4-4 4"/>'),
  globe: ic('<circle cx="10" cy="10" r="7.5"/><ellipse cx="10" cy="10" rx="3.3" ry="7.5"/><path d="M2.8 7.5h14.4M2.8 12.5h14.4"/>'),
  study: ic('<path d="M3 5.5 10 3l7 2.5-7 2.5z"/><path d="M6 7v4.5c0 1.3 1.8 2.5 4 2.5s4-1.2 4-2.5V7"/><path d="M17 5.5v5"/>'),
  'look-alikes': ic('<circle cx="6.5" cy="10" r="3.5"/><circle cx="13.5" cy="10" r="3.5"/>'),
  practice: ic('<path d="M10 3v2M10 15v2M3 10h2M15 10h2"/><circle cx="10" cy="10" r="4.5"/><circle cx="10" cy="10" r="1.3"/>'),
};
function buildChrome() {
  const nR = C.filter((c) => sideOf(c) === 'R').length, nL = C.length - nR;
  $('#tabs').innerHTML = VIEWS.map(([id, l]) => `<button class="tab" role="tab" data-v="${id}" aria-selected="false" title="${esc(l)}">${TAB_ICON[id] || ''}<span>${l}</span></button>`
    + (id === 'practice' ? `<a class="tab tab-link" href="${REPO_URL}" target="_blank" rel="noopener noreferrer" title="Source code on GitHub (opens in a new tab)" aria-label="GitHub (opens in a new tab)">${TAB_ICON.code}<span>GitHub</span><span class="ext" aria-hidden="true">↗</span></a>` : '')).join('');
  const on3d = (() => { try { return localStorage.getItem('geo.3d.v1') === '1'; } catch (e) { return false; } })();
  $('#t3d').innerHTML = `${ic('<path d="M10 2.8 16.4 6.4v7.2L10 17.2l-6.4-3.6V6.4z"/><path d="M3.6 6.4 10 10l6.4-3.6M10 10v7.2"/>')}<span>3D view</span><span class="sw" aria-hidden="true"></span>`;
  $('#t3d').setAttribute('aria-pressed', String(on3d));
  $('#gfilt-m').innerHTML = `<b>Show countries that drive on</b><button type="button" role="menuitemradio" data-fd="" aria-checked="true">Both sides <span class="n">${C.length}</span></button><button type="button" role="menuitemradio" data-fd="R" aria-checked="false">The right <span class="n">${nR}</span></button><button type="button" role="menuitemradio" data-fd="L" aria-checked="false">The left <span class="n">${nL}</span></button>`;
  $('#drive').innerHTML = `<button class="dchip" data-d="R" aria-pressed="false" title="Show only right-hand traffic">Right <span class="n">${nR}</span></button><button class="dchip" data-d="L" aria-pressed="false" title="Show only left-hand traffic">Left <span class="n">${nL}</span></button>`;
  $('#about').innerHTML = `<p><b>How to use</b>: drag the map, zoom with + / −, the scroll wheel or a pinch, click a country to open its Key Card. Hover a drawing in the card for the details.</p>
    <p><b>Photos</b>: a Key Card's Clues tab shows the photos and notes from the country's Plonk It guide, one sub-tab per clue (plates, bollards, poles, road lines, signs and more). Hover or tap a photo for a larger view and its note; click it to open the guide on Plonk It. A country without a guide shows the sheet's words for each clue instead.</p>
    <p>The map is NASA satellite imagery (Blue Marble), with mountains shaded from elevation data; up close, roads and names come in over it. The Map layers button, bottom left, switches Terrain, 3D, Day and night, Rivers and Biomes, each with its own switch. Hover a country to see whether it is on the sheet; the filter button at the top of the map greys out the countries that drive on the other side. Click anywhere on land: a pin drops there, the map zooms to the state or province under it, and the Key Card opens for that country with its clues narrowed to that state (its language, and the Plonk It notes that name it or the whole country). Hover a district to see its calling code where known (≈ marks the code of a nearby town). Type something you read (a street word, letter, route, region, town, phone area code or .domain) in the search line and the countries it could be light up on the globe. A region gets its outline and a town gets a dot. Press / to jump to the search line.</p>
    <p><b>Compare</b> puts two countries side by side and marks the rows where they differ: press ⇄ on a Key Card or Compare on a look-alike pair, or Shift-click a second country. Every view, country and comparison has its own link, so you can share it, and the browser's Back button steps back through them. The title brings you back to the start screen.</p>
    <p><b>Study</b> is a learning path in ten steps, from driving side and scripts to poles, bollards and look-alike pairs; each step names countries to open. <b>Look-alikes</b> lists the confusable pairs for every continent.</p>
    <p><b>Practice</b> shows one Plonk It photo and four countries (keys 1 to 4, Enter for the next). Wrong choices are look-alikes and neighbours; cards you miss come back sooner. Pick the clues and the continent at the top. A wrong answer shows the right country's photo, the photo of the country you picked and the comparison of the two, without leaving Practice. Progress stays in this browser.</p>
    <p><b>3D view</b> in the Map layers button tilts the map as you zoom in and raises mountains and buildings.</p>
    <p>Data: your Geoguessr learning sheet (${C.length} countries, snapshot ${esc(D.snapshot)}) and the Beginner, Amateur and Pro cheatsheets. Script and plate groupings are derived from those sheets. Borders: Natural Earth (public domain). Regions and districts: Natural Earth (public domain) and geoBoundaries (Runfola et al. 2020), each country's outlines under their own source licence (CC BY, ODbL, CC BY-SA, national open licences; <a href="${REPO_URL}/blob/main/data/csv/Boundary%20Licences.csv" target="_blank" rel="noopener">list by country</a>), brought up to the current provinces and matched to the sheet's region list. District calling codes: libphonenumber (Apache 2.0). Terrain: Terrain Tiles by Mapzen on AWS Open Data: United States 3DEP and global GMTED2010 and SRTM terrain data courtesy of the U.S. Geological Survey; global ETOPO1 terrain data U.S. National Oceanic and Atmospheric Administration; and national data from Australia, Austria, Canada, the EU, Mexico, New Zealand, Norway and the UK (<a href="https://github.com/tilezen/joerd/blob/master/docs/attribution.md" target="_blank" rel="noopener">full credits</a>). Towns: GeoNames (CC BY 4.0). Extra country names in their official languages: Unicode CLDR (Unicode License v3); extra region names: Wikidata (CC0). Region capitals checked against Wikidata (CC0) and <a href="https://simplemaps.com/data/world-cities" target="_blank" rel="noopener noreferrer">SimpleMaps World Cities</a> (CC BY 4.0). Map: © OpenStreetMap contributors, tiles from OpenFreeMap (OpenMapTiles), drawn with MapLibre GL (BSD); place search beyond our town list by Photon (komoot) on OpenStreetMap data; satellite imagery: NASA Blue Marble and Black Marble (public domain). Flags: country-flag-icons (MIT). Photos and notes of the clues: Plonk It contributors (CC BY-NC-SA 4.0), shown from plonkit.net.</p>
    <p id="layer-credits"${window.CREDITS && CREDITS.aboutHTML() ? '' : ' hidden'}>${window.CREDITS ? CREDITS.aboutHTML() : ''}</p>
    ${window.TIER ? `<p><label for="tier-sel"><b>Map imagery</b></label>: <select id="tier-sel" class="tier-sel" aria-describedby="tier-why"></select> <small id="tier-why"></small></p>` : ''}
    <p><b>Unofficial fan project</b>, not affiliated with or endorsed by GeoGuessr. Much of the data was drafted with AI and then curated, so double-check anything important. Privacy: your progress and recent searches stay in this browser; what you type in the search goes to Photon (komoot) to find places, the map asks OpenFreeMap (streets) and AWS (terrain) for the area on screen, and the Plonk It photos load from plonkit.net, some a moment before you open a card so they show at once.</p>`
    + (window.LAYOUT ? `<p><button type="button" class="lay-sw" id="lay-sw">Switch to ${LAYOUT.mobile ? 'desktop' : 'mobile'} view</button>${LAYOUT.chosen ? ` <small>(this device would normally get the ${LAYOUT.auto} view)</small>` : ''}</p>` : '');
  wireTier();
  const sw = $('#lay-sw'); // the layout is picked per device (shared/engine/layout.js); this overrides it, remembered in this browser
  if (sw) sw.addEventListener('click', () => { LAYOUT.set(LAYOUT.mobile ? 'desktop' : 'mobile'); location.reload(); });
}
/* ---------- About: how much map imagery this device loads (tier.js), and the credits of the extra map layers (credits.js) ---------- */
const TIER_WORDS = {auto: 'Automatic', off: 'Off: the map as it is today', medium: 'Medium: 2,048 px imagery', high: 'High: 4,096 px imagery'};
function wireTier() {
  const sel = $('#tier-sel'), why = $('#tier-why'); if (!sel || !window.TIER) return;
  const paint = () => {
    const i = TIER.info();
    sel.innerHTML = TIER.PREFS.map((p) => `<option value="${p}"${p === i.pref ? ' selected' : ''}>${esc(p === 'auto' ? `${TIER_WORDS.auto} (${i.auto})` : TIER_WORDS[p])}</option>`).join('');
    why.textContent = i.pref === 'auto' ? `Chosen because ${i.why}. Sets how sharp the satellite imagery and the Day and night view are.` : 'Your choice, remembered in this browser. Sets how sharp the satellite imagery and the Day and night view are.';
  };
  paint();
  sel.addEventListener('change', () => TIER.set(sel.value));
  window.addEventListener('geo-tier', paint);
}
function paintLayerCredits() {
  const el = $('#layer-credits'); if (!el || !window.CREDITS) return;
  const h = CREDITS.aboutHTML(); el.innerHTML = h; el.hidden = !h;
}
window.addEventListener('geo-layers', paintLayerCredits);
/* ---------- the zoom percentage: click or double-tap it to type a number from 0 to 100 ---------- */
function wirePctEdit() {
  const out = $('#g-zp'), zs = $('#g-zs'); if (!out || !zs || out.dataset.edit) return;
  out.dataset.edit = '1'; out.tabIndex = 0; out.setAttribute('role', 'button'); out.title = 'Type a zoom (0–100%)'; out.setAttribute('aria-label', 'Zoom level; press to type a number');
  const open = (e) => {
    if (e) { e.preventDefault(); e.stopPropagation(); }
    if (out.parentNode.querySelector('.gzi')) return;
    const inp = document.createElement('input'); inp.type = 'text'; inp.maxLength = 3; inp.className = 'gzi'; inp.inputMode = 'numeric'; inp.autocomplete = 'off'; // the same box as the number: no arrows, no stretch
    let ok = inp.value;
    inp.addEventListener('input', () => { const d = inp.value.replace(/\D/g, '').slice(0, 3); inp.value = +d > 100 ? ok : d; ok = inp.value; }); // digits only, 0 to 100: a key that would pass 100 is ignored
    inp.value = Math.round(+zs.value); inp.setAttribute('aria-label', 'Zoom, in percent (0 to 100)');
    out.hidden = true; out.after(inp); inp.focus(); inp.select();
    let done = false;
    const close = (apply) => {
      if (done) return; done = true;
      const v = Math.max(0, Math.min(100, Math.round(+inp.value)));
      inp.remove(); out.hidden = false;
      if (apply && !isNaN(v)) { zs.value = v; zs.dispatchEvent(new Event('input')); zs.dispatchEvent(new Event('change')); } // the slider glides there, as if dragged
      out.focus();
    };
    inp.addEventListener('keydown', (k) => { k.stopPropagation(); if (k.key === 'Enter') close(true); else if (k.key === 'Escape') close(false); });
    inp.addEventListener('blur', () => close(true));
  };
  out.addEventListener('click', open); out.addEventListener('dblclick', open);
  out.addEventListener('keydown', (k) => { if (k.key === 'Enter' || k.key === ' ') open(k); });
  out.closest('label').addEventListener('click', (e) => { if (e.target === out) e.preventDefault(); }); // a click on the number does not move the slider
}
/* ---------- Back: one step at a time (a country, a state, a language, a clue shown, a comparison), camera included ---------- */
const HIST = []; let histCur = null, histT = 0, restoring = false;
const histKey = () => [S.view, S.sel || '', S.hp ? S.hp.regions.join(',') + '/' + S.hp.towns.join(',') : '', S.cmp ? S.cmp.join(',') : '', !$('#sq').value ? S.hlq || '' : ''].join('|');
function histSnap() {
  const res = $('#sres');
  return {key: histKey(), view: S.view, sel: S.sel, hp: S.hp, hl: S.hl, hw: S.hw, why: S.why, hlq: S.hlq, cmp: S.cmp, q: $('#sq').value,
    res: {h: res.hidden, html: res.innerHTML}, lang: Object.assign({}, LANG_SEL), cam: VIEW && VIEW.camera ? VIEW.camera() : null};
}
function histTrack() { // after the dust settles (several changes can make one step), keep the step we are leaving
  if (restoring) return; clearTimeout(histT);
  histT = setTimeout(() => {
    if (restoring) return; const k = histKey(); if (histCur && k === histCur.key) return;
    if (histCur) { HIST.push(histCur); if (HIST.length > 80) HIST.shift(); }
    histCur = histSnap();
  }, 0);
}
function goBack() {
  const prev = HIST.pop(); if (!prev) { resetAll(); if (VIEW && VIEW.home) VIEW.home(); return; } // nothing to go back to: the whole globe
  restoring = true; clearTimeout(histT); hideTip();
  if (S.cmp && !prev.cmp) closeCompare();
  if (prev.view !== S.view) { S.view = prev.view; mountView(); }
  S.hp = prev.hp; S.hl = prev.hl; S.hw = prev.hw; S.why = prev.why; S.hlq = prev.hlq; S.q = prev.q;
  $('#sq').value = prev.q; $('#sx').hidden = !prev.q; const res = $('#sres'); res.hidden = prev.res.h; res.innerHTML = prev.res.html;
  LANG_SEL = Object.assign({}, prev.lang);
  if (S.sel !== prev.sel) select(prev.sel); else { renderCard(); refresh(); }
  if (prev.cam && VIEW && VIEW.flyCam) setTimeout(() => { VIEW.flyCam(prev.cam); }, 40); // after the country's own flight starts, so this wins
  histCur = prev; setTimeout(() => { restoring = false; }, 60);
}
// the globe button: everything back as it was. The Key Card and comparison close, the search, the clue shown and the language highlight clear
function resetAll() {
  if (S.cmp) closeCompare();
  LANG_SEL = {n: null, i: 0}; hideTip();
  if (searchSet) searchSet(''); S.hl = S.hw = S.why = S.hp = null; S.hlq = '';
  if (S.sel) select(null); else refresh();
}
// liquid glass: with a country open on the globe (desktop), the map fills the page below the top bar, behind the Key Card
const immersive = () => document.querySelector('.body').classList.contains('immersive');
function syncImmersive() { document.querySelector('.body').classList.toggle('immersive', !!S.sel && S.view === 'globe' && !S.landing && !S.cmp && !isMobile()); }
function freeSpace() { // the part of the map not under a panel, in map pixels: {l, r} insets from the left and right
  if (!S.sel) return {l: 0, r: 0};
  if (immersive()) return {l: 12, r: $('#card').offsetWidth + 22}; // the views bar is across the top, so nothing covers the map's left side
  return {l: 0, r: isMobile() && !sideCard() ? 0 : $('#card').offsetWidth + 16};
}
window.addEventListener('resize', () => { const was = immersive(); syncImmersive(); if (was !== immersive() && VIEW && VIEW.update) VIEW.update(); });
function gfiltOpen(on) { // the map filter's menu: opens under its button, the chosen line focused; Esc or a click elsewhere closes it
  const m = $('#gfilt-m'), b = $('#gfilt-b');
  m.hidden = !on; b.setAttribute('aria-expanded', String(on));
  if (on) (m.querySelector('[aria-checked="true"]') || m.querySelector('button')).focus();
}
document.addEventListener('pointerdown', (e) => { if (!$('#gfilt-m').hidden && !e.target.closest('#gfilt')) gfiltOpen(false); });
document.addEventListener('keydown', (e) => {
  const m = $('#gfilt-m'); if (m.hidden) return;
  if (e.key === 'Escape') { e.stopPropagation(); gfiltOpen(false); $('#gfilt-b').focus(); return; }
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); const it = [...m.querySelectorAll('button')], k = it.indexOf(document.activeElement); it.at((k + (e.key === 'ArrowDown' ? 1 : -1) + it.length) % it.length).focus(); }
}, true);
function syncChrome() {
  syncImmersive();
  syncLanding();
  document.querySelectorAll('.tab').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.v === S.view)));
  document.querySelectorAll('.dchip').forEach((b) => b.setAttribute('aria-pressed', String(S.drive === b.dataset.d)));
  $('#fgrp').classList.toggle('on', !!S.drive); $('#fclr').hidden = !S.drive;
  // the map's filter button (desktop): its dot and pressed state say a filter is on; the menu ticks the choice
  document.querySelectorAll('#gfilt-m [data-fd]').forEach((b) => b.setAttribute('aria-checked', String((S.drive || '') === b.dataset.fd)));
  const fb = $('#gfilt-b'); fb.setAttribute('aria-pressed', String(!!S.drive)); fb.querySelector('i').hidden = !S.drive;
  fb.title = S.drive ? `Showing countries that drive on the ${S.drive === 'R' ? 'right' : 'left'} (change or clear)` : 'Filter countries by driving side';
}

/* ---------- selection and views ---------- */
function select(name, opts = {}) {
  if (opts.toggle && name && S.sel === name) name = null; // clicking the open country again closes its card
  S.sel = name;
  if (name) { openCountryData(name); S.landing = false; }
  syncURL(true);
  renderCard();
  refresh();
}
// a click opens a country; Shift-click with a country already open compares the two side by side
const pick = (name, ev) => { if (ev && ev.shiftKey && S.sel && name && S.sel !== name) { openCompare(S.sel, name); return; } select(name, {toggle: true}); };
function refresh() { syncChrome(); if (VIEW && VIEW.update) VIEW.update(); syncLangToPick(); syncPkToPick(); syncURL(false); histTrack(); }
// a state or town picked inside the open country: the Language tile switches to the language spoken there (and back when it is cleared)
let LANG_APPLY = null;
function syncLangToPick() {
  const c = S.sel ? BY.get(S.sel) : null, WL = c ? (window.WELCOME || {})[c.n] || [] : [];
  if (!c || !LANG_APPLY || WL.length < 2 || (S.hp && S.hp.lang)) return;
  const RG = window.REGIONS, T = window.TOWNS;
  let r = null;
  if (S.hp && RG) { if (S.hp.regions.length === 1) r = S.hp.regions[0]; else if (!S.hp.regions.length && S.hp.towns.length === 1 && T && T.r) r = T.r[S.hp.towns[0]]; }
  const R = r != null && r >= 0 ? RG[r] : null;
  if (R && R.c === c.code) { // regions.js's own country field (ISO prefixes differ: GB-WLS for UK, US-PR for PR)
    const hit = (L) => !!L[2] && L[2].split(' ').some((t) => (t.includes('-') ? R.i === t : R.n === t));
    let i = WL.findIndex(hit); if (i < 0) i = 0; // nothing listed for it: the country's main language
    if (i !== LANG_SEL.i || LANG_SEL.st !== R.n) LANG_APPLY(i, R.n);
  } else if (LANG_SEL.st) LANG_APPLY(0, null); // the state was cleared: back to the country's main language
}
function setView(v) {
  if (!VIEWS.some((x) => x[0] === v)) v = 'globe';
  if (v !== S.view) clearGlobeState(); // the Key Card belongs to the Globe tab: another tab closes it and clears every selection
  S.view = v; S.landing = false;
  syncURL(true);
  mountView();
}
// close the Key Card and the comparison; clear the search, the clue shown, the highlights and the language picked
function clearGlobeState() {
  if (S.cmp) closeCompare();
  hideTip(); LANG_SEL = {n: null, i: 0};
  if (searchClear) searchClear();
  S.hl = S.hw = S.why = S.hp = null; S.hlq = ''; S.q = '';
  if (S.sel) { S.sel = null; renderCard(); }
  HIST.length = 0; histCur = null; // Back starts afresh in the new tab
}
function mountView() {
  if (VIEW && VIEW.destroy) VIEW.destroy();
  syncImmersive(); // the page's final layout before the globe is made, so the map starts at its real size
  const host = $('#view'); host.innerHTML = ''; hideTip();
  host.classList.toggle('fill', S.view === 'globe'); host.scrollTop = 0;
  $('#stage').classList.toggle('on-globe', S.view === 'globe');
  setTimeout(showActiveTab, 0);
  VIEW = mountScreen(S.view, host);
  if (S.view === 'globe') wirePctEdit();
  renderCard();
  syncChrome();
  if (VIEW.update) VIEW.update();
  syncURL(false);
}

/* ---------- address bar: every view, country, comparison, search and filter has its own link ---------- */
// #globe/jp?vs=jp,kr&q=Kerala&side=l  (no hash at all = the start screen). Opening a view, a country or a comparison adds a
// history step, so the browser's Back button walks back through them; typing in the search line or the driving-side chips
// only rewrite the current step.
let urlMute = 0;
const codeOf = (n) => { const c = BY.get(n); return c ? c.code.toLowerCase() : ''; };
const byCode = (k) => { const c = k && BYC.get(String(k).toUpperCase()); return c ? c.n : null; };
function stateHash() {
  if (S.landing) return '';
  let h = '#' + S.view + (S.sel ? '/' + codeOf(S.sel) : '');
  const p = [];
  if (S.cmp) p.push('vs=' + S.cmp.map(codeOf).join(','));
  if (S.view === 'globe' && S.q && S.q.trim()) p.push('q=' + encodeURIComponent(S.q.trim()));
  if (S.drive) p.push('side=' + S.drive.toLowerCase());
  return p.length ? h + '?' + p.join('&') : h;
}
function syncURL(push) {
  if (urlMute) return;
  const h = stateHash(); if (location.hash === h || (!h && !location.hash)) return;
  try { history[push ? 'pushState' : 'replaceState'](null, '', h || location.pathname + location.search); } catch (e) { /* sandboxed frame */ }
}
function readURL() {
  const raw = location.hash.slice(1), qi = raw.indexOf('?');
  const path = qi < 0 ? raw : raw.slice(0, qi), P = new URLSearchParams(qi < 0 ? '' : raw.slice(qi + 1));
  const [v, k] = path.split('/');
  const vs = [...new Set((P.get('vs') || '').split(',').map(byCode).filter(Boolean))].slice(0, 4);
  const twins = vs.length === 2 && v !== 'look-alikes' && TW.some((t) => vs.includes(t.a.n) && vs.includes(t.b.n)); // an older link to a look-alike pair opens it in Look-alikes
  return {landing: !v || v === 'home', view: twins ? 'look-alikes' : VIEWS.some((x) => x[0] === v) ? v : 'globe', sel: twins ? null : byCode(k), q: P.get('q') || '',
    drive: {l: 'L', r: 'R'}[(P.get('side') || '').toLowerCase()] || null, cmp: (v === 'look-alikes' && vs.length) || vs.length === 2 ? vs : null};
}
function applyURL() { // put the page in the state the address bar describes (first load, Back, Forward, a pasted link)
  const u = readURL();
  urlMute++;
  try {
    S.drive = u.drive;
    if (u.view !== S.view || !VIEW) { S.view = u.view; mountView(); }
    if (searchSet && (u.q || '') !== ($('#sq').value || '').trim()) searchSet(u.q);
    if (u.sel !== S.sel) { S.sel = u.sel; if (u.sel) openCountryData(u.sel); renderCard(); }
    S.cmp = u.cmp; renderCompare();
    S.landing = false; // 17 Dec: the start screen (welcome and suggested activities) is parked; the Globe opens straight away (see Dev/IDEAS.md, start-screen)
    if (S.landing && VIEW && VIEW.home) VIEW.home();
    refresh();
    if (/^#(table|games)(?=$|[/?])/.test(location.hash)) history.replaceState(history.state, '', stateHash() || '#globe'); // the Table view was removed on 15 Dec, the Games tab parked on 14 Dec: the address bar shows where the link landed
  } finally { urlMute--; }
}
try { localStorage.removeItem('geo.practice.v1'); } catch (e) { /* storage off */ } // the old drawings quiz's record; the new Practice keeps geo.play.v1

/* ---------- tooltip ---------- */
const tip = $('#tip');
function hideTip() { tip.hidden = true; tip.dataset.for = ''; tip.classList.remove('tip-ph'); }
function showTip(html, ev) { // beside the pointer
  tip.classList.remove('tip-ph'); tip.innerHTML = html; tip.hidden = false;
  const tw = tip.offsetWidth, th = tip.offsetHeight;
  let x = ev.clientX + 14, y = ev.clientY + 16;
  if (x + tw > innerWidth - 6) x = ev.clientX - tw - 14;
  if (y + th > innerHeight - 6) y = innerHeight - th - 6;
  tip.style.left = Math.max(6, x) + 'px'; tip.style.top = Math.max(6, y) + 'px';
}
function showTipSide(el, html) { // a Plonk It photo: large, beside the Key Card (left of it on desktop, above the sheet on phones)
  tip.classList.add('tip-ph'); tip.innerHTML = html; tip.hidden = false;
  const r = el.getBoundingClientRect(), k = $('#card').getBoundingClientRect(), tw = tip.offsetWidth, th = tip.offsetHeight;
  let x = k.left - tw - 12, y = clamp(r.top + r.height / 2 - th / 2, 6, innerHeight - th - 6);
  if (x < 6) { x = clamp(r.left + r.width / 2 - tw / 2, 6, innerWidth - tw - 6); y = k.top - th - 8 >= 6 ? k.top - th - 8 : Math.max(6, r.top - th - 6); }
  tip.style.left = x + 'px'; tip.style.top = y + 'px';
}
function showTipBeside(el, html) { // a large photo beside an element: left of it if there is room, else right, else above or below
  tip.classList.add('tip-ph'); tip.innerHTML = html; tip.hidden = false;
  const r = el.getBoundingClientRect(), tw = tip.offsetWidth, th = tip.offsetHeight;
  let x = r.left - tw - 10, y = clamp(r.top + r.height / 2 - th / 2, 6, innerHeight - th - 6);
  if (x < 6) x = r.right + 10;
  if (x + tw > innerWidth - 6) { x = clamp(r.left + r.width / 2 - tw / 2, 6, innerWidth - tw - 6); y = r.top - th - 8 >= 6 ? r.top - th - 8 : Math.min(innerHeight - th - 6, r.bottom + 8); }
  tip.style.left = x + 'px'; tip.style.top = y + 'px';
}
function showTipFor(el, html) { // under (or over) an element
  tip.classList.remove('tip-ph'); tip.innerHTML = html; tip.hidden = false;
  const r = el.getBoundingClientRect(), tw = tip.offsetWidth, th = tip.offsetHeight;
  let y = r.bottom + 6; if (y + th > innerHeight - 6) y = Math.max(6, r.top - th - 6);
  const x = clamp(r.left + r.width / 2 - tw / 2, 6, innerWidth - tw - 6);
  tip.style.left = x + 'px'; tip.style.top = y + 'px';
}

const BUILD = window.UNIT_TOPO && window.UNIT_TOPO.build;
const addScript = (src) => new Promise((ok, no) => { const el = document.createElement('script'); el.src = src; el.onload = ok; el.onerror = no; document.head.appendChild(el); });
const loadStamped = (file, fresh) => addScript(file + '?v=' + BUILD).then(() => (fresh() ? null : addScript(file + '?v=' + BUILD + '-' + Date.now())))
  .then(() => { if (!fresh()) throw new Error(file + ' is from another build'); });
// Look-alikes and Study load their own script the first time they open. The addresses sit in index.html
// (<template id="screen-scripts">), so the publishing step stamps them with ?v= like every other file.
const SCREEN_P = {};
function loadScreen(name) {
  if (!SCREEN_P[name]) {
    const t = document.getElementById('screen-scripts'), s = t && t.content.querySelector(`script[data-screen="${name}"]`);
    SCREEN_P[name] = s ? addScript(s.getAttribute('src')) : Promise.reject(new Error('no script for ' + name));
    SCREEN_P[name].catch(() => { delete SCREEN_P[name]; }); // a failed fetch (offline): the next visit to the screen tries again
  }
  return SCREEN_P[name];
}
function mountScreen(v, host) {
  const mount = v === 'globe' ? mountGlobe : v === 'practice' ? window.mountPractice
    : v === 'study' ? (typeof mountStudy === 'function' ? mountStudy : null) : (typeof mountTwins === 'function' ? mountTwins : null);
  if (mount) return mount(host);
  const wait = {update() {}}; // until the screen's script has loaded
  loadScreen(v === 'study' ? 'study' : 'lookalikes').then(() => { if (S.view === v && VIEW === wait) mountView(); }).catch(() => {});
  return wait;
}
const extraFresh = () => !window.WORLD_EXTRA || window.WORLD_EXTRA.build === BUILD;
let regionsP = null, placesStarted = false;
function loadRegionNames() {
  return regionsP || (regionsP = loadStamped('shared/geo/regions.js', () => window.REGIONS_BUILD === BUILD && extraFresh())
    .catch(() => { console.warn('Map files are from different builds; regions and towns are switched off.'); window.REGIONS = undefined; }));
}
function openCountryData(n) { loadRegionNames(); if (n) GEO.load(n); } // a country was opened (n): its region names and lines
// The search line's index: region names, and every town's name, other names, country and size (places_lite.js). Where the towns
// are comes country by country (towns/<CC>.js), when one is shown: see placesFor.
function loadPlaces() {
  if (placesStarted) return; placesStarted = true;
  Promise.all([loadRegionNames(), loadStamped('shared/geo/places_lite.js', () => window.TOWNS_BUILD === BUILD).catch(() => { window.TOWNS = undefined; })]).then(() => {
    const T = window.TOWNS;
    if (!window.REGIONS || !T) { window.REGIONS = undefined; window.TOWNS = undefined; return; }
    T.x = new Float64Array(T.n.length).fill(NaN); T.y = new Float64Array(T.n.length).fill(NaN); // not known yet
    return CLUES.attachAsync(window.REGIONS, T).then(() => { if (searchReapply) searchReapply(); });
  }).catch(() => {});
}
const TOWN_P = new Map(), townFailed = new Set(); // country code -> its towns' positions, on their way
function loadTowns(cc) { // resolves when they are in, or when they could not be fetched (asked for again after 15 s)
  if (!TOWN_P.has(cc)) {
    const file = () => (window.TOWN_XY || {})[cc];
    TOWN_P.set(cc, loadStamped(`shared/geo/towns/${cc}.js`, () => !!file() && file().build === BUILD).then(() => {
      const T = window.TOWNS, k = T.cc.indexOf(cc), {x, y} = file(); let j = 0; // in the order of the town numbers
      T.c.forEach((c, id) => { if (c === k) { T.x[id] = x[j]; T.y[id] = y[j++]; } });
      delete window.TOWN_XY[cc];
    }).catch(() => { townFailed.add(cc); setTimeout(() => { townFailed.delete(cc); TOWN_P.delete(cc); }, 15000); }));
  }
  return TOWN_P.get(cc);
}
// What the map still needs to draw or frame these places ({regions, towns}): null when it has everything, else a promise (at most 6 s)
function placesFor(pl) {
  const R = window.REGIONS, T = window.TOWNS, w = []; if (!pl) return null;
  if (R) new Set(pl.regions.map((id) => R[id].c)).forEach((cc) => { const c = BYC.get(cc); if (c && GEO.wants(c.n)) w.push(GEO.load(c.n)); });
  if (T) new Set(pl.towns.filter((id) => !Number.isFinite(T.x[id])).map((id) => T.cc[T.c[id]])).forEach((cc) => { if (!townFailed.has(cc)) w.push(loadTowns(cc)); });
  return w.length ? Promise.race([Promise.all(w), new Promise((ok) => setTimeout(ok, 6000))]) : null;
}


/* ---------- sign-in placeholder ---------- */
// Not wired to Google yet: the button only explains what sign-in will do. Progress stays in localStorage (see README, Known gaps).
(() => {
  const b = document.getElementById('sgn'), pop = document.getElementById('sgn-pop');
  if (!b || !pop) return;
  const set = (on) => { pop.hidden = !on; b.setAttribute('aria-expanded', on); };
  b.onclick = (e) => { e.stopPropagation(); set(pop.hidden); };
  document.addEventListener('click', (e) => { if (!pop.hidden && !pop.contains(e.target)) set(false); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') set(false); });
})();

/* ---------- phones: one row of tabs that slides sideways (views, then Sign in, GeoGuessr and About), search and filter below ---------- */
const PHONE = window.LAYOUT ? window.LAYOUT.phone : window.matchMedia('(max-width: 760px)'); // the mobile layout (shared/engine/layout.js)
function placeChrome() {
  const side = $('.side'), nav = $('#tabs'), extra = [$('.sgn'), $('#info')], ttl = $('#ttl');
  let slide = $('#mslide');
  // the title: first item of the desktop top bar; on phones it goes back above the view (where the phone styles hide it)
  if (ttl) { if (PHONE.matches) { if (ttl.parentNode !== $('#stage')) $('#stage').prepend(ttl); } else if (ttl.parentNode !== side) side.prepend(ttl); }
  if (PHONE.matches) {
    if (!slide) { slide = document.createElement('div'); slide.className = 'mslide'; slide.id = 'mslide'; side.prepend(slide); }
    slide.append(nav, $('#t3d'), ...extra);
  } else if (slide) { // back from the phone layout: Sign in and About first, so the views can go before Sign in
    extra.forEach((x) => side.insertBefore(x, $('#about')));
    side.insertBefore(nav, $('.sgn')); side.insertBefore($('#t3d'), $('.sgn'));
    slide.remove();
  }
  if (!PHONE.matches && nav.previousElementSibling !== ttl) ttl.after(nav); // desktop bar: views first (left), then search, Sign in and About (right)
}
function showActiveTab() { // keep the current view's tab in sight in the sliding row
  if (!PHONE.matches) return;
  const t = document.querySelector('#tabs .tab[aria-selected="true"]'), sl = $('#mslide');
  if (t && sl) sl.scrollTo({left: Math.max(0, t.offsetLeft - (sl.clientWidth - t.offsetWidth) / 2), behavior: 'smooth'});
}
