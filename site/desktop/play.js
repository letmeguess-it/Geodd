/* World Meta Explorer: Practice and Games (15 Dec 2026). Every question is a guess, and every picture is a real Plonk It photo
   (shown from plonkit.net, never copied; CC BY-NC-SA 4.0, credited on each screen). Loaded before app.js; the two views are
   window.mountPractice and window.mountGames, mounted by app.js. Everything else here is private and uses what app.js hands over
   as window.APP (C, TW, esc, twinsOf, pkLoad, PK_IMG, cmpRows, ...), bound when a view mounts.
   - Practice: one photo, four countries; a Leitner box per country and clue (geo.play.v1 .practice) brings back the ones you miss.
   - Games: 13 short games inspired by geocore.fun's formats (quick rounds, timed rushes, survival, a gauntlet, a clue ladder,
     hangman, scramble...). Questions come from a bag per game that is only refilled once every item has been asked (kept in
     geo.play.v1 .games), so there is little repetition between plays.
   - A wrong answer never leaves the game: it shows the right country's photo, the photo of the country you picked for the same
     clue, and the full comparison of the two, inline. */
(function () {
  'use strict';
  // app.js's own names, handed over as window.APP before the first view is mounted (app.js keeps its names private)
  let C, BYC, TW, esc, twinsOf, regionOf, sideOf, isTop50, select, loadRegionNames, pkLoad, pkBest, PK_IMG, KIND_PK, KIND_LABEL, cmpRows;
  const bind = () => { ({C, BYC, TW, esc, twinsOf, regionOf, sideOf, isTop50, select, loadRegionNames, pkLoad, pkBest, PK_IMG, KIND_PK, KIND_LABEL, cmpRows} = window.APP); };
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
  const fold = (t) => String(t).normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase();

  // a photo of a country for a clue, one not shown in this game lately (seen: Set of "CODE:tipid")
  async function photoOf(c, cats, seen) {
    const P = await loadP(c); if (!P) return null;
    const avail = cats.filter((k) => P.tips.some((t) => t[1] === k)); if (!avail.length) return null;
    const k = pick(avail), all = P.tips.filter((t) => t[1] === k); // the clue first, then a photo of it: a clue with many tips (signs) does not crowd out the rest
    const fresh = all.filter((t) => !seen || !seen.has(c.code + ':' + t[0]));
    const r = pick(fresh.length ? fresh : all);
    return {c, cat: r[1], id: c.code + ':' + r[0], img: r[2].split('|')[0], text: r[3], sec: r[4] || '', url: `https://www.plonkit.net/${encodeURIComponent(P.slug)}#${encodeURIComponent(r[0])}`};
  }
  const photoHTML = (p, w) => `<a class="pl-ph" href="${esc(p.url)}" target="_blank" rel="noopener noreferrer" aria-label="Open this photo's tip on Plonk It (new tab)"><img src="${esc(PK_IMG(p.img, w || 600))}" alt="A Plonk It photo: ${esc(CLUE[p.cat] || 'clue')}" decoding="async"></a>`;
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

  // a bag per game: every item is asked once before any repeats, across visits
  function bag(gid, items, keyOf) {
    const G = st().games[gid] = st().games[gid] || {}; G.left = (G.left || []).filter((k) => items.some((x) => keyOf(x) === k));
    return {
      next(skip) {
        if (!G.left.length) G.left = shuffle(items.map(keyOf));
        let i = G.left.findIndex((k) => !skip || !skip.has(k)); if (i < 0) i = 0;
        const k = G.left.splice(i, 1)[0]; keep();
        return items.find((x) => keyOf(x) === k);
      }
    };
  }

  const ANY_FB = ['plate', 'lang', 'sign', 'road', 'pole', 'bollard', 'car', 'land'];
  /* ---------- the answer panel: right, or wrong with both photos and the comparison, all inside the game ---------- */
  async function feedback(box, q, guess, right, onNext) {
    const c = q.answer, g = guess && guess !== c && C.includes(guess) ? guess : null;
    const cmpWith = g || (twinsOf(c)[0] || {}).o || C.find((o) => o !== c && ix()[o.code] && regionOf(o) === regionOf(c) && sideOf(o) === sideOf(c)) || null; // no country picked: its closest look-alike, else a neighbour
    const say = q.say ? q.say : right ? `<b>Right: ${fl(c)}${esc(c.short)}</b>` : `<b>Not quite. It was ${fl(c)}${esc(c.short)}</b>${g ? `<span class="pl-you">You said ${fl(g)}${esc(g.short)}</span>` : q.youSaid ? `<span class="pl-you">You said ${esc(q.youSaid)}</span>` : ''}`;
    box.innerHTML = `<div class="pl-fb ${right ? 'ok' : 'bad'}" role="status">${say}${q.note ? `<p class="pl-note">${esc(q.note)}</p>` : ''}${q.extra || ''}
      ${right ? '' : `<div class="pl-fbph"></div>${cmpWith ? `<details class="pl-cmp"><summary>Compare ${fl(c)}${esc(c.short)} and ${fl(cmpWith)}${esc(cmpWith.short)} side by side</summary><div class="cmp-grid pl-cmpg"><p class="pl-wait">Loading the comparison…</p></div></details>` : ''}`}
      <div class="pl-acts"><button type="button" class="btn pri pl-next">${esc(q.nextLabel || 'Next')} <span class="muted">Enter</span></button><button type="button" class="btn pl-card">${fl(c)}Open the Key Card</button></div></div>`;
    box.querySelector('.pl-next').onclick = onNext; box.querySelector('.pl-next').focus({preventScroll: true});
    box.querySelector('.pl-card').onclick = () => select(c.n);
    if (right) return;
    const cat = q.cat || (q.photo && q.photo.cat) || 'plate';
    const [Pc] = await Promise.all([loadP(c), g ? loadP(g) : null, cmpWith ? loadP(cmpWith) : null]);
    if (!box.isConnected) return;
    const ph = box.querySelector('.pl-fbph');
    const cell = (who, p, cap) => `<figure class="pl-fig"><figcaption>${fl(who)}${esc(who.short)} <span class="muted">· ${esc(cap)}</span></figcaption>${p ? photoHTML(p, 450) : '<div class="pl-ph none">No Plonk It photo for this clue</div>'}</figure>`;
    const mine = q.photo || (Pc ? (await photoOf(c, [cat], null)) || (await photoOf(c, ANY_FB, null)) : null);
    const theirs = g ? (pkBest(g, cat) ? Object.assign({cat}, pkBest(g, cat)) : null) : null;
    if (ph) { ph.innerHTML = cell(c, mine, CLUE[(mine && mine.cat) || cat] || 'clue') + (g ? cell(g, theirs, CLUE[cat] || 'clue') : ''); imgErr(ph); }
    const cg = box.querySelector('.pl-cmpg'); if (cg && cmpWith) { cg.innerHTML = cmpRows(c, cmpWith).html; cg.querySelectorAll('.cmp-ph img').forEach((im) => im.addEventListener('error', () => im.parentNode.classList.add('bad'), {once: true})); }
  }

  // what brain.js (the World & Brain games) borrows: this answer panel and the shared progress record
  window.PLAY_KIT = {feedback: (...a) => { bind(); return feedback(...a); }, st, keep};

  /* ---------- PRACTICE ---------- */
  const P_CATS = ['plate', 'bollard', 'pole', 'road', 'sign', 'rail', 'lang', 'car', 'land'];
  window.mountPractice = function (host) {
    bind();
    const S0 = st().practice; S0.prefs = Object.assign({cats: P_CATS.slice(), region: 'all', top: false}, S0.prefs || {}); S0.cards = S0.cards || {};
    const pr = S0.prefs, regions = ['all', 'Europe', 'Asia', 'Africa', 'Americas', 'Oceania'];
    let cur = null, busy = false, recent = [], dead = false, session = {n: 0, ok: 0, streak: 0, best: 0};
    host.innerHTML = `<div class="pl pl-pr">
      <header class="pl-head"><div><h2>Practice with real photos</h2><p>One Plonk It photo, four countries. Wrong options are look-alikes and neighbours. Cards you miss come back sooner; ones you know rest longer.</p></div></header>
      <div class="pl-filters" role="group" aria-label="What to practise">${P_CATS.map((k) => `<button type="button" class="chip pl-f" data-k="${k}" aria-pressed="${pr.cats.includes(k)}">${CLUE[k]}</button>`).join('')}
        <select class="pl-reg" aria-label="Continent">${regions.map((r) => `<option value="${r}"${pr.region === r ? ' selected' : ''}>${r === 'all' ? 'Every continent' : r}</option>`).join('')}</select>
        <label class="pl-top"><input type="checkbox"${pr.top ? ' checked' : ''}> Top 50 only</label></div>
      <div class="pl-main"><section class="pl-q" aria-live="polite"></section>
        <aside class="pl-side"><div class="pl-stats"></div><div class="pl-weak"></div><button type="button" class="btn pl-reset">Reset practice progress</button>
          <p class="pl-cr">Photos: Plonk It contributors, <a href="https://creativecommons.org/licenses/by-nc-sa/4.0/" target="_blank" rel="noopener noreferrer">CC BY-NC-SA 4.0</a>, shown from plonkit.net.</p></aside></div></div>`;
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
    async function ask() {
      if (dead) return; busy = true;
      const card = choose();
      if (!card) { qEl.innerHTML = '<div class="pl-empty">Nothing to practise with these filters. Pick more clues or another continent.</div>'; busy = false; return; }
      qEl.innerHTML = '<div class="pl-wait">Loading a photo…</div>';
      const m = S0.cards[card.key] || {}, seen = new Set(m.last ? [m.last] : []);
      const p = await photoOf(card.c, [card.k], seen); if (dead) return;
      if (!p) { recent.push(card.key); return ask(); }
      const opts = options(card.c, 4, pool().filter((o) => has(o, card.k)), false); // choices that have a photo for this clue too
      cur = {card, photo: p, opts, answer: card.c, cat: card.k};
      qEl.innerHTML = `<div class="pl-kind">${esc(CLUE[card.k])}${m.box ? ` · box ${m.box} of 5` : ' · new card'}</div><h3 class="pl-ask">Which country is this?</h3>${photoHTML(p)}
        <div class="pl-opts">${opts.map((o, i) => `<button type="button" class="pl-o" data-i="${i}"><span class="pl-key">${i + 1}</span>${fl(o)}<span>${esc(o.short)}</span></button>`).join('')}</div><div class="pl-fbx"></div>`;
      imgErr(qEl);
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
    return {update() {}, destroy() { dead = true; document.removeEventListener('keydown', onKey); }};
  };
  function confirmReset(btn) { // a second press within 4 s confirms (no browser dialog)
    if (btn.dataset.sure) { delete btn.dataset.sure; btn.textContent = btn.dataset.lab; return true; }
    btn.dataset.lab = btn.textContent; btn.dataset.sure = '1'; btn.textContent = 'Press again to reset';
    setTimeout(() => { if (btn.dataset.sure) { delete btn.dataset.sure; btn.textContent = btn.dataset.lab; } }, 4000);
    return false;
  }

  /* ---------- GAMES ---------- */
  const ROAD = ['pole', 'bollard', 'road', 'rail'], ANY = ['plate', 'bollard', 'pole', 'road', 'sign', 'rail', 'lang', 'car', 'land', 'house']; // not 'region': those photos are often maps that give the answer away
  // each game: id, name, icon, one line, the rules line, and its kind (mcq = pick a country; side; hangman; scramble; ladder)
  const GAMES = [
    {id: 'roulette', name: 'Photo Roulette', ico: '🎲', line: 'A Plonk It photo of any clue. Which country?', rules: '10 rounds · 4 choices · streak bonus', kind: 'mcq', cats: ANY, rounds: 10, n: 4},
    {id: 'plates', name: 'Plate Rush', ico: '🚘', line: 'Number plates against the clock.', rules: '60 seconds · as many as you can · the clock stops while you read a miss', kind: 'mcq', cats: ['plate'], time: 60, n: 4},
    {id: 'survival', name: 'Survival Run', ico: '❤️', line: 'Any clue, three lives. How far can you go?', rules: '3 lives · the choices get harder every 5 right', kind: 'mcq', cats: ANY, lives: 3, n: 4, ramp: true},
    {id: 'script', name: 'Script Sleuth', ico: '🔤', line: 'Read the writing on signs and shops.', rules: '10 rounds · 6 choices', kind: 'mcq', cats: ['lang', 'sign'], prefer: 'lang', rounds: 10, n: 6},
    {id: 'gauntlet', name: 'Roadside Gauntlet', ico: '🚧', line: 'Poles, bollards, road lines, guardrails. Only look-alikes as choices.', rules: '10 rounds · 4 hard choices', kind: 'mcq', cats: ROAD, rounds: 10, n: 4, hard: true},
    {id: 'twins', name: 'Twin Trouble', ico: '👯', line: 'A look-alike pair and one photo. Which of the two?', rules: '15 rounds · 2 choices · fast', kind: 'twins', rounds: 15},
    {id: 'ladder', name: 'Clue Ladder', ico: '🪜', line: 'Clues arrive one by one. Guess early for more points.', rules: '6 rounds · 6 choices · 100 points down to 25', kind: 'ladder', rounds: 6},
    {id: 'hangman', name: 'Photo Hangman', ico: '🪢', line: 'Spell the country a letter at a time, with a photo as your hint.', rules: '5 countries · 6 misses each', kind: 'hangman', rounds: 5},
    {id: 'scramble', name: 'Scrambled', ico: '🔀', line: 'The country\'s letters are mixed up. Put them back, photo as your hint.', rules: '6 rounds · tap the letters in order', kind: 'scramble', rounds: 6},
    {id: 'codes', name: 'Dial & Domain', ico: '☎️', line: 'A calling code or a web domain. Whose is it?', rules: '15 rounds · 4 choices', kind: 'mcq', src: 'codes', rounds: 15, n: 4},
    {id: 'states', name: 'State Hunter', ico: '🗺️', line: 'A state, province or region. Which country holds it?', rules: '12 rounds · 4 choices', kind: 'mcq', src: 'states', rounds: 12, n: 4},
    {id: 'welcome', name: 'Welcome Words', ico: '👋', line: '"Welcome" in the country\'s own language. Where are you?', rules: '10 rounds · 4 choices', kind: 'mcq', src: 'welcome', rounds: 10, n: 4},
    {id: 'side', name: 'Left or Right?', ico: '↔️', line: 'One road photo. Which side do they drive on?', rules: '20 rounds · 2 choices', kind: 'side', cats: ['road', 'sign', 'car', 'land'], rounds: 20}];
  const GBY = Object.fromEntries(GAMES.map((g) => [g.id, g]));

  /* The tab is two panes: every game in one column on the left, the game being played on the right (on phones the list
     alone, then the game alone with a back button). `host` below is the right-hand pane; the game code draws only there. */
  window.mountGames = function (root) {
    bind();
    let dead = false, run = null, onKey = null, world = null; // world: the World & Brain game being played (brain.js)
    const best = (id) => (st().games[id] || {}).best || 0;
    const scrollTop = () => { const v = root.closest('#view'); if (v) v.scrollTop = 0; if (host) host.scrollTop = 0; };
    root.innerHTML = `<div class="pl-gl"><aside class="pl-list" aria-label="Games"></aside><div class="pl-stage"></div></div>`;
    const gl = root.querySelector('.pl-gl'), list = root.querySelector('.pl-list'), host = root.querySelector('.pl-stage');
    const WG = () => (window.BRAIN && window.BRAIN.GAMES) || [];
    const shut = (k) => ((st().ui || {}).collapsed || []).includes(k);
    function paintList(active) {
      const sect = (k, title, games) => { const o = !shut(k);
        return `<section aria-labelledby="pl-${k}-h"><h3 class="pl-sh" id="pl-${k}-h"><button type="button" class="pl-tog" data-s="${k}" aria-expanded="${o}" aria-controls="pl-col-${k}"><span class="pl-chev" aria-hidden="true"></span>${title} <span class="muted">${games.length}</span>${games.some((g) => g.id === active) ? '<span class="pl-dot" aria-label="(the game you are playing is here)"></span>' : ''}</button></h3><div class="pl-col" id="pl-col-${k}"${o ? '' : ' hidden'}>${games.map(row).join('')}</div></section>`; };
      const row = (g) => `<button type="button" class="pl-gi${g.id === active ? ' on' : ''}" data-g="${g.id}"${g.id === active ? ' aria-current="true"' : ''}><span class="pl-gico" aria-hidden="true">${g.ico}</span><span class="pl-gt2"><b>${esc(g.name)}</b><span class="pl-grules">${esc(g.rules)}</span></span>${best(g.id) ? `<span class="pl-gbest">${g.id === 'daily' || g.id === 'dive' ? best(g.id) * 10 + ' m' : best(g.id)}</span>` : ''}</button>`;
      list.innerHTML = `<h2 class="pl-lh">Games</h2>
        ${sect('meta', 'GeoGuessr metas', GAMES)}${WG().length ? sect('world', 'World &amp; Brain', WG()) : ''}
        <p class="pl-cr">Meta formats inspired by geocore.fun; the dive format by Krillion. Photos and notes: Plonk It contributors, <a href="https://creativecommons.org/licenses/by-nc-sa/4.0/" target="_blank" rel="noopener noreferrer">CC BY-NC-SA 4.0</a>, shown from plonkit.net. World facts: Natural Earth (public domain), World Bank (CC BY 4.0), Wikidata (CC0), GeoNames (CC BY 4.0).</p>`;
      list.querySelectorAll('[data-g]').forEach((b) => { b.onclick = () => open(b.dataset.g); });
      list.querySelectorAll('.pl-tog').forEach((b) => { b.onclick = () => { // collapse or open a category; remembered in this browser
        const k = b.dataset.s, U = st().ui = st().ui || {}, c = new Set(U.collapsed || []);
        if (c.has(k)) c.delete(k); else c.add(k); U.collapsed = [...c]; keep();
        const open = !c.has(k); b.setAttribute('aria-expanded', String(open)); list.querySelector('#pl-col-' + k).hidden = !open;
      }; });
    }
    function open(id) {
      stop(); if (world) { world.destroy(); world = null; }
      paintList(id); gl.classList.add('playing'); scrollTop();
      if (GBY[id]) start(GBY[id]); else world = window.BRAIN.play(id, host, menu);
      const a = list.querySelector('.pl-gi.on'); if (a && a.scrollIntoView) a.scrollIntoView({block: 'nearest'});
    }
    function menu() { // no game open: the right-hand pane says what the tab holds (on phones the list shows instead)
      run = null; if (world) { world.destroy(); world = null; }
      gl.classList.remove('playing'); paintList(null); scrollTop();
      host.innerHTML = `<div class="pl pl-intro"><header class="pl-head"><div><h2>Pick a game</h2><p>Every question is a guess. A miss shows the right answer, its Plonk It photo and the comparison right here, without leaving the game. Questions rotate, so a game rarely repeats itself.</p></div></header>
        <div class="pl-introg"><div><b>GeoGuessr metas</b><span>Real Plonk It photos of plates, poles, signs and roads.</span></div><div><b>World &amp; Brain</b><span>General knowledge and puzzles about the world: countries, capitals, cities, rivers, borders, distances.</span></div></div>
        <div class="pl-acts"><button type="button" class="btn pri pl-daily">🌊 Today's Daily Dive</button><button type="button" class="btn pl-rand">🎲 Surprise me</button></div></div>`;
      const d = host.querySelector('.pl-daily'); if (WG().some((g) => g.id === 'daily')) d.onclick = () => open('daily'); else d.remove();
      host.querySelector('.pl-rand').onclick = () => { const all = GAMES.map((g) => g.id).concat(WG().map((g) => g.id)); open(all[Math.floor(Math.random() * all.length)]); };
    }
    function start(g) {
      scrollTop(); paintList(g.id); gl.classList.add('playing');
      const R = run = {g, i: 0, score: 0, right: 0, lives: g.lives || 0, streak: 0, missed: [], left: g.time || 0, paused: false, seen: new Set(), timer: 0};
      host.innerHTML = `<div class="pl pl-play"><div class="pl-bar"><button type="button" class="btn pl-back">← All games</button><b class="pl-gt">${g.ico} ${esc(g.name)}</b><span class="pl-meta"></span></div>
        <section class="pl-q" aria-live="polite"></section></div>`;
      host.querySelector('.pl-back').onclick = () => { stop(); menu(); };
      if (g.time) R.timer = setInterval(() => { if (dead || run !== R) { clearInterval(R.timer); return; } if (R.paused || !R.live) return; R.left--; meta(); if (R.left <= 0) { clearInterval(R.timer); end(); } }, 1000);
      next();
    }
    const stop = () => { if (run && run.timer) clearInterval(run.timer); run = null; };
    const qEl = () => host.querySelector('.pl-q');
    function meta() {
      const R = run; if (!R) return; const g = R.g, m = host.querySelector('.pl-meta'); if (!m) return;
      m.innerHTML = [g.rounds ? `Round ${Math.min(R.i, g.rounds)} / ${g.rounds}` : g.lives ? `${'♥'.repeat(Math.max(0, R.lives))}${'♡'.repeat(Math.max(0, g.lives - R.lives))}` : '', g.time ? `<span class="pl-clock${R.left <= 10 ? ' low' : ''}">${R.left}s</span>` : '', `<b>${R.score}</b> pts`].filter(Boolean).join(' · ');
    }
    function over() { const R = run, g = R.g; return (g.rounds && R.i >= g.rounds) || (g.lives && R.lives <= 0) || (g.time && R.left <= 0); }
    function next() {
      const R = run; if (!R || dead) return;
      if (over()) { end(); return; }
      R.i++; R.live = false; meta();
      qEl().innerHTML = '<div class="pl-wait">Loading…</div>';
      const g = R.g;
      const go = {mcq: askMcq, side: askSide, twins: askTwins, ladder: askLadder, hangman: askHangman, scramble: askScramble}[g.kind];
      go(R).catch(() => { if (run === R) qEl().innerHTML = '<div class="pl-empty">Could not load this question (offline?). <button type="button" class="btn pl-skip">Try another</button></div>'; const s = qEl().querySelector('.pl-skip'); if (s) s.onclick = () => { R.i--; next(); }; });
    }
    // after an answer: points, lives, the panel; the clock waits while a miss is shown
    function settle(R, q, guess, right, pts) {
      if (run !== R) return;
      R.live = false;
      if (right) { R.right++; R.streak++; R.score += pts != null ? pts : 100 + 10 * Math.min(R.streak - 1, 10); }
      else { R.streak = 0; if (R.g.lives) R.lives--; R.missed.push(q.answer); }
      meta();
      const fbx = qEl().querySelector('.pl-fbx'); if (!fbx) return;
      if (!right && R.g.time) R.paused = true;
      if (right && R.g.time) { setTimeout(() => { if (run === R) next(); }, 650); fbx.innerHTML = `<div class="pl-fb ok mini" role="status"><b>Right: ${fl(q.answer)}${esc(q.answer.short)}</b></div>`; return; }
      feedback(fbx, q, guess, right, () => { R.paused = false; next(); });
    }
    const optButtons = (opts, label) => `<div class="pl-opts${opts.length > 4 ? ' six' : ''}">${opts.map((o, i) => `<button type="button" class="pl-o" data-i="${i}"><span class="pl-key">${i + 1}</span>${label ? label(o) : `${fl(o)}<span>${esc(o.short)}</span>`}</button>`).join('')}</div>`;
    function wireOpts(R, opts, q, judge, pts) { // pts: points for a right answer, when the game counts its own
      const el = qEl();
      const choose = (i) => {
        if (run !== R || !R.live || q.done) return; q.done = true;
        const v = opts[i], right = judge ? judge(v) : v === q.answer;
        el.querySelectorAll('.pl-o').forEach((b, j) => { b.disabled = true; const ok = judge ? judge(opts[j]) : opts[j] === q.answer; b.classList.add(ok ? 'ok' : j === i ? 'bad' : 'dim'); });
        if (judge) q.youSaid = v.t || null;
        settle(R, q, judge ? null : v, right, pts ? pts() : undefined);
      };
      el.querySelectorAll('.pl-o').forEach((b) => { b.onclick = () => choose(+b.dataset.i); });
      R.choose = choose; R.live = true;
    }
    const photoPool = (cats) => C.filter((c) => withAny(c, cats));
    async function askMcq(R) {
      const g = R.g;
      if (g.src) return askText(R);
      const pool = photoPool(g.cats);
      const n = g.ramp ? (R.right >= 10 ? 6 : 4) : g.n, hard = g.hard || (g.ramp && R.right >= 5);
      const c = bag(g.id, pool, (x) => x.code).next(), mine = g.prefer && has(c, g.prefer) && Math.random() < 0.75 ? [g.prefer] : g.cats.filter((k) => has(c, k));
      const p = await photoOf(c, mine, R.seen);
      if (run !== R) return; if (!p) { R.i--; return next(); }
      R.seen.add(p.id);
      const opts = options(c, n, pool.filter((o) => has(o, p.cat)), hard), q = {answer: c, cat: p.cat, photo: p, note: p.text.split('\n')[0]}; // choices with a photo for the same clue
      qEl().innerHTML = `<div class="pl-kind">${esc(CLUE[p.cat] || 'Clue')}</div><h3 class="pl-ask">Which country is this?</h3>${photoHTML(p)}${optButtons(opts)}<div class="pl-fbx"></div>`;
      imgErr(qEl()); wireOpts(R, opts, q);
    }
    async function askText(R) { // codes, states, welcome: a word or number, four countries
      const g = R.g; let items, prompt, ans;
      if (g.src === 'codes') {
        items = []; C.forEach((c) => { if (c.call) items.push({c, k: 'call:' + c.code, t: c.call, what: 'calling code'}); if (c.dom) items.push({c, k: 'dom:' + c.code, t: c.dom, what: 'web domain'}); });
        // a code shared by several countries (+1, +7, +44...) is no fair question
        const dup = new Map(); items.forEach((x) => dup.set(x.t, (dup.get(x.t) || 0) + 1)); items = items.filter((x) => dup.get(x.t) === 1);
      } else if (g.src === 'states') {
        await loadRegionNames(); const RG = window.REGIONS || [];
        items = []; RG.forEach((r, i) => { const c = BYC.get(r.c) || (r.c === 'GB' ? BYC.get('UK') : null); if (c && r.n && !/^(North|South|East|West|Central)\b/.test(r.n)) items.push({c, k: 'r' + i, t: r.n.replace(/ \(.*\)$/, ''), sub: r.e && r.e !== r.n ? r.e : '', what: 'state, province or region'}); });
        const dup = new Map(); items.forEach((x) => dup.set(x.t, new Set([...(dup.get(x.t) || []), x.c]))); items = items.filter((x) => dup.get(x.t).size === 1 && x.t !== x.c.short && x.t !== x.c.n);
      } else {
        const W = window.WELCOME || {}; items = [];
        C.forEach((c) => (W[c.n] || []).forEach((L, i) => { if (L[1] && !fold(L[1]).includes(fold(c.short))) items.push({c, k: 'w' + c.code + i, t: L[1], sub: L[0], what: '“Welcome” on a sign'}); }));
      }
      if (run !== R) return;
      const it = bag(g.id, items, (x) => x.k).next(); ans = it.c;
      const pool = [...new Set(items.map((x) => x.c))];
      const opts = options(ans, g.n, pool, false);
      prompt = g.src === 'welcome' ? `<div class="pl-big" dir="auto">${esc(it.t)}</div>` : `<div class="pl-big">${esc(it.t)}</div>${it.sub ? `<div class="pl-sub">${esc(it.sub)}</div>` : ''}`;
      const q = {answer: ans, cat: g.src === 'codes' ? 'plate' : g.src === 'welcome' ? 'lang' : 'region', note: g.src === 'welcome' ? `${it.sub}: “${it.t}”` : `${it.t} is ${g.src === 'codes' ? 'the ' + it.what + ' of' : 'in'} ${ans.short}.`};
      qEl().innerHTML = `<div class="pl-kind">${esc(it.what)}</div><h3 class="pl-ask">Which country?</h3>${prompt}${optButtons(opts)}<div class="pl-fbx"></div>`;
      wireOpts(R, opts, q);
    }
    async function askSide(R) {
      const g = R.g, pool = photoPool(g.cats);
      const c = bag(g.id, pool, (x) => x.code).next(), p = await photoOf(c, g.cats.filter((k) => has(c, k)), R.seen);
      if (run !== R) return; if (!p) { R.i--; return next(); }
      R.seen.add(p.id);
      const sides = [{s: 'L', t: 'Drives on the left'}, {s: 'R', t: 'Drives on the right'}];
      const q = {answer: c, cat: p.cat, photo: p, note: `${c.short} drives on the ${c.side === 'L' ? 'left' : 'right'}. ${p.text.split('\n')[0]}`};
      qEl().innerHTML = `<div class="pl-kind">${esc(CLUE[p.cat] || 'Clue')}</div><h3 class="pl-ask">Which side of the road do they drive on?</h3>${photoHTML(p)}${optButtons(sides, (x) => `<span>${x.t}</span>`)}<div class="pl-fbx"></div>`;
      imgErr(qEl());
      wireOpts(R, sides, Object.assign(q, {youSaid: null}), (x) => x.s === sideOf(c));
    }
    async function askTwins(R) {
      const g = R.g, pairs = TW.filter((t) => [t.a, t.b].some((c) => withAny(c, [KIND_PK[t.k] || 'plate', ...ANY])));
      const t = bag(g.id, pairs, (x) => x.a.code + '-' + x.b.code).next();
      const c = Math.random() < 0.5 ? t.a : t.b, cat = has(c, KIND_PK[t.k]) ? KIND_PK[t.k] : ANY.find((k) => has(c, k));
      if (!cat) { R.i--; return next(); }
      const p = await photoOf(c, [cat], R.seen); if (run !== R) return; if (!p) { R.i--; return next(); }
      R.seen.add(p.id);
      const opts = shuffle([t.a, t.b]), q = {answer: c, cat, photo: p, note: t.t};
      qEl().innerHTML = `<div class="pl-kind">${esc(KIND_LABEL[t.k] || 'Look-alikes')}</div><h3 class="pl-ask">${esc(t.a.short)} or ${esc(t.b.short)}?</h3>${photoHTML(p)}${optButtons(opts)}<div class="pl-fbx"></div>`;
      imgErr(qEl()); wireOpts(R, opts, q);
    }
    async function askLadder(R) { // up to three photos of different clues, then driving side and calling code; points 4, 3, 2, 1
      const g = R.g, pool = C.filter((c) => Object.keys(catsOf(c)).filter((k) => ANY.includes(k)).length >= 3);
      const c = bag(g.id, pool, (x) => x.code).next();
      const cats = shuffle(Object.keys(catsOf(c)).filter((k) => ANY.includes(k) && k !== 'region')).slice(0, 3);
      const ps = []; for (const k of cats) { const p = await photoOf(c, [k], R.seen); if (p) ps.push(p); }
      if (run !== R) return; if (!ps.length) { R.i--; return next(); }
      const opts = options(c, 6, C.filter((o) => ix()[o.code]), false);
      const steps = ps.map((p) => ({h: photoHTML(p, 450), lab: CLUE[p.cat]})).concat([{h: `<div class="pl-big small">Drives on the ${c.side === 'L' ? 'left' : 'right'} · ☎ ${esc(c.call)}</div>`, lab: 'Driving side and calling code'}]);
      let shown = 1;
      const q = {answer: c, cat: ps[0].cat, photo: ps[0], note: ps[0].text.split('\n')[0]};
      const paint = () => {
        qEl().innerHTML = `<div class="pl-kind">Clue ${shown} of ${steps.length} · a right guess now is worth ${[100, 75, 50, 25][shown - 1] || 25}</div><h3 class="pl-ask">Which country?</h3>
          <div class="pl-ladder">${steps.slice(0, shown).map((s) => `<figure class="pl-fig"><figcaption>${esc(s.lab)}</figcaption>${s.h}</figure>`).join('')}</div>
          ${shown < steps.length ? '<button type="button" class="btn pl-more">Show the next clue <span class="muted">Space</span></button>' : ''}${optButtons(opts)}<div class="pl-fbx"></div>`;
        imgErr(qEl());
        const more = qEl().querySelector('.pl-more'); if (more) more.onclick = () => { if (q.done) return; shown++; paint(); };
        wireOpts(R, opts, q, null, () => [100, 75, 50, 25][shown - 1] || 25); // ladder points: 100, 75, 50, 25
        R.more = more ? () => more.click() : null;
      };
      paint();
    }
    async function askHangman(R) {
      const g = R.g, pool = photoPool(ANY).filter((c) => /^[\p{L} '.-]+$/u.test(c.short) && fold(c.short).replace(/[^A-Z]/g, '').length >= 4);
      const c = bag(g.id, pool, (x) => x.code).next(), p = await photoOf(c, ANY.filter((k) => has(c, k)), R.seen);
      if (run !== R) return; if (!p) { R.i--; return next(); }
      R.seen.add(p.id);
      const word = fold(c.short), guessed = new Set(), q = {answer: c, cat: p.cat, photo: p, note: p.text.split('\n')[0]};
      let miss = 0;
      const paint = () => {
        const shown = [...word].map((ch) => (/[A-Z]/.test(ch) ? (guessed.has(ch) ? ch : '_') : ch)).join('');
        qEl().innerHTML = `<div class="pl-kind">${esc(CLUE[p.cat] || 'Clue')} · ${6 - miss} miss${6 - miss === 1 ? '' : 'es'} left</div><h3 class="pl-ask">Spell the country</h3>${photoHTML(p, 450)}
          <div class="pl-word" aria-label="${shown.replace(/_/g, 'blank ')}">${[...shown].map((ch) => `<span class="${ch === ' ' ? 'sp' : ''}">${ch === '_' ? '' : esc(ch)}</span>`).join('')}</div>
          <div class="pl-keys">${'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').map((L) => `<button type="button" class="pl-l${guessed.has(L) ? (word.includes(L) ? ' ok' : ' bad') : ''}" data-l="${L}"${guessed.has(L) || q.done ? ' disabled' : ''}>${L}</button>`).join('')}</div><div class="pl-fbx"></div>`;
        imgErr(qEl());
        qEl().querySelectorAll('.pl-l').forEach((b) => { b.onclick = () => R.letter(b.dataset.l); });
      };
      R.letter = (L) => {
        if (run !== R || q.done || guessed.has(L)) return; guessed.add(L); if (!word.includes(L)) miss++;
        const won = [...word].every((ch) => !/[A-Z]/.test(ch) || guessed.has(ch));
        if (won || miss >= 6) { q.done = true; paint(); settle(R, q, null, won, won ? 100 + 15 * (6 - miss) : 0); } else paint();
      };
      R.live = true; paint();
    }
    async function askScramble(R) {
      const g = R.g, pool = photoPool(ANY).filter((c) => { const w = fold(c.short).replace(/[^A-Z]/g, ''); return w.length >= 4 && w.length <= 12; });
      const c = bag(g.id, pool, (x) => x.code).next(), p = await photoOf(c, ANY.filter((k) => has(c, k)), R.seen);
      if (run !== R) return; if (!p) { R.i--; return next(); }
      R.seen.add(p.id);
      const word = fold(c.short).replace(/[^A-Z]/g, ''), q = {answer: c, cat: p.cat, photo: p, note: p.text.split('\n')[0]};
      let tiles = shuffle([...word].map((ch, i) => ({ch, i}))); if (tiles.map((t) => t.ch).join('') === word) tiles = tiles.reverse();
      const typed = [];
      const paint = () => {
        qEl().innerHTML = `<div class="pl-kind">${esc(CLUE[p.cat] || 'Clue')} · ${word.length} letters</div><h3 class="pl-ask">Unscramble the country</h3>${photoHTML(p, 450)}
          <div class="pl-word">${[...word].map((_, i) => `<span>${typed[i] ? esc(typed[i].ch) : ''}</span>`).join('')}</div>
          <div class="pl-keys">${tiles.map((t, k) => `<button type="button" class="pl-l" data-k="${k}"${typed.includes(t) || q.done ? ' disabled' : ''}>${esc(t.ch)}</button>`).join('')}</div>
          <div class="pl-acts2"><button type="button" class="btn pl-undo"${typed.length && !q.done ? '' : ' disabled'}>Undo</button><button type="button" class="btn pl-give"${q.done ? ' disabled' : ''}>Give up</button></div><div class="pl-fbx"></div>`;
        imgErr(qEl());
        qEl().querySelectorAll('.pl-l').forEach((b) => { b.onclick = () => R.letter(b.textContent, +b.dataset.k); });
        qEl().querySelector('.pl-undo').onclick = () => { if (!q.done && typed.length) { typed.pop(); paint(); } };
        qEl().querySelector('.pl-give').onclick = () => { if (q.done) return; q.done = true; paint(); settle(R, q, null, false, 0); };
      };
      R.letter = (L, k) => {
        if (run !== R || q.done) return;
        const t = k != null ? tiles[k] : tiles.find((x) => x.ch === L && !typed.includes(x)); if (!t || typed.includes(t)) return;
        typed.push(t);
        if (typed.length === word.length) { q.done = true; const right = typed.map((x) => x.ch).join('') === word; paint(); settle(R, q, null, right, right ? 150 : 0); } else paint();
      };
      R.live = true; paint();
    }
    function end() {
      const R = run; if (!R) return; stop();
      const g = R.g, G = st().games[g.id] = st().games[g.id] || {}, prev = G.best || 0;
      G.best = Math.max(prev, R.score); G.played = (G.played || 0) + 1; keep();
      const missed = [...new Set(R.missed)];
      host.innerHTML = `<div class="pl pl-end"><div class="pl-endc"><span class="pl-gico" aria-hidden="true">${g.ico}</span><h2>${esc(g.name)}</h2>
        <p class="pl-final"><b>${R.score}</b> points${R.score > prev && prev ? ' · <span class="pl-new">new best!</span>' : prev ? ` · best ${prev}` : ''}</p>
        <p class="muted">${R.right} right${g.kind === 'side' ? '' : ` · ${missed.length} missed`}</p>
        ${missed.length ? `<div class="pl-k">To look at again</div><div class="pl-chips">${missed.map((c) => `<button type="button" class="chip" data-n="${esc(c.n)}">${fl(c)}${esc(c.short)}</button>`).join('')}</div>` : ''}
        <div class="pl-acts"><button type="button" class="btn pri pl-again">Play again</button><button type="button" class="btn pl-menu">All games</button></div></div></div>`;
      host.querySelector('.pl-again').onclick = () => start(g); host.querySelector('.pl-menu').onclick = menu; paintList(g.id);
      host.querySelectorAll('[data-n]').forEach((b) => { b.onclick = () => select(b.dataset.n); });
      host.querySelector('.pl-again').focus({preventScroll: true});
    }
    onKey = (e) => {
      const R = run; if (dead || !R || e.target.closest('input, select, textarea') || e.metaKey || e.ctrlKey || e.altKey) return;
      const nb = qEl() && qEl().querySelector('.pl-next');
      if (e.key === 'Enter' && nb) { e.preventDefault(); nb.click(); return; }
      if ((R.g.kind === 'hangman' || R.g.kind === 'scramble') && /^[a-z]$/i.test(e.key) && R.letter) { e.preventDefault(); R.letter(e.key.toUpperCase()); return; }
      if (e.key === 'Backspace' && R.g.kind === 'scramble') { const u = qEl().querySelector('.pl-undo'); if (u && !u.disabled) { e.preventDefault(); u.click(); } return; }
      if (e.key === ' ' && R.more) { e.preventDefault(); R.more(); return; }
      if (/^[1-6]$/.test(e.key) && R.choose && R.live) { const b = qEl().querySelectorAll('.pl-o')[+e.key - 1]; if (b && !b.disabled) { e.preventDefault(); R.choose(+e.key - 1); } }
    };
    document.addEventListener('keydown', onKey);
    menu();
    return {update() {}, destroy() { dead = true; stop(); if (world) world.destroy(); document.removeEventListener('keydown', onKey); }};
  };
})();
