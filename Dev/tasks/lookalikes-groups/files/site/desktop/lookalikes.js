/* Geodd: the Look-alikes screen. Loaded by app.js (loadScreen) the first time the screen opens. */
'use strict';
/* ---------- LOOK-ALIKES ---------- */
let TW_REGION = null; // the continent chosen in Look-alikes, kept while the page is open
// the groups the pairs are drawn in, picked by hand (scripts/meta/meta_extra.json): name, column on the Europe view, each country's place
const LG = D.groups.map(([name, col, at]) => { const e = Object.entries(at).map(([n, p]) => [find(n), p]).filter((x) => x[0]); return {name, col, cs: e.map((x) => x[0]), at: new Map(e)}; });
const LG_OF = new Map(LG.flatMap((g) => g.cs.map((c) => [c, g])));
function mountTwins(host) {
  const order = ['Europe', 'Asia', 'Africa', 'Americas', 'Oceania', 'All'];
  const inR = (t, r) => r === 'All' || regionOf(t.a) === r || regionOf(t.b) === r;
  const count = (r) => TW.filter((t) => inR(t, r)).length;
  if (!TW_REGION) { const n = S.cmp ? S.cmp[0] : S.sel, sc = n && find(n); TW_REGION = sc && count(regionOf(sc)) ? regionOf(sc) : 'Europe'; }
  host.innerHTML = `<div class="twv">
    <div class="tw-bar" role="group" aria-label="Continent">${order.map((r) => `<button class="chip tw-r" data-r="${r}" aria-pressed="false">${r}<span class="n">${count(r)}</span></button>`).join('')}</div>
    <div class="tw-main"><div class="tw-graph"><svg id="gsvg" role="group" aria-label="Look-alike countries, in groups"></svg></div>
    <div class="tw-list" id="twlist"></div></div>
    <p class="tw-cr">Photos: Plonk It contributors, <a href="https://creativecommons.org/licenses/by-nc-sa/4.0/" target="_blank" rel="noopener noreferrer">CC BY-NC-SA 4.0</a>, shown from plonkit.net, not copied; each opens its guide.</p></div>`;
  const list = $('#twlist', host), svgEl = $('#gsvg', host), graph = svgEl.parentNode;
  let pairs = [], pinned = null, active = null, io = null, wireTips = null, tipNodeFn = null, tipPairFn = null, back = null;
  // one photo cell of a pair: the country's Plonk It photo for that clue, a placeholder while it loads, or a note when there is none
  const twPh = (c, cat, ready) => {
    const head = `<span class="tw-phc"><span class="fl">${c.flag}</span>${esc(c.short)}</span>`;
    if (!ready) return `<span class="tw-ph wait">${head}<span class="tw-pi"></span></span>`;
    const b = pkBest(c, cat);
    if (!b) return `<span class="tw-ph none">${head}<span class="tw-pi"><span>${(window.PLONKIT_INDEX || {})[c.code] ? 'No Plonk It photo for this clue' : 'No Plonk It guide yet'}</span></span></span>`;
    return `<a class="tw-ph" data-c="${esc(c.code)}" data-cat="${esc(cat)}" ${photoLink(b.url)} aria-label="${esc(c.short)}: ${esc(b.note)} (Plonk It, opens in a new tab)">${head}<span class="tw-pi"><img src="${esc(PK_IMG(b.img, 450))}" alt="" loading="lazy" decoding="async"></span></a>`;
  };
  const flagBox = (c) => `<span class="fl" style="width:22px;height:15px">${c.flag}</span>`;
  const others = (c) => twinsOf(c).map((x) => x.o);
  const linkedTo = (g) => { const out = []; g.cs.forEach((c) => others(c).forEach((o) => { if (!g.cs.includes(o) && !out.includes(o)) out.push(o); })); return out; }; // look-alikes of the group's countries that sit in another group
  function build() {
    host.querySelectorAll('.tw-r').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.r === TW_REGION)));
    pairs = TW.filter((t) => inR(t, TW_REGION)); pinned = null; active = null;
    if (S.cmp) renderCmp(); else renderPairs();
    drawNet(); update();
  }
  /* ---- the panel, pairs: one section per group, each pair with its two photos and a Compare button ---- */
  function renderPairs() {
    list.classList.remove('cmp-on');
    const secs = LG.map((g) => ({g, ts: pairs.filter((t) => LG_OF.get(t.a) === g)})).filter((x) => x.ts.length);
    list.innerHTML = secs.map(({g, ts}) => `<section class="tw-sec" data-g="${esc(g.name)}" aria-label="${esc(g.name)}">
      <div class="tw-gh"><span class="tw-st" aria-hidden="true">${g.cs.slice(0, 4).map((c) => `<span class="fl">${c.flag}</span>`).join('')}</span><h3>${esc(g.name)}</h3><span class="tw-gn">${g.cs.length} countries</span>${g.cs.length > 2 ? `<button type="button" class="btn tw-several" data-g="${esc(g.name)}">${isMobile() ? 'Pick two' : 'Compare several'}</button>` : ''}</div>
      ${ts.map((t) => { const i = pairs.indexOf(t); return `<div class="tw-item" data-i="${i}"><div class="tw-row"><button type="button" class="tw-pin" data-i="${i}"><span class="tw-nm">${flagBox(t.a)}<b>${esc(t.a.short)}</b></span><span class="tw-and">and</span><span class="tw-nm">${flagBox(t.b)}<b>${esc(t.b.short)}</b></span></button><span class="kind">${esc(KIND_LABEL[t.k] || t.k)}</span><button type="button" class="btn tw-cmp" data-i="${i}" aria-label="Compare ${esc(t.a.short)} and ${esc(t.b.short)} side by side">Compare</button></div><p class="tw-tx">${esc(t.t)}</p><div class="tw-phs" data-i="${i}">${twPh(t.a)}${twPh(t.b)}</div></div>`; }).join('')}</section>`).join('');
    list.querySelectorAll('.tw-cmp').forEach((b) => { b.onclick = () => { const t = pairs[+b.dataset.i]; back = {top: list.scrollTop, sel: `.tw-cmp[data-i="${b.dataset.i}"]`}; setCmp([t.a.n, t.b.n], true); }; });
    list.querySelectorAll('.tw-several').forEach((b) => { b.onclick = () => { const g = LG.find((x) => x.name === b.dataset.g); back = {top: list.scrollTop, sel: `.tw-several[data-g="${CSS.escape(b.dataset.g)}"]`}; setCmp(startOf(g), true); }; });
    if (wireTips) wireTips();
    // 15 Dec: each pair's two Plonk It photos for the clue that splits it, filled in as the pair scrolls into view
    if (io) io.disconnect();
    const fill = (el) => { const t = pairs[+el.dataset.i], cat = KIND_PK[t.k]; el.innerHTML = twPh(t.a, cat, true) + twPh(t.b, cat, true); el.querySelectorAll('img').forEach((im) => im.addEventListener('error', () => im.closest('.tw-ph').classList.add('bad'), {once: true})); };
    io = 'IntersectionObserver' in window ? new IntersectionObserver((es) => es.forEach((e) => {
      if (!e.isIntersecting) return; io.unobserve(e.target); const el = e.target, t = pairs[+el.dataset.i];
      let left = 2; const done = () => { if (--left === 0 && list.contains(el)) fill(el); };
      [t.a, t.b].forEach((c) => pkLoad(c.code, done));
    }), {rootMargin: '300px 0px'}) : null;
    list.querySelectorAll('.tw-phs').forEach((el) => { if (io) io.observe(el); else fill(el); });
    list.querySelectorAll('.tw-item').forEach((el) => {
      const t = pairs[+el.dataset.i];
      el.onpointerenter = () => mark(t); el.onpointerleave = () => mark(pinned);
      el.querySelector('.tw-pin').onclick = () => pin(t);
    });
  }
  function mark(t) { // a pair, on the network and in the list
    if (S.cmp) return;
    svgEl.querySelectorAll('.edge').forEach((l) => l.classList.toggle('on', !!t && TW[+l.dataset.t] === t));
    svgEl.querySelectorAll('.nodeg').forEach((n) => n.classList.toggle('pair', !!t && (n.dataset.n === t.a.n || n.dataset.n === t.b.n)));
    list.querySelectorAll('.tw-item').forEach((r) => r.classList.toggle('on', !!t && pairs[+r.dataset.i] === t));
  }
  const calm = () => (matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth');
  function pin(t, scroll) {
    pinned = t; mark(t); showGroup(LG_OF.get(t.a));
    if (scroll) { const el = list.querySelector(`.tw-item[data-i="${pairs.indexOf(t)}"]`); if (el) el.scrollIntoView({block: 'nearest', behavior: calm()}); }
  }
  function showGroup(g) { active = g; svgEl.querySelectorAll('.gt').forEach((r) => r.classList.toggle('on', !!g && r.dataset.g === g.name)); }
  /* ---- the panel, compare: up to 4 countries of a group side by side (2 on a phone); each row says who stands out ---- */
  const maxCmp = () => (isMobile() ? 2 : 4);
  const startOf = (g, from) => { // the country with the most look-alikes in the group first, then those look-alikes
    const inG = (x) => others(x).filter((o) => g.cs.includes(o)), c = from || g.cs.reduce((m, x) => (inG(x).length > inG(m).length ? x : m));
    return [...new Set([c, ...inG(c), ...g.cs])].slice(0, maxCmp()).map((x) => x.n);
  };
  function setCmp(ns, push) { hideTip(); S.cmp = ns; syncURL(!!push); renderCompare(); histTrack(); }
  function toggle(c) {
    const ns = S.cmp.slice(), i = ns.indexOf(c.n);
    if (i >= 0) { if (ns.length > 1) ns.splice(i, 1); else return; } else if (ns.length < maxCmp()) ns.push(c.n); else if (isMobile()) ns[ns.length - 1] = c.n; else return; // a phone shows two: a third tick takes the second one's place
    setCmp(ns, false);
  }
  function verdict(r, cs) { // which countries give the same answer in a row, and who stands out
    const key = r.key || (r.words ? r.lab : null), v = cs.map((c) => ({c, k: key ? key(c) || null : null})), kn = v.filter((x) => x.k != null), by = new Map();
    if (!kn.length) return {odd: [], txt: '', kind: 'free'};
    kn.forEach((x) => by.set(x.k, (by.get(x.k) || []).concat(x.c)));
    const gs = [...by.values()].sort((a, b) => b.length - a.length), n = cs.length, gap = n - kn.length;
    if (gs.length === 1) return {odd: [], kind: gap ? 'free' : 'same', txt: gap ? (kn.length > 1 ? `${kn.length} match, ${gap} unknown` : '') : n > 2 ? `All ${n} match` : 'Same'};
    if (n === 2) return {odd: [], kind: 'diff', txt: 'Differs'};
    const most = gs[0].length > gs[1].length ? gs[0] : null, odd = most ? gs.slice(1).flat() : [];
    if (odd.length === 1) return {odd, kind: 'one', txt: `<span class="fl">${odd[0].flag}</span>${esc(odd[0].short)} stands out`};
    if (most) return {odd, kind: 'diff', txt: `${most.length} match, ${odd.length} stand out`};
    return {odd: [], kind: 'diff', txt: gs[0].length > 1 ? `Split ${gs.map((g) => g.length).join(' and ')}` : 'All differ'};
  }
  const cmpShown = {diff: true, notes: new Set()}; // "Differs" or "All", and the rows whose notes are open
  function renderCmp() {
    const cs = S.cmp.map((n) => BY.get(n)).slice(0, maxCmp()), g = LG_OF.get(cs[0]);
    if (cs.length !== S.cmp.length) { S.cmp = cs.map((c) => c.n); syncURL(false); }
    if (!g) { S.cmp = null; renderPairs(); return; }
    if (!BIO.ready()) BIO.load().then(() => { if (S.cmp && list.isConnected) renderCmp(); });
    cs.forEach((c) => { if ((window.PLONKIT_INDEX || {})[c.code] && !(window.PLONKIT || {})[c.code]) pkLoad(c.code, (P) => { if (P && S.cmp && S.cmp.includes(c.n) && list.isConnected) renderCmp(); }); });
    const was = list.classList.contains('cmp-on'), top = was ? list.scrollTop : 0, slid = was ? $('.tw-tks', list).scrollLeft : -1, act = was && list.contains(document.activeElement) ? document.activeElement.dataset.f : null;
    const full = cs.length >= maxCmp() && !isMobile(), more = [...linkedTo(g), ...cs.filter((c) => !g.cs.includes(c))].filter((c, i, l) => l.indexOf(c) === i);
    const tick = (c) => { const on = cs.includes(c); return `<button type="button" class="chip tw-tk" role="checkbox" aria-checked="${on}" data-f="t-${esc(c.code)}" data-n="${esc(c.n)}"${full && !on ? ' aria-disabled="true"' : ''}><span class="bx" aria-hidden="true">${on ? '✓' : ''}</span><span class="fl">${c.flag}</span>${esc(c.short)}</button>`; };
    const has = (r, c) => (r.html ? r.html(c) || !BIO.ready() : (r.pk && pkBest(c, r.pk)) || (r.art && r.art(c)) || (r.lab && r.lab(c)) || (r.txt && r.txt(c)));
    const rows = cs.length < 2 ? [] : CMP_ROWS.filter((r) => cs.some((c) => has(r, c))).map((r) => Object.assign({r}, verdict(r, cs)));
    const rank = {one: 0, diff: 1, free: 2, same: 3}, differ = rows.filter((x) => rank[x.kind] < 2), same = rows.filter((x) => x.kind === 'same');
    const show = (cmpShown.diff ? differ : rows.slice()).sort((a, b) => rank[a.kind] - rank[b.kind]);
    const cell = (x, c) => {
      const r = x.r, odd = x.odd.includes(c) ? ' odd' : '';
      if (r.html) return `<div class="tw-c cmp-bio${odd}">${r.html(c) || `<span class="na">${BIO.ready() ? 'Not documented' : 'Loading…'}</span>`}</div>`;
      const lab = r.lab ? r.lab(c) : '', ph = r.pk ? cmpPhoto(c, r.pk) || '<div class="tw-noph">No photo</div>' : r.art ? r.art(c) : '';
      return `<div class="tw-c${odd}">${ph}${lab ? `<span>${esc(lab)}</span>` : r.key ? '<span class="na">Not documented</span>' : ''}</div>`;
    };
    const row = (x) => {
      const id = x.r.k, note = x.r.txt && cs.some((c) => x.r.txt(c)), open = cmpShown.notes.has(id);
      return `<section class="tw-rw" aria-label="${esc(id)}"><div class="tw-rh"><h3>${esc(id)}</h3>${note ? `<button type="button" class="tw-nt" data-f="n-${esc(id)}" data-k="${esc(id)}" aria-expanded="${open}">Notes</button>` : ''}${x.txt ? `<span class="tw-vd ${cs.length === 2 && x.kind === 'diff' ? 'one' : x.kind}">${x.txt}</span>` : ''}</div>
        <div class="tw-cells">${cs.map((c) => cell(x, c)).join('')}</div>${note && open ? `<div class="tw-cells tw-notes">${cs.map((c) => `<p>${esc(x.r.txt(c) || 'No note')}</p>`).join('')}</div>` : ''}</section>`;
    };
    const pair = cs.length === 2 && TW.find((t) => cs.includes(t.a) && cs.includes(t.b));
    list.classList.add('cmp-on');
    list.innerHTML = `<div class="tw-cv" style="--n:${Math.max(2, cs.length)}">
      <div class="tw-ct"><div class="tw-cl"><button type="button" class="btn" data-f="back" id="tw-back">← Pairs</button><h2>Compare</h2><span class="tw-gn" role="status">${cs.length} of ${maxCmp()} ticked</span>
        <div class="tw-seg" role="group" aria-label="Rows to show"><button type="button" data-f="d1" data-rows="differs" aria-pressed="${cmpShown.diff}">Differs · ${differ.length}</button><button type="button" data-f="d0" data-rows="all" aria-pressed="${!cmpShown.diff}">All · ${rows.length}</button></div></div>
        <div class="tw-tks" role="group" aria-label="Countries to compare">${g.cs.map(tick).join('')}${more.length ? `<span class="tw-gn">Linked:</span>${more.map(tick).join('')}` : ''}</div></div>
      <div class="tw-hd tw-cells">${cs.map((c) => `<button type="button" class="tw-hc" data-f="h-${esc(c.code)}" data-n="${esc(c.n)}" title="Open the Key Card" aria-label="${esc(c.short)}: open its Key Card"><span class="fl">${c.flag}</span>${esc(c.short)}</button>`).join('')}</div>
      ${pair ? `<p class="tw-pt">${esc(pair.t)}</p>` : ''}
      ${cs.length < 2 ? '<p class="tw-pt">Tick one more country to compare.</p>' : show.map(row).join('')}
      ${cs.length > 1 && cmpShown.diff && same.length ? `<p class="tw-same"><b>${cs.length > 2 ? `All ${cs.length} match:` : 'The same:'}</b> ${same.map((x) => esc(x.r.k.toLowerCase())).join(', ')}</p>` : ''}</div>`;
    $('#tw-back', list).onclick = closeCompare;
    list.querySelectorAll('.tw-tk').forEach((b) => { b.onclick = () => toggle(BY.get(b.dataset.n)); });
    list.querySelectorAll('.tw-hc').forEach((b) => { b.onclick = () => { hideTip(); select(b.dataset.n); }; });
    list.querySelectorAll('.tw-seg button').forEach((b) => { b.onclick = () => { cmpShown.diff = b.dataset.rows === 'differs'; renderCmp(); }; });
    list.querySelectorAll('.tw-nt').forEach((b) => { b.onclick = () => { const k = b.dataset.k; if (!cmpShown.notes.delete(k)) cmpShown.notes.add(k); renderCmp(); }; });
    list.querySelectorAll('.cmp-ph img').forEach((im) => im.addEventListener('error', () => im.parentNode.classList.add('bad'), {once: true}));
    list.querySelectorAll('.tw-tk[aria-disabled]').forEach((b) => tipOn(b, () => `<div class="tp">${maxCmp()} is the most at once. Untick one first.</div>`));
    list.scrollTop = top;
    const tks = $('.tw-tks', list), t1 = tks.querySelector('[aria-checked="true"]'); tks.scrollLeft = slid >= 0 ? slid : t1 ? t1.offsetLeft - 12 : 0; // phones: the row of countries slides sideways
    if (act) { const el = [...list.querySelectorAll('[data-f]')].find((x) => x.dataset.f === act); if (el) el.focus({preventScroll: true}); }
    showGroup(g);
  }
  function compare() { // the comparison opened, changed or closed (renderCompare in compare.js calls this while Look-alikes is open)
    const was = list.classList.contains('cmp-on');
    if (S.cmp) {
      const a = BY.get(S.cmp[0]); if (!pairs.some((t) => t.a === a || t.b === a)) { TW_REGION = count(regionOf(a)) ? regionOf(a) : 'All'; build(); return; }
      renderCmp(); if (!was && S.cmp) $('#tw-back', list).focus({preventScroll: true});
    } else if (was) {
      renderPairs(); pinned = null;
      if (back) { list.scrollTop = back.top; const b = list.querySelector(back.sel); if (b) b.focus({preventScroll: true}); back = null; } else if (active) toGroup(active, 'auto');
    }
    drawNet(); update();
  }
  /* ---- the network: one tidy box per group (places and names come from the data); dotted lines join pairs across groups ---- */
  let netW = 0, netH = 0;
  function drawNet() {
    const W = netW = graph.clientWidth, H = netH = graph.clientHeight; if (!W || !H) return; // phones: no network
    const shown = new Set(); pairs.forEach((t) => { shown.add(t.a); shown.add(t.b); });
    const gs = LG.map((g) => { const cs = g.cs.filter((c) => shown.has(c)), ys = [...new Set(cs.map((c) => g.at.get(c)[1]))].sort((a, b) => a - b); return {g, cs, ys}; }).filter((x) => x.cs.length);
    const P = 12, G = 10, TH = 26, nc = Math.min(gs.length, W >= 660 ? 3 : W >= 430 ? 2 : 1), cols = Array.from({length: nc}, () => []), size = (c) => c.reduce((s, x) => s + x.ys.length * 64 + TH + G, 0);
    const fixed = TW_REGION === 'Europe' && nc === 3; // Europe has its own arrangement, so linked groups sit side by side
    gs.forEach((x) => cols[fixed && x.g.col != null ? x.g.col : cols.reduce((m, c, i) => (size(c) < size(cols[m]) ? i : m), 0)].push(x));
    const cw = (W - 2 * P - G * (nc - 1)) / nc, pos = new Map(); let svgH = H, boxes = '', lines = '', nodes = '';
    cols.forEach((c, ci) => {
      const nr = c.reduce((s, x) => s + x.ys.length, 0), rh = Math.min(fixed ? 140 : 104, Math.max(62, (H - 4 - P - G * (c.length - 1) - TH * c.length) / nr)); let y = 4;
      c.forEach((x) => {
        const h = TH + rh * x.ys.length, X = P + ci * (cw + G), on = active === x.g;
        boxes += `<g class="gb" data-g="${esc(x.g.name)}"><rect class="gt${on ? ' on' : ''}" data-g="${esc(x.g.name)}" x="${X}" y="${y}" width="${cw}" height="${h}" rx="12"/><text class="gl" x="${X + 11}" y="${y + 18}">${esc(x.g.name)}</text></g>`;
        x.cs.forEach((k) => { const [fx, r] = x.g.at.get(k); pos.set(k, {x: X + cw * fx, y: y + TH + rh * (x.ys.indexOf(r) + .5) - 8, g: x.g}); });
        y += h + G;
      });
      svgH = Math.max(svgH, y - G + P);
    });
    const cmp = (S.cmp || []).map((n) => BY.get(n));
    pairs.forEach((t) => {
      const a = pos.get(t.a), b = pos.get(t.b), i = TW.indexOf(t), at = `x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}"`, far = a.g !== b.g;
      lines += `<g class="eg" data-t="${i}"><line class="edge${far ? ' far' : ''}${far && !fixed ? ' quiet' : ''}${cmp.includes(t.a) && cmp.includes(t.b) ? ' on' : ''}" data-t="${i}" ${at}/>${far && !fixed ? '' : `<line class="edge-hit" ${at}/>`}</g>`;
    });
    pos.forEach((p, c) => {
      const on = cmp.includes(c), id = 'fc' + c.code;
      nodes += `<g class="nodeg${on ? ' tick' : ''}" data-n="${esc(c.n)}" tabindex="0" role="${S.cmp ? 'checkbox' : 'button'}"${S.cmp ? ` aria-checked="${on}"` : ''} aria-label="${esc(c.short)}" transform="translate(${p.x},${p.y})"><circle class="ring" r="18"/><clipPath id="${id}"><circle r="15"/></clipPath><image href="${flagUri(c)}" x="-21" y="-15" width="42" height="30" clip-path="url(#${id})" preserveAspectRatio="xMidYMid slice"/><text y="31">${esc(labelName(c.n))}</text>${on ? '<g class="tb"><circle cx="13" cy="-13" r="8"/><path d="M9.5 -13l2.5 2.5l4.5 -5"/></g>' : ''}</g>`;
    });
    const f = svgEl.contains(document.activeElement) ? document.activeElement.dataset.n : null;
    svgEl.setAttribute('viewBox', `0 0 ${W} ${svgH}`); svgEl.style.height = svgH + 'px';
    svgEl.innerHTML = `<g>${boxes}</g><g>${lines}</g><g>${nodes}</g>`;
    if (f) { const n = [...svgEl.querySelectorAll('.nodeg')].find((x) => x.dataset.n === f); if (n) n.focus({preventScroll: true}); }
    if (!S.cmp && pinned) mark(pinned);
  }
  function toGroup(g, how) { const el = [...list.querySelectorAll('.tw-sec')].find((x) => x.dataset.g === g.name); if (el) list.scrollTo({top: el.offsetTop, behavior: how || calm()}); showGroup(g); }
  function clickNode(c, ev) { // while comparing, a flag ticks or unticks its country (or starts with its group); otherwise it opens the Key Card
    hideTip(); if (!S.cmp) { pick(c.n, ev); return; }
    const g = LG_OF.get(BY.get(S.cmp[0])), here = S.cmp.includes(c.n) || g.cs.includes(c) || linkedTo(g).includes(c);
    if (here) toggle(c); else setCmp(startOf(LG_OF.get(c), c), true);
  }
  svgEl.addEventListener('click', (e) => {
    const n = e.target.closest('.nodeg'), l = e.target.closest('.eg'), b = e.target.closest('.gb');
    if (n) clickNode(BY.get(n.dataset.n), e);
    else if (l) { const t = TW[+l.dataset.t]; hideTip(); if (S.cmp) setCmp([t.a.n, t.b.n], true); else pin(t, true); }
    else if (b) { const g = LG.find((x) => x.name === b.dataset.g); if (S.cmp) { if (LG_OF.get(BY.get(S.cmp[0])) !== g) setCmp(startOf(g), true); } else toGroup(g); }
  });
  svgEl.addEventListener('keydown', (e) => { const n = e.target.closest('.nodeg'); if (n && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); clickNode(BY.get(n.dataset.n)); } });
  const near = (n) => svgEl.querySelectorAll('.edge.quiet').forEach((l) => { const t = TW[+l.dataset.t]; l.classList.toggle('near', !!n && (t.a.n === n || t.b.n === n)); }); // a hovered or focused flag shows its lines to other groups
  svgEl.addEventListener('pointerover', (e) => {
    const n = e.target.closest('.nodeg'), l = e.target.closest('.eg'); near(n && n.dataset.n);
    if (l) mark(TW[+l.dataset.t]);
    if (e.pointerType !== 'mouse') return;
    if (n) showTip(tipNodeFn(BY.get(n.dataset.n)), e); else if (l) showTip(tipPairFn(TW[+l.dataset.t]) + `<div class="tp muted">${S.cmp ? 'Click to compare the two' : 'Click to find the pair in the list'}</div>`, e); else hideTip();
  });
  svgEl.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse' && !tip.hidden) showTip(tip.innerHTML, e); });
  svgEl.addEventListener('pointerout', (e) => { if (e.target.closest('.eg')) mark(pinned); });
  svgEl.addEventListener('pointerleave', () => { near(null); hideTip(); });
  svgEl.addEventListener('focusin', (e) => { const n = e.target.closest('.nodeg'); near(n && n.dataset.n); });
  let ro = null;
  if ('ResizeObserver' in window) { ro = new ResizeObserver(() => { if (pairs.length && (Math.abs(graph.clientWidth - netW) > 1 || Math.abs(graph.clientHeight - netH) > 1)) { drawNet(); update(); } }); ro.observe(graph); } // the window, or the Key Card opening beside it
  host.querySelectorAll('.tw-r').forEach((b) => { b.onclick = () => { hideTip(); TW_REGION = b.dataset.r; if (S.cmp) { S.cmp = null; syncURL(true); } back = null; build(); list.scrollTop = 0; }; });
  /* 15 Dec: a tooltip for everything in Look-alikes (mouse only, so a tap on a phone never leaves one behind): the continent chips,
     the flags and lines of the network, each pair, its photos (large, with the whole Plonk It note) and Compare */
  const mouse = (e) => e.pointerType === 'mouse';
  const kindOf = (t) => KIND_LABEL[t.k] || t.k;
  const tipPair = (t) => `<div class="h"><span class="fl">${t.a.flag}</span>${esc(t.a.short)} ↔ <span class="fl">${t.b.flag}</span>${esc(t.b.short)}</div><div class="tt" style="margin-top:4px">${esc(kindOf(t))}</div><div class="tp">${esc(t.t)}</div>`;
  const tipNode = (c) => { const tw = twinsOf(c); return `<div class="h"><span class="fl">${c.flag}</span>${esc(c.short)}</div><div class="tp">${esc(regionOf(c))} · drives on the ${c.side === 'L' ? 'left' : 'right'}</div><div class="tp">${tw.length} look-alike${tw.length === 1 ? '' : 's'}: ${tw.map((x) => esc(x.o.short)).join(', ')}</div><div class="tp muted">${S.cmp ? 'Click to tick or untick it' : 'Click for its Key Card'}</div>`; };
  const tipPhoto = (c, cat) => pkTip(c, cat, 'click');
  const tipOn = (el, html) => { el.addEventListener('pointerenter', (e) => { if (mouse(e)) { const h = html(); if (h) showTipFor(el, h); } }); el.addEventListener('pointerleave', (e) => { if (mouse(e)) hideTip(); }); };
  host.querySelectorAll('.tw-r').forEach((b) => tipOn(b, () => { const r = b.dataset.r, n = count(r); return `<div class="tt">${r === 'All' ? 'Every continent' : esc(r)}</div><div class="tp">${n} look-alike pair${n === 1 ? '' : 's'}${r === 'All' ? '' : ' with a country in ' + esc(r)}. Click to show them.</div>`; }));
  list.addEventListener('scroll', hideTip, {passive: true});
  wireTips = () => {
    list.querySelectorAll('.tw-pin').forEach((r) => tipOn(r, () => `${tipPair(pairs[+r.dataset.i])}<div class="tp muted">Click to pin the pair on the network</div>`));
    list.querySelectorAll('.tw-cmp').forEach((b) => tipOn(b, () => { const t = pairs[+b.dataset.i]; return `<div class="tt">Compare ${esc(t.a.short)} and ${esc(t.b.short)}</div><div class="tp">Side by side, clue by clue, with a Plonk It photo for each.</div>`; }));
    list.querySelectorAll('.tw-phs').forEach((box) => box.addEventListener('pointerover', (e) => {
      const a = e.target.closest('.tw-ph'); if (!a || !mouse(e) || a.contains(e.relatedTarget)) return;
      const t = pairs[+box.dataset.i], c = a === box.children[0] ? t.a : t.b, h = tipPhoto(c, KIND_PK[t.k]);
      if (h) showTipBeside(a, h); else showTipFor(a, `<div class="tt"><span class="fl">${c.flag}</span>${esc(c.short)}</div><div class="tp">${(window.PLONKIT_INDEX || {})[c.code] ? (window.PLONKIT || {})[c.code] ? 'Its Plonk It guide has no photo for this clue.' : 'Loading its Plonk It photos…' : 'No Plonk It guide for this country yet.'}</div>`);
    }));
    list.querySelectorAll('.tw-phs').forEach((box) => box.addEventListener('pointerout', (e) => { if (mouse(e) && !box.contains(e.relatedTarget)) hideTip(); })); // mouse only: a finger lifting off a long-pressed photo keeps its preview
  };
  tipNodeFn = tipNode; tipPairFn = tipPair;
  function update() {
    svgEl.querySelectorAll('.nodeg').forEach((n) => { n.classList.toggle('off', !matches(BY.get(n.dataset.n))); n.classList.toggle('sel', S.sel === n.dataset.n); });
  }
  requestAnimationFrame(build);
  return {update, compare, destroy() { if (ro) ro.disconnect(); if (io) io.disconnect(); }};
}
