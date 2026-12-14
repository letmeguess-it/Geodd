(() => {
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
// continents (from Plonk It's guide index) and the 50 most-played countries; used by Look-alikes, Practice and Study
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

const draw = (kind, spec) => { const s = geo2d.svg(kind, spec); return s ? `<div class="draw draw-${kind}">${s}</div>` : ''; };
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
   view: (c) => draw('plate', c.ps), cap: (c) => (c.plate || '').replace(/^[^:]+:\s*/, '')},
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
   view: (c) => draw('bollard', c.bo), cap: (c) => c.bot || c.bos || ''},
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
   view: (c) => draw('pole', c.po), cap: (c) => c.pot || c.pos || ''},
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
   view: (c) => draw('road', c.ro), cap: (c) => roadDesc(c)},
  {id: 'warn', label: 'Warning signs', cats: [
    {id: 'white', label: 'White triangle, red border', hue: 0, pat: 0},
    {id: 'yellow', label: 'Triangle on yellow', hue: 1, pat: 0},
    {id: 'diamond', label: 'Yellow diamond', hue: 2, pat: 0}],
   cls: (c) => ({'tri-white': 'white', 'tri-yellow': 'yellow', 'diamond-yellow': 'diamond'}[c.rO.warn] || null),
   view: (c) => draw('road', c.ro), cap: (c) => roadDesc(c)}
];
const LBY = Object.fromEntries(LENSES.map((l) => [l.id, l]));
LENSES.forEach((l) => { l.catById = Object.fromEntries(l.cats.map((k) => [k.id, k])); });
const catOf = (lens, c) => { const k = lens.cls(c); return k ? lens.catById[k] : null; };
const swHTML = (cat) => `<span class="sw ${cat ? `h${cat.hue} p${cat.pat}` : 'nd'}"></span>`;

/* ---------- state ---------- */
const S = {view: 'globe', sel: null, hover: null, drive: null, tsort: {col: 0, dir: 1}, q: '', hl: null, hw: null, hlq: '', why: null, hp: null, cmp: null, landing: false}; // cmp: two country names side by side; landing: the start screen is showing // hp: the regions and towns a search points to // hl: countries a search points to, hw: weaker matches
const VIEWS = [['globe', 'Globe'], ['study', 'Study'], ['look-alikes', 'Look-alikes'], ['table', 'Table'], ['practice', 'Practice']];
const sideOf = (c) => (c.side === 'L' ? 'L' : 'R');
const matches = (c) => !S.drive || sideOf(c) === S.drive;
const level = (c) => (!matches(c) ? 0 : !S.hl ? 2 : S.hl.has(c.n) ? 2 : (S.hw && S.hw.has(c.n)) ? 1 : 0); // 2 full, 1 half, 0 dimmed
const CARD_W = 537; // card width (521 px since 14 Dec, 40% wider) plus its margin
const isMobile = () => (window.LAYOUT ? window.LAYOUT.mobile : window.matchMedia('(max-width:760px)').matches); // the layout picked by shared/engine/layout.js
const reduceMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const strip = (c, t) => String(t || '').replace(new RegExp('^' + c.short.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ':\\s*'), '');
let VIEW = null; // mounted view {update, destroy?}

/* ---------- header ---------- */
const ic = (d) => `<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const REPO_URL = 'https://github.com/letmeguess-it/Geoguessr';
const TAB_ICON = { // small line icons for the sidebar
  code: ic('<path d="M7 6 3 10l4 4M13 6l4 4-4 4"/>'),
  globe: ic('<circle cx="10" cy="10" r="7.5"/><ellipse cx="10" cy="10" rx="3.3" ry="7.5"/><path d="M2.8 7.5h14.4M2.8 12.5h14.4"/>'),
  study: ic('<path d="M3 5.5 10 3l7 2.5-7 2.5z"/><path d="M6 7v4.5c0 1.3 1.8 2.5 4 2.5s4-1.2 4-2.5V7"/><path d="M17 5.5v5"/>'),
  'look-alikes': ic('<circle cx="6.5" cy="10" r="3.5"/><circle cx="13.5" cy="10" r="3.5"/>'),
  table: ic('<rect x="3" y="4" width="14" height="12" rx="1.5"/><path d="M3 8h14M3 12h14M8 8v8"/>'),
  practice: ic('<path d="M10 3v2M10 15v2M3 10h2M15 10h2"/><circle cx="10" cy="10" r="4.5"/><circle cx="10" cy="10" r="1.3"/>')};
function buildChrome() {
  const nR = C.filter((c) => sideOf(c) === 'R').length, nL = C.length - nR;
  $('#tabs').innerHTML = VIEWS.map(([id, l]) => `<button class="tab" role="tab" data-v="${id}" aria-selected="false" title="${esc(l)}">${TAB_ICON[id] || ''}<span>${l}</span></button>`
    + (id === 'table' ? `<a class="tab tab-link" href="${REPO_URL}" target="_blank" rel="noopener noreferrer" title="Source code on GitHub (opens in a new tab)" aria-label="GitHub (opens in a new tab)">${TAB_ICON.code}<span>GitHub</span><span class="ext" aria-hidden="true">↗</span></a>` : '')).join('');
  const on3d = (() => { try { return localStorage.getItem('geo.3d.v1') === '1'; } catch (e) { return false; } })();
  $('#t3d').innerHTML = `${ic('<path d="M10 2.8 16.4 6.4v7.2L10 17.2l-6.4-3.6V6.4z"/><path d="M3.6 6.4 10 10l6.4-3.6M10 10v7.2"/>')}<span>3D view</span><span class="sw" aria-hidden="true"></span>`;
  $('#t3d').setAttribute('aria-pressed', String(on3d));
  $('#gfilt-m').innerHTML = `<b>Show countries that drive on</b><button type="button" role="menuitemradio" data-fd="" aria-checked="true">Both sides <span class="n">${C.length}</span></button><button type="button" role="menuitemradio" data-fd="R" aria-checked="false">The right <span class="n">${nR}</span></button><button type="button" role="menuitemradio" data-fd="L" aria-checked="false">The left <span class="n">${nL}</span></button>`;
  $('#drive').innerHTML = `<button class="dchip" data-d="R" aria-pressed="false" title="Show only right-hand traffic">Right <span class="n">${nR}</span></button><button class="dchip" data-d="L" aria-pressed="false" title="Show only left-hand traffic">Left <span class="n">${nL}</span></button>`;
  $('#about').innerHTML = `<p><b>How to use</b>: drag the map, zoom with + / −, the scroll wheel or a pinch, click a country to open its Key Card. Hover a drawing in the card for the details.</p>
    <p><b>Photos</b>: a Key Card's Clues tab shows the photos and notes from the country's Plonk It guide, one sub-tab per clue (plates, bollards, poles, road lines, signs and more). Hover or tap a photo for a larger view and its note; click it to open the guide on Plonk It. A country without a guide keeps our drawings. The Photos tab, next to Routes, links to more real photos on Plonk It, Geometas and GeoCoach.</p>
    <p>The map's colours show the land at a glance: forests green, deserts sand, seas blue, ice pale, mountains brown with white peaks (Map layers button, bottom left: Terrain, Rivers, Biomes and more, each with its own switch). Land colours far out come from climate zones, so they are approximate. Hover a country to see whether it is on the sheet; the filter button at the top left of the map greys out the countries that drive on the other side. Click a country and, once it is big enough on screen, its regions appear: hover one to see its name and ISO code; pick a state to see its districts, each with its own calling code where known (≈ marks the code of a nearby town). Type something you read (a street word, letter, route, region, town, phone area code or .domain) in the search line and the countries it could be light up on the globe. A region gets its outline and a town gets a dot. Press / to jump to the search line.</p>
    <p><b>Compare</b> puts two countries side by side and marks the rows where they differ: press ⇄ on a Key Card, Compare on a look-alike pair or after a wrong Practice answer, or Shift-click a second country. Every view, country and comparison has its own link, so you can share it, and the browser's Back button steps back through them. The title brings you back to the start screen.</p>
    <p><b>Study</b> is a learning path in ten steps, from driving side and scripts to poles, bollards and look-alike pairs; each step opens the matching drill. <b>Look-alikes</b> lists the confusable pairs for every continent.</p>
    <p><b>Practice</b> quizzes you on the clues: a pole, bollard, plate, road-line drawing or a language sample, and four countries to choose from (keys 1 to 4, Enter for the next one). Wrong options are look-alikes and neighbours. Questions you miss come back sooner; progress is saved in this browser only. The <b>3D</b> button on the map (above Terrain) tilts the map as you zoom in and raises mountains and buildings.</p>
    <p>Data: your Geoguessr learning sheet (${C.length} countries, snapshot ${esc(D.snapshot)}) and the Beginner, Amateur and Pro cheatsheets. Script and plate groupings are derived from those sheets. Borders: Natural Earth (public domain). Regions and districts: Natural Earth (public domain) and geoBoundaries (Runfola et al. 2020), each country's outlines under their own source licence (CC BY, ODbL, CC BY-SA, national open licences; <a href="${REPO_URL}/blob/main/data/csv/Boundary%20Licences.csv" target="_blank" rel="noopener">list by country</a>), brought up to the current provinces and matched to the sheet's region list. District calling codes: libphonenumber (Apache 2.0). Terrain: Terrain Tiles by Mapzen on AWS Open Data: United States 3DEP and global GMTED2010 and SRTM terrain data courtesy of the U.S. Geological Survey; global ETOPO1 terrain data U.S. National Oceanic and Atmospheric Administration; and national data from Australia, Austria, Canada, the EU, Mexico, New Zealand, Norway and the UK (<a href="https://github.com/tilezen/joerd/blob/master/docs/attribution.md" target="_blank" rel="noopener">full credits</a>). Towns: GeoNames (CC BY 4.0). Extra country names in their official languages: Unicode CLDR (Unicode License v3); extra region names: Wikidata (CC0). Region capitals checked against Wikidata (CC0) and <a href="https://simplemaps.com/data/world-cities" target="_blank" rel="noopener noreferrer">SimpleMaps World Cities</a> (CC BY 4.0). Map: © OpenStreetMap contributors, tiles from OpenFreeMap (OpenMapTiles), drawn with MapLibre GL (BSD); place search beyond our town list by Photon (komoot) on OpenStreetMap data; land colours from the Köppen-Geiger climate map (Rubel et al. 2016, via kgcpy, BSD). Flags: country-flag-icons (MIT). Flags and clue drawings are simplified.</p>
    <p id="layer-credits"${window.CREDITS && CREDITS.aboutHTML() ? '' : ' hidden'}>${window.CREDITS ? CREDITS.aboutHTML() : ''}</p>
    ${window.TIER ? `<p><label for="tier-sel"><b>Map imagery</b></label>: <select id="tier-sel" class="tier-sel" aria-describedby="tier-why"></select> <small id="tier-why"></small></p>` : ''}
    <p><b>Unofficial fan project</b>, not affiliated with or endorsed by GeoGuessr. Much of the data was drafted with AI and then curated, so double-check anything important. Privacy: your progress stays in this browser; what you type in the search goes to Photon (komoot) to find places, and the map asks OpenFreeMap (streets) and AWS (terrain) for the area on screen.</p>`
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
    why.textContent = i.pref === 'auto' ? `Chosen because ${i.why}. Used by the Satellite and Night views (next update).` : 'Your choice, remembered in this browser. Used by the Satellite and Night views (next update).';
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
  return {l: 0, r: isMobile() ? 0 : $('#card').offsetWidth + 16};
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
  if (name) { openCountryData(); S.landing = false; }
  syncURL(true);
  renderCard();
  refresh();
}
// a click opens a country; Shift-click with a country already open compares the two side by side
const pick = (name, ev) => { if (ev && ev.shiftKey && S.sel && name && S.sel !== name) { openCompare(S.sel, name); return; } select(name, {toggle: true}); };
function refresh() { syncChrome(); if (VIEW && VIEW.update) VIEW.update(); syncLangToPick(); syncURL(false); histTrack(); }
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
  VIEW = ({globe: mountGlobe, study: mountStudy, 'look-alikes': mountTwins, table: mountTable, practice: mountPractice}[S.view])(host);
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
  const vs = (P.get('vs') || '').split(',').map(byCode).filter(Boolean);
  return {landing: !v || v === 'home', view: VIEWS.some((x) => x[0] === v) ? v : 'globe', sel: byCode(k), q: P.get('q') || '',
    drive: {l: 'L', r: 'R'}[(P.get('side') || '').toLowerCase()] || null, cmp: vs.length === 2 && vs[0] !== vs[1] ? vs : null};
}
function applyURL() { // put the page in the state the address bar describes (first load, Back, Forward, a pasted link)
  const u = readURL();
  urlMute++;
  try {
    S.drive = u.drive;
    if (u.view !== S.view || !VIEW) { S.view = u.view; mountView(); }
    if (searchSet && (u.q || '') !== ($('#sq').value || '').trim()) searchSet(u.q);
    if (u.sel !== S.sel) { S.sel = u.sel; if (u.sel) openCountryData(); renderCard(); }
    S.cmp = u.cmp; renderCompare();
    S.landing = u.landing && !u.sel && !u.cmp && !u.q;
    if (S.landing && VIEW && VIEW.home) VIEW.home();
    refresh();
  } finally { urlMute--; }
}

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
function showTipFor(el, html) { // under (or over) an element
  tip.classList.remove('tip-ph'); tip.innerHTML = html; tip.hidden = false;
  const r = el.getBoundingClientRect(), tw = tip.offsetWidth, th = tip.offsetHeight;
  let y = r.bottom + 6; if (y + th > innerHeight - 6) y = Math.max(6, r.top - th - 6);
  const x = clamp(r.left + r.width / 2 - tw / 2, 6, innerWidth - tw - 6);
  tip.style.left = x + 'px'; tip.style.top = y + 'px';
}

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

/* Geometry. geo.js holds the 2,100 region shapes of the covered countries in ONE topology, so every border is stored once:
   countries are merged from their regions, the lines between regions are the arcs two regions share. world.js is the whole world (50 m) underneath.
   Every point also says how coarse a view may still skip it (levels 0 to 4), so a zoomed-out globe draws a few thousand points, not a few hundred thousand.
   The drawing itself is in globe.js (canvas): points are unit vectors made once, a frame only multiplies them by the rotation. */
const GEO = (() => {
  const FG = window.FastGlobe;
  const UT = new FG.Topo(window.UNIT_TOPO), WT = new FG.Topo(window.WORLD_TOPO), TOP = UT.TOP;
  // geo_lite.js holds countries only (each one's outline, its region count in properties.n); the regions themselves
  // (geometries and the lines between them) come with geo.js, fetched when a country is opened, the search is used or the view zooms in close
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
  // the page starts from geo_lite.js (every level but the finest); geo.js, with every point, is fetched once the page is up
  // (or as soon as the view is zoomed in far enough to need it) and decoded in small slices, then swapped in
  let lite = !!window.UNIT_TOPO.lite, fullState = 0; const onFull = [];
  const loadFull = () => {
    if (!lite || fullState) return; fullState = 1;
    const build = window.UNIT_TOPO.build, el = document.createElement('script');
    el.src = 'shared/geo/geo.js?v=' + build;
    el.onload = () => {
      const t = window.UNIT_TOPO;
      if (!t || t.lite || t.build !== build) { fullState = 3; return; }
      UT.upgrade(t).then(() => {
        lite = false; fullState = 2; t.arcs = null; // the decoded copy is all the page needs
        if (nat) addRegions(t.objects.u.geometries);
        const recap = (sh) => { if (!sh) return; sh.ringCap.forEach((c, i) => c.splice(0, 6, ...UT.capOf(sh.rings[i]))); sh.cap.splice(0, 6, ...UT.capOf(Array.from(sh.border.length ? sh.border : sh.inner))); };
        cShape.forEach(recap); rShape.forEach(recap); rGeo.clear(); regionLists.clear();
        onFull.forEach((f) => f());
      }).catch(() => { fullState = 3; });
    };
    el.onerror = () => { fullState = 3; };
    document.head.appendChild(el);
  };
  return {
    UT, WT, TOP, info, countryShape, countryGeoms: (n) => byCountry.get(n) || [], baseGeoms: (i) => [worldGeoms[i]], regionShape, baseShape, regionGeom, innerOf, loadFull, onFull, isLite: () => lite,
    levelFor: (rpx) => UT.levelFor(rpx), hasRegions: () => byRegion.size > 0,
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
    const X = {$, esc, GEO, C, BY, BYC, S, MICRO, LABEL_AT, GLOBE_HOME, MICRO_AREA, REGION_PX, CARD_W, CLUES, sideOf, level, pick, select, hideTip, showTip, openCountryData, isMobile, reduceMotion, clamp, immersive, freeSpace, resetAll, goBack, onCam: (k) => { if (histCur && !restoring) histCur.cam = k; }, pickRegion: (id) => { if (searchRegion) searchRegion(id); },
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
  const tipPlace = (d) => { const i = CLUES.pinfo(d.kind, d.id), c = BYC.get(d.code); return `<div class="h">${c ? `<span class="fl">${c.flag}</span>` : ''}${esc(d.name)}</div><div class="tp">${d.kind === 'region' ? 'Region' : 'Town'} · ${esc(i ? i.sub : '')}${i && i.area && d.kind === 'town' ? ' · ☎ ' + esc(i.area) : ''}</div>`; }; // no calling code on a state, no population
  function buildPlaces() {
    plFor = S.hp; const R = window.REGIONS, T = window.TOWNS;
    plD = {regions: [], towns: []};
    if (S.hp && R && T) {
      plD.regions = S.hp.regions.map((id) => { const r = R[id]; return {kind: 'region', id, name: r.n, code: r.c, ll: [r.x, r.y], sh: GEO.regionShape(id)}; });
      plD.towns = S.hp.towns.map((id) => ({kind: 'town', id, name: T.n[id], code: T.cc[T.c[id]], ll: [T.x[id], T.y[id]], pop: T.p[id]}));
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
    if (GEO.levelFor(s) >= GEO.TOP && GEO.isLite()) GEO.loadFull(); // zoomed in far: fetch the finest borders now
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
    const lined = (d) => d.own && d.n === S.sel && d.nreg > 1 && d.rad * s > REGION_PX && GEO.hasRegions();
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
    const f = freeSpace(), room = isMobile() ? Math.min(GW, GH - 2 * wantShift().y) / 2 : immersive() ? Math.min(GW - f.l - f.r, GH) / 2 : Math.min(GW - 2 * wantShift().x, GH) / 2; // pixels from the centre of the free space to its nearest edge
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
  function setHover(n) { if (S.hover !== n) { S.hover = n; schedule(); } }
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
  let lastHit = null, intent = 0;
  cv.addEventListener('pointermove', (e) => {
    if (dragging || pinch || e.pointerType === 'touch') return;
    const [x, y] = local(e), h = hitAt(x, y); lastHit = h;
    cv.classList.toggle('pt', !!h && h.k !== 'base');
    if (!h || (h.k !== 'mk' && h.k !== 'set')) { clearTimeout(intent); intent = 0; }
    if (!h) { setHover(null); setRegion(null); hideTip(); return; }
    if (h.k === 'mk' || h.k === 'set') {
      if (!intent) intent = setTimeout(openCountryData, 500); // resting on a country: fetch the region data now, so it is there when it is opened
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
  const onFull = () => { if (!dead) { plFor = undefined; paint(); } }; GEO.onFull.push(onFull); // region shapes for searched regions arrive with geo.js
  // arrival: spin in from the Americas on the first visit
  shiftTarget = wantShift(); shift = {x: shiftTarget.x, y: shiftTarget.y};
  if (!GLOBE_SEEN && !S.sel && !reduceMotion()) { rot = [95, -12, 0]; K = 0.9; render(); fly(-GLOBE_HOME[0], -GLOBE_HOME[1], 1, 1900); }
  if (!GLOBE_SEEN) msg(window.matchMedia('(pointer: coarse)').matches ? 'Drag to turn · pinch to zoom · tap a country' : 'Drag to rotate · click a country · Ctrl/⌘ + scroll to zoom', 6500);
  GLOBE_SEEN = true;
  let ro = null;
  if (window.ResizeObserver) { ro = new ResizeObserver(() => { if (wrap.clientWidth !== lastW || wrap.clientHeight !== lastH) { layout(); shiftTarget = wantShift(); shift = {x: shiftTarget.x, y: shiftTarget.y}; render(); } }); ro.observe(wrap); }
  let focused = false; // true while the globe is zoomed to fit search results
  function focusOn(names, pl) { // turn and zoom so every match is in view: regions and towns when there are some, else countries
    const pts = [];
    if (pl) {
      const R = window.REGIONS, T = window.TOWNS;
      pl.regions.forEach((id) => { const g = GEO.regionGeom(id); if (g) { const [[w, so], [e, n]] = d3.geoBounds(g); pts.push([w, so], [e, n], [w, n], [e, so]); } else pts.push([R[id].x, R[id].y]); });
      pl.towns.forEach((id) => pts.push([T.x[id], T.y[id]]));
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

/* ---------- TABLE ---------- */
function mountTable(host) {
  const cols = [
    {h: 'Country', v: (c) => c.short},
    {h: 'Drives', v: (c) => (sideOf(c) === 'L' ? 'Left' : 'Right')},
    ...[['Plate', 'plate'], ['Script', 'script'], ['Bollards', 'boll'], ['Poles', 'pole'], ['Road lines', 'road'], ['Signs', 'warn']].map(([h, id]) => ({h, lens: LBY[id], v: (c) => { const k = catOf(LBY[id], c); return k ? k.label : '~'; }}))
  ];
  host.innerHTML = `<table class="tb"><thead><tr>${cols.map((c, i) => `<th data-c="${i}" scope="col">${esc(c.h)} <span class="muted" data-a="${i}"></span></th>`).join('')}</tr></thead><tbody></tbody></table>`;
  const tb = $('tbody', host);
  function fill() {
    const col = cols[S.tsort.col], dir = S.tsort.dir;
    const rows = C.filter(matches).sort((a, b) => dir * col.v(a).localeCompare(col.v(b), 'en') || a.short.localeCompare(b.short));
    tb.innerHTML = rows.map((c) => `<tr data-n="${esc(c.n)}" class="${S.sel === c.n ? 'sel' : ''}"><td><div class="cn-name"><span class="fl">${c.flag}</span>${esc(c.short)} <span class="dom">${esc(c.dom)}</span></div></td><td>${sideOf(c) === 'L' ? 'Left' : 'Right'}</td>${cols.slice(2).map((cl) => { const k = catOf(cl.lens, c); return `<td class="${k ? '' : 'muted'}">${esc(k ? k.label : '–')}</td>`; }).join('')}</tr>`).join('');
    tb.querySelectorAll('tr').forEach((r) => { r.onclick = (e) => pick(r.dataset.n, e); });
    host.querySelectorAll('[data-a]').forEach((a) => { a.textContent = Number(a.dataset.a) === S.tsort.col ? (dir > 0 ? '▲' : '▼') : ''; });
  }
  host.querySelectorAll('th').forEach((th) => { th.onclick = () => { const i = Number(th.dataset.c); S.tsort = {col: i, dir: S.tsort.col === i ? -S.tsort.dir : 1}; fill(); }; });
  return {update: fill};
}

/* ---------- LOOK-ALIKES ---------- */
const KIND_LABEL = {script: 'Script & words', plate: 'Number plates', boll: 'Bollards', pole: 'Utility poles', road: 'Road lines', car: 'Google car'};
let TW_REGION = null; // the continent chosen in Look-alikes, kept while the page is open
function mountTwins(host) {
  const order = ['Europe', 'Asia', 'Africa', 'Americas', 'Oceania', 'All'];
  const inR = (t, r) => r === 'All' || regionOf(t.a) === r || regionOf(t.b) === r;
  const count = (r) => TW.filter((t) => inR(t, r)).length;
  if (!TW_REGION) { const sc = S.sel && find(S.sel); TW_REGION = sc && count(regionOf(sc)) ? regionOf(sc) : 'Europe'; }
  host.innerHTML = `<div class="twv">
    <div class="tw-bar" role="group" aria-label="Continent">${order.map((r) => `<button class="chip tw-r" data-r="${r}" aria-pressed="false">${r}<span class="n">${count(r)}</span></button>`).join('')}</div>
    <div class="tw-main"><div class="tw-graph"><svg id="gsvg" role="img" aria-label="Network of look-alike countries"></svg><div class="tw-hint">Hover a line or a pair to compare. Click a flag for its Key Card; drag flags to untangle.</div></div>
    <div class="tw-list" id="twlist"></div></div></div>`;
  const list = $('#twlist', host), svgEl = $('#gsvg', host);
  let pinned = null, sel = null, line = null, ng = null;
  const flagBox = (c) => `<span class="fl" style="width:22px;height:15px">${c.flag}</span>`;
  function build() {
    host.querySelectorAll('.tw-r').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.r === TW_REGION)));
    const pairs = TW.filter((t) => inR(t, TW_REGION));
    list.innerHTML = pairs.map((t, i) => `<div class="tw-item"><button class="tw-row" data-i="${i}"><span class="tw-pr">${flagBox(t.a)}<b>${esc(t.a.short)}</b><span class="muted">↔</span>${flagBox(t.b)}<b>${esc(t.b.short)}</b><span class="kind">${esc(KIND_LABEL[t.k] || t.k)}</span></span><span class="tw-tx">${esc(t.t)}</span></button><button class="tw-cmp" data-i="${i}" aria-label="Compare ${esc(t.a.short)} and ${esc(t.b.short)} side by side">Compare ⇄</button></div>`).join('');
    list.querySelectorAll('.tw-cmp').forEach((b) => { b.onclick = () => { const t = pairs[+b.dataset.i]; openCompare(t.a.n, t.b.n); }; });
    const box = svgEl.getBoundingClientRect();
    const GW = Math.max(320, box.width || 900), GH = Math.max(300, box.height || 600);
    svgEl.setAttribute('viewBox', `0 0 ${GW} ${GH}`);
    const nodesMap = new Map();
    pairs.forEach((t) => { [t.a, t.b].forEach((c) => { if (!nodesMap.has(c.n)) nodesMap.set(c.n, {id: c.n, c}); }); });
    const nodes = [...nodesMap.values()];
    const links = pairs.map((t, i) => ({source: t.a.n, target: t.b.n, t, i}));
    const dense = nodes.length > 40;
    const sim = d3.forceSimulation(nodes)
      .force('link', d3.forceLink(links).id((d) => d.id).distance(dense ? 62 : 80).strength(0.75))
      .force('charge', d3.forceManyBody().strength(dense ? -260 : -420))
      .force('collide', d3.forceCollide(dense ? 30 : 36))
      .force('x', d3.forceX(GW / 2).strength(0.1)).force('y', d3.forceY(GH / 2).strength(0.13))
      .stop();
    for (let i = 0; i < 500; i++) { sim.tick(); nodes.forEach((n) => { n.x = Math.max(30, Math.min(GW - 30, n.x)); n.y = Math.max(26, Math.min(GH - 36, n.y)); }); }
    const svg = d3.select(svgEl); svg.selectAll('*').remove();
    const gE = svg.append('g'), gN = svg.append('g');
    const eg = gE.selectAll('g').data(links).join('g');
    line = eg.append('line').attr('class', 'edge');
    eg.append('line').attr('class', 'edge-hit');
    ng = gN.selectAll('g').data(nodes).join('g').attr('class', 'nodeg').attr('tabindex', 0).attr('role', 'button').attr('aria-label', (d) => d.c.short);
    const place = () => { eg.selectAll('line').attr('x1', (d) => d.source.x).attr('y1', (d) => d.source.y).attr('x2', (d) => d.target.x).attr('y2', (d) => d.target.y); ng.attr('transform', (d) => `translate(${d.x},${d.y})`); };
    ng.append('circle').attr('class', 'ring').attr('r', 19);
    ng.each(function (d) {
      const id = 'fc' + d.c.code;
      const g = d3.select(this);
      g.append('clipPath').attr('id', id).append('circle').attr('r', 16);
      g.append('image').attr('href', flagUri(d.c)).attr('x', -22).attr('y', -16).attr('width', 44).attr('height', 32).attr('clip-path', `url(#${id})`).attr('preserveAspectRatio', 'xMidYMid slice');
      g.append('text').attr('y', 32).text(labelName(d.c.n));
    });
    place();
    const rows = [...list.querySelectorAll('.tw-row')];
    const hi = (d) => {
      line.classed('on', (x) => x === d);
      ng.classed('pair', (n) => !!d && (n.c === d.t.a || n.c === d.t.b));
      rows.forEach((r) => r.classList.toggle('on', !!d && +r.dataset.i === d.i));
    };
    sel = (d, scroll) => { pinned = d; hi(d); if (d && scroll) rows[d.i].scrollIntoView({block: 'nearest', behavior: 'smooth'}); };
    eg.on('pointerenter', (e, d) => hi(d)).on('pointerleave', () => hi(pinned)).on('click', (e, d) => sel(d, true));
    rows.forEach((r) => {
      const d = links[+r.dataset.i];
      r.onpointerenter = () => hi(d); r.onpointerleave = () => hi(pinned); r.onclick = () => sel(d);
    });
    ng.on('click', (e, d) => pick(d.c.n, e)).on('keydown', (e, d) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(d.c.n); } });
    ng.call(d3.drag().on('start', (e, d) => { d.fx = d.x; d.fy = d.y; }).on('drag', (e, d) => { d.x = d.fx = Math.max(24, Math.min(GW - 24, e.x)); d.y = d.fy = Math.max(24, Math.min(GH - 30, e.y)); place(); }).on('end', (e, d) => { d.fx = d.fy = null; }));
    pinned = null;
    update();
  }
  host.querySelectorAll('.tw-r').forEach((b) => { b.onclick = () => { TW_REGION = b.dataset.r; build(); }; });
  function update() {
    if (!ng) return;
    ng.classed('off', (d) => !matches(d.c)).classed('sel', (d) => S.sel === d.c.n);
  }
  requestAnimationFrame(build);
  return {update};
}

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
/* ---------- SEARCH LINE (Decode): type what you read, the globe lights up the countries it could be ---------- */
let searchSet = null, searchReapply = null, searchShow = null, searchRegion = null, searchClear = null;
function mountSearch() {
  const inp = $('#sq'), xb = $('#sx'), ul = $('#ssug'), res = $('#sres'), cl = $('#scl');
  const EX = [['Kungsgatan', 'Swedish street word'], ['ß', 'German letter'], ['M25', 'route code'], ['.pl', 'country domain'], ['Tyrol', 'region'], ['Innsbruck', 'town'], ['Neustadt', 'a town name found in many places'], ['Rruga', 'Albanian street'],
    ['Jalan', 'Indonesian street word'], ['ถนน', 'Thai for street'], ['0361', 'phone area code'], ['Kerala', 'Indian state'], ['Mombasa', 'town in Kenya'], ['Рио', 'Cyrillic letters']];
  const tryList = () => EX.map(([k, m]) => { const r = CLUES.decode(k); return {type: 'try', k, m, cs: r ? r.items.filter((x) => x.strong || r.mode === 'script').map((x) => x.code) : []}; });
  let sug = [], act = -1, cur = null, ft = 0;
  // places on the map (OpenStreetMap through Photon, photon.komoot.io): any named place, bridge, street or village, for names our town list lacks
  let mapSug = {q: '', items: []}, mapT = 0, mapAbort = null, mapWait = '';
  const mapCache = new Map(), mapOK = (q) => q.length >= 3 && !/^[.+0-9]/.test(q);
  const KIND = {house: 'address', street: 'street', locality: 'place', district: 'district', city: 'town', county: 'county', state: 'region', country: 'country', other: 'place'};
  const ZOOM = {house: 17, street: 16, locality: 15, district: 14, city: 12, county: 9, state: 7, country: 5, other: 15};
  function fetchMap(q) {
    clearTimeout(mapT); if (mapAbort) { mapAbort.abort(); mapAbort = null; }
    if (!mapOK(q)) { mapSug = {q, items: []}; mapWait = ''; return; } // domains, phone codes and route numbers: not place names
    const b = VIEW && VIEW.bias ? VIEW.bias() : null, key = q + (b ? '@' + b.map((v) => v.toFixed(0)).join(',') : '');
    if (mapCache.has(key)) { mapSug = {q, items: mapCache.get(key)}; mapWait = ''; return; }
    mapWait = q;
    mapT = setTimeout(() => {
      const ac = new AbortController(); mapAbort = ac;
      const near = b ? `&lat=${b[1].toFixed(3)}&lon=${b[0].toFixed(3)}&zoom=${Math.round(b[2])}&location_bias_scale=0.25` : ''; // a street name you just saw: places near the map's view come first
      fetch('https://photon.komoot.io/api/?limit=6&lang=en' + near + '&q=' + encodeURIComponent(q), {signal: ac.signal}).then((r) => r.json()).then((j) => {
        if (mapWait === q) mapWait = '';
        if (inp.value.trim() !== q) return;
        const seen = new Set();
        mapSug = {q, items: (j.features || []).map((f) => {
          const p = f.properties || {}, cc = (p.countrycode || '').toUpperCase(), c = BYC.get(cc) || (cc === 'GB' ? BYC.get('UK') : null);
          const what = p.osm_key === 'highway' ? 'road' : p.osm_value && !['yes', 'administrative'].includes(p.osm_value) ? p.osm_value.replace(/_/g, ' ') : KIND[p.type] || 'place';
          const where = [p.city || p.town || p.village || p.county, p.state, p.country].filter((v, i, a) => v && v !== p.name && a.indexOf(v) === i).join(', ');
          const key = p.name + '|' + where; if (!p.name || seen.has(key)) return null; seen.add(key);
          return {type: 'map', k: p.name, m: `${what}${where ? ' · ' + where : ''}`, cs: c ? [c.code] : [], ll: f.geometry.coordinates, ext: p.extent, zoom: ZOOM[p.type] || 14, country: p.country || '', on: !!c, pt: p.type, ov: p.osm_value || ''};
        }).filter(Boolean)};
        mapCache.set(key, mapSug.items); if (mapCache.size > 200) mapCache.delete(mapCache.keys().next().value);
        if (document.activeElement === inp) drawSug();
      }).catch(() => { if (mapWait === q) { mapWait = ''; if (document.activeElement === inp) drawSug(); } });
    }, 140);
  }
  const flag = (c) => `<span class="fl">${c.flag}</span>`;
  function closeSug() { sug = []; act = -1; ul.hidden = true; cl.hidden = true; inp.setAttribute('aria-expanded', 'false'); inp.removeAttribute('aria-activedescendant'); }
  function drawSug() {
    if (document.activeElement !== inp) { closeSug(); return; }
    const q = inp.value.trim();
    const PLACE = new Set(['country', 'region', 'town']); // the search finds places; clue words, letters and codes are not suggested
    const onMap = mapSug.q === q ? mapSug.items : mapWait === q ? [{type: 'wait', k: 'Searching the map…', m: '', cs: []}] : [];
    sug = q ? onMap.concat(CLUES.suggest(inp.value).filter((e) => PLACE.has(e.type))) : []; act = -1; inp.removeAttribute('aria-activedescendant'); // the map's places first
    ul.hidden = !sug.length; cl.hidden = !sug.length; inp.setAttribute('aria-expanded', String(!!sug.length));
    ul.innerHTML = sug.map((e, i) => { const cs = e.cs.map((x) => BYC.get(x)).filter(Boolean); return `<li role="option" id="so${i}" data-i="${i}" aria-selected="false"><span class="ty${e.type === 'map' || e.type === 'wait' ? ' ty-map' : ''}">${esc(e.type === 'try' ? 'Try' : e.type === 'map' || e.type === 'wait' ? 'Map' : (CLUES.TYPE_LABEL[e.type] || e.type))}</span><b class="k">${esc(e.k)}</b><span class="m">${esc(e.m || '')}</span><span class="fls">${cs.slice(0, 4).map(flag).join('')}${cs.length > 4 ? `<span class="more">+${cs.length - 4}</span>` : ''}</span></li>`; }).join('');
  }
  function mark(i) { act = i; [...ul.children].forEach((li, k) => li.setAttribute('aria-selected', String(k === i))); if (i >= 0) { inp.setAttribute('aria-activedescendant', 'so' + i); ul.children[i].scrollIntoView({block: 'nearest'}); } else inp.removeAttribute('aria-activedescendant'); }
  function placeText(P, text) { // one line saying what the globe is showing
    const I = CLUES.pinfo, rs = P.regions.map((id) => I('region', id)), ts = P.towns.map((id) => I('town', id));
    if (P.area) return `area code ${text}: ${rs.slice(0, 3).map((r) => `${r.name} (${r.sub})`).join(', ')}${rs.length > 3 ? ` +${rs.length - 3} more` : ''}`;
    if (P.partial) return `${rs.length + ts.length} places start with “${text.length > 14 ? text.slice(0, 13) + '…' : text}”`;
    if (ts.length === 1) return `${ts[0].name} · ${ts[0].sub}`;
    if (ts.length > 1) { const n = new Set(ts.map((t) => t.code)).size; return `${ts[0].name}: ${ts.length} places` + (n > 1 ? ` in ${n} countries` : ` in ${ts[0].sub.split(', ').pop()}`); }
    return rs.length === 1 ? `${rs[0].name} · region of ${rs[0].sub}` : `${rs[0].name} and ${rs.length - 1} more regions`;
  }
  let shown = null; // a clue clicked on the Key Card: shown on the globe, the search box left as it was
  function apply(quiet, text) { // quiet: a background refresh (the town index arrived), which must not switch the view
    if (text == null && shown != null && !inp.value) text = shown;
    const q = text != null ? text : inp.value;
    xb.hidden = !inp.value; S.q = text != null ? '' : inp.value;
    const r = CLUES.decode(q); cur = null;
    let focus = [], pl = null;
    if (!r || r.mode === 'empty') {
      S.hl = S.hw = S.why = S.hp = null; S.hlq = '';
      res.hidden = !r; if (r) res.innerHTML = `<span class="nt">${esc(r.note)}</span>`;
    } else {
      const items = r.items.map((x) => Object.assign({c: BYC.get(x.code)}, x)).filter((x) => x.c);
      const main = items.filter((x) => x.strong || r.mode === 'script'), rest = items.filter((x) => !main.includes(x));
      S.hl = new Set(main.map((x) => x.c.n)); S.hw = new Set(rest.map((x) => x.c.n)); S.hlq = q.trim();
      S.why = new Map(items.map((x) => [x.c.n, x.why.join(' · ')]));
      pl = r.places || null; S.hp = pl;
      cur = {main, rest, r};
      const txt = pl ? placeText(pl, S.hlq) : r.mode === 'script' ? `No clear clue: ${items.length} countries use this alphabet` : `${main.length} likely${rest.length ? ` · ${rest.length} possible` : ''}`;
      const fl = r.mode === 'script' ? '' : `<span class="fls">${main.slice(0, 8).map((x) => `<button data-n="${esc(x.c.n)}" aria-label="${esc(x.c.short)}" title="${esc(x.c.short + (x.why.length ? ': ' + x.why.join(' · ') : ''))}">${flag(x.c)}</button>`).join('')}${main.length > 8 ? `<span class="more">+${main.length - 8}</span>` : ''}</span>`;
      res.hidden = false; res.innerHTML = `${fl}<span class="nt">${text != null ? `<b>${esc(q)}</b> · ` : ''}${esc(txt)}</span>${text != null ? '<button class="ib sclr" data-clr="1" aria-label="Clear this from the globe" title="Clear">✕</button>' : ''}`;
      if (r.mode !== 'script') focus = [...S.hl];
    }
    if (q.trim()) S.landing = false;
    if (S.view !== 'globe' && !quiet) setView('globe'); else refresh();
    if (quiet && S.view !== 'globe') return;
    clearTimeout(ft); ft = setTimeout(() => { if (VIEW && VIEW.focusOn) VIEW.focusOn(focus, pl); }, 350);
  }
  // a state, province, territory or island from the map search that is one of our regions: which one (by name, else by where it is)
  function regionFor(e, c) {
    const RG = window.REGIONS; if (!RG || !c) return -1;
    const code = c.code, nk = CLUES.fold(e.k), mine = [];
    RG.forEach((r, i) => { if (r.c === code) mine.push(i); });
    const byName = mine.find((i) => { const r = RG[i]; return [r.n, r.n.replace(/ \(.*\)$/, ''), ...(r.a || '').split('|')].some((x) => x && CLUES.fold(x) === nk); });
    if (byName != null) return byName;
    if (['state', 'county'].includes(e.pt) || ['island', 'archipelago', 'state', 'province', 'region', 'territory'].includes(e.ov)) { const q = GEO.regionAt(c.n, e.ll); if (q) return q.r; }
    return -1;
  }
  function choosePlace(e) { // a place from the map search: a country or a state is selected; anything else gets a pin, close up
    const c0 = e.cs.length ? BYC.get(e.cs[0]) : null;
    if (c0 && (e.pt === 'country' || e.ov === 'country')) { inp.value = ''; S.q = ''; xb.hidden = true; closeSug(); S.hp = null; S.hl = null; res.hidden = true; select(c0.n); return; }
    const ri = c0 && e.pt !== 'house' && e.pt !== 'street' ? regionFor(e, c0) : -1;
    if (ri >= 0 && searchRegion) { closeSug(); searchRegion(ri); if (S.sel !== c0.n) select(c0.n); return; }
    inp.value = e.k; xb.hidden = false; S.q = e.k; closeSug();
    const c = e.cs.length ? BYC.get(e.cs[0]) : null;
    S.hl = c ? new Set([c.n]) : null; S.hw = null; S.hp = null; S.hlq = e.k; S.why = c ? new Map([[c.n, e.m]]) : null; cur = null;
    res.hidden = false; res.innerHTML = `${c ? `<span class="fls"><button data-n="${esc(c.n)}" aria-label="Open ${esc(c.short)}" title="Open the ${esc(c.short)} Key Card">${flag(c)}</button></span>` : ''}<span class="nt">${esc(e.k)} · ${esc(e.m)}${c || !e.country ? '' : ' (not on the sheet)'}</span>`;
    S.landing = false;
    if (S.view !== 'globe') setView('globe'); else refresh();
    clearTimeout(ft); ft = setTimeout(() => { if (VIEW && VIEW.focusPlace) VIEW.focusPlace({name: e.k, ll: e.ll, ext: e.ext, zoom: e.zoom}); }, 120);
  }
  // a town or region picked from the list: show exactly that one (not every place sharing its name), close up.
  // Picked before the town list has loaded: kept and finished once it arrives.
  let picked = null; // {e, text, pl}
  function resolvePick(e) {
    if (e.place) return e.place;
    if (e.type !== 'town' && e.type !== 'region') return null;
    const nk = CLUES.fold(e.k), x = CLUES.suggest(e.k, 30).find((y) => y.place && CLUES.fold(y.k) === nk && (!e.cs.length || y.cs[0] === e.cs[0]));
    return x ? x.place : null;
  }
  function showPick(pl, fly, click) {
    const c = BYC.get(pl.code);
    S.hp = {regions: pl.kind === 'region' ? [pl.id] : [], towns: pl.kind === 'town' ? [pl.id] : [], click: !!click};
    if (c) { S.hl = new Set([c.n]); S.hw = null; }
    res.hidden = false; res.innerHTML = `${c ? `<span class="fls"><button data-n="${esc(c.n)}" aria-label="Open ${esc(c.short)}" title="Open the ${esc(c.short)} Key Card">${flag(c)}</button></span>` : ''}<span class="nt">${esc(pl.name)} · ${pl.kind === 'region' ? 'region of ' : ''}${esc(pl.sub)}</span>`;
    refresh();
    clearTimeout(ft); if (fly) ft = setTimeout(() => { if (VIEW && VIEW.focusOn) VIEW.focusOn([], S.hp); }, 120);
  }
  const placesReady = () => !!(window.TOWNS && window.REGIONS && CLUES.pinfo('town', 0));
  function lookupOnMap(e) { // a name on our clue list with no outline or town of its own (South Tyrol, say): ask the map search, in that country
    picked.looked = true;
    const want = e.cs[0], text = picked.text;
    fetch('https://photon.komoot.io/api/?limit=8&lang=en&q=' + encodeURIComponent(e.k)).then((r) => r.json()).then((j) => {
      if (!picked || picked.text !== text || inp.value !== text) return;
      const f = (j.features || []).find((x) => { const cc = ((x.properties || {}).countrycode || '').toUpperCase(); return !want || cc === want || (cc === 'GB' && want === 'UK'); });
      if (!f) return;
      const p = f.properties;
      const c = BYC.get(want);
      S.hp = null; if (c) { S.hl = new Set([c.n]); S.hw = null; }
      res.hidden = false; res.innerHTML = `${c ? `<span class="fls"><button data-n="${esc(c.n)}" aria-label="Open ${esc(c.short)}" title="Open the ${esc(c.short)} Key Card">${flag(c)}</button></span>` : ''}<span class="nt">${esc(p.name || e.k)}${p.country ? ' · ' + esc(p.country) : ''}</span>`;
      refresh();
      clearTimeout(ft); if (VIEW && VIEW.focusPlace) VIEW.focusPlace({name: p.name || e.k, ll: f.geometry.coordinates, ext: p.extent, zoom: ZOOM[p.type] || 9});
    }).catch(() => {});
  }
  function choose(i) {
    const e = sug[i]; if (!e || e.type === 'wait') return; if (e.type === 'map') { picked = null; choosePlace(e); return; }
    if (e.type === 'country' && e.cs.length && BYC.get(e.cs[0])) { inp.value = ''; S.q = ''; xb.hidden = true; closeSug(); S.hl = S.hp = null; res.hidden = true; select(BYC.get(e.cs[0]).n); return; } // a country: open it
    inp.value = e.type === 'try' ? e.k : CLUES.complete(inp.value, e); closeSug(); apply();
    picked = e.type === 'town' || e.type === 'region' ? {e, text: inp.value, pl: resolvePick(e)} : null;
    if (picked && picked.pl && picked.pl.kind === 'region') { const pl = picked.pl, c = BYC.get(pl.code); showPick(pl, true, true); if (c && S.sel !== c.n) select(c.n); } // a state: selected, its country opened
    else if (picked && picked.pl) showPick(picked.pl, true);
    else if (picked && placesReady()) lookupOnMap(e);
  }
  function setText(t) { if (t) loadPlaces(); shown = null; inp.value = t; closeSug(); apply(); }
  searchSet = setText;
  searchClear = () => { shown = null; picked = null; inp.value = ''; xb.hidden = true; closeSug(); res.hidden = true; }; // quietly: no view change
  searchRegion = (id) => { // a state or province clicked on the map
    const r = window.REGIONS && window.REGIONS[id]; if (!r) return;
    const c = BYC.get(r.c) || (r.c === 'GB' ? BYC.get('UK') : null);
    loadPlaces(); picked = null; shown = null; inp.value = ''; closeSug(); xb.hidden = true; S.q = '';
    showPick({kind: 'region', id, name: r.n.replace(/ \(.*\)$/, ''), sub: c ? c.short : '', code: c ? c.code : r.c}, true, true);
    res.innerHTML += '<button class="ib sclr" data-clr="1" aria-label="Clear the state" title="Clear">✕</button>';
  };
  searchShow = (t) => { loadPlaces(); picked = null; shown = t; inp.value = ''; closeSug(); apply(false, t); }; // a Key Card clue: the globe only
  searchReapply = () => { // runs once the region and town files have arrived
    if (!inp.value) { if (shown != null) apply(true); else if (document.activeElement === inp && inp.value) drawSug(); return; }
    apply(true);
    if (picked && picked.text === inp.value) {
      const had = !!picked.pl; picked.pl = picked.pl || resolvePick(picked.e);
      if (picked.pl) showPick(picked.pl, !had); else if (!picked.looked && placesReady()) lookupOnMap(picked.e);
    }
  };
  let quietFocus = false;
  inp.addEventListener('input', () => { picked = null; shown = null; const q = inp.value.trim(); fetchMap(q); if (q) drawSug(); else closeSug(); apply(); }); // emptied: no suggestions pop up
  inp.addEventListener('focus', () => { if (!quietFocus) drawSug(); });
  inp.addEventListener('blur', closeSug);
  inp.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); if (!sug.length) drawSug(); if (sug.length) mark((act + 1) % sug.length); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); if (sug.length) mark(act <= 0 ? sug.length - 1 : act - 1); }
    else if (e.key === 'Enter') {
      e.preventDefault();
      if (act >= 0) choose(act);
      else if (!cur && mapSug.q === inp.value.trim() && mapSug.items.length) choosePlace(mapSug.items[0]); // nothing on our lists: the first place on the map
      else { closeSug(); if (cur && cur.main.length === 1 && cur.r.mode !== 'script') select(cur.main[0].c.n); }
    } else if (e.key === 'Escape') {
      if (!ul.hidden) { e.stopPropagation(); closeSug(); }
      else if (inp.value) { e.stopPropagation(); setText(''); }
    }
  });
  ul.addEventListener('mousedown', (e) => e.preventDefault()); // keep the caret in the box
  ul.addEventListener('click', (e) => { const li = e.target.closest('li'); if (li) { choose(+li.dataset.i); inp.focus(); } });
  xb.onclick = () => { setText(''); quietFocus = true; inp.focus(); quietFocus = false; }; // cleared: the caret stays, the list does not pop up
  // Close: hides the suggestions but keeps what was typed; clicking the box again brings them back
  cl.addEventListener('mousedown', (e) => e.preventDefault());
  cl.onclick = () => closeSug();
  inp.addEventListener('click', () => { if (ul.hidden) drawSug(); });
  // a press anywhere outside the search box (the globe, the map, the sidebar, the page) closes the suggestions. The globe's
  // drag handler stops the input from losing focus, so blur alone is not enough; listen early, before it can.
  document.addEventListener('pointerdown', (e) => { if (!ul.hidden && !e.target.closest('#sbox')) closeSug(); }, true);
  res.addEventListener('click', (e) => { if (e.target.closest('[data-clr]')) { setText(''); return; } const b = e.target.closest('[data-n]'); if (b) pick(b.dataset.n); });
}
// Region names (regions.js, 1 MB) and towns (places.js, 4 MB) are only fetched when needed: region names when a country is
// opened (its region hover names them), both as soon as the search line is used (they feed its index). geo.js comes with them.
// Every map file carries the same build stamp. Region numbers in geo.js point into regions.js and places.js, so files from
// two different builds (an old one still in the browser cache, say) would put one country's regions on another. If the
// stamps differ, fetch again past the cache once; if they still differ, leave regions and towns off rather than show wrong ones.
const BUILD = window.UNIT_TOPO && window.UNIT_TOPO.build;
const addScript = (src) => new Promise((ok, no) => { const el = document.createElement('script'); el.src = src; el.onload = ok; el.onerror = no; document.head.appendChild(el); });
const loadStamped = (file, fresh) => addScript(file + '?v=' + BUILD).then(() => (fresh() ? null : addScript(file + '?v=' + BUILD + '-' + Date.now())))
  .then(() => { if (!fresh()) throw new Error(file + ' is from another build'); });
const extraFresh = () => !window.WORLD_EXTRA || window.WORLD_EXTRA.build === BUILD;
let regionsP = null, placesStarted = false;
function loadRegionNames() {
  return regionsP || (regionsP = loadStamped('shared/geo/regions.js', () => window.REGIONS_BUILD === BUILD && extraFresh())
    .catch(() => { console.warn('Map files are from different builds; regions and towns are switched off.'); window.REGIONS = undefined; }));
}
function openCountryData() { GEO.loadFull(); loadRegionNames(); } // a country was opened: its region lines and names
function loadPlaces() {
  if (placesStarted) return; placesStarted = true;
  Promise.all([loadRegionNames(), loadStamped('shared/geo/places.js', () => window.TOWNS_BUILD === BUILD).catch(() => { window.TOWNS = undefined; })]).then(() => {
    if (!window.REGIONS || !window.TOWNS) { window.REGIONS = undefined; window.TOWNS = undefined; return; }
    return CLUES.attachAsync(window.REGIONS, window.TOWNS).then(() => { if (searchReapply) searchReapply(); });
  }).catch(() => {}).then(() => GEO.loadFull());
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

/* ---------- study path ---------- */
// The order to learn the meta in, following the Beginner, Amateur and Pro cheatsheets: read the signs first, then the roadside,
// then split the hard pairs. Each step opens a Practice drill (with its filters set) or another view; mastery comes from
// the Practice boxes, "done" ticks are kept in this browser only.
const SKEY = 'geo.study.v1';
const sLoad = () => { try { return JSON.parse(localStorage.getItem(SKEY)) || {}; } catch (e) { return {}; } };
const sSave = (m) => { try { localStorage.setItem(SKEY, JSON.stringify(m)); } catch (e) { /* storage off */ } };
const STEPS = [
  {lv: 'Beginner', t: 'Driving side and the sun', why: 'Two checks that cut the map in half before you read anything.',
    pts: ['Which side do cars drive on? About a quarter of the countries here drive on the left: most of southern and eastern Africa, South Asia, Japan, Indonesia, the UK, Ireland, Australia and New Zealand.', 'Sun in the northern part of the sky (shadows pointing south): you are in the Southern Hemisphere.', 'Use the Right / Left chips at the top to see which countries remain.'],
    ex: () => C.filter((c) => isTop50(c) && sideOf(c) === 'L'), go: {view: 'globe', label: 'Open the globe'}},
  {lv: 'Beginner', t: 'Recognise the script', why: 'The alphabet on a sign usually narrows it to one region, often to a few countries.',
    pts: ['Cyrillic, Greek, Arabic, Hebrew, Georgian and Armenian.', 'Thai (small loops), Lao (rounder), Khmer (crowns and stacks); Devanagari and Bengali (a line on top).', 'Hangul (circles and boxes), Japanese kana (の ア), Chinese characters only.'],
    ex: () => ['Russia', 'Greece', 'Israel', 'Georgia', 'Thailand', 'India', 'South Korea', 'Japan'].map(find).filter(Boolean), drill: {types: ['lang'], region: 'all', top: false}},
  {lv: 'Beginner', t: 'Special letters and street words', why: 'In Latin-script Europe, one letter or a street ending often gives the country away.',
    pts: ['Nordic: å ä ö (Sweden), ä ö but no å in Finnish (Finland), æ ø å (Denmark, Norway), þ ð (Iceland).', 'Central and Eastern: ł (Poland), ř ů (Czechia), ő ű (Hungary), ș ț (Romania), ß (Germany, Austria).', 'Street words: -gatan, -vej / -vei, -straße / Strasse, ulica, utca, Rruga, Calle / Rua.'],
    ex: () => ['Sweden', 'Denmark', 'Iceland', 'Poland', 'Czechia', 'Hungary', 'Romania', 'Germany'].map(find).filter(Boolean), drill: {types: ['lang'], region: 'Europe', top: false}},
  {lv: 'Beginner', t: 'Number plates and domains', why: 'Plates show up in most towns, and their colour and strips are fast to read.',
    pts: ['EU plates: blue strip on the left; yellow plates in the Netherlands and Luxembourg; yellow rear plates in the UK.', 'Mercosur plates (blue top band) in Argentina, Brazil, Uruguay and Paraguay; boxy North American plates; black plates in Malaysia.', 'A web address on a shop sign (.pl, .cz) names the country: type it into the search line.'],
    ex: () => ['United Kingdom', 'Netherlands', 'Luxembourg', 'Italy', 'Argentina', 'Colombia', 'Malaysia', 'United States'].map(find).filter(Boolean), drill: {types: ['plate'], region: 'all', top: true}},
  {lv: 'Amateur', t: 'Road lines and signs', why: 'Line colours and sign words work on any road, even without towns.',
    pts: ['Yellow centre lines: the Americas (except Chile) and a few others; yellow outer lines: southern Africa.', 'Dashed white outer edges in Sweden and Denmark (solid in Norway); dashed yellow edges in Ireland.', 'Stop-sign words: ALTO in Mexico, Guatemala and Costa Rica; PARE in Panama and most of South America.'],
    ex: () => ['United States', 'Chile', 'South Africa', 'Sweden', 'Norway', 'Ireland', 'Mexico', 'Brazil'].map(find).filter(Boolean), drill: {types: ['road'], region: 'all', top: true}},
  {lv: 'Amateur', t: 'Bollards of the 50 most-played countries', why: 'Bollards stand along almost every rural road in Europe and many other places.',
    pts: ['Look at shape (wedge, flat, round), cap colour and reflector colour, front and back.', 'Learn the European family first: Germany, Austria, Italy, France, Poland, Czechia, the Nordics.', 'A missing bollard is a clue too: Argentina, Brazil and Singapore have none.'],
    ex: () => C.filter((c) => isTop50(c) && QBY.boll.has(c)), drill: {types: ['boll'], region: 'all', top: true}},
  {lv: 'Amateur', t: 'Utility poles of the 50 most-played countries', why: 'Poles appear even where nothing else does, from fields to deserts.',
    pts: ['Material and cross-section: wood, round or square concrete, steel.', 'Holes and slots: holey Hungary and Romania, slotted Poland, ladder poles in Brazil.', 'Stripes and paint: Japan, Taiwan and South Korea stripe theirs differently.'],
    ex: () => C.filter((c) => isTop50(c) && QBY.pole.has(c)), drill: {types: ['pole'], region: 'all', top: true}},
  {lv: 'Pro', t: 'Look-alike pairs, continent by continent', why: 'Most lost points come from neighbours that share a language, plates or roads.',
    pts: ['Go through one continent at a time in Look-alikes; each pair says what splits it.', 'Then run Practice with every clue type on: its wrong options are drawn from the same pairs.', 'Watch for driving side flips between neighbours (Thailand and Laos, Uganda and Rwanda).'],
    ex: () => [], go: {view: 'look-alikes', label: 'Open Look-alikes'}, drill: {types: ['pole', 'boll', 'plate', 'road', 'lang'], region: 'all', top: true}},
  {lv: 'Pro', t: 'Every country, every clue', why: 'Small territories and rare countries decide close games.',
    pts: ['Practise poles and bollards with the Top 50 filter off.', 'Pick one region at a time to keep the drills short.', 'Open the Key Card of anything you miss: the text names the closest look-alike.'],
    ex: () => [], drill: {types: ['pole', 'boll'], region: 'all', top: false}},
  {lv: 'Pro', t: 'Car, camera and region clues', why: 'For no-move rounds, and to narrow a country down to its region.',
    pts: ['Google car: snorkel in Kenya, black tape on the roof rack in Ghana, a police escort in Nigeria, roof racks in the Dominican Republic and Guatemala.', 'Phone area codes, postcodes and route numbers: type them into the search line, or open a Key Card and its Routes tab.', 'Soil and climate: red laterite (Brazil, Cambodia, Uganda, Ghana), the Atacama to Patagonia in Chile and Argentina.'],
    ex: () => ['Kenya', 'Ghana', 'Nigeria', 'Dominican Republic', 'Guatemala', 'Brazil', 'Japan', 'Germany'].map(find).filter(Boolean), go: {view: 'globe', label: 'Open the globe'}}];
function startDrill(dr) {
  if (!QS.mem) QS.mem = qLoad().cards || {};
  QS.types = new Set(dr.types); QS.region = dr.region; QS.top = dr.top; QS.cur = null; QS.recent = [];
  qSave({cards: QS.mem, prefs: {types: [...QS.types], region: QS.region, top: QS.top}});
  setView('practice');
}
function drillScope(dr) { // [learnt, total] Practice cards for a drill
  const mem = QS.mem || qLoad().cards || {};
  let n = 0, ok = 0;
  for (const c of C) {
    if (dr.region !== 'all' && regionOf(c) !== dr.region) continue;
    if (dr.top && !isTop50(c)) continue;
    for (const t of dr.types) if (QBY[t].has(c)) { n++; if ((mem[c.code + ':' + t] || {}).box >= 3) ok++; }
  }
  return [ok, n];
}
const LEVELS = [['Beginner', 'Read the signs'], ['Amateur', 'Read the roadside'], ['Pro', 'Split the hard pairs']];
function mountStudy(host) {
  const st = sLoad(); st.done = st.done || {};
  const paint = () => {
    const nDone = STEPS.filter((x, i) => st.done[i]).length;
    const next = STEPS.findIndex((x, i) => !st.done[i]);
    // Stage sub-tab: the one picked last, else the stage holding the next step.
    const lv = LEVELS.some(([k]) => k === st.stage) ? st.stage : (next < 0 ? 'Pro' : STEPS[next].lv);
    const li = LEVELS.findIndex(([k]) => k === lv);
    const arrow = '<span class="sd-arr" aria-hidden="true"><svg viewBox="0 0 40 16" width="40" height="16"><path d="M2 8h33M29 3l6 5-6 5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></span>';
    const stages = LEVELS.map(([k, sub], j) => {
      const ids = STEPS.map((x, i) => i).filter((i) => STEPS[i].lv === k);
      const d = ids.filter((i) => st.done[i]).length, all = d === ids.length;
      return (j ? arrow : '') + `<button class="sd-stage${k === lv ? ' on' : ''}${all ? ' full' : ''}" role="tab" aria-selected="${k === lv}" data-stage="${k}">
        <span class="sd-sn">${all ? '&#10003;' : j + 1}</span><span class="sd-st"><b>${esc(k)}</b><span>${esc(sub)}</span></span><span class="sd-sc">${d}/${ids.length}</span></button>`;
    }).join('');
    const nxt = LEVELS[li + 1];
    host.innerHTML = `<div class="sd">
      <header class="sd-head"><div><h2>Learn the meta in this order</h2><p>Three stages, ten steps, from the first glance to the hardest pairs, following the Beginner, Amateur and Pro cheatsheets. Each step opens a drill; tick it off when it feels easy.</p></div>
        <div class="sd-prog"><b>${nDone}<span>/${STEPS.length}</span></b><span>steps done</span><div class="qz-track"><i style="width:${Math.round(100 * nDone / STEPS.length)}%"></i></div></div></header>
      <nav class="sd-stages" role="tablist" aria-label="Learning stages">${stages}</nav>
      <ol class="sd-list">${STEPS.map((x, i) => {
        if (x.lv !== lv) return '';
        const n = STEPS.slice(0, i + 1).filter((y) => y.lv === lv).length; // numbered from 1 within each stage
        const m = x.drill ? drillScope(x.drill) : null;
        const ex = x.ex();
        return `<li class="sd-step${st.done[i] ? ' done' : ''}${i === next ? ' next' : ''}">
          <div class="sd-num" aria-hidden="true">${n}</div>
          <div class="sd-body">
            <div class="sd-t"><h3>${esc(x.t)}</h3>${i === next ? '<span class="sd-tag">Next up</span>' : ''}</div>
            <p class="sd-why">${esc(x.why)}</p>
            <ul>${x.pts.map((p) => `<li>${esc(p)}</li>`).join('')}</ul>
            ${ex.length ? `<div class="sd-ex">${ex.slice(0, 12).map((c) => `<button class="chip" data-n="${esc(c.n)}"><span class="fl">${c.flag}</span>${esc(c.short)}</button>`).join('')}${ex.length > 12 ? `<span class="muted">+${ex.length - 12} more</span>` : ''}</div>` : ''}
            <div class="sd-acts">
              ${x.drill ? `<button class="btn pri" data-drill="${i}">Practise this</button>` : ''}
              ${x.go ? `<button class="btn" data-go="${i}">${esc(x.go.label)}</button>` : ''}
              ${m && m[1] ? `<span class="sd-m" title="Answered right three times in a row in Practice">${m[0]} of ${m[1]} learnt<span class="qz-track"><i style="width:${Math.round(100 * m[0] / m[1])}%"></i></span></span>` : ''}
              <label class="sd-done"><input type="checkbox" data-done="${i}" ${st.done[i] ? 'checked' : ''}> Done</label>
            </div></div></li>`;
      }).join('')}</ol>
      ${nxt ? `<div class="sd-nextlv"><button class="btn" data-stage="${nxt[0]}">Continue to ${esc(nxt[0])} &rarr;</button></div>` : ''}</div>`;
    host.querySelectorAll('[data-stage]').forEach((b) => { b.onclick = () => { st.stage = b.dataset.stage; sSave(st); paint(); host.scrollTop = 0; }; });
    host.querySelectorAll('[data-drill]').forEach((b) => { b.onclick = () => startDrill(STEPS[+b.dataset.drill].drill); });
    host.querySelectorAll('[data-go]').forEach((b) => { b.onclick = () => setView(STEPS[+b.dataset.go].go.view); });
    host.querySelectorAll('.sd-ex .chip').forEach((b) => { b.onclick = () => select(b.dataset.n); });
    host.querySelectorAll('[data-done]').forEach((b) => { b.onchange = () => { st.done[+b.dataset.done] = b.checked; sSave(st); paint(); }; });
  };
  paint();
  return {update() {}};
}

/* ---------- practice quiz ---------- */
// One clue (a drawing or a language sample), four countries to choose from. Wrong options come from look-alike pairs,
// the same continent and the same clue group, so the quiz trains the hard 50-50s. A light Leitner box per country and clue,
// kept in this browser only, brings back the ones you miss. Respects the Right / Left chips.
const QTYPES = [
  {id: 'pole', label: 'Poles', ask: 'Which country has this utility pole?', has: (c) => c.po && c.pO.none !== 'yes', spec: (c) => c.po, show: (c) => draw('pole', c.po), why: (c) => strip(c, c.pot || c.pos)},
  {id: 'boll', label: 'Bollards', ask: 'Which country uses this bollard?', has: (c) => c.bo && c.bO.none !== 'yes', spec: (c) => c.bo, show: (c) => draw('bollard', c.bo), why: (c) => strip(c, c.bot || c.bos)},
  {id: 'plate', label: 'Plates', ask: 'Whose number plate is this?', has: (c) => !!c.ps, spec: (c) => c.ps, show: (c) => draw('plate', c.ps), why: (c) => (c.plate || '').replace(/^[^:]+:\s*/, '')},
  {id: 'road', label: 'Road lines', ask: 'Which country has these road lines and signs?', has: (c) => !!c.ro, spec: (c) => c.ro, show: (c) => draw('road', c.ro), why: (c) => strip(c, c.ros)},
  {id: 'lang', label: 'Language', ask: 'Which country writes like this?', has: (c) => !!c.script, spec: (c) => c.script, show: (c) => `<div class="qz-sample">${esc(c.script)}</div>`, why: (c) => [c.lang, strip(c, c.note)].filter(Boolean).join('. ')}];
const QBY = Object.fromEntries(QTYPES.map((q) => [q.id, q]));
const QKEY = 'geo.practice.v1';
const qLoad = () => { try { return JSON.parse(localStorage.getItem(QKEY)) || {}; } catch (e) { return {}; } };
const qSave = (m) => { try { localStorage.setItem(QKEY, JSON.stringify(m)); } catch (e) { /* storage off */ } };
const QS = {types: new Set(QTYPES.map((q) => q.id)), region: 'all', top: false, mem: null, cur: null, done: false, n: 0, ok: 0, streak: 0, best: 0, byType: {}, recent: []};

function mountPractice(host) {
  if (!QS.mem) {
    const m = qLoad();
    QS.mem = m.cards || {};
    if (m.prefs) { QS.types = new Set((m.prefs.types || []).filter((t) => QBY[t])); if (!QS.types.size) QS.types = new Set(QTYPES.map((q) => q.id)); QS.region = m.prefs.region || 'all'; QS.top = !!m.prefs.top; }
  }
  const save = () => qSave({cards: QS.mem, prefs: {types: [...QS.types], region: QS.region, top: QS.top}});
  host.innerHTML = `<div class="qz">
    <div class="qz-bar">
      <div class="qz-chips" role="group" aria-label="Clue types">${QTYPES.map((q) => `<button class="chip qz-t" data-t="${q.id}" aria-pressed="false">${q.label}</button>`).join('')}</div>
      <div class="qz-opts"><label class="qz-sel">Region <select id="qz-region"><option value="all">All</option>${Object.keys(REGIONS).map((r) => `<option>${r}</option>`).join('')}</select></label>
      <button class="chip" id="qz-top" aria-pressed="false" title="Only the 50 most-played countries">Top 50</button></div>
    </div>
    <div class="qz-main"><div class="qz-q" id="qz-q"></div><aside class="qz-side" id="qz-side"></aside></div>
  </div>`;
  const qEl = $('#qz-q', host), side = $('#qz-side', host), regionSel = $('#qz-region', host);
  regionSel.value = QS.region;
  const syncOpts = () => {
    host.querySelectorAll('.qz-t').forEach((b) => b.setAttribute('aria-pressed', String(QS.types.has(b.dataset.t))));
    $('#qz-top', host).setAttribute('aria-pressed', String(QS.top));
  };
  const inPool = (c) => matches(c) && (QS.region === 'all' || regionOf(c) === QS.region) && (!QS.top || isTop50(c));
  // every (country, clue) card the filters allow
  const cards = () => { const out = []; for (const c of C) if (inPool(c)) for (const t of QS.types) if (QBY[t].has(c)) out.push([c, t]); return out; };
  const W = (k, c) => { const m = QS.mem[k]; if (!m) return isTop50(c) ? 3 : 1.5; return [0, 5, 2.5, 1.2, 0.5, 0.2][m.box] || 0.2; }; // unseen 3 (1.5 outside the top 50), missed ones 5
  function nextCard() {
    const all = cards().filter(([c, t]) => !QS.recent.includes(c.n));
    if (!all.length) return null;
    let sum = 0; const w = all.map(([c, t]) => (sum += W(c.code + ':' + t, c)));
    const r = Math.random() * sum; const i = w.findIndex((x) => x >= r);
    return all[i < 0 ? 0 : i];
  }
  // wrong answers: look-alikes first, then the same clue group, the same continent and the same driving side; never a country whose clue is drawn exactly the same
  function options(c, t) {
    const q = QBY[t], spec = q.spec(c), lens = LBY[t], kc = lens ? catOf(lens, c) : null;
    const twins = new Set(TW.filter((x) => x.a === c || x.b === c).map((x) => (x.a === c ? x.b : x.a).n));
    const cand = C.filter((d) => d !== c && q.has(d) && q.spec(d) !== spec).map((d) => {
      let sc = Math.random() * 2;
      if (twins.has(d.n)) sc += 6;
      if (kc && catOf(lens, d) === kc) sc += 3;
      if (regionOf(d) === regionOf(c)) sc += 2.5;
      if (sideOf(d) === sideOf(c)) sc += 1;
      return [d, sc];
    }).sort((a, b) => b[1] - a[1]);
    const wrong = cand.slice(0, 3).map((x) => x[0]);
    const opts = [c, ...wrong];
    for (let i = opts.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [opts[i], opts[j]] = [opts[j], opts[i]]; }
    return opts;
  }
  function ask() {
    const nc = nextCard();
    if (!nc) { QS.cur = null; qEl.innerHTML = `<div class="qz-empty"><b>No questions match these filters.</b><span>Turn on more clue types, pick another region or clear the Right / Left chip.</span></div>`; drawSide(); return; }
    const [c, t] = nc;
    QS.cur = {c, t, opts: options(c, t), pickN: null}; QS.done = false;
    QS.recent.push(c.n); if (QS.recent.length > 6) QS.recent.shift();
    drawQ();
  }
  function drawQ() {
    const {c, t, opts, pickN} = QS.cur, q = QBY[t];
    const ans = (d, i) => {
      const st = !QS.done ? '' : d === c ? ' ok' : d.n === pickN ? ' bad' : ' dim';
      return `<button class="qz-a${st}" data-n="${esc(d.n)}" ${QS.done ? 'aria-disabled="true"' : ''}><span class="qz-k">${i + 1}</span><span class="fl">${d.flag}</span><span class="qz-an">${esc(d.short)}</span></button>`;
    };
    const chosen = pickN ? find(pickN) : null;
    const fb = !QS.done ? '' : `<div class="qz-fb ${chosen === c ? 'ok' : 'bad'}" role="status">
        <b>${chosen === c ? 'Correct' : 'Not quite: it is ' + esc(c.short)}</b>
        <p>${esc(q.why(c) || '')}</p>
        ${chosen && chosen !== c ? `<div class="qz-cmp"><figure>${q.show(c)}<figcaption>${esc(c.short)}</figcaption></figure><figure>${q.show(chosen)}<figcaption>${esc(chosen.short)} (your answer)</figcaption></figure></div>` : ''}
        <div class="qz-acts">${chosen && chosen !== c ? `<button class="btn" id="qz-vs">Compare ${esc(c.short)} and ${esc(chosen.short)}</button>` : ''}<button class="btn" id="qz-card">Open ${esc(c.short)} Key Card</button><button class="btn pri" id="qz-next">Next <span class="muted">Enter</span></button></div></div>`;
    qEl.innerHTML = `<div class="qz-kind">${esc(q.label)}</div><h2 class="qz-ask">${esc(q.ask)}</h2>
      <div class="qz-art qz-art-${t}">${q.show(c)}</div>
      <div class="qz-ans">${opts.map(ans).join('')}</div>${fb}`;
    qEl.querySelectorAll('.qz-a').forEach((b) => { b.onclick = () => answer(b.dataset.n); });
    if (QS.done) { $('#qz-next', qEl).onclick = ask; $('#qz-card', qEl).onclick = () => select(c.n); if ($('#qz-vs', qEl)) $('#qz-vs', qEl).onclick = () => openCompare(c.n, chosen.n); $('#qz-next', qEl).focus({preventScroll: true}); }
    drawSide();
  }
  function answer(n) {
    if (QS.done || !QS.cur) return;
    const {c, t} = QS.cur, ok = n === c.n, k = c.code + ':' + t;
    QS.cur.pickN = n; QS.done = true;
    const m = QS.mem[k] || {box: 0, s: 0, r: 0};
    m.s++; if (ok) { m.r++; m.box = Math.min(5, (m.box || 0) + 1); } else m.box = 1;
    QS.mem[k] = m; save();
    QS.n++; if (ok) { QS.ok++; QS.streak++; QS.best = Math.max(QS.best, QS.streak); } else QS.streak = 0;
    const bt = QS.byType[t] || (QS.byType[t] = {n: 0, ok: 0}); bt.n++; if (ok) bt.ok++;
    drawQ();
  }
  function drawSide() {
    const all = cards(); const seen = all.filter(([c, t]) => QS.mem[c.code + ':' + t]);
    const learnt = all.filter(([c, t]) => (QS.mem[c.code + ':' + t] || {}).box >= 3).length;
    const weak = seen.filter(([c, t]) => QS.mem[c.code + ':' + t].box === 1).slice(0, 8);
    const pct = (a, b) => (b ? Math.round(100 * a / b) : 0);
    side.innerHTML = `<div class="qz-stats">
        <div><b>${QS.ok}/${QS.n}</b><span>this session</span></div><div><b>${QS.streak}</b><span>streak (best ${QS.best})</span></div></div>
      <div class="qz-prog"><div class="qz-pl"><span>Learnt</span><span>${learnt} of ${all.length}</span></div><div class="qz-track"><i style="width:${pct(learnt, all.length)}%"></i></div>
        <div class="qz-pl"><span>Seen</span><span>${seen.length}</span></div><div class="qz-track"><i class="s" style="width:${pct(seen.length, all.length)}%"></i></div></div>
      ${Object.keys(QS.byType).length ? `<div class="qz-h">By clue, this session</div>${QTYPES.filter((q) => QS.byType[q.id]).map((q) => { const b = QS.byType[q.id]; return `<div class="qz-pl"><span>${q.label}</span><span>${b.ok}/${b.n}</span></div><div class="qz-track"><i style="width:${pct(b.ok, b.n)}%"></i></div>`; }).join('')}` : ''}
      ${weak.length ? `<div class="qz-h">To revisit</div><div class="qz-weak">${weak.map(([c, t]) => `<button class="chip" data-n="${esc(c.n)}" title="${esc(QBY[t].label)}"><span class="fl">${c.flag}</span>${esc(c.short)} · ${esc(QBY[t].label.toLowerCase())}</button>`).join('')}</div>` : ''}
      <p class="qz-note">"Learnt" means answered right three times in a row. Progress stays in this browser only.</p>
      <div id="qz-reset-box"><button class="btn" id="qz-reset">Reset progress</button></div>`;
    side.querySelectorAll('.qz-weak .chip').forEach((b) => { b.onclick = () => select(b.dataset.n); });
    $('#qz-reset', side).onclick = () => {
      $('#qz-reset-box', side).innerHTML = `<span>Clear all saved progress?</span> <button class="btn" id="qz-rno">Cancel</button> <button class="btn pri" id="qz-ryes">Clear</button>`;
      $('#qz-rno', side).onclick = drawSide;
      $('#qz-ryes', side).onclick = () => { QS.mem = {}; QS.n = QS.ok = QS.streak = QS.best = 0; QS.byType = {}; save(); drawSide(); };
    };
  }
  host.querySelectorAll('.qz-t').forEach((b) => { b.onclick = () => {
    const t = b.dataset.t; if (QS.types.has(t)) { if (QS.types.size > 1) QS.types.delete(t); } else QS.types.add(t);
    syncOpts(); save(); if (!QS.cur || !QS.types.has(QS.cur.t) || QS.done) ask(); else drawSide();
  }; });
  regionSel.onchange = () => { QS.region = regionSel.value; save(); ask(); };
  $('#qz-top', host).onclick = () => { QS.top = !QS.top; syncOpts(); save(); ask(); };
  const onKey = (e) => {
    if (e.target.closest && e.target.closest('input,select,textarea')) return;
    if (!QS.cur) return;
    if (S.cmp) return;
    if (!QS.done && /^[1-4]$/.test(e.key)) { const o = QS.cur.opts[+e.key - 1]; if (o) { e.preventDefault(); answer(o.n); } }
    else if (QS.done && !S.cmp && (e.key === 'Enter' || e.key === 'ArrowRight') && !(e.target.closest && e.target.closest('#qz-card,#qz-vs'))) { e.preventDefault(); ask(); }
  };
  document.addEventListener('keydown', onKey);
  syncOpts();
  if (QS.cur && inPool(QS.cur.c) && QS.types.has(QS.cur.t)) drawQ(); else ask();
  let lastDrive = S.drive;
  return {
    update() { if (S.drive !== lastDrive) { lastDrive = S.drive; if (!QS.cur || !inPool(QS.cur.c) || QS.done) ask(); else drawSide(); } },
    destroy() { document.removeEventListener('keydown', onKey); }
  };
}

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
   They replace the drawn roadside clues and the visible-text list; a country without a guide keeps those. Houses are left out. */
const PK_CATS = [['key', 'Key tips'], ['plate', 'Plates'], ['bollard', 'Bollards'], ['pole', 'Poles'], ['road', 'Road lines'], ['sign', 'Signs'], ['rail', 'Guardrails'],
  ['lang', 'Language'], ['car', 'Car & camera'], ['land', 'Landscape'], ['region', 'Regional'], ['other', 'More']];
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
function pkSummary(c, cat) { // our own one-line text for the clue, where the sheet has one
  const T = {plate: c.plate, pole: strip(c, c.pot || c.pos), bollard: strip(c, c.bot || c.bos), road: [strip(c, c.ros), roadDesc(c)].filter(Boolean).join(' '),
    lang: [c.lang, strip(c, c.note)].filter(Boolean).join(': '), car: D.cam[c.n] || ''}[cat];
  const t = String(T || '').trim(); return t ? t.charAt(0).toUpperCase() + t.slice(1) : '';
}
function pkPane(c, P, ti, tp) { // the sub-tabs (with photo counts), our one-line summary, then the open clue's photos
  const by = {}; P.tips.forEach((r) => { if (r[1] === 'house') return; (by[r[1]] = by[r[1]] || []).push(r); if (r[5]) (by.key = by.key || []).push(r); });
  const cats = PK_CATS.filter(([k]) => by[k]);
  if (!cats.length) return '';
  const cur = by[PK_CAT] ? PK_CAT : cats[0][0], rows = by[cur], label = (cats.find((x) => x[0] === cur) || [, ''])[1];
  const tabs = cats.map(([k, l]) => `<button type="button" class="pk-c" role="tab" id="pkt-${k}" aria-selected="${k === cur}" aria-controls="pkp" data-pkc="${k}">${esc(l)}<span class="pk-n">${by[k].length}</span></button>`).join('');
  const first = (t) => { const s = t.split('\n')[0]; return s.length > 70 ? s.slice(0, 69).replace(/[\s,;:.]+\S*$/, '') + '…' : s; };
  const url = (r) => `https://www.plonkit.net/${encodeURIComponent(P.slug)}#${encodeURIComponent(r[0])}`;
  const tipHtml = (r, i) => {
    const imgs = r[2].split('|'), paras = r[3].split('\n').filter(Boolean).map((x) => `<div class="tp">${esc(x)}</div>`).join('');
    return `<div class="tph"><img src="${esc(PK_IMG(imgs[0], 600))}" alt=""></div><div class="tt">${esc(r[4] || label)} · ${i + 1} of ${rows.length}</div>${paras}${imgs.length > 1 ? `<div class="tp tmore">+${imgs.length - 1} more photo${imgs.length > 2 ? 's' : ''} on Plonk It</div>` : ''}<div class="tcr">Photo and text: Plonk It contributors · CC BY-NC-SA 4.0 · click to open on Plonk It</div>`;
  };
  const grid = rows.map((r, i) => `<a class="pk-ph" href="${esc(url(r))}" target="_blank" rel="noopener noreferrer" data-tside="1" data-ti="${ti(tipHtml(r, i))}" aria-label="${esc(first(r[3]))} (Plonk It, opens in a new tab)"><span class="pk-im"><img src="${esc(PK_IMG(r[2].split('|')[0], 450))}" alt="" loading="lazy" decoding="async"></span><span class="pk-cap">${esc(first(r[3]))}</span></a>`).join('');
  const s = cur === 'key' ? '' : pkSummary(c, cur);
  return `<div class="pk-cs" role="tablist" aria-label="Clues with Plonk It photos">${tabs}</div>
    <div class="pk-col" id="pkp" role="tabpanel" aria-labelledby="pkt-${cur}"><div class="pk-hd"><b>${esc(label)}</b><span>${rows.length} photo${rows.length === 1 ? '' : 's'}</span><a href="${esc(url(rows[0]))}" target="_blank" rel="noopener noreferrer">On Plonk It ↗</a></div>
    ${s ? `<p class="pk-sum">${esc(s)}</p>` : ''}<div class="pk-g" tabindex="-1">${grid}</div></div>`;
}
function wirePk(el, c, ti, tp, have) { // a sub-tab redraws only the photo pane; the country's file is fetched if it is not loaded yet
  const box = el.querySelector('#kc-pk'); if (!box) return;
  const foot = () => { const f = box.querySelector('.pk-cr'); return f ? f.outerHTML : ''; };
  const draw = (P) => { const f = foot(); box.innerHTML = pkPane(c, P, ti, tp) + f; wire(P); };
  const wire = (P) => {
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
    draw(P);
  });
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
  const na = (label) => `<div class="t na"><span class="tk">${label}</span><div class="art">Not documented yet</div></div>`;
  const clip = (t, n) => (t.length > n ? t.slice(0, n - 1).replace(/[\s,;:.]+\S*$/, '') + '…' : t);
  const txtTile = (label, title, text, tag) => { // the sheet has words for this clue but no drawing yet
    const t = String(text || '').trim(); if (!t) return na(label);
    return `<div class="t" tabindex="0" data-ti="${ti(tp(title, t.charAt(0).toUpperCase() + t.slice(1)))}">${hd(label, tag || 'Text only')}<div class="art"><div class="ttxt">${esc(clip(t.charAt(0).toUpperCase() + t.slice(1), 90))}</div></div></div>`;
  };
  const cat = (id) => catOf(LBY[id], c);
  const cap0 = (t) => (t ? t.charAt(0).toUpperCase() + t.slice(1) : '');
  const hd = (label, desc) => `<div class="th"><span class="tk">${label}</span>${desc ? `<span class="tsep" aria-hidden="true">|</span><span class="tds">${esc(desc)}</span>` : ''}</div>`;

  const pi = c.plate ? c.plate.indexOf(':') : -1;
  const ptag = pi > 0 ? c.plate.slice(0, pi).trim() : '', pdesc = pi > 0 ? c.plate.slice(pi + 1).trim() : (c.plate || '');
  const plate = c.ps ? `<div class="t" tabindex="0" data-ti="${ti(tp(`Number plate · ${cat('plate').label}`, `${ptag ? ptag + ': ' : ''}${pdesc}`, draw('plate', c.ps)))}">${hd('Plate', cat('plate').label)}<div class="art">${draw('plate', c.ps)}</div></div>` : txtTile('Plate', `Number plate${ptag ? ' · ' + ptag.toLowerCase() : ''}`, pdesc, ptag ? ptag.toLowerCase() : '');
  const sc = cat('script');
  const pole = c.po ? `<div class="t" tabindex="0" data-ti="${ti(tp(`Utility pole · ${cat('pole').label}`, strip(c, c.pot || c.pos), draw('pole', c.po)))}">${hd('Poles', cat('pole').label)}<div class="art">${draw('pole', c.po)}</div><div class="tdx">${esc(clip(cap0(strip(c, c.pot || c.pos)), 150))}</div></div>` : txtTile('Poles', 'Utility poles', strip(c, c.pot || c.pos));
  const boll = c.bo ? `<div class="t" tabindex="0" data-ti="${ti(tp(`Bollard · ${cat('boll').label}`, strip(c, c.bot || c.bos), draw('bollard', c.bo)))}">${hd('Bollards', cat('boll').label)}<div class="art">${draw('bollard', c.bo)}</div><div class="tdx">${esc(clip(cap0(strip(c, c.bot || c.bos)), 150))}</div></div>` : txtTile('Bollards', 'Bollards', strip(c, c.bot || c.bos));
  const rc = cat('road'), wc = cat('warn');
  const road = c.ro ? `<div class="t" tabindex="0" data-ti="${ti(tp(`Road lines & signs${rc ? ' · ' + rc.label : ''}`, [wc ? `Warning signs: ${wc.label.charAt(0).toLowerCase() + wc.label.slice(1)}.` : '', strip(c, c.ros), roadDesc(c)].filter(Boolean).join(' '), draw('road', c.ro)))}">${hd('Road lines', rc ? rc.label : 'Road signs')}<div class="art">${draw('road', c.ro)}</div><div class="tdx">${esc(clip(cap0([wc ? `Warning signs: ${wc.label.charAt(0).toLowerCase() + wc.label.slice(1)}.` : '', strip(c, c.ros)].filter(Boolean).join(' ')), 150))}</div></div>` : txtTile('Road lines', 'Road lines & signs', strip(c, c.ros));

  const cam = D.cam[c.n];
  const camLab = !cam ? '' : /^sky/i.test(cam) ? 'Sky rift' : /^low/i.test(cam) ? 'Low camera' : (cam.match(/^([^:]{3,20}):/) || [, 'Camera quirk'])[1]; // label = text before the colon (Google car, Follow car, No car, Coverage)
  const camChip = cam ? `<span class="chip" tabindex="0" data-ti="${ti(tp(camLab, cam.replace(/^[^:]+:\s*/, '')))}">${camLab === 'Sky rift' ? 'Sky rift glitch' : esc(camLab)}</span>` : '';
  const tw = twinsOf(c);
  const twins = tw.length ? `<div class="twl">${tw.slice(0, 3).map((x) => `<button class="tw" data-go="${esc(x.o.n)}" data-ti="${ti(tp(`${x.o.short} · ${KIND_LABEL[x.k] || x.k}`, x.t))}"><span class="fl">${x.o.flag}</span><span class="nm">${esc(x.o.short)}</span><span class="tx">${esc(x.t)}</span></button>`).join('')}</div>` : '';
  const dl = c.side === 'L' ? 'Drives on the left' : 'Drives on the right';
  const K = CLUES.forCountry(c.code), cap1 = (t) => (t ? t.charAt(0).toUpperCase() + t.slice(1) : '');
  const where = (codes) => codes.filter((x) => x !== c.code).map((x) => BYC.get(x)).filter(Boolean).map((x) => x.short);
  const also = (codes) => { const o = where(codes); return o.length ? 'Also seen in ' + o.join(', ') + '.' : 'Only seen in ' + c.short + '.'; };
  // every word, code, letter and region is listed in full, and each one is a button: clicking it searches it on the globe
  const CLICK = ' Click to search it on the globe.';
  const q = (t) => ` role="button" data-q="${esc(t)}"`;
  const wd = (w, cls) => `<span class="wd${cls || ''}" tabindex="0"${q(w.k)} data-ti="${ti(tp(w.k, [cap1(w.m), also(w.cs)].filter(Boolean).join(' ') + CLICK))}">${esc(w.k)}</span>`;
  const regs = K.regions.map((r) => { const [a, b] = r.split(' / '); return `<span class="wd rg" tabindex="0"${q(a)} data-ti="${ti(tp(a, (b ? b + '.' : '') + ' Click to find it on the globe.'))}">${esc(a)}</span>`; }).join('');
  const pf = (w) => `<span class="wd pf" tabindex="0"${q(w.k)} data-ti="${ti(tp(w.k, [cap1(w.m), also(w.cs)].join(' ') + CLICK))}">${esc(w.k)}</span>`;
  const roads = K.route.map((w) => wd(w)).join('') + K.prefix.map(pf).join('');
  const streets = K.street.map((w) => wd(w)).join('');
  const signs = K.sign.map((w) => wd(w)).join('');
  const isGv = (ch) => (CLUES.CH.get(ch) || []).length <= 3;
  const letters = K.letters.map((ch) => { const cs = CLUES.CH.get(ch) || []; return `<span class="wd lt${cs.length <= 3 ? ' gv' : ''}" tabindex="0"${q(ch)} data-ti="${ti(tp(ch, (cs.length <= 3 ? `Giveaway letter: only ${cs.length === 1 ? c.short : 'in ' + where(cs.concat(c.code)).concat(c.short).filter((v, i, a) => a.indexOf(v) === i).join(', ')}.` : also(cs)) + CLICK))}">${esc(ch)}</span>`; }).join('');
  // Roadside clues: Poles, Bollards and Road lines in one sub-panel (no scrolling); closed, it shows the three drawings small
  const chevR = '<svg class="rv" viewBox="0 0 12 12" aria-hidden="true"><path d="M3 4.5 6 7.5 9 4.5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const thumbs = [['Poles', c.po && draw('pole', c.po), pole], ['Bollards', c.bo && draw('bollard', c.bo), boll], ['Road lines', c.ro && draw('road', c.ro), road]].filter((x) => x[1]);
  // hovering a drawing shows its description (the same tooltip the full tile had); nothing opens on a click
  const tipFor = (html) => { const m = html.match(/data-ti="(\d+)"/); return m ? m[1] : null; };
  const roadside = thumbs.length ? `<div class="vt-b rs"><span class="vt-r"><span class="vt-t">Roadside clues</span><span class="vt-c">Poles · Bollards · Road lines</span></span><span class="rs-pv">${thumbs.map(([k, a, tile]) => { const t = tipFor(tile); return `<span class="rs-th" tabindex="0"${t != null ? ` data-ti="${t}"` : ''}><span class="fr">${a}</span><i>${k}</i></span>`; }).join('')}</span></div>` : `<div class="g3 rows">${pole}${boll}${road}</div>`;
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
  // Visible text clues: Streets, Roads, Regions and Signs behind one button; the list floats over the rest of the card
  const groups = [['Letters', letters, K.letters.length], ['Streets', streets, K.street.length], ['Roads', roads, K.route.length + K.prefix.length], ['Regions', regs, K.regions.length], ['Signs', signs, K.sign.length]].filter((g) => g[1]);
  const nVT = groups.reduce((a, g) => a + g[2], 0);
  // what tells this country apart, readable without opening anything: its letters (giveaways first, in bold), then its street words
  const pvL = K.letters.slice().sort((a, b) => isGv(b) - isGv(a)).slice(0, 8).map((ch) => `<i class="pv-l${isGv(ch) ? ' gv' : ''}">${esc(ch)}</i>`).join('');
  const pvW = (K.street.length ? K.street : K.route).slice(0, 5).map((w) => `<i class="pv-w">${esc(w.k)}</i>`).join('');
  const preview = pvL || pvW ? `<span class="vt-pv">${pvL}${pvL && pvW ? '<i class="pv-s" aria-hidden="true"></i>' : ''}${pvW}</span>` : '';
  const reads = groups.length ? `<details class="dd vt"><summary class="vt-b"><span class="vt-r"><span class="vt-t">Visible text clues</span><span class="vt-c">${groups.map((g) => esc(g[0])).join(' · ')}</span><span class="rn">${nVT}</span>${chev}</span>${preview}</summary><div class="dd-p vt-p">${groups.map((g) => `<div class="vt-g"><div class="vt-h">${g[0]}<span class="rn">${g[2]}</span></div><div class="chs">${g[1]}</div></div>`).join('')}</div></details>` : '';

  // Plonk It photos: at once when the country's file is already loaded, else a placeholder until it arrives (wirePk)
  const PKX = (window.PLONKIT_INDEX || {})[c.code], PKD = (window.PLONKIT || {})[c.code];
  const pkFoot = PKX ? `<div class="pk-cr">Photos and notes: <a href="https://www.plonkit.net/${esc(PKX[0])}" target="_blank" rel="noopener noreferrer">${esc(c.short)} on Plonk It</a> by Plonk It contributors, <a href="https://creativecommons.org/licenses/by-nc-sa/4.0/" target="_blank" rel="noopener noreferrer">CC BY-NC-SA 4.0</a>. Shown from plonkit.net, not copied.</div>` : '';
  const pkBody = !PKX ? '' : PKD ? pkPane(c, PKD, ti, tp) + pkFoot : `<div class="pk-load" role="status">Loading photos from the Plonk It guide…</div>${pkFoot}`;
  el.innerHTML = `<div class="kc-h"><div class="kc-flag" role="img" aria-label="Flag of ${esc(c.short)}">${c.flag}</div>
      <div class="kc-id"><div class="kc-l1"><span class="kc-name" title="${esc(c.short)}">${esc(c.short)}</span><span class="kc-dom">${esc(c.dom)}</span></div>
      <div class="kc-l2"><span class="pill" tabindex="0" data-ti="${ti(tp(dl))}">${carSvg(c.side === 'L')}${c.side === 'L' ? 'Left' : 'Right'}</span><span class="pill call" tabindex="0" data-ti="${ti(tp('Calling code', 'Phone numbers from abroad start with ' + c.call + '.'))}">☎ ${esc(c.call)}</span>${lang}</div></div><span class="sp"></span>
      <button class="btn kc-cmp" data-a="cmp" title="Compare side by side (or Shift-click another country)"><span aria-hidden="true">⇄</span> Compare</button>
      <button class="ib" data-a="close" aria-label="Close Key Card" title="Close (Esc)">✕</button></div>
    <div class="kc-tabs" role="tablist" aria-label="Key Card sections"><button class="kc-tab" role="tab" data-tab="clues" id="kct-c" aria-controls="kcp-c">Clues</button><button class="kc-tab" role="tab" data-tab="routes" id="kct-r" aria-controls="kcp-r">Routes</button><button class="kc-tab" role="tab" data-tab="photos" id="kct-p" aria-controls="kcp-p">Photos</button></div>
    <div class="kc-p" id="kcp-p" role="tabpanel" aria-labelledby="kct-p" hidden>${refsHTML(c)}</div>
    <div class="kc-r" id="kcp-r" role="tabpanel" aria-labelledby="kct-r" hidden>${routePane(c)}</div>
    <div class="kc-b" id="kcp-c" role="tabpanel" aria-labelledby="kct-c"><div class="g2 g1">${plate}</div>${PKX ? `<section class="kc-pk" id="kc-pk" aria-label="Photos from the Plonk It guide">${pkBody}</section>` : `${roadside}
      ${reads}`}
      <div class="kc-bio" id="kc-bio" tabindex="0" data-ti="${ti(tp('Biomes', 'Share of the country\'s land in each biome (RESOLVE Ecoregions 2017). Vegetation often tells look-alikes apart. The map\'s Biomes button shows them on the globe.'))}"${BIO.ready() ? '' : ' hidden'}><span class="bio-k">Biomes</span>${BIO.html(BIO.country(c.code))}</div>
      ${camChip ? `<div class="meta">${camChip}</div>` : ''}${twins}</div>`;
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
    el.querySelector('.kc-b').hidden = t !== 'clues'; el.querySelector('.kc-r').hidden = t !== 'routes'; el.querySelector('.kc-p').hidden = t !== 'photos'; hideTip();
  };
  el.querySelectorAll('.kc-tab').forEach((b) => {
    b.onclick = () => setTab(b.dataset.tab);
    b.onkeydown = (ev) => { if (ev.key === 'ArrowRight' || ev.key === 'ArrowLeft') { ev.preventDefault(); const ks = ['clues', 'routes', 'photos'], t = ks[(ks.indexOf(CARD_TAB) + (ev.key === 'ArrowRight' ? 1 : ks.length - 1)) % ks.length]; setTab(t); el.querySelector(`.kc-tab[data-tab="${t}"]`).focus(); } };
  });
  setTab(CARD_TAB);
  wirePhotos(el.querySelector('.kc-p'));
  el.querySelectorAll('[data-go]').forEach((b) => { b.onclick = (e) => { hideTip(); if (e.shiftKey) openCompare(S.sel, b.dataset.go); else select(b.dataset.go); }; });
  el.querySelectorAll('[data-q]').forEach((b) => {
    b.onclick = () => { hideTip(); if (searchShow) searchShow(b.dataset.q); };
    b.onkeydown = (ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); b.click(); } };
  });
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
  card.addEventListener('focusin', (e) => { const t = tipEl(e); if (t) showT(t); });
  card.addEventListener('focusout', hideTip);
  card.addEventListener('scroll', hideTip, true);
  card.addEventListener('error', (e) => { const a = e.target.tagName === 'IMG' && e.target.closest('.pk-ph'); if (a) a.classList.add('bad'); }, true); // a photo that failed (offline): its caption stays
  card.addEventListener('click', (e) => { // touch: tap a tile to read its tooltip, tap again to dismiss
    const t = tipEl(e); if (!t || lastPT === 'mouse' || t.tagName === 'BUTTON') return;
    if (t.tagName === 'A') { // a photo: the first tap shows it large with its caption, a second tap opens it on Plonk It
      if (tip.hidden || tip.dataset.for !== t.dataset.ti) { e.preventDefault(); showT(t); tip.dataset.for = t.dataset.ti; }
      return;
    }
    if (!tip.hidden && tip.dataset.for === t.dataset.ti) hideTip(); else { showT(t); tip.dataset.for = t.dataset.ti; }
  });
})();


/* ---------- COMPARE: two countries side by side, the rows where they differ are the tells ---------- */
let CMP_DIFF = false; // "Differences only"
const cap = (t) => (t ? t.charAt(0).toUpperCase() + t.slice(1) : '');
const CMP_ROWS = [
  {k: 'Driving side', key: (c) => sideOf(c), art: (c) => `<span class="cmp-car">${carSvg(c.side === 'L')}</span>`, lab: (c) => (c.side === 'L' ? 'Left' : 'Right')},
  {k: 'Plate', key: (c) => (catOf(LBY.plate, c) || {}).id, art: (c) => (c.ps ? draw('plate', c.ps) : ''), lab: (c) => (catOf(LBY.plate, c) || {}).label, txt: (c) => (c.plate || '').replace(/^[^:]+:\s*/, '')},
  {k: 'Language', key: (c) => c.lang || null, art: (c) => (c.script ? `<div class="cmp-sample">${esc(c.script)}</div>` : ''), lab: (c) => c.lang, txt: (c) => strip(c, c.note)},
  {k: 'Poles', key: (c) => (catOf(LBY.pole, c) || {}).id, art: (c) => (c.po ? draw('pole', c.po) : ''), lab: (c) => (catOf(LBY.pole, c) || {}).label, txt: (c) => strip(c, c.pot || c.pos)},
  {k: 'Bollards', key: (c) => (catOf(LBY.boll, c) || {}).id, art: (c) => (c.bo ? draw('bollard', c.bo) : ''), lab: (c) => (catOf(LBY.boll, c) || {}).label, txt: (c) => strip(c, c.bot || c.bos)},
  {k: 'Road lines', key: (c) => (catOf(LBY.road, c) || {}).id, art: (c) => (c.ro ? draw('road', c.ro) : ''), lab: (c) => (catOf(LBY.road, c) || {}).label, txt: (c) => [strip(c, c.ros), roadDesc(c)].filter(Boolean).join(' ')},
  {k: 'Warning signs', key: (c) => (catOf(LBY.warn, c) || {}).id, lab: (c) => (catOf(LBY.warn, c) || {}).label},
  {k: 'Street words', lab: (c) => CLUES.forCountry(c.code).street.slice(0, 5).map((w) => w.k).join(', ')},
  {k: 'Letters', lab: (c) => CLUES.forCountry(c.code).letters.slice(0, 10).join(' ')},
  {k: 'Domain · phone', lab: (c) => `${c.dom} · ${c.call}`},
  {k: 'Biomes', key: (c) => { const L = BIO.country(c.code); return L && L.length ? L[0].b : null; }, html: (c) => BIO.html(BIO.country(c.code)), lab: (c) => '', txt: (c) => ''}, // main biome decides Same / Differs
  {k: 'Houses', txt: (c) => cap(c.arch ? strip(c, c.arch) : '')},
  {k: 'Car and camera', txt: (c) => D.cam[c.n] || ''}];
function cmpPartner(n) { // a sensible second country: its first look-alike, else a neighbour on the same continent
  const c = BY.get(n), tw = twinsOf(c);
  if (tw.length) return tw[0].o.n;
  const d = C.find((x) => x !== c && regionOf(x) === regionOf(c) && sideOf(x) === sideOf(c)) || C.find((x) => x !== c);
  return d.n;
}
function openCompare(a, b) {
  if (!a || !BY.get(a)) return;
  if (!b || b === a || !BY.get(b)) b = cmpPartner(a);
  S.cmp = [a, b]; S.landing = false; hideTip();
  syncURL(true); renderCompare(); syncChrome();
  const x = $('#cmp-x'); if (x) x.focus({preventScroll: true});
}
function closeCompare() { if (!S.cmp) return; S.cmp = null; hideTip(); syncURL(true); renderCompare(); }
function renderCompare() {
  const el = $('#cmp'), on = !!S.cmp;
  el.hidden = !on; $('#stage').classList.toggle('comparing', on);
  if (!on) { el.innerHTML = ''; return; }
  if (!BIO.ready()) BIO.load().then(() => { if (S.cmp) renderCompare(); }); // the Biomes row fills in once its data is here
  const [a, b] = S.cmp.map((n) => BY.get(n));
  const pair = TW.find((t) => (t.a === a && t.b === b) || (t.a === b && t.b === a));
  const opts = (sel) => Object.keys(REGIONS).concat('Other').map((r) => { const cs = C.filter((c) => regionOf(c) === r); return cs.length ? `<optgroup label="${r}">${cs.map((c) => `<option value="${esc(c.n)}"${c === sel ? ' selected' : ''}>${esc(c.short)}</option>`).join('')}</optgroup>` : ''; }).join('');
  const head = (c, i) => `<div class="cmp-col"><span class="kc-flag">${c.flag}</span><select class="cmp-sel" data-i="${i}" aria-label="${i ? 'Second' : 'First'} country">${opts(c)}</select><button class="btn cmp-open" data-n="${esc(c.n)}">Key Card</button></div>`;
  let nDiff = 0, nRows = 0;
  const rows = CMP_ROWS.map((r) => {
    const cell = (c) => {
      const art = r.art ? r.art(c) : '', lab = r.lab ? r.lab(c) : '', txt = r.txt ? r.txt(c) : '';
      if (r.html) { const h = r.html(c); return h ? `<div class="cmp-cell cmp-bio">${h}</div>` : `<div class="cmp-cell na">${BIO.ready() ? 'Not documented' : 'Loading…'}</div>`; }
      if (!art && !lab && !txt) return `<div class="cmp-cell na">Not documented</div>`;
      return `<div class="cmp-cell">${art ? `<div class="cmp-art">${art}</div>` : ''}${lab ? `<b>${esc(lab)}</b>` : ''}${txt ? `<p>${esc(txt)}</p>` : ''}</div>`;
    };
    const ka = r.key ? r.key(a) : undefined, kb = r.key ? r.key(b) : undefined;
    const has = (c) => (r.html && (r.html(c) || !BIO.ready())) || (r.art && r.art(c)) || (r.lab && r.lab(c)) || (r.txt && r.txt(c));
    if (!has(a) && !has(b)) return '';
    nRows++;
    const known = r.key && ka != null && kb != null;
    const diff = known && ka !== kb; if (diff) nDiff++;
    const tag = !known ? '' : diff ? '<span class="cmp-tag d">Differs</span>' : '<span class="cmp-tag">Same</span>';
    return `<div class="cmp-row${diff ? ' diff' : ''}${known && !diff ? ' same' : ''}${!known ? ' free' : ''}"><div class="cmp-k">${esc(r.k)}${tag}</div>${cell(a)}${cell(b)}</div>`;
  }).join('');
  el.innerHTML = `<div class="cmp-in" role="dialog" aria-modal="false" aria-labelledby="cmp-h">
    <div class="cmp-top"><h2 id="cmp-h">Compare</h2>
      <button class="chip cmp-diff" aria-pressed="${CMP_DIFF}" title="Hide the rows where both countries are the same">Differences only</button>
      <span class="sp"></span><button class="ib" id="cmp-sw" aria-label="Swap the two countries" title="Swap">⇄</button><button class="ib" id="cmp-x" aria-label="Close the comparison" title="Close (Esc)">✕</button></div>
    ${pair ? `<div class="cmp-pair"><span class="kind">Look-alike · ${esc(KIND_LABEL[pair.k] || pair.k)}</span>${esc(pair.t)}</div>` : ''}
    <div class="cmp-grid${CMP_DIFF ? ' only-diff' : ''}"><div class="cmp-row cmp-hd"><div class="cmp-k cmp-sum">${nDiff} of ${nRows} rows differ</div>${head(a, 0)}${head(b, 1)}</div>${rows}</div>
    <p class="cmp-note">“Same” and “Differs” compare the groups the drawings belong to (plate colours, pole and bollard families, line colours); look at the drawings for the finer details.</p></div>`;
  el.querySelectorAll('.cmp-sel').forEach((sl) => { sl.onchange = () => { const v = S.cmp.slice(); v[+sl.dataset.i] = sl.value; if (v[0] === v[1]) v[1 - sl.dataset.i] = cmpPartner(sl.value); S.cmp = v; syncURL(true); renderCompare(); el.querySelectorAll('.cmp-sel')[+sl.dataset.i].focus(); }; });
  el.querySelectorAll('.cmp-open').forEach((bt) => { bt.onclick = () => { const n = bt.dataset.n; S.cmp = null; renderCompare(); select(n); }; });
  $('#cmp-sw', el).onclick = () => { S.cmp = [S.cmp[1], S.cmp[0]]; syncURL(false); renderCompare(); $('#cmp-sw').focus(); };
  $('#cmp-x', el).onclick = closeCompare;
  $('.cmp-diff', el).onclick = () => { CMP_DIFF = !CMP_DIFF; renderCompare(); $('.cmp-diff').focus(); };
}


/* ---------- START SCREEN: three ways in, with the progress kept in this browser ---------- */
let landShown = false;
function syncLanding() {
  const el = $('#land'), on = !!S.landing;
  if (on && !landShown) paintLanding();
  landShown = on; el.hidden = !on; el.inert = !on;
  $('#stage').classList.toggle('landing', on);
}
function leaveLanding(push) { if (!S.landing) return; S.landing = false; syncChrome(); if (push) syncURL(true); }
function paintLanding() {
  const st = sLoad(), done = (st.done || {}), nDone = STEPS.filter((x, i) => done[i]).length, next = STEPS.findIndex((x, i) => !done[i]);
  const all = {types: QTYPES.map((q) => q.id), region: 'all', top: false}, [learnt, total] = drillScope(all);
  const seen = Object.keys(QS.mem || qLoad().cards || {}).length;
  const nPole = C.filter((c) => c.po).length, nBoll = C.filter((c) => c.bo).length;
  const tries = [['Kungsgatan', 'street'], ['ß', 'letter'], ['.pl', 'domain'], ['Jalan', 'street'], ['ถนน', 'Thai'], ['0361', 'area code']];
  const pct = (a, b) => (b ? Math.round(100 * a / b) : 0);
  const fresh = !nDone && !seen;
  $('#land').innerHTML = `<div class="land-in">
    <button class="ib land-x" data-l="close" aria-label="Close the start screen" title="Close (Esc)">✕</button>
    <header class="land-hero">
      <p class="land-eye">GeoGuessr meta, on one globe</p>
      <h2>${fresh ? 'Learn to tell every country apart' : 'Welcome back'}</h2>
      <p class="land-sub">${fresh ? 'Driving side, plates, scripts, poles, bollards, road lines, regions and the look-alike pairs that cost the most points. Pick a way in:' : 'Pick up where you left off, or try something new:'}</p>
      <div class="land-stats"><span><b>${C.length}</b> countries</span><span><b>${TW.length}</b> look-alike pairs</span><span><b>${nPole}</b> pole drawings</span><span><b>${nBoll}</b> bollard drawings</span></div>
    </header>
    <div class="land-doors">
      <section class="door">
        <span class="door-n">1</span><h3>Decode a sign</h3>
        <p>Type anything you read in a round: a street word, letter, route, town or .domain. The countries it could be light up.</p>
        <div class="door-try">${tries.map(([k, m]) => `<button class="chip" data-try="${esc(k)}" title="${esc(m)}">${esc(k)}</button>`).join('')}</div>
        <button class="btn pri" data-l="search">Start typing <span class="muted">/</span></button>
      </section>
      <section class="door">
        <span class="door-n">2</span><h3>Follow the study path</h3>
        <p>${next < 0 ? 'All ten steps are done. Revisit any of them, or keep practising.' : `Ten steps from Beginner to Pro. ${nDone ? 'Next up' : 'First step'}: <b>${esc(STEPS[next].t)}</b>.`}</p>
        <div class="door-m"><span>${nDone} of ${STEPS.length} steps done</span><span class="qz-track"><i style="width:${pct(nDone, STEPS.length)}%"></i></span></div>
        <button class="btn pri" data-l="study">${nDone ? 'Continue' : 'Start the path'}</button>
      </section>
      <section class="door">
        <span class="door-n">3</span><h3>Practise</h3>
        <p>A drawing or a sample of writing, four countries to pick from. The wrong options are look-alikes, and missed ones come back sooner.</p>
        <div class="door-m"><span>${learnt} of ${total} clue cards learnt</span><span class="qz-track"><i style="width:${pct(learnt, total)}%"></i></span></div>
        <button class="btn pri" data-l="practice">${seen ? 'Keep practising' : 'Start a quiz'}</button>
      </section>
    </div>
    <div class="land-more">
      <button class="btn" data-l="globe">Explore the globe</button>
      <button class="btn" data-l="random">Random country</button>
      <button class="btn" data-l="pair">Random look-alike pair ⇄</button>
    </div>
    <p class="land-foot">Progress stays in this browser. The title “World Meta Explorer” at the top brings you back here.</p>
  </div>`;
}
$('#land').addEventListener('click', (e) => {
  const t = e.target.closest('button'); if (!t) { if (e.target === $('#land')) leaveLanding(true); return; }
  if (t.dataset.try) { if (searchSet) searchSet(t.dataset.try); return; }
  const a = t.dataset.l;
  if (a === 'search') { leaveLanding(true); $('#sq').focus(); }
  else if (a === 'study' || a === 'practice') setView(a);
  else if (a === 'globe' || a === 'close') leaveLanding(true);
  else if (a === 'random') { const pool = C.filter((c) => !S.drive || sideOf(c) === S.drive); select(pool[Math.floor(Math.random() * pool.length)].n); }
  else if (a === 'pair') { const t2 = TW[Math.floor(Math.random() * TW.length)]; openCompare(t2.a.n, t2.b.n); }
});

/* ---------- REAL PHOTOS: links straight to the photos on Plonk It, Geometas and GeoCoach for the open country ---------- */
// refs.js holds, per country, the anchors of each source's photo for a clue: Plonk It tip anchors (#xxxx on the country guide),
// Geometas detail pages (one photo per page) and GeoCoach feature anchors (#feature-N on the country page or a meta page).
const REF_CATS = [['p', 'Number plates', '<rect x="2.5" y="6" width="15" height="8" rx="1.5"/><path d="M5.5 10h4M11.5 10h3"/>'], ['b', 'Bollards', '<path d="M8 17V5.5L10 3l2 2.5V17z"/><path d="M8 8h4"/>'],
  ['o', 'Utility poles', '<path d="M10 3v14M5 6h10M6.5 9h7"/>'], ['c', 'Google car & camera', '<path d="M3 12.5l1.5-4h11l1.5 4v3H3z"/><circle cx="6.5" cy="15.5" r="1.3"/><circle cx="13.5" cy="15.5" r="1.3"/><path d="M10 8.5V4.5"/><circle cx="10" cy="3.5" r="1"/>'],
  ['h', 'Houses & roofs', '<path d="M3 9.5 10 4l7 5.5"/><path d="M5 8.5V16h10V8.5"/>'], ['r', 'Road lines', '<path d="M6 17 8 3M14 17 12 3M10 5v2M10 10v2M10 15v2"/>'], ['v', 'Chevrons', '<path d="M5 4l6 6-6 6M10 4l6 6-6 6"/>']];
const REF_SRC = {pk: 'Plonk It', gm: 'Geometas', gc: 'GeoCoach'};
const GC_PAGES = ['bollards', 'poles', 'license-plate', 'chevron'];
function refLinks(code) {
  const R = window.REFS || {}, by = {}, guides = [];
  const add = (cat, src, url) => { (by[cat] || (by[cat] = [])).push([src, url]); };
  const parse = (v) => { if (!v) return null; const i = v.indexOf(':'); return [v.slice(0, i), v.slice(i + 1).split(',').filter(Boolean)]; };
  const pk = parse((R.pk || {})[code]), gm = parse((R.gm || {})[code]), gc = parse((R.gc || {})[code]);
  if (pk) { pk[1].forEach((x) => add(x[0], 'pk', `https://www.plonkit.net/${pk[0]}#${x.slice(1)}`)); guides.push(['pk', `https://www.plonkit.net/${pk[0]}`]); }
  if (gm) { gm[1].forEach((x) => add(x[0], 'gm', `https://www.geometas.com/metas/detail/${x.slice(1)}/`)); guides.push(['gm', `https://www.geometas.com/metas/countries/${gm[0]}/`]); }
  if (gc) {
    gc[1].forEach((x) => { const [id, pg] = x.slice(1).split('@'); add(x[0], 'gc', pg != null ? `https://www.geocoach.me/theory/meta/${GC_PAGES[+pg]}#feature-${id}` : `https://www.geocoach.me/theory/${gc[0]}/identify#feature-${id}`); });
    if (gc[0]) guides.push(['gc', `https://www.geocoach.me/theory/${gc[0]}/identify`]);
  }
  return {by, guides};
}
let PHOTO_TAB = 'p'; // the open photo sub-tab, remembered while browsing countries
const GUIDE_ICON = '<path d="M3.5 4.5h4.5a2 2 0 0 1 2 2V16a1.7 1.7 0 0 0-1.7-1.7H3.5z"/><path d="M16.5 4.5H12a2 2 0 0 0-2 2V16a1.7 1.7 0 0 1 1.7-1.7h4.8z"/>';
function refsHTML(c) { // the Key Card's Photos tab: one sub-tab per clue, each a list of links to the real photos on Plonk It, Geometas and GeoCoach
  const {by, guides} = refLinks(c.code);
  const ext = ' target="_blank" rel="noopener noreferrer"';
  const cats = REF_CATS.filter(([k]) => by[k]).map(([k, label, icon]) => [k, label, icon, by[k].length]);
  if (guides.length) cats.push(['g', 'Full guides', GUIDE_ICON, guides.length]);
  const intro = `<p class="refs-sub">Our tiles are drawings. These open the real photos for ${esc(c.short)} on each guide, in a new tab.</p>`;
  if (!cats.length) return `${intro}<p class="refs-none">No photo links for ${esc(c.short)} yet.</p>`;
  const cur = cats.some((x) => x[0] === PHOTO_TAB) ? PHOTO_TAB : cats[0][0];
  const ico = (icon) => `<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icon}</svg>`;
  const tabs = cats.map(([k, label, icon, n]) => `<button class="ph-tab" role="tab" data-pt="${k}" id="pht-${k}" aria-controls="php-${k}" aria-selected="${k === cur}" tabindex="${k === cur ? 0 : -1}">${ico(icon)}<span>${label}</span><span class="n">${n}</span></button>`).join('');
  const link = (src, url, title, sub) => `<a class="ph-l ${src}" href="${esc(url)}"${ext}><i aria-hidden="true"></i><span class="ph-t"><b>${title}</b><small>${sub}</small></span><span class="ext" aria-hidden="true">↗</span></a>`;
  const panes = cats.map(([k, label]) => {
    let items;
    if (k === 'g') items = guides.map(([src, url]) => link(src, url, REF_SRC[src], `Full ${esc(c.short)} guide`)).join('');
    else {
      const cnt = {}, tot = {}; by[k].forEach(([src]) => { tot[src] = (tot[src] || 0) + 1; });
      items = by[k].map(([src, url]) => { cnt[src] = (cnt[src] || 0) + 1; return link(src, url, REF_SRC[src], `${label}${tot[src] > 1 ? ` · photo ${cnt[src]} of ${tot[src]}` : ''}`); }).join('');
    }
    return `<div class="ph-p" role="tabpanel" id="php-${k}" aria-labelledby="pht-${k}"${k === cur ? '' : ' hidden'}>${items}</div>`;
  }).join('');
  return `${intro}<div class="ph-tabs" role="tablist" aria-label="Photos by clue">${tabs}</div>${panes}`;
}
function wirePhotos(el) { // sub-tabs inside the Photos tab
  const tabs = [...el.querySelectorAll('.ph-tab')]; if (!tabs.length) return;
  const set = (k, focus) => {
    PHOTO_TAB = k;
    tabs.forEach((b) => { const on = b.dataset.pt === k; b.setAttribute('aria-selected', String(on)); b.tabIndex = on ? 0 : -1; if (on && focus) b.focus(); });
    const t = tabs.find((b) => b.dataset.pt === k), row = el.querySelector('.ph-tabs');
    if (t && row) row.scrollTo({left: Math.max(0, t.offsetLeft - row.offsetLeft - (row.clientWidth - t.offsetWidth) / 2), behavior: reduceMotion() ? 'auto' : 'smooth'});
    el.querySelectorAll('.ph-p').forEach((p) => { p.hidden = p.id !== 'php-' + k; });
  };
  tabs.forEach((b, i) => {
    b.onclick = () => set(b.dataset.pt);
    b.onkeydown = (ev) => { if (ev.key === 'ArrowRight' || ev.key === 'ArrowLeft') { ev.preventDefault(); set(tabs[(i + (ev.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length].dataset.pt, true); } };
  });
}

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

/* ---------- wiring ---------- */
buildChrome();
placeChrome();
// the layout switched (a phone or tablet turned): move the tabs, redo the glass panels and re-frame the map, as a resize does
if (PHONE.addEventListener) PHONE.addEventListener('change', () => { placeChrome(); syncImmersive(); if (VIEW && VIEW.update) VIEW.update(); showActiveTab(); });
// mobile/keycard.js (mobile layout): the Key Card sheet changed height, or was swiped to the next / previous country
document.addEventListener('geo-card-snap', () => { if (VIEW && VIEW.update) VIEW.update(); });
document.addEventListener('geo-relayout', () => { syncImmersive(); if (VIEW && VIEW.update) VIEW.update(); }); // the page around the map changed size
document.addEventListener('geo-card-step', (e) => { if (!S.sel || S.cmp) return; const i = C.indexOf(BY.get(S.sel)); select(C[(i + (e.detail > 0 ? 1 : -1) + C.length) % C.length].n); });
mountSearch();
setTimeout(() => { // the route schematics (Key Card, Routes tab) are not needed for the first picture
  const el = document.createElement('script'); el.src = 'shared/data/routes.js?v=2026-11-24a'; el.onload = () => { if (S.sel) renderCard(); }; document.head.appendChild(el);
}, 150);
$('#sq').addEventListener('focus', loadPlaces);
$('#sbox').addEventListener('pointerenter', loadPlaces); // a pointer heading for the search line: start fetching its index
const about = $('#about');
document.addEventListener('click', (e) => {
  const t = e.target.closest('button');
  if (!about.hidden && !e.target.closest('#about') && !(t && t.id === 'info')) { about.hidden = true; $('#info').setAttribute('aria-expanded', 'false'); }
  if (!t) return;
  if (t.classList.contains('tab')) { setView(t.dataset.v); return; }
  if (t.dataset.d) { S.drive = S.drive === t.dataset.d ? null : t.dataset.d; refresh(); return; }
  if (t.dataset.fd != null) { S.drive = t.dataset.fd || null; gfiltOpen(false); refresh(); $('#gfilt-b').focus(); return; }
  if (t.id === 'gfilt-b') { gfiltOpen($('#gfilt-m').hidden); return; }
  if (t.id === 'fclr') { S.drive = null; refresh(); return; }
  if (t.id === 't3d') { // the 3D view of the map: saved, and passed to a map that is open (map.js)
    const on = t.getAttribute('aria-pressed') !== 'true'; t.setAttribute('aria-pressed', String(on));
    try { localStorage.setItem('geo.3d.v1', on ? '1' : '0'); } catch (err) { /* storage off: this visit only */ }
    window.dispatchEvent(new CustomEvent('geo-3d', {detail: on})); return;
  }
  if (t.id === 'info') { about.hidden = !about.hidden; t.setAttribute('aria-expanded', String(!about.hidden)); }
});
// the title is the way home: the start screen over the globe, turned back to its starting view, with no country open,
// no comparison, no search and no filter
function goHome() {
  if (!about.hidden) { about.hidden = true; $('#info').setAttribute('aria-expanded', 'false'); }
  hideTip();
  urlMute++;
  try {
    S.drive = null; S.sel = null; S.cmp = null;
    if (S.q && searchSet) searchSet('');
    if (S.view !== 'globe') { S.view = 'globe'; mountView(); } else { renderCard(); if (VIEW && VIEW.home) VIEW.home(); }
    renderCompare();
    S.landing = true;
    refresh();
  } finally { urlMute--; }
  syncURL(true);
  window.scrollTo(0, 0);
}
$('#home').addEventListener('click', (e) => { if (e.button || e.ctrlKey || e.metaKey || e.shiftKey) return; e.preventDefault(); goHome(); });
const onNav = () => { if (location.hash !== stateHash() && !(!location.hash && S.landing)) applyURL(); }; // Back and Forward fire both events
window.addEventListener('popstate', onNav);
window.addEventListener('hashchange', onNav);
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    if (!about.hidden) { about.hidden = true; return; }
    if (document.querySelector('#card details.dd[open]')) { ddClose(); return; } // Esc closes an open dropdown first, then the Key Card
    if (S.cmp) { closeCompare(); return; }
    if (S.landing) { S.landing = false; syncChrome(); syncURL(true); return; }
    if (S.sel) select(null); return;
  }
  if (['INPUT', 'TEXTAREA', 'SELECT'].includes((e.target.tagName || ''))) return;
  if (e.key === '/' && !e.ctrlKey && !e.metaKey) { e.preventDefault(); $('#sq').focus(); return; }
  if (S.sel && !S.cmp && !S.landing && (e.key === 'ArrowRight' || e.key === 'ArrowLeft') && !e.target.closest('svg, [role="tab"], .maplibregl-canvas')) { // tabs and the map use the arrow keys themselves
    const i = C.indexOf(BY.get(S.sel)); select(C[(i + (e.key === 'ArrowRight' ? 1 : -1) + C.length) % C.length].n);
  }
});
applyURL();
window.__app = {S, C, select, setView, GEO, pickRegion: (id) => { if (searchRegion) searchRegion(id); }, refresh, get view() { return VIEW; }}; // handy for debugging (view.stat: recent globe frame times)
})();
