// phone: Key Card facts (matched heights, two-line Language), Study stages in one row, Look-alikes and Practice filters in one row; prints {"errors":[...]}
const base = process.argv[2], errors = [];
let chromium; try { ({chromium} = require('playwright')); } catch (e) { process.exit(3); }
const UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 16_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/16.0 Mobile/15E148 Safari/604.1';
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==', 'base64');
const mock = (c) => c.route(/plonkit\.net|openfreemap|komoot|amazonaws/, (r) => /plonkit\.net/.test(r.request().url()) && /\.(png|jpe?g|webp)|img/i.test(r.request().url()) ? r.fulfill({contentType: 'image/png', body: PNG}) : r.abort());
(async () => {
  const b = await chromium.launch();
  for (const [name, w, h] of [['phone upright', 390, 780], ['phone sideways', 844, 390]]) {
    const c = await b.newContext({viewport: {width: w, height: h}, hasTouch: true, isMobile: true, userAgent: UA}); await mock(c);
    const p = await c.newPage(); p.on('pageerror', (e) => errors.push(`${name}: ${e.message}`));
    // ---- Key Card facts: 3 cells, one line, equal height, Language holds a caption over its name
    for (const code of ['JP', 'IN', 'MN']) {
      await p.goto(base + '#globe/' + code); await p.waitForTimeout(2500);
      const t = await p.evaluate(() => [...document.querySelectorAll('#card .kc-l2>.pill, #card .kc-l2>details>summary')].map((e) => { const r = e.getBoundingClientRect(); return {t: Math.round(r.top), h: Math.round(r.height), l: r.left, r: r.right}; }));
      if (t.length !== 3) { errors.push(`${name} ${code}: expected 3 fact cells, found ${t.length}`); continue; }
      if (!t.every((x) => x.t === t[0].t && x.h === t[0].h)) errors.push(`${name} ${code}: fact cells differ in height or top ${JSON.stringify(t)}`);
      if (t[0].h < 40 || t[0].h > 48) errors.push(`${name} ${code}: fact cells are ${t[0].h}px high, expected about 44`);
      if (Math.abs(t[0].r - t[1].l) > 10) errors.push(`${name} ${code}: Drives and Call are not one joined tile`);
      const lg = await p.evaluate(() => { const l = document.querySelector('#card .kc-l2>.kc-lgp, #card .kc-l2>details>summary'); const n = l.querySelector('.lg-n'); const cap = getComputedStyle(l, '::before'); const lr = l.getBoundingClientRect(), nr = n.getBoundingClientRect(); return {cap: cap.content, nameTop: nr.top - lr.top, ok: nr.bottom <= lr.bottom + 0.5 && nr.top >= lr.top - 0.5, big: lr.right <= document.querySelector('#card').getBoundingClientRect().right}; });
      if (!/Language/.test(lg.cap)) errors.push(`${name} ${code}: the Language cell has no caption (${lg.cap})`);
      if (!lg.ok || lg.nameTop < 14) errors.push(`${name} ${code}: the language name is not below its caption inside the cell ${JSON.stringify(lg)}`);
      if (!lg.big) errors.push(`${name} ${code}: the Language cell runs out of the card`);
    }
    // ---- Study: three stages side by side
    await p.goto(base + '#study'); await p.waitForTimeout(2200);
    const st = await p.evaluate(() => [...document.querySelectorAll('.sd-stage')].map((e) => { const r = e.getBoundingClientRect(); return {t: Math.round(r.top), l: r.left, r: r.right}; }));
    if (st.length !== 3) errors.push(`${name} study: expected 3 stages`); else {
      if (!st.every((x) => x.t === st[0].t)) errors.push(`${name} study: the stages are not in one row ${JSON.stringify(st)}`);
      if (st[2].r > w + 0.5) errors.push(`${name} study: the stages run off the screen`);
    }
    const arr = await p.evaluate(() => [...document.querySelectorAll('.sd-arr')].some((e) => e.offsetParent));
    if (arr) errors.push(`${name} study: arrows between stages still show`);
    // ---- Look-alikes: region chips in one row
    await p.goto(base + '#look-alikes'); await p.waitForTimeout(2200);
    const tb = await p.evaluate(() => [...document.querySelectorAll('.tw-bar .chip')].map((e) => Math.round(e.getBoundingClientRect().top)));
    if (!tb.length || !tb.every((x) => x === tb[0])) errors.push(`${name} look-alikes: the filter chips wrap onto several lines ${JSON.stringify(tb)}`);
    // ---- Practice: filter chips in one row
    await p.goto(base + '#practice'); await p.waitForTimeout(2200);
    const pf = await p.evaluate(() => [...document.querySelectorAll('.pl-filters>*')].filter((e) => e.offsetParent).map((e) => Math.round(e.getBoundingClientRect().top)));
    if (!pf.length || !pf.every((x) => Math.abs(x - pf[0]) < 8)) errors.push(`${name} practice: the filters wrap onto several lines ${JSON.stringify(pf)}`);
    await c.close();
  }
  // ---- desktop unchanged: Study stages keep their arrows (visible), Key Card facts are not the 44px phone cells
  const d = await b.newContext({viewport: {width: 1300, height: 800}}); await mock(d);
  const q = await d.newPage(); q.on('pageerror', (e) => errors.push('desktop: ' + e.message));
  await q.goto(base + '#study'); await q.waitForTimeout(2000);
  const da = await q.evaluate(() => [...document.querySelectorAll('.sd-arr')].some((e) => e.offsetParent));
  if (!da) errors.push('desktop: Study lost the arrows between stages');
  await b.close();
  console.log(JSON.stringify({errors}));
})().catch((e) => { console.log(JSON.stringify({errors: ['crash: ' + e.message]})); });
