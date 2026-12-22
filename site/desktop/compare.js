/* Geodd: Compare: two countries side by side (also the comparison in a wrong Practice answer). Uses app.js and keycard.js. */
'use strict';
/* ---------- COMPARE: two countries side by side, the rows where they differ are the tells ---------- */
let CMP_SHOWN = false; // true once the comparison has been drawn: only the first drawing plays the rows' slide-in (phones)
let CMP_DIFF = isMobile(); // "Differences only": on at first on a phone (16 Dec), where the long list of rows is the problem
const cap = (t) => (t ? t.charAt(0).toUpperCase() + t.slice(1) : '');
const CMP_ROWS = [
  {k: 'Driving side', key: (c) => sideOf(c), art: (c) => `<span class="cmp-car">${carSvg(c.side === 'L')}</span>`, lab: (c) => (c.side === 'L' ? 'Left' : 'Right')}, // the small car drawing stays (15 Dec)
  {k: 'Plate', pk: 'plate', key: (c) => (catOf(LBY.plate, c) || {}).id, lab: (c) => (catOf(LBY.plate, c) || {}).label, txt: (c) => (c.plate || '').replace(/^[^:]+:\s*/, '')},
  {k: 'Language', pk: 'lang', key: (c) => c.lang || null, art: (c) => (c.script ? `<div class="cmp-sample">${esc(c.script)}</div>` : ''), lab: (c) => c.lang, txt: (c) => strip(c, c.note)},
  {k: 'Poles', pk: 'pole', key: (c) => (catOf(LBY.pole, c) || {}).id, lab: (c) => (catOf(LBY.pole, c) || {}).label, txt: (c) => strip(c, c.pot || c.pos)},
  {k: 'Bollards', pk: 'bollard', key: (c) => (catOf(LBY.boll, c) || {}).id, lab: (c) => (catOf(LBY.boll, c) || {}).label, txt: (c) => strip(c, c.bot || c.bos)},
  {k: 'Road lines', pk: 'road', key: (c) => (catOf(LBY.road, c) || {}).id, lab: (c) => (catOf(LBY.road, c) || {}).label, txt: (c) => [strip(c, c.ros), roadDesc(c)].filter(Boolean).join(' ')},
  {k: 'Warning signs', pk: 'sign', key: (c) => (catOf(LBY.warn, c) || {}).id, lab: (c) => (catOf(LBY.warn, c) || {}).label},
  {k: 'Street words', words: true, lab: (c) => CLUES.forCountry(c.code).street.slice(0, 5).map((w) => w.k).join(', ')},
  {k: 'Letters', words: true, lab: (c) => CLUES.forCountry(c.code).letters.slice(0, 10).join(' ')},
  {k: 'Domain · phone', lab: (c) => `${c.dom} · ${c.call}`},
  {k: 'Biomes', key: (c) => { const L = BIO.country(c.code); return L && L.length ? L[0].b : null; }, html: (c) => BIO.html(BIO.country(c.code)), lab: (c) => '', txt: (c) => ''}, // main biome decides Same / Differs
  {k: 'Guardrails', pk: 'rail'},
  {k: 'Houses', pk: 'house', txt: (c) => cap(c.arch ? strip(c, c.arch) : '')},
  {k: 'Car and camera', pk: 'car', txt: (c) => D.cam[c.n] || ''}];
// 15 Dec: one Plonk It photo per country for each clue, in place of the drawings: the tip the guide marks as important, else its
// first; a country without a guide (or without that clue) shows our text only. The photos link to the guide.
function pkBest(c, cat) { // the one Plonk It tip shown for a clue: the one the guide marks important, else its first (null: none loaded)
  const P = (window.PLONKIT || {})[c.code]; if (!P) return null;
  const r = P.tips.find((t) => t[1] === cat && t[5]) || P.tips.find((t) => t[1] === cat); if (!r) return null;
  return {tid: r[0], img: r[2].split('|')[0], note: r[3].split('\n')[0], text: r[3], sec: r[4] || '', more: r[2].split('|').length - 1, url: `https://www.plonkit.net/${encodeURIComponent(P.slug)}#${encodeURIComponent(r[0])}`};
}
function pkTip(c, cat, verb) { return pkTipOf(c, pkBest(c, cat), verb); } // a clue's best Plonk It photo, large with its whole note
function pkTipId(c, tid, verb) { // one particular Plonk It tip (a Practice answer's photo), large with its whole note
  const P = (window.PLONKIT || {})[c.code], r = P && P.tips.find((t) => t[0] === tid); if (!r) return '';
  return pkTipOf(c, {img: r[2].split('|')[0], text: r[3], sec: r[4] || '', more: r[2].split('|').length - 1}, verb);
}
function pkTipOf(c, b, verb) { // a Plonk It photo shown large with its whole note (hover on desktop, a long press on phones)
  if (!b) return '';
  const paras = b.text.split('\n').filter(Boolean).map((x) => `<div class="tp">${esc(x)}</div>`).join('');
  return `<div class="tph"><img src="${esc(PK_IMG(b.img, 600))}" alt=""></div><div class="tt"><span class="fl">${c.flag}</span>${esc(c.short)}${b.sec ? ' · ' + esc(b.sec) : ''}</div>${paras}${b.more ? `<div class="tp tmore">+${b.more} more photo${b.more > 1 ? 's' : ''} on Plonk It</div>` : ''}<div class="tcr">Photo and text: Plonk It contributors · CC BY-NC-SA 4.0 · ${verb || 'click'} to open on Plonk It</div>`;
}
function cmpPhoto(c, cat, links = true) {
  const b = pkBest(c, cat); if (!b) return '';
  const {note, url} = b;
  if (!links) return `<div class="cmp-phw"><div class="cmp-ph" data-c="${esc(c.code)}" data-cat="${esc(cat)}" aria-label="${esc(c.short)}: ${esc(note)}"><img src="${esc(PK_IMG(b.img, 450))}" alt="${esc(note)}" loading="lazy" decoding="async" draggable="false"></div><p class="pl-phcr">Photo: Plonk It contributors · CC BY-NC-SA 4.0</p></div>`; // Practice: no link, a credit line under the photo
  return `<a class="cmp-ph" data-c="${esc(c.code)}" data-cat="${esc(cat)}" ${photoLink(url)} aria-label="${esc(c.short)}: ${esc(note)} (Plonk It, opens in a new tab)"><img src="${esc(PK_IMG(b.img, 450))}" alt="${esc(note)}" loading="lazy" decoding="async"></a>`;
}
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
function cmpRows(a, b, links = true) { // the comparison's rows for two countries (the Compare view, and a wrong answer in Practice)
  let nDiff = 0, nRows = 0;
  const rows = CMP_ROWS.map((r) => {
    const cell = (c) => {
      const ph = r.pk ? cmpPhoto(c, r.pk, links) : '', art = ph || (r.art ? r.art(c) : ''), lab = r.lab ? r.lab(c) : '', txt = r.txt ? r.txt(c) : '';
      if (r.html) { const h = r.html(c); return h ? `<div class="cmp-cell cmp-bio">${h}</div>` : `<div class="cmp-cell na">${BIO.ready() ? 'Not documented' : 'Loading…'}</div>`; }
      if (!art && !lab && !txt) return `<div class="cmp-cell na">Not documented</div>`;
      return `<div class="cmp-cell">${art ? `<div class="cmp-art">${art}</div>` : ''}${lab ? `<b>${esc(lab)}</b>` : ''}${txt ? `<p>${esc(txt)}</p>` : ''}</div>`;
    };
    const ka = r.key ? r.key(a) : undefined, kb = r.key ? r.key(b) : undefined;
    const has = (c) => (r.html && (r.html(c) || !BIO.ready())) || (r.pk && cmpPhoto(c, r.pk)) || (r.art && r.art(c)) || (r.lab && r.lab(c)) || (r.txt && r.txt(c));
    if (!has(a) && !has(b)) return '';
    nRows++;
    const known = r.key && ka != null && kb != null;
    const diff = known && ka !== kb; if (diff) nDiff++;
    const tag = !known ? '' : diff ? '<span class="cmp-tag d">Differs</span>' : '<span class="cmp-tag">Same</span>';
    return `<div class="cmp-row${diff ? ' diff' : ''}${known && !diff ? ' same' : ''}${!known ? ' free' : ''}"><div class="cmp-k">${esc(r.k)}${tag}</div>${cell(a)}${cell(b)}</div>`;
  }).join('');
  return {html: rows, nDiff, nRows};
}
function renderCompare() {
  if (S.view === 'look-alikes') { $('#cmp').hidden = true; $('#cmp').innerHTML = ''; $('#stage').classList.remove('comparing'); CMP_SHOWN = false; if (VIEW && VIEW.compare) VIEW.compare(); return; } // Look-alikes compares in its own side panel (lookalikes.js)
  const el = $('#cmp'), on = !!S.cmp;
  el.hidden = !on; $('#stage').classList.toggle('comparing', on);
  if (!on) { el.innerHTML = ''; CMP_SHOWN = false; return; }
  const fresh = !CMP_SHOWN; CMP_SHOWN = true;
  if (!BIO.ready()) BIO.load().then(() => { if (S.cmp) renderCompare(); }); // the Biomes row fills in once its data is here
  const [a, b] = S.cmp.map((n) => BY.get(n));
  [a, b].forEach((c) => { if ((window.PLONKIT_INDEX || {})[c.code] && !(window.PLONKIT || {})[c.code]) pkLoad(c.code, (P) => { if (P && S.cmp && S.cmp.includes(c.n)) renderCompare(); }); }); // their Plonk It photos, then again
  const pair = TW.find((t) => (t.a === a && t.b === b) || (t.a === b && t.b === a));
  const opts = (sel) => Object.keys(REGIONS).concat('Other').map((r) => { const cs = C.filter((c) => regionOf(c) === r); return cs.length ? `<optgroup label="${r}">${cs.map((c) => `<option value="${esc(c.n)}"${c === sel ? ' selected' : ''}>${esc(c.short)}</option>`).join('')}</optgroup>` : ''; }).join('');
  const head = (c, i) => `<div class="cmp-col"><span class="kc-flag">${c.flag}</span><select class="cmp-sel" data-i="${i}" aria-label="${i ? 'Second' : 'First'} country">${opts(c)}</select><button class="btn cmp-open" data-n="${esc(c.n)}">Key Card</button></div>`;
  const {html: rows, nDiff, nRows} = cmpRows(a, b);
  const nSame = (rows.match(/class="cmp-row[^"]*\bsame\b/g) || []).length; // rows folded away while "Differences only" is on (the phone's Differs / All switch and fold line)
  el.innerHTML = `<div class="cmp-in${fresh ? ' cmp-enter' : ''}" role="dialog" aria-modal="false" aria-labelledby="cmp-h">
    <div class="cmp-top"><h2 id="cmp-h">Compare</h2>
      <button class="chip cmp-diff" aria-pressed="${CMP_DIFF}" title="Hide the rows where both countries are the same">Differences only</button>
      <div class="cmp-seg" role="group" aria-label="Rows to show"><button type="button" data-rows="1" aria-pressed="${CMP_DIFF}">Differs · ${nDiff}</button><button type="button" data-rows="0" aria-pressed="${!CMP_DIFF}">All · ${nRows}</button></div>
      <span class="sp"></span><button class="ib" id="cmp-sw" aria-label="Swap the two countries" title="Swap">⇄</button><button class="ib" id="cmp-x" aria-label="Close the comparison" title="Close (Esc)">✕</button></div>
    ${pair ? `<div class="cmp-pair"><span class="kind">Look-alike · ${esc(KIND_LABEL[pair.k] || pair.k)}</span>${esc(pair.t)}</div>` : ''}
    <div class="cmp-grid${CMP_DIFF ? ' only-diff' : ''}"><div class="cmp-row cmp-hd"><div class="cmp-k cmp-sum">${nDiff} of ${nRows} rows differ</div>${head(a, 0)}${head(b, 1)}</div>${rows}</div>
    ${nSame ? `<button type="button" class="cmp-fold"${CMP_DIFF ? '' : ' hidden'}>${nSame} ${nSame === 1 ? 'row is' : 'rows are'} the same · show ${nSame === 1 ? 'it' : 'them'}</button>` : ''}
    <p class="cmp-note">“Same” and “Differs” compare the sheet's groups (plate colours, pole and bollard families, line colours); look at the photos for the finer details. Photos and notes: Plonk It contributors, <a href="https://creativecommons.org/licenses/by-nc-sa/4.0/" target="_blank" rel="noopener noreferrer">CC BY-NC-SA 4.0</a>, shown from plonkit.net, not copied; each opens its guide.</p></div>`;
  el.querySelectorAll('.cmp-sel').forEach((sl) => { sl.onchange = () => { const v = S.cmp.slice(); v[+sl.dataset.i] = sl.value; if (v[0] === v[1]) v[1 - sl.dataset.i] = cmpPartner(sl.value); S.cmp = v; syncURL(true); renderCompare(); el.querySelectorAll('.cmp-sel')[+sl.dataset.i].focus(); }; });
  el.querySelectorAll('.cmp-open').forEach((bt) => { bt.onclick = () => { const n = bt.dataset.n; S.cmp = null; renderCompare(); select(n); }; });
  $('#cmp-sw', el).onclick = () => { S.cmp = [S.cmp[1], S.cmp[0]]; syncURL(false); renderCompare(); $('#cmp-sw').focus(); };
  $('#cmp-x', el).onclick = closeCompare;
  el.querySelectorAll('.cmp-ph img').forEach((im) => im.addEventListener('error', () => im.parentNode.classList.add('bad'), {once: true})); // a photo that cannot load
  $('.cmp-diff', el).onclick = () => { CMP_DIFF = !CMP_DIFF; renderCompare(); $('.cmp-diff').focus(); };
  el.querySelectorAll('.cmp-seg button').forEach((bt) => { bt.onclick = () => { CMP_DIFF = bt.dataset.rows === '1'; renderCompare(); $(`.cmp-seg button[data-rows="${bt.dataset.rows}"]`).focus(); }; });
  const fold = $('.cmp-fold', el); if (fold) fold.onclick = () => { CMP_DIFF = false; renderCompare(); $('.cmp-seg button[data-rows="0"]').focus(); };
  el.querySelectorAll('.cmp-cell p').forEach((p) => { p.onclick = () => p.classList.toggle('open'); }); // phones show three lines of each note: a tap shows the rest
}
