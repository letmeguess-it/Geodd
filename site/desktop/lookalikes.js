/* Geodd: the Look-alikes screen. Loaded by app.js (loadScreen) the first time the screen opens. */
'use strict';
/* ---------- LOOK-ALIKES ---------- */
let TW_REGION = null; // the continent chosen in Look-alikes, kept while the page is open
function mountTwins(host) {
  const order = ['Europe', 'Asia', 'Africa', 'Americas', 'Oceania', 'All'];
  const inR = (t, r) => r === 'All' || regionOf(t.a) === r || regionOf(t.b) === r;
  const count = (r) => TW.filter((t) => inR(t, r)).length;
  if (!TW_REGION) { const sc = S.sel && find(S.sel); TW_REGION = sc && count(regionOf(sc)) ? regionOf(sc) : 'Europe'; }
  host.innerHTML = `<div class="twv">
    <div class="tw-bar" role="group" aria-label="Continent">${order.map((r) => `<button class="chip tw-r" data-r="${r}" aria-pressed="false">${r}<span class="n">${count(r)}</span></button>`).join('')}</div>
    <div class="tw-main"><div class="tw-graph"><svg id="gsvg" role="img" aria-label="Network of look-alike countries"></svg><div class="tw-hint">Hover a line or a pair to compare. Click a flag for its Key Card; drag flags to untangle.</div></div>
    <div class="tw-list" id="twlist"></div></div>
    <p class="tw-cr">Photos: Plonk It contributors, <a href="https://creativecommons.org/licenses/by-nc-sa/4.0/" target="_blank" rel="noopener noreferrer">CC BY-NC-SA 4.0</a>, shown from plonkit.net, not copied; each opens its guide.</p></div>`;
  const list = $('#twlist', host), svgEl = $('#gsvg', host);
  let pinned = null, sel = null, line = null, ng = null, io = null, wireTips = null, tipNodeFn = null, tipPairFn = null;
  // one photo cell of a pair: the country's Plonk It photo for that clue, a placeholder while it loads, or a note when there is none
  const twPh = (c, cat, ready) => {
    const head = `<span class="tw-phc"><span class="fl">${c.flag}</span>${esc(c.short)}</span>`;
    if (!ready) return `<span class="tw-ph wait">${head}<span class="tw-pi"></span></span>`;
    const b = pkBest(c, cat);
    if (!b) return `<span class="tw-ph none">${head}<span class="tw-pi"><span>${(window.PLONKIT_INDEX || {})[c.code] ? 'No Plonk It photo for this clue' : 'No Plonk It guide yet'}</span></span></span>`;
    return `<a class="tw-ph" data-c="${esc(c.code)}" data-cat="${esc(cat)}" ${photoLink(b.url)} aria-label="${esc(c.short)}: ${esc(b.note)} (Plonk It, opens in a new tab)">${head}<span class="tw-pi"><img src="${esc(PK_IMG(b.img, 450))}" alt="" loading="lazy" decoding="async"></span></a>`;
  };
  const flagBox = (c) => `<span class="fl" style="width:22px;height:15px">${c.flag}</span>`;
  function build() {
    host.querySelectorAll('.tw-r').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.r === TW_REGION)));
    const pairs = TW.filter((t) => inR(t, TW_REGION));
    list.innerHTML = pairs.map((t, i) => `<div class="tw-item"><button class="tw-row" data-i="${i}"><span class="tw-pr">${flagBox(t.a)}<b>${esc(t.a.short)}</b><span class="muted">↔</span>${flagBox(t.b)}<b>${esc(t.b.short)}</b><span class="kind">${esc(KIND_LABEL[t.k] || t.k)}</span></span><span class="tw-tx">${esc(t.t)}</span></button><div class="tw-phs" data-i="${i}">${twPh(t.a)}${twPh(t.b)}</div><button class="tw-cmp" data-i="${i}" aria-label="Compare ${esc(t.a.short)} and ${esc(t.b.short)} side by side">Compare ⇄</button></div>`).join('');
    list.querySelectorAll('.tw-cmp').forEach((b) => { b.onclick = () => { hideTip(); const t = pairs[+b.dataset.i]; openCompare(t.a.n, t.b.n); }; });
    if (wireTips) wireTips(pairs);
    // 15 Dec: each pair's two Plonk It photos for the clue that splits it, filled in as the pair scrolls into view
    if (io) io.disconnect();
    const fill = (el) => { const t = pairs[+el.dataset.i], cat = KIND_PK[t.k]; el.innerHTML = twPh(t.a, cat, true) + twPh(t.b, cat, true); el.querySelectorAll('img').forEach((im) => im.addEventListener('error', () => im.closest('.tw-ph').classList.add('bad'), {once: true})); };
    io = 'IntersectionObserver' in window ? new IntersectionObserver((es) => es.forEach((e) => {
      if (!e.isIntersecting) return; io.unobserve(e.target); const el = e.target, t = pairs[+el.dataset.i];
      let left = 2; const done = () => { if (--left === 0 && list.contains(el)) fill(el); };
      [t.a, t.b].forEach((c) => pkLoad(c.code, done));
    }), {rootMargin: '300px 0px'}) : null;
    list.querySelectorAll('.tw-phs').forEach((el) => { if (io) io.observe(el); else fill(el); });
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
    eg.on('pointerenter', (e, d) => { hi(d); if (e.pointerType === 'mouse' && tipPairFn) showTip(`${tipPairFn(d.t)}<div class="tp muted">Click to pin the pair and find it in the list</div>`, e); })
      .on('pointermove', (e) => { if (e.pointerType === 'mouse' && !tip.hidden) showTip(tip.innerHTML, e); })
      .on('pointerleave', () => { hi(pinned); hideTip(); }).on('click', (e, d) => sel(d, true));
    ng.on('pointerenter', (e, d) => { if (e.pointerType === 'mouse' && tipNodeFn) showTip(tipNodeFn(d.c), e); })
      .on('pointermove', (e) => { if (e.pointerType === 'mouse' && !tip.hidden) showTip(tip.innerHTML, e); })
      .on('pointerleave', hideTip);
    rows.forEach((r) => {
      const d = links[+r.dataset.i];
      r.onpointerenter = () => hi(d); r.onpointerleave = () => hi(pinned); r.onclick = () => sel(d);
    });
    ng.on('click', (e, d) => { hideTip(); pick(d.c.n, e); }).on('keydown', (e, d) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(d.c.n); } });
    ng.call(d3.drag().on('start', (e, d) => { hideTip(); d.fx = d.x; d.fy = d.y; }).on('drag', (e, d) => { d.x = d.fx = Math.max(24, Math.min(GW - 24, e.x)); d.y = d.fy = Math.max(24, Math.min(GH - 30, e.y)); place(); }).on('end', (e, d) => { d.fx = d.fy = null; }));
    pinned = null;
    update();
  }
  host.querySelectorAll('.tw-r').forEach((b) => { b.onclick = () => { hideTip(); TW_REGION = b.dataset.r; build(); }; });
  /* 15 Dec: a tooltip for everything in Look-alikes (mouse only, so a tap on a phone never leaves one behind): the continent chips,
     the flags and lines of the network, each pair, its photos (large, with the whole Plonk It note) and Compare */
  const mouse = (e) => e.pointerType === 'mouse';
  const kindOf = (t) => KIND_LABEL[t.k] || t.k;
  const tipPair = (t) => `<div class="h"><span class="fl">${t.a.flag}</span>${esc(t.a.short)} ↔ <span class="fl">${t.b.flag}</span>${esc(t.b.short)}</div><div class="tt" style="margin-top:4px">${esc(kindOf(t))}</div><div class="tp">${esc(t.t)}</div>`;
  const tipNode = (c) => { const tw = twinsOf(c); return `<div class="h"><span class="fl">${c.flag}</span>${esc(c.short)}</div><div class="tp">${esc(regionOf(c))} · drives on the ${c.side === 'L' ? 'left' : 'right'}</div><div class="tp">${tw.length} look-alike${tw.length === 1 ? '' : 's'}: ${tw.map((x) => esc(x.o.short)).join(', ')}</div><div class="tp muted">Click for its Key Card · drag to move it</div>`; };
  const tipPhoto = (c, cat) => pkTip(c, cat, 'click');
  const on = (el, html) => { el.addEventListener('pointerenter', (e) => { if (mouse(e)) { const h = html(); if (h) showTipFor(el, h); } }); el.addEventListener('pointerleave', (e) => { if (mouse(e)) hideTip(); }); };
  host.querySelectorAll('.tw-r').forEach((b) => on(b, () => { const r = b.dataset.r, n = count(r); return `<div class="tt">${r === 'All' ? 'Every continent' : esc(r)}</div><div class="tp">${n} look-alike pair${n === 1 ? '' : 's'}${r === 'All' ? '' : ' with a country in ' + esc(r)}. Click to show them.</div>`; }));
  list.addEventListener('scroll', hideTip, {passive: true});
  wireTips = (pairs) => {
    list.querySelectorAll('.tw-row').forEach((r) => on(r, () => `${tipPair(pairs[+r.dataset.i])}<div class="tp muted">Click to pin the pair on the network</div>`));
    list.querySelectorAll('.tw-cmp').forEach((b) => on(b, () => { const t = pairs[+b.dataset.i]; return `<div class="tt">Compare ${esc(t.a.short)} and ${esc(t.b.short)}</div><div class="tp">Side by side, clue by clue, with a Plonk It photo for each; the rows where they differ are marked.</div>`; }));
    list.querySelectorAll('.tw-phs').forEach((box) => box.addEventListener('pointerover', (e) => {
      const a = e.target.closest('.tw-ph'); if (!a || !mouse(e) || a.contains(e.relatedTarget)) return;
      const t = pairs[+box.dataset.i], c = a === box.children[0] ? t.a : t.b, h = tipPhoto(c, KIND_PK[t.k]);
      if (h) showTipBeside(a, h); else showTipFor(a, `<div class="tt"><span class="fl">${c.flag}</span>${esc(c.short)}</div><div class="tp">${(window.PLONKIT_INDEX || {})[c.code] ? (window.PLONKIT || {})[c.code] ? 'Its Plonk It guide has no photo for this clue.' : 'Loading its Plonk It photos…' : 'No Plonk It guide for this country yet.'}</div>`);
    }));
    list.querySelectorAll('.tw-phs').forEach((box) => box.addEventListener('pointerout', (e) => { if (mouse(e) && !box.contains(e.relatedTarget)) hideTip(); })); // mouse only: a finger lifting off a long-pressed photo keeps its preview
  };
  tipNodeFn = tipNode; tipPairFn = tipPair;
  function update() {
    if (!ng) return;
    ng.classed('off', (d) => !matches(d.c)).classed('sel', (d) => S.sel === d.c.n);
  }
  requestAnimationFrame(build);
  return {update};
}
