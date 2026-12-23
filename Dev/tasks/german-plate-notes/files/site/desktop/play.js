/* Geodd: Practice (15 Dec 2026). Every question is a guess, and every picture is a real Plonk It photo
   (shown from plonkit.net, never copied; CC BY-NC-SA 4.0, credited on each screen). Loaded before app.js; the view is
   window.mountPractice, mounted by app.js. Everything else here is private and uses what app.js hands over as window.APP
   (C, TW, esc, twinsOf, pkLoad, PK_IMG, cmpRows, ...), bound when the view mounts.
   - One photo, four countries; a Leitner box per country and clue (geo.play.v1 .practice) brings back the ones you miss.
   - A wrong answer never leaves Practice: it shows the right country's photo, the photo of the country you picked for the
     same clue, and the full comparison of the two, inline. */
(function () {
  'use strict';
  // app.js's own names, handed over as window.APP before the first view is mounted (app.js keeps its names private)
  let PKNET, C, BYC, TW, esc, twinsOf, regionOf, sideOf, isTop50, select, loadRegionNames, pkLoad, pkBest, PK_IMG, KIND_PK, KIND_LABEL, cmpRows, photoLink, pkUrl, pkBy;
  const bind = () => { ({PKNET, C, BYC, TW, esc, twinsOf, regionOf, sideOf, isTop50, select, loadRegionNames, pkLoad, pkBest, PK_IMG, KIND_PK, KIND_LABEL, cmpRows, photoLink, pkUrl, pkBy} = window.APP); };
  const KEY = 'geo.play.v1';
  const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } };
  const save = (m) => { try { localStorage.setItem(KEY, JSON.stringify(m)); } catch (e) { /* storage off: this visit only */ } };
  let ST = null; const st = () => (ST = ST || Object.assign({games: {}, practice: {cards: {}, prefs: {}}}, load()));
  const keep = () => save(ST);

  const CLUE = {plate: 'Plates', bollard: 'Bollards', pole: 'Poles', road: 'Road lines', sign: 'Signs', rail: 'Guardrails', lang: 'Language', car: 'Car & camera', land: 'Landscape', house: 'Houses', region: 'Regional'};
  const ix = () => window.PLONKIT_INDEX || {};
  const catsOf = (c) => (ix()[c.code] || [])[2] || {};
  const has = (c, cat) => !!catsOf(c)[cat];
  const withAny = (c, cats) => cats.some((k) => has(c, k));
  const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const loadP = (c) => new Promise((ok) => pkLoad(c.code, (P) => ok(P)));
  const fl = (c) => `<span class="fl">${c.flag}</span>`;

  // a photo of a country for a clue, one not shown in this game lately (seen: Set of "CODE:tipid")
  async function photoOf(c, cats, seen) {
    const P = await loadP(c); if (!P) return null;
    const avail = cats.filter((k) => P.tips.some((t) => t[1] === k)); if (!avail.length) return null;
    const k = pick(avail), all = P.tips.filter((t) => t[1] === k); // the clue first, then a photo of it: a clue with many tips (signs) does not crowd out the rest
    const fresh = all.filter((t) => !seen || !seen.has(c.code + ':' + t[0]));
    const r = pick(fresh.length ? fresh : all);
    return {c, cat: r[1], id: c.code + ':' + r[0], tid: r[0], img: r[2].split('|')[0], text: r[3], sec: r[4] || '', own: r[6], url: pkUrl(P, r)};
  }
  // an answer's photo: a link to its tip (single click or tap) with the hover / long-press tooltip like every other photo (app.js);
  // on touch screens the link address is kept off the element so a long press shows the tooltip, not a link menu. No credit line here.
  const photoHTML = (p, w, code) => `<a class="pl-ph"${code && p.tid ? ` data-c="${esc(code)}" data-tid="${esc(p.tid)}"` : ''} ${photoLink(p.url)} aria-label="Open this photo's ${p.own ? 'page on Wikimedia Commons' : 'tip on Plonk It'} (new tab)"><img src="${esc(PK_IMG(p.img, w || 600))}" alt="A ${p.own ? 'Wikimedia Commons' : 'Plonk It'} photo: ${esc(CLUE[p.cat] || 'clue')}" decoding="async" draggable="false"></a>`;
  // a question's photo (15 Dec): no link to its tip, which would give the answer away; credited in small type underneath instead.
  // The answer panel keeps photoHTML's links. A long press (or held click) still shows it large (app.js).
  const qPhotoHTML = (p) => `<div class="pl-ph pl-qph"><img src="${esc(PK_IMG(p.img, 600))}" alt="A ${p.own ? 'Wikimedia Commons' : 'Plonk It'} photo: ${esc(CLUE[p.cat] || 'clue')}" decoding="async" draggable="false"></div><p class="pl-phcr">${p.own ? pkBy(p.own) : 'Photo: Plonk It contributors · CC BY-NC-SA 4.0'}</p>`;
  const imgErr = (root) => root.querySelectorAll('.pl-ph img').forEach((im) => im.addEventListener('error', () => im.parentNode.classList.add('bad'), {once: true}));

  // three to five wrong answers that are hard on purpose: look-alikes first, then the same continent and driving side, then anyone
  function options(c, n, pool, hard) {
    const ok = (o) => o !== c && pool.includes(o);
    const out = [];
    const add = (list) => { for (const o of shuffle(list)) { if (out.length >= n - 1) return; if (ok(o) && !out.includes(o)) out.push(o); } };
    add(twinsOf(c).map((x) => x.o));
    add(pool.filter((o) => regionOf(o) === regionOf(c) && sideOf(o) === sideOf(c)));
    add(pool.filter((o) => regionOf(o) === regionOf(c)));
    if (!hard) add(pool);
    if (out.length < n - 1) add(pool);
    for (const o of shuffle(C)) { if (out.length >= n - 1) break; if (o !== c && !out.includes(o)) out.push(o); } // a small pool: anyone, so there are always n choices
    return shuffle(out.concat(c));
  }

  const ANY_FB = ['plate', 'lang', 'sign', 'road', 'pole', 'bollard', 'car', 'land'];
  /* ---------- the answer panel: right, or wrong with both photos and the comparison, all inside the game ---------- */
  async function feedback(box, q, guess, right, onNext) {
    const c = q.answer, g = guess && guess !== c && C.includes(guess) ? guess : null;
    const cmpWith = g || (twinsOf(c)[0] || {}).o || C.find((o) => o !== c && ix()[o.code] && regionOf(o) === regionOf(c) && sideOf(o) === sideOf(c)) || null; // no country picked: its closest look-alike, else a neighbour
    const say = right ? `<b>Right: ${fl(c)}${esc(c.short)}</b>` : `<b>Not quite. It was ${fl(c)}${esc(c.short)}</b>${g ? `<span class="pl-you">You said ${fl(g)}${esc(g.short)}</span>` : q.youSaid ? `<span class="pl-you">You said ${esc(q.youSaid)}</span>` : ''}`;
    box.innerHTML = `<div class="pl-fb ${right ? 'ok' : 'bad'}" role="status">${say}${q.note ? `<p class="pl-note">${esc(q.note)}</p>` : ''}
      ${right ? '' : `<div class="pl-fbph"></div>${cmpWith ? `<details class="pl-cmp"><summary>Compare ${fl(c)}${esc(c.short)} and ${fl(cmpWith)}${esc(cmpWith.short)} side by side</summary><div class="cmp-grid pl-cmpg"><p class="pl-wait">Loading the comparison…</p></div></details>` : ''}`}
      <div class="pl-acts"><button type="button" class="btn pri pl-next">Next <span class="muted">Enter</span></button><button type="button" class="btn pl-card">${fl(c)}Open the Key Card</button></div></div>`;
    box.querySelector('.pl-next').onclick = onNext; box.querySelector('.pl-next').focus({preventScroll: true});
    box.querySelector('.pl-card').onclick = () => select(c.n);
    if (right) return;
    const cat = q.cat || (q.photo && q.photo.cat) || 'plate';
    const [Pc] = await Promise.all([loadP(c), g ? loadP(g) : null, cmpWith ? loadP(cmpWith) : null]);
    if (!box.isConnected) return;
    const ph = box.querySelector('.pl-fbph');
    const cell = (who, p, cap) => `<figure class="pl-fig"><figcaption>${fl(who)}${esc(who.short)} <span class="muted">· ${esc(cap)}</span></figcaption>${p ? photoHTML(p, 450, who.code) : '<div class="pl-ph none">No Plonk It photo for this clue</div>'}</figure>`;
    const mine = q.photo || (Pc ? (await photoOf(c, [cat], null)) || (await photoOf(c, ANY_FB, null)) : null);
    const theirs = g ? (pkBest(g, cat) ? Object.assign({cat}, pkBest(g, cat)) : null) : null;
    if (ph) { ph.innerHTML = cell(c, mine, CLUE[(mine && mine.cat) || cat] || 'clue') + (g ? cell(g, theirs, CLUE[cat] || 'clue') : ''); imgErr(ph); }
    const cg = box.querySelector('.pl-cmpg'); if (cg && cmpWith) { cg.innerHTML = cmpRows(c, cmpWith).html; cg.querySelectorAll('.cmp-ph img').forEach((im) => im.addEventListener('error', () => im.parentNode.classList.add('bad'), {once: true})); }
  }

  /* ---------- PRACTICE ---------- */
  const P_CATS = ['plate', 'bollard', 'pole', 'road', 'sign', 'rail', 'lang', 'car', 'land'];
  window.mountPractice = function (host) {
    bind();
    const S0 = st().practice; S0.prefs = Object.assign({cats: P_CATS.slice(), region: 'all', top: false}, S0.prefs || {}); S0.cards = S0.cards || {};
    const pr = S0.prefs, regions = ['all', 'Europe', 'Asia', 'Africa', 'Americas', 'Oceania'];
    let cur = null, busy = false, recent = [], dead = false, session = {n: 0, ok: 0, streak: 0, best: 0};
    // desktop: the filters, stats and reset in a column on the left; the question, and the answer panel beside it, fill the rest
    // of the screen, so photo, choices, both answer photos and the comparison are seen without scrolling the page
    host.innerHTML = `<div class="pl pl-pr"><div class="pl-rail">
      <header class="pl-head"><div><h2>Practice with real photos</h2><p>One Plonk It photo, four countries. Wrong options are look-alikes and neighbours. Cards you miss come back sooner; ones you know rest longer.</p></div></header>
      <div class="pl-filters" role="group" aria-label="What to practise">${P_CATS.map((k) => `<button type="button" class="chip pl-f" data-k="${k}" aria-pressed="${pr.cats.includes(k)}">${CLUE[k]}</button>`).join('')}
        <select class="pl-reg" aria-label="Continent">${regions.map((r) => `<option value="${r}"${pr.region === r ? ' selected' : ''}>${r === 'all' ? 'Every continent' : r}</option>`).join('')}</select>
        <label class="pl-top"><input type="checkbox"${pr.top ? ' checked' : ''}> Top 50 only</label></div>
        <aside class="pl-side"><div class="pl-stats"></div><div class="pl-weak"></div><button type="button" class="btn pl-reset">Reset practice progress</button>
          <p class="pl-cr">Photos: Plonk It contributors, <a href="https://creativecommons.org/licenses/by-nc-sa/4.0/" target="_blank" rel="noopener noreferrer">CC BY-NC-SA 4.0</a>, shown from plonkit.net.</p></aside></div>
      <section class="pl-q" aria-live="polite"></section></div>`;
    const qEl = host.querySelector('.pl-q'), side = host.querySelector('.pl-stats'), weak = host.querySelector('.pl-weak');
    const pool = () => C.filter((c) => (pr.region === 'all' || regionOf(c) === pr.region) && (!pr.top || isTop50(c)) && withAny(c, pr.cats));
    const cards = () => { const out = []; pool().forEach((c) => pr.cats.forEach((k) => { if (has(c, k)) out.push({c, k, key: c.code + ':' + k}); })); return out; };
    const paintSide = () => {
      const all = cards(), learnt = all.filter((x) => (S0.cards[x.key] || {}).box >= 3).length;
      side.innerHTML = `<div><b>${session.n ? Math.round(100 * session.ok / session.n) : 0}%</b><span>right this visit (${session.ok} of ${session.n})</span></div><div><b>${session.streak}</b><span>in a row (best ${session.best})</span></div>
        <div class="pl-wide"><b>${learnt}<small> / ${all.length}</small></b><span>cards learnt (right three times in a row)</span><span class="prog-track"><i style="width:${all.length ? Math.round(100 * learnt / all.length) : 0}%"></i></span></div>`;
      const w = all.filter((x) => S0.cards[x.key] && S0.cards[x.key].miss).sort((a, b) => (S0.cards[b.key].miss - S0.cards[a.key].miss)).slice(0, 8);
      weak.innerHTML = w.length ? `<div class="pl-k">Missed most</div><div class="pl-chips">${w.map((x) => `<button type="button" class="chip" data-n="${esc(x.c.n)}">${fl(x.c)}${esc(x.c.short)} <span class="muted">${esc(CLUE[x.k])}</span></button>`).join('')}</div>` : '';
      weak.querySelectorAll('[data-n]').forEach((b) => { b.onclick = () => select(b.dataset.n); });
    };
    const choose = () => { // due first (lowest box, longest ago), then new cards; never one of the last six
      const all = cards().filter((x) => !recent.includes(x.key)); if (!all.length) return null;
      const t = session.n;
      const due = all.filter((x) => { const m = S0.cards[x.key]; return m && m.due <= t; }).sort((a, b) => S0.cards[a.key].box - S0.cards[b.key].box);
      if (due.length && Math.random() < 0.7) return due[0];
      const fresh = all.filter((x) => !S0.cards[x.key]); if (fresh.length) return pick(fresh);
      return all.sort((a, b) => (S0.cards[a.key].box - S0.cards[b.key].box) || (S0.cards[a.key].due - S0.cards[b.key].due))[0];
    };
    let photoFails = 0, paused = false;
    const photoLoads = (u) => new Promise((ok) => { const im = new Image(); im.onload = () => ok(true); im.onerror = () => ok(false); im.src = u; });
    function pause() {
      paused = true; busy = false; cur = null;
      qEl.innerHTML = `<div class="pl-off pl-paused" role="status"><h3 class="pl-ask">Practice is paused</h3>
        <p>Plonk It's photos can't be reached right now (you may be offline, or plonkit.net is down). Every question here is a Plonk It photo, so Practice waits until they are back. Your progress is safe.</p>
        <button type="button" class="btn pl-retry">Check again</button></div>`;
      qEl.querySelector('.pl-retry').onclick = () => { photoFails = 0; ask(); };
    }
    const onOnline = () => { if (paused && !dead) { photoFails = 0; ask(); } };
    window.addEventListener('online', onOnline);
    async function ask() {
      paused = false;
      if (dead) return; busy = true;
      const card = choose();
      if (!card) { qEl.innerHTML = '<div class="pl-empty">Nothing to practise with these filters. Pick more clues or another continent.</div>'; busy = false; return; }
      qEl.innerHTML = '<div class="pl-wait">Loading a photo…</div>';
      const m = S0.cards[card.key] || {}, seen = new Set(m.last ? [m.last] : []);
      const p = await photoOf(card.c, [card.k], seen); if (dead) return;
      if (!p) { recent.push(card.key); return ask(); }
      // every question is a Plonk It photo: check it loads first. One failure may be a single missing photo, so try another;
      // two in a row means the photos can't be reached (offline, or plonkit.net down), and Practice pauses
      if (!(await photoLoads(PK_IMG(p.img, 600)))) { if (dead) return; PKNET.fail(); recent.push(card.key); if (++photoFails >= 2) return pause(); return ask(); }
      if (dead) return; photoFails = 0; PKNET.ok();
      const opts = options(card.c, 4, pool().filter((o) => has(o, card.k)), false); // choices that have a photo for this clue too
      cur = {card, photo: p, opts, answer: card.c, cat: card.k};
      qEl.innerHTML = `<div class="pl-kind">${esc(CLUE[card.k])}${m.box ? ` · box ${m.box} of 5` : ' · new card'}</div><h3 class="pl-ask">Which country is this?</h3>${qPhotoHTML(p)}
        <div class="pl-opts">${opts.map((o, i) => `<button type="button" class="pl-o" data-i="${i}"><span class="pl-key">${i + 1}</span>${fl(o)}<span>${esc(o.short)}</span></button>`).join('')}</div><div class="pl-fbx"></div>`;
      imgErr(qEl);
      const qi = qEl.querySelector('.pl-qph img');
      if (qi) qi.addEventListener('error', () => { if (!dead && cur && !cur.done && cur.photo === p) { cur.done = true; pause(); } }, {once: true}); // lost after the check
      qEl.querySelectorAll('.pl-o').forEach((b) => { b.onclick = () => answer(+b.dataset.i); });
      busy = false;
    }
    function answer(i) {
      if (!cur || cur.done) return; cur.done = true;
      const g = cur.opts[i], right = g === cur.answer, k = cur.card.key, m = S0.cards[k] = S0.cards[k] || {box: 0, miss: 0};
      session.n++; if (right) { session.ok++; session.streak++; session.best = Math.max(session.best, session.streak); } else session.streak = 0;
      m.box = right ? Math.min(5, (m.box || 0) + 1) : 0; if (!right) m.miss = (m.miss || 0) + 1;
      m.due = session.n + [2, 4, 8, 16, 32, 64][m.box]; m.last = cur.photo.id; keep();
      recent.push(k); if (recent.length > 6) recent.shift();
      qEl.querySelectorAll('.pl-o').forEach((b, j) => { b.disabled = true; if (cur.opts[j] === cur.answer) b.classList.add('ok'); else if (j === i) b.classList.add('bad'); else b.classList.add('dim'); });
      feedback(qEl.querySelector('.pl-fbx'), {answer: cur.answer, cat: cur.cat, photo: cur.photo, note: cur.photo.text.split('\n')[0]}, g, right, () => ask());
      paintSide();
    }
    host.querySelectorAll('.pl-f').forEach((b) => { b.onclick = () => { const k = b.dataset.k; pr.cats = pr.cats.includes(k) ? pr.cats.filter((x) => x !== k) : pr.cats.concat(k); if (!pr.cats.length) pr.cats = [k]; host.querySelectorAll('.pl-f').forEach((x) => x.setAttribute('aria-pressed', String(pr.cats.includes(x.dataset.k)))); keep(); paintSide(); ask(); }; });
    host.querySelector('.pl-reg').onchange = (e) => { pr.region = e.target.value; keep(); paintSide(); ask(); };
    host.querySelector('.pl-top input').onchange = (e) => { pr.top = e.target.checked; keep(); paintSide(); ask(); };
    host.querySelector('.pl-reset').onclick = () => { if (!confirmReset(host.querySelector('.pl-reset'))) return; S0.cards = {}; keep(); paintSide(); };
    const onKey = (e) => {
      if (dead || e.target.closest('input, select, textarea')) return;
      if (/^[1-4]$/.test(e.key) && cur && !cur.done) { e.preventDefault(); answer(+e.key - 1); }
      else if (e.key === 'Enter' && cur && cur.done) { const n = qEl.querySelector('.pl-next'); if (n) { e.preventDefault(); n.click(); } }
    };
    document.addEventListener('keydown', onKey);
    paintSide(); ask();
    return {update() {}, destroy() { dead = true; document.removeEventListener('keydown', onKey); window.removeEventListener('online', onOnline); }};
  };
  function confirmReset(btn) { // a second press within 4 s confirms (no browser dialog)
    if (btn.dataset.sure) { delete btn.dataset.sure; btn.textContent = btn.dataset.lab; return true; }
    btn.dataset.lab = btn.textContent; btn.dataset.sure = '1'; btn.textContent = 'Press again to reset';
    setTimeout(() => { if (btn.dataset.sure) { delete btn.dataset.sure; btn.textContent = btn.dataset.lab; } }, 4000);
    return false;
  }

})();
