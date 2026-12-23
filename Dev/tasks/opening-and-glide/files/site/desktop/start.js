/* Geodd: shows and hides the landing page (shared/opening/opening.js) as S.landing says, and holds the older start screen,
   parked since 17 Dec (#land; see Dev/IDEAS.md, start-screen). Uses app.js. */
'use strict';
/* ---------- START SCREEN: three ways in, with the progress kept in this browser ---------- */
let landShown = null;
function syncLanding() {
  const on = !!S.landing; if (on === landShown) return;
  landShown = on; if (window.LANDING) LANDING[on ? 'open' : 'close']();
  $('#stage').classList.toggle('landing', on);
}
function leaveLanding(push) { if (!S.landing) return; S.landing = false; syncChrome(); if (push) syncURL(true); }
function paintLanding() {
  const st = sLoad(), done = (st.done || {}), nDone = STEPS.filter((x, i) => done[i]).length, next = STEPS.findIndex((x, i) => !done[i]);
  const nGuide = Object.keys(window.PLONKIT_INDEX || {}).length;
  const tries = [['Kungsgatan', 'street'], ['ß', 'letter'], ['.pl', 'domain'], ['Jalan', 'street'], ['ถนน', 'Thai'], ['0361', 'area code']];
  const pct = (a, b) => (b ? Math.round(100 * a / b) : 0);
  const fresh = !nDone;
  $('#land').innerHTML = `<div class="land-in">
    <button class="ib land-x" data-l="close" aria-label="Close the start screen" title="Close (Esc)">✕</button>
    <header class="land-hero">
      <p class="land-eye">GeoGuessr meta, on one globe</p>
      <h2>${fresh ? 'Learn to tell every country apart' : 'Welcome back'}</h2>
      <p class="land-sub">${fresh ? 'Driving side, plates, scripts, poles, bollards, road lines, regions and the look-alike pairs that cost the most points. Pick a way in:' : 'Pick up where you left off, or try something new:'}</p>
      <div class="land-stats"><span><b>${C.length}</b> countries</span><span><b>${TW.length}</b> look-alike pairs</span><span><b>${nGuide}</b> Plonk It guides</span></div>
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
        <p>${next < 0 ? 'All ten steps are done. Revisit any of them whenever you like.' : `Ten steps from Beginner to Pro. ${nDone ? 'Next up' : 'First step'}: <b>${esc(STEPS[next].t)}</b>.`}</p>
        <div class="door-m"><span>${nDone} of ${STEPS.length} steps done</span><span class="prog-track"><i style="width:${pct(nDone, STEPS.length)}%"></i></span></div>
        <button class="btn pri" data-l="study">${nDone ? 'Continue' : 'Start the path'}</button>
      </section>
      <section class="door">
        <span class="door-n">3</span><h3>Practise with real photos</h3>
        <p>One Plonk It photo, four countries. Cards you miss come back sooner, and a miss shows the comparison right there.</p>
        <button class="btn pri" data-l="practice">Start practising</button>
      </section>
    </div>
    <div class="land-more">
      <button class="btn" data-l="globe">Explore the globe</button>
      <button class="btn" data-l="random">Random country</button>
      <button class="btn" data-l="pair">Random look-alike pair ⇄</button>
      <button class="btn" data-l="look-alikes">All look-alikes</button>
    </div>
    <p class="land-foot">Progress stays in this browser. The title “Geodd” at the top brings you back here.</p>
  </div>`;
}
$('#land').addEventListener('click', (e) => {
  const t = e.target.closest('button'); if (!t) { if (e.target === $('#land')) leaveLanding(true); return; }
  if (t.dataset.try) { if (searchSet) searchSet(t.dataset.try); return; }
  const a = t.dataset.l;
  if (a === 'search') { leaveLanding(true); $('#sq').focus(); }
  else if (a === 'study' || a === 'look-alikes' || a === 'practice') setView(a);
  else if (a === 'globe' || a === 'close') leaveLanding(true);
  else if (a === 'random') { const pool = C.filter((c) => !S.drive || sideOf(c) === S.drive); select(pool[Math.floor(Math.random() * pool.length)].n); }
  else if (a === 'pair') { const t2 = TW[Math.floor(Math.random() * TW.length)]; openCompare(t2.a.n, t2.b.n); }
});
