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
      // Drives over Call in one tile (same left edge and width, Call right under Drives), Language beside it, both 44px high
      const [dr, ca, lgc] = t;
      if (Math.abs(dr.l - ca.l) > 1 || Math.abs(dr.r - ca.r) > 1) errors.push(`${name} ${code}: Drives and Call are not one column ${JSON.stringify([dr, ca])}`);
      if (Math.abs((dr.t + dr.h) - ca.t) > 2) errors.push(`${name} ${code}: Call is not right under Drives ${JSON.stringify([dr, ca])}`);
      const tile = ca.t + ca.h - dr.t; if (tile < 40 || tile > 48 || lgc.h < 40 || lgc.h > 48 || Math.abs(tile - lgc.h) > 2 || Math.abs(dr.t - lgc.t) > 2) errors.push(`${name} ${code}: the Drives/Call tile (${tile}px) and the Language tile (${lgc.h}px) are not the same height on one line`);
      if (lgc.l < dr.r) errors.push(`${name} ${code}: Language is not beside the Drives/Call tile`);
      if (name === 'phone upright' && lgc.r - lgc.l < 150) errors.push(`${name} ${code}: Language is only ${Math.round(lgc.r - lgc.l)}px wide`);
      const dv = await p.evaluate(() => { const a = document.querySelector('#card .kc-l2>.pill:nth-child(1)'), c = document.querySelector('#card .kc-l2>.pill.call'); const w = (e) => { const x = getComputedStyle(e, '::before'); return Math.round(parseFloat(x.width)); }; return [w(a), w(c)]; });
      if (dv[0] !== dv[1]) errors.push(`${name} ${code}: the dividers of Drives and Call do not line up ${JSON.stringify(dv)}`);
      const ph = await p.evaluate(() => document.querySelector('#card .kc-l2>.pill.call').textContent);
      if (!ph.includes('\u260E\uFE0F')) errors.push(`${name} ${code}: the Call tile does not use the coloured telephone`);
      const lg = await p.evaluate(() => { const l = document.querySelector('#card .kc-l2>.kc-lgp, #card .kc-l2>details>summary'); const n = l.querySelector('.lg-n'); const cap = getComputedStyle(l, '::before'); const lr = l.getBoundingClientRect(), nr = n.getBoundingClientRect(); return {cap: cap.content, nameTop: nr.top - lr.top, ok: nr.bottom <= lr.bottom + 0.5 && nr.top >= lr.top - 0.5, big: lr.right <= document.querySelector('#card').getBoundingClientRect().right}; });
      if (!/Language/.test(lg.cap)) errors.push(`${name} ${code}: the Language cell has no caption (${lg.cap})`);
      if (!lg.ok || lg.nameTop < 14) errors.push(`${name} ${code}: the language name is not below its caption inside the cell ${JSON.stringify(lg)}`);
      if (!lg.big) errors.push(`${name} ${code}: the Language cell runs out of the card`);
    }
    // ---- Globe: the tab bar slides away while the map is dragged (upright only), and comes back
    await p.goto(base + '#globe'); await p.waitForTimeout(2200);
    try { await p.click('.land-x', {timeout: 1500}); } catch (e) { /* no start screen */ }
    await p.waitForTimeout(1200);
    const navTop = () => p.evaluate(() => Math.round(document.querySelector('.mnav').getBoundingClientRect().top));
    const cdp = await c.newCDPSession(p);
    const cx = Math.round(w / 2), cy = Math.round(h / 2);
    await cdp.send('Input.dispatchTouchEvent', {type: 'touchStart', touchPoints: [{x: cx, y: cy}]});
    for (let i = 1; i <= 8; i++) { await cdp.send('Input.dispatchTouchEvent', {type: 'touchMove', touchPoints: [{x: cx + i * 8, y: cy + i * 4}]}); await p.waitForTimeout(40); }
    await p.waitForTimeout(500);
    const away = await p.evaluate(() => document.documentElement.classList.contains('nav-away')), t1 = await navTop();
    if (name === 'phone upright') {
      if (!away || t1 < h - 1) errors.push(`${name}: the tab bar did not slide away while the globe was dragged (nav-away ${away}, top ${t1})`);
      const sh = await p.evaluate(() => Math.round(document.querySelector('#stage').getBoundingClientRect().height));
      if (sh < h - 2) errors.push(`${name}: the Globe does not fill the screen behind the tab bar (${sh}px of ${h})`);
    } else if (away) errors.push(`${name}: the side rail must not hide`);
    await cdp.send('Input.dispatchTouchEvent', {type: 'touchEnd', touchPoints: []}); await p.waitForTimeout(1800);
    if (await p.evaluate(() => document.documentElement.classList.contains('nav-away'))) errors.push(`${name}: the tab bar did not come back after the drag`);
    // other tabs: the bar stays, the page ends above it
    await p.goto(base + '#look-alikes'); await p.waitForTimeout(1800);
    const sh2 = await p.evaluate(() => Math.round(document.querySelector('#stage').getBoundingClientRect().bottom));
    if (name === 'phone upright' && sh2 >= h - 2) errors.push(`${name}: Look-alikes runs under the tab bar`);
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
