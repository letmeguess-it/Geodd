// phone Compare and the slim Key Card facts row; prints {"errors":[...]}
const base = process.argv[2], errors = [];
let chromium; try { ({chromium} = require('playwright')); } catch (e) { process.exit(3); }
const UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 16_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/16.0 Mobile/15E148 Safari/604.1';
const box = (p, s) => p.evaluate((s) => { const e = document.querySelector(s); if (!e) return null; const r = e.getBoundingClientRect(); return {l: r.left, t: r.top, w: r.width, h: r.height, shown: r.width > 0 && r.height > 0 && getComputedStyle(e).display !== 'none'}; }, s);
(async () => {
  const b = await chromium.launch();
  for (const [name, w, h, land] of [['phone upright', 390, 664, false], ['phone sideways', 844, 390, true]]) {
    const c = await b.newContext({viewport: {width: w, height: h}, hasTouch: true, isMobile: true, userAgent: UA});
    await c.route(/plonkit\.net|openfreemap|komoot|amazonaws/, (r) => r.abort());
    // ---- Key Card facts: one row, 30px high, Drives and Call in one tile, nothing taller than the old pills
    for (const code of ['JP', 'IN', 'MN']) {
      const p = await c.newPage(); p.on('pageerror', (e) => errors.push(`${name} ${code}: ${e.message}`));
      await p.goto(base + '#globe/' + code); await p.waitForTimeout(2200);
      const t = await p.evaluate(() => [...document.querySelectorAll('#card .kc-l2>.pill, #card .kc-l2>details>summary')].map((e) => { const r = e.getBoundingClientRect(); return {t: Math.round(r.top), h: Math.round(r.height), r: Math.round(r.right), l: Math.round(r.left)}; }));
      if (t.length !== 3) errors.push(`${name} ${code}: expected 3 fact cells, found ${t.length}`);
      else {
        if (!t.every((x) => x.t === t[0].t && x.h === t[0].h)) errors.push(`${name} ${code}: fact cells are not on one line at one height ${JSON.stringify(t)}`);
        if (t[0].h > 32) errors.push(`${name} ${code}: fact cells are ${t[0].h}px high, more than the old pills`);
        if (Math.abs(t[0].r - t[1].l) > 10) errors.push(`${name} ${code}: Drives and Call are not one joined tile (gap ${t[1].l - t[0].r}px)`);
        const card = await box(p, '#card'); if (t[2].r > card.l + card.w) errors.push(`${name} ${code}: the language cell runs out of the card`);
      }
      await p.close();
    }
    // ---- Compare
    const p = await c.newPage(); p.on('pageerror', (e) => errors.push(`${name} compare: ${e.message}`));
    await p.goto(base + '#look-alikes?vs=SE,NO'); await p.waitForTimeout(2500);
    const cv = await box(p, '.cmpv');
    if (!cv || !cv.shown) errors.push(`${name}: Compare did not open`);
    else {
      if (!land && !(cv.t === 0 && cv.l === 0 && cv.w >= w - 1)) errors.push(`${name}: Compare is not full width and height (${JSON.stringify(cv)})`);
      if (land && !(cv.l > 40 && cv.t === 0 && cv.h >= h - 1)) errors.push(`${name}: Compare does not fill the screen right of the rail (${JSON.stringify(cv)})`);
    }
    const seg = await p.evaluate(() => [...document.querySelectorAll('.cmp-seg button')].map((x) => x.textContent.trim() + ':' + x.getAttribute('aria-pressed')));
    if (seg.length !== 2 || !/^Differs · \d+:true$/.test(seg[0]) || !/^All · \d+:false$/.test(seg[1])) errors.push(`${name}: the Differs / All switch is ${JSON.stringify(seg)}`);
    const nSame = await p.evaluate(() => document.querySelectorAll('.cmp-row.same').length);
    if (nSame && await p.evaluate(() => [...document.querySelectorAll('.cmp-row.same')].some((e) => e.offsetParent))) errors.push(`${name}: rows that are the same show while Differs is on`);
    if (nSame && !(await box(p, '.cmp-fold'))?.shown) errors.push(`${name}: no fold line for the ${nSame} same rows`);
    // pinned: after scrolling, the title row and the two names stay at the top
    await p.evaluate(() => { document.querySelector('.cmpv').scrollTop = 400; }); await p.waitForTimeout(300);
    const top = await box(p, '.cmp-top'), hd = await box(p, '.cmp-hd');
    if (!top || top.t !== 0) errors.push(`${name}: the Compare title row is not pinned (${JSON.stringify(top)})`);
    if (!hd || Math.abs(hd.t - top.h) > 2) errors.push(`${name}: the two country names are not pinned under the title row (${JSON.stringify(hd)})`);
    // All shows everything again; the fold line goes
    await p.click('.cmp-seg button[data-d="0"]'); await p.waitForTimeout(300);
    if (nSame && !(await p.evaluate(() => [...document.querySelectorAll('.cmp-row.same')].every((e) => e.offsetParent)))) errors.push(`${name}: All does not show the same rows`);
    if (nSame && (await box(p, '.cmp-fold'))?.shown) errors.push(`${name}: the fold line still shows under All`);
    // the fold line brings them back
    await p.click('.cmp-seg button[data-d="1"]'); await p.waitForTimeout(300);
    if (nSame) { await p.evaluate(() => document.querySelector('.cmp-fold').click()); await p.waitForTimeout(300); if (!(await p.evaluate(() => [...document.querySelectorAll('.cmp-row.same')].every((e) => e.offsetParent)))) errors.push(`${name}: the fold line did not show the same rows`); }
    await c.close();
  }
  // desktop unchanged: the old "Differences only" chip, no switch, the rows all showing
  const d = await b.newContext({viewport: {width: 1440, height: 900}}); await d.route(/plonkit\.net|openfreemap|komoot|amazonaws/, (r) => r.abort());
  const p = await d.newPage(); p.on('pageerror', (e) => errors.push('desktop compare: ' + e.message));
  await p.goto(base + '#look-alikes?vs=SE,NO'); await p.waitForTimeout(2500);
  const dv = await p.evaluate(() => ({chip: !!document.querySelector('.cmp-diff') && document.querySelector('.cmp-diff').offsetParent !== null, seg: !!document.querySelector('.cmp-seg') && document.querySelector('.cmp-seg').offsetParent !== null, fold: !!document.querySelector('.cmp-fold') && document.querySelector('.cmp-fold').offsetParent !== null, pressed: document.querySelector('.cmp-diff')?.getAttribute('aria-pressed')}));
  if (!dv.chip || dv.seg || dv.fold || dv.pressed !== 'false') errors.push('desktop: Compare changed ' + JSON.stringify(dv));
  await b.close();
  console.log(JSON.stringify({errors}));
})().catch((e) => { console.log(JSON.stringify({errors: ['run failed: ' + e.message]})); });
