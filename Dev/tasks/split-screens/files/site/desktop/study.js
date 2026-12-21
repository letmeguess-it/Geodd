/* Geodd: the Study screen (the learning path). Loaded by app.js (loadScreen) the first time the screen opens. */
'use strict';
/* ---------- study path ---------- */
// The order to learn the meta in, following the Beginner, Amateur and Pro cheatsheets: read the signs first, then the roadside,
// then split the hard pairs. Each step names example countries (each opens its Key Card) and may open another view;
// "done" ticks are kept in this browser only. (The Practice quiz and its drills were removed on 15 Dec.)
const SKEY = 'geo.study.v1';
const sLoad = () => { try { return JSON.parse(localStorage.getItem(SKEY)) || {}; } catch (e) { return {}; } };
const sSave = (m) => { try { localStorage.setItem(SKEY, JSON.stringify(m)); } catch (e) { /* storage off */ } };
const STEPS = [
  {lv: 'Beginner', t: 'Driving side and the sun', why: 'Two checks that cut the map in half before you read anything.',
    pts: ['Which side do cars drive on? About a quarter of the countries here drive on the left: most of southern and eastern Africa, South Asia, Japan, Indonesia, the UK, Ireland, Australia and New Zealand.', 'Sun in the northern part of the sky (shadows pointing south): you are in the Southern Hemisphere.', 'Use the filter button at the top of the map to see which countries remain.'],
    ex: () => C.filter((c) => isTop50(c) && sideOf(c) === 'L'), go: {view: 'globe', label: 'Open the globe'}},
  {lv: 'Beginner', t: 'Recognise the script', why: 'The alphabet on a sign usually narrows it to one region, often to a few countries.',
    pts: ['Cyrillic, Greek, Arabic, Hebrew, Georgian and Armenian.', 'Thai (small loops), Lao (rounder), Khmer (crowns and stacks); Devanagari and Bengali (a line on top).', 'Hangul (circles and boxes), Japanese kana (の ア), Chinese characters only.'],
    ex: () => ['Russia', 'Greece', 'Israel', 'Georgia', 'Thailand', 'India', 'South Korea', 'Japan'].map(find).filter(Boolean)},
  {lv: 'Beginner', t: 'Special letters and street words', why: 'In Latin-script Europe, one letter or a street ending often gives the country away.',
    pts: ['Nordic: å ä ö (Sweden), ä ö but no å in Finnish (Finland), æ ø å (Denmark, Norway), þ ð (Iceland).', 'Central and Eastern: ł (Poland), ř ů (Czechia), ő ű (Hungary), ș ț (Romania), ß (Germany, Austria).', 'Street words: -gatan, -vej / -vei, -straße / Strasse, ulica, utca, Rruga, Calle / Rua.'],
    ex: () => ['Sweden', 'Denmark', 'Iceland', 'Poland', 'Czechia', 'Hungary', 'Romania', 'Germany'].map(find).filter(Boolean)},
  {lv: 'Beginner', t: 'Number plates and domains', why: 'Plates show up in most towns, and their colour and strips are fast to read.',
    pts: ['EU plates: blue strip on the left; yellow plates in the Netherlands and Luxembourg; yellow rear plates in the UK.', 'Mercosur plates (blue top band) in Argentina, Brazil, Uruguay and Paraguay; boxy North American plates; black plates in Malaysia.', 'A web address on a shop sign (.pl, .cz) names the country: type it into the search line.'],
    ex: () => ['United Kingdom', 'Netherlands', 'Luxembourg', 'Italy', 'Argentina', 'Colombia', 'Malaysia', 'United States'].map(find).filter(Boolean)},
  {lv: 'Amateur', t: 'Road lines and signs', why: 'Line colours and sign words work on any road, even without towns.',
    pts: ['Yellow centre lines: the Americas (except Chile) and a few others; yellow outer lines: southern Africa.', 'Dashed white outer edges in Sweden and Denmark (solid in Norway); dashed yellow edges in Ireland.', 'Stop-sign words: ALTO in Mexico, Guatemala and Costa Rica; PARE in Panama and most of South America.'],
    ex: () => ['United States', 'Chile', 'South Africa', 'Sweden', 'Norway', 'Ireland', 'Mexico', 'Brazil'].map(find).filter(Boolean)},
  {lv: 'Amateur', t: 'Bollards of the 50 most-played countries', why: 'Bollards stand along almost every rural road in Europe and many other places.',
    pts: ['Look at shape (wedge, flat, round), cap colour and reflector colour, front and back.', 'Learn the European family first: Germany, Austria, Italy, France, Poland, Czechia, the Nordics.', 'A missing bollard is a clue too: Argentina, Brazil and Singapore have none.'],
    ex: () => C.filter((c) => isTop50(c) && c.bo && c.bO.none !== 'yes')},
  {lv: 'Amateur', t: 'Utility poles of the 50 most-played countries', why: 'Poles appear even where nothing else does, from fields to deserts.',
    pts: ['Material and cross-section: wood, round or square concrete, steel.', 'Holes and slots: holey Hungary and Romania, slotted Poland, ladder poles in Brazil.', 'Stripes and paint: Japan, Taiwan and South Korea stripe theirs differently.'],
    ex: () => C.filter((c) => isTop50(c) && c.po && c.pO.none !== 'yes')},
  {lv: 'Pro', t: 'Look-alike pairs, continent by continent', why: 'Most lost points come from neighbours that share a language, plates or roads.',
    pts: ['Go through one continent at a time in Look-alikes; each pair says what splits it.', 'Open both Key Cards of a pair (⇄ Compare) and look at the Plonk It photos side by side.', 'Watch for driving side flips between neighbours (Thailand and Laos, Uganda and Rwanda).'],
    ex: () => [], go: {view: 'look-alikes', label: 'Open Look-alikes'}},
  {lv: 'Pro', t: 'Every country, every clue', why: 'Small territories and rare countries decide close games.',
    pts: ['Go beyond the 50 most-played countries: the small territories and rare countries.', 'Take one continent at a time and open each country\'s Key Card.', 'Click a state on the map: the Key Card narrows its clues to that state.'],
    ex: () => [], go: {view: 'globe', label: 'Open the globe'}},
  {lv: 'Pro', t: 'Car, camera and region clues', why: 'For no-move rounds, and to narrow a country down to its region.',
    pts: ['Google car: snorkel in Kenya, black tape on the roof rack in Ghana, a police escort in Nigeria, roof racks in the Dominican Republic and Guatemala.', 'Phone area codes, postcodes and route numbers: type them into the search line, or open a Key Card and its Routes tab.', 'Soil and climate: red laterite (Brazil, Cambodia, Uganda, Ghana), the Atacama to Patagonia in Chile and Argentina.'],
    ex: () => ['Kenya', 'Ghana', 'Nigeria', 'Dominican Republic', 'Guatemala', 'Brazil', 'Japan', 'Germany'].map(find).filter(Boolean), go: {view: 'globe', label: 'Open the globe'}}];
const LEVELS = [['Beginner', 'Read the signs'], ['Amateur', 'Read the roadside'], ['Pro', 'Split the hard pairs']];
function mountStudy(host) {
  const st = sLoad(); st.done = st.done || {};
  // Desktop (20 Dec): three panes. Left: the fixed title and the three stages stacked top to bottom with their steps;
  // centre: the step picked; right: kept free, as wide as the Key Card, which opens there when a country is clicked.
  const paint3 = () => {
    const nDone = STEPS.filter((x, i) => st.done[i]).length;
    const next = STEPS.findIndex((x, i) => !st.done[i]);
    const cur = STEPS[st.pick] ? st.pick : (next < 0 ? 0 : next);
    const x = STEPS[cur], ex = x.ex();
    const down = '<span class="sd3-down" aria-hidden="true"><svg viewBox="0 0 16 24" width="16" height="24"><path d="M8 2v18M3 15l5 5 5-5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></span>';
    const stages = LEVELS.map(([k], j) => {
      const ids = STEPS.map((y, i) => i).filter((i) => STEPS[i].lv === k);
      const d = ids.filter((i) => st.done[i]).length, all = d === ids.length;
      return (j ? down : '') + `<section class="sd3-lv${x.lv === k ? ' on' : ''}${all ? ' full' : ''}">
        <h3><span class="sd-sn">${all ? '&#10003;' : j + 1}</span>${esc(k)}<span class="sd-sc">${d}/${ids.length}</span></h3>
        <ol>${ids.map((i) => `<li><button class="sd3-st${i === cur ? ' on' : ''}${st.done[i] ? ' done' : ''}" data-pick="${i}"${i === cur ? ' aria-current="step"' : ''}>${esc(STEPS[i].t)}${st.done[i] ? '<span class="vh"> (done)</span>' : ''}</button></li>`).join('')}</ol></section>`;
    }).join('');
    host.innerHTML = `<div class="sd3">
      <nav class="sd3-left" aria-label="Learning stages">
        <h2>Meta learning order</h2>
        <div class="sd3-prog"><span>${nDone}/${STEPS.length} done</span><div class="prog-track"><i style="width:${Math.round(100 * nDone / STEPS.length)}%"></i></div></div>
        <div class="sd3-lvs">${stages}</div></nav>
      <article class="sd3-mid">
        <h3>${esc(x.t)}</h3>
        <ul>${x.pts.map((p) => `<li>${esc(p)}</li>`).join('')}</ul>
        ${ex.length ? `<div class="sd-ex">${ex.slice(0, 12).map((c) => `<button class="chip" data-n="${esc(c.n)}"><span class="fl">${c.flag}</span>${esc(c.short)}</button>`).join('')}${ex.length > 12 ? `<span class="muted">+${ex.length - 12} more</span>` : ''}</div>` : ''}
        <div class="sd-acts">
          ${x.go ? `<button class="btn" data-go="${cur}">${esc(x.go.label)}</button>` : ''}
          <label class="sd-done"><input type="checkbox" data-done="${cur}" ${st.done[cur] ? 'checked' : ''}> Done</label>
          ${STEPS[cur + 1] ? `<button class="btn" data-pick="${cur + 1}">Next step &darr;</button>` : ''}
        </div></article>
      <div class="sd3-right" aria-hidden="true"><p>Click a country to open its Key Card here.</p></div></div>`;
    host.querySelectorAll('[data-pick]').forEach((b) => { b.onclick = () => { st.pick = +b.dataset.pick; sSave(st); paint(); const m = host.querySelector('.sd3-mid'); if (m) m.scrollTop = 0; }; });
    host.querySelectorAll('[data-go]').forEach((b) => { b.onclick = () => setView(STEPS[+b.dataset.go].go.view); });
    host.querySelectorAll('.sd-ex .chip').forEach((b) => { b.onclick = () => select(b.dataset.n); });
    host.querySelectorAll('[data-done]').forEach((b) => { b.onchange = () => { st.done[+b.dataset.done] = b.checked; sSave(st); paint(); }; });
  };
  const paint = () => {
    const d3 = !(window.LAYOUT && window.LAYOUT.mobile);
    host.classList.toggle('study3', d3); $('#stage').classList.toggle('study3', d3);
    if (d3) { paint3(); return; }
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
      <header class="sd-head"><div><h2>Learn the meta in this order</h2><p>Three stages, ten steps, from the first glance to the hardest pairs, following the Beginner, Amateur and Pro cheatsheets. Each step names countries to open; tick it off when it feels easy.</p></div>
        <div class="sd-prog"><b>${nDone}<span>/${STEPS.length}</span></b><span>steps done</span><div class="prog-track"><i style="width:${Math.round(100 * nDone / STEPS.length)}%"></i></div></div></header>
      <nav class="sd-stages" role="tablist" aria-label="Learning stages">${stages}</nav>
      <ol class="sd-list">${STEPS.map((x, i) => {
        if (x.lv !== lv) return '';
        const n = STEPS.slice(0, i + 1).filter((y) => y.lv === lv).length; // numbered from 1 within each stage
        const ex = x.ex();
        return `<li class="sd-step${st.done[i] ? ' done' : ''}${i === next ? ' next' : ''}">
          <div class="sd-num" aria-hidden="true">${n}</div>
          <div class="sd-body">
            <div class="sd-t"><h3>${esc(x.t)}</h3>${i === next ? '<span class="sd-tag">Next up</span>' : ''}</div>
            <p class="sd-why">${esc(x.why)}</p>
            <ul>${x.pts.map((p) => `<li>${esc(p)}</li>`).join('')}</ul>
            ${ex.length ? `<div class="sd-ex">${ex.slice(0, 12).map((c) => `<button class="chip" data-n="${esc(c.n)}"><span class="fl">${c.flag}</span>${esc(c.short)}</button>`).join('')}${ex.length > 12 ? `<span class="muted">+${ex.length - 12} more</span>` : ''}</div>` : ''}
            <div class="sd-acts">
              ${x.go ? `<button class="btn" data-go="${i}">${esc(x.go.label)}</button>` : ''}
              <label class="sd-done"><input type="checkbox" data-done="${i}" ${st.done[i] ? 'checked' : ''}> Done</label>
            </div></div></li>`;
      }).join('')}</ol>
      ${nxt ? `<div class="sd-nextlv"><button class="btn" data-stage="${nxt[0]}">Continue to ${esc(nxt[0])} &rarr;</button></div>` : ''}</div>`;
    host.querySelectorAll('[data-stage]').forEach((b) => { b.onclick = () => { st.stage = b.dataset.stage; sSave(st); paint(); host.scrollTop = 0; }; });
    host.querySelectorAll('[data-go]').forEach((b) => { b.onclick = () => setView(STEPS[+b.dataset.go].go.view); });
    host.querySelectorAll('.sd-ex .chip').forEach((b) => { b.onclick = () => select(b.dataset.n); });
    host.querySelectorAll('[data-done]').forEach((b) => { b.onchange = () => { st.done[+b.dataset.done] = b.checked; sSave(st); paint(); }; });
  };
  paint();
  return {update() {}, destroy() { host.classList.remove('study3'); $('#stage').classList.remove('study3'); }};
}
