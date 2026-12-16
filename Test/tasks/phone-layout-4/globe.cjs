// phone Globe (floating search, buttons column, credits) and Practice answer-set photos; prints {"errors":[...]}
const base = process.argv[2], errors = [];
let chromium; try { ({chromium} = require('playwright')); } catch (e) { process.exit(3); }
const UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 16_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/16.0 Mobile/15E148 Safari/604.1';
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==', 'base64');
const mock = (c) => c.route(/plonkit\.net|openfreemap|komoot|amazonaws/, (r) => /plonkit\.net/.test(r.request().url()) && /\.(png|jpe?g|webp)|img/i.test(r.request().url()) ? r.fulfill({contentType: 'image/png', body: PNG}) : r.abort());
const rect = (p, s) => p.evaluate((s) => { const e = document.querySelector(s); if (!e) return null; const r = e.getBoundingClientRect(); const cs = getComputedStyle(e); return {l: r.left, t: r.top, r: r.right, b: r.bottom, w: r.width, h: r.height, shown: r.width > 0 && r.height > 0 && cs.display !== 'none' && cs.visibility !== 'hidden'}; }, s);
const hit = (a, b) => a && b && a.l < b.r && b.l < a.r && a.t < b.b && b.t < a.b;
(async () => {
  const b = await chromium.launch();
  for (const [name, w, h] of [['phone upright', 390, 780], ['phone sideways', 844, 390]]) {
    const c = await b.newContext({viewport: {width: w, height: h}, hasTouch: true, isMobile: true, userAgent: UA}); await mock(c);
    const p = await c.newPage(); p.on('pageerror', (e) => errors.push(`${name}: ${e.message}`));
    await p.goto(base + '#globe'); await p.waitForTimeout(2200);
    try { await p.click('.land-x', {timeout: 1500}); } catch (e) { /* no start screen */ }
    await p.waitForTimeout(800);
    const sin = await rect(p, '.sin'), fil = await rect(p, '#gfilt-b'), lay = await rect(p, '#g-lay'), zin = await rect(p, '#g-in'), zout = await rect(p, '#g-out'), home = await rect(p, '#g-globe'), zs = await rect(p, '.gzs');
    if (!sin || !sin.shown || sin.t > 24) errors.push(`${name}: the search line does not float at the top of the map (${JSON.stringify(sin)})`);
    if (sin && sin.h > 44) errors.push(`${name}: the search pill is ${sin.h}px high`);
    const bar = await p.evaluate(() => { const s = getComputedStyle(document.querySelector('.side')); return {pos: s.position, bb: s.borderBottomWidth}; });
    if (bar.pos !== 'absolute' || parseFloat(bar.bb) > 0) errors.push(`${name}: the search bar is not floating without a divider ${JSON.stringify(bar)}`);
    if (!fil || !fil.shown || hit(fil, sin)) errors.push(`${name}: the filter button is missing or overlaps the search pill`);
    for (const [n, x] of [['layers', lay], ['zoom in', zin], ['zoom out', zout], ['whole globe', home]]) {
      if (!x || !x.shown) { errors.push(`${name}: the ${n} button is missing`); continue; }
      if (x.w < 36 || x.w > 44 || x.h < 36 || x.h > 44) errors.push(`${name}: the ${n} button is ${x.w}x${x.h}`);
      if (x.r > w + 0.5 || x.t < 0) errors.push(`${name}: the ${n} button is off screen`);
    }
    if (zs && zs.shown) errors.push(`${name}: the zoom slider still shows on phones`);
    if (lay && zin && zout && home && name === 'phone upright') {
      const col = [lay, zin, zout, home]; if (!col.every((x) => Math.abs(x.l - lay.l) < 2)) errors.push(`${name}: the map buttons are not in one column`);
      if (lay.l < w - 70) errors.push(`${name}: the map buttons are not at the right edge`);
    }
    const cr = await rect(p, '.maplibregl-ctrl-bottom-right .maplibregl-ctrl');
    const mapL = (await rect(p, '#gwrap')).l; if (cr && cr.shown && cr.l - mapL > 24) errors.push(`${name}: the credits are not at the bottom left (${Math.round(cr.l - mapL)}px from the map's left edge)`);
    for (const [n, x] of [['layers', lay], ['zoom in', zin], ['zoom out', zout], ['whole globe', home]]) if (hit(x, cr)) errors.push(`${name}: the ${n} button overlaps the credits`);
    // layers panel rows stay one line
    if (lay) { await p.click('#g-lay'); await p.waitForTimeout(500); const rows = await p.evaluate(() => [...document.querySelectorAll('.lyrs .lyr')].filter((e) => e.offsetParent).map((e) => Math.round(e.getBoundingClientRect().height)));
      if (!rows.length || rows.some((x) => x > 44)) errors.push(`${name}: the Map layers rows are broken ${JSON.stringify(rows)}`); await p.click('#g-lay'); }
    // with a country open the buttons stay clear of the Key Card
    await p.goto(base + '#globe/JP'); await p.waitForTimeout(2500);
    const card = await rect(p, '#card'), z2 = await rect(p, '#g-in'), s2 = await rect(p, '.sin'), f2 = await rect(p, '#gfilt-b');
    if (hit(z2, card) || hit(f2, card) || hit(s2, card)) errors.push(`${name}: a map control sits on the Key Card`);
    await c.close();
  }
  // ---- Practice answer set: photos are links again (no href on touch), hover/long press tip, no credit line
  const c = await b.newContext({viewport: {width: 390, height: 780}, hasTouch: true, isMobile: true, userAgent: UA}); await mock(c);
  const p = await c.newPage(); p.on('pageerror', (e) => errors.push('practice: ' + e.message));
  await p.goto(base + '#practice'); await p.waitForTimeout(3000);
  let got = null;
  for (let i = 0; i < 8 && !got; i++) {
    try { await p.waitForSelector('.pl-o:not([disabled])', {timeout: 8000}); } catch (e) { break; }
    await p.click('.pl-o:not([disabled])'); await p.waitForTimeout(700);
    if (await p.$('.pl-o.bad')) { got = await p.evaluate(() => { const ph = [...document.querySelectorAll('.pl-fbx a.pl-ph, .pl-fbx .pl-ph')]; return {n: ph.length, links: ph.filter((a) => a.tagName === 'A').length, hrefs: ph.filter((a) => a.hasAttribute('href')).length, dh: ph.filter((a) => a.hasAttribute('data-href')).length, cr: document.querySelectorAll('.pl-fbx .pl-phcr').length, cmpL: document.querySelectorAll('.pl-fbx .cmp-ph[data-href], .pl-fbx a.cmp-ph').length, cmpCr: document.querySelectorAll('.pl-fbx .cmp-phw').length, qcr: document.querySelectorAll('.pl-q .pl-phcr').length}; }); }
    else { const n = await p.$('.pl-next'); if (n) await n.click(); await p.waitForTimeout(800); }
  }
  if (!got) errors.push('practice: could not reach a wrong answer to test the answer set');
  else {
    if (!got.n) errors.push('practice: the answer set shows no photos');
    if (got.links !== got.n) errors.push(`practice: answer-set photos are not links (${got.links} of ${got.n})`);
    if (got.hrefs) errors.push('practice: answer-set photos carry an href on touch (long press would offer link options)');
    if (got.n && got.dh !== got.n) errors.push('practice: answer-set photos have no data-href for a tap');
    if (got.cr || got.cmpCr) errors.push('practice: the answer set still has credit lines');
    if (!got.qcr) errors.push('practice: the question photo lost its credit line');
  }
  // desktop: answer set photos keep real hrefs
  const d = await b.newContext({viewport: {width: 1300, height: 800}}); await mock(d);
  const q = await d.newPage(); q.on('pageerror', (e) => errors.push('desktop: ' + e.message));
  await q.goto(base + '#practice'); await q.waitForTimeout(3000);
  let dg = null;
  for (let i = 0; i < 8 && !dg; i++) {
    try { await q.waitForSelector('.pl-o:not([disabled])', {timeout: 8000}); } catch (e) { break; }
    await q.click('.pl-o:not([disabled])'); await q.waitForTimeout(700);
    if (await q.$('.pl-o.bad')) dg = await q.evaluate(() => [...document.querySelectorAll('.pl-fbx a.pl-ph')].map((a) => a.hasAttribute('href')));
    else { const n = await q.$('.pl-next'); if (n) await n.click(); await q.waitForTimeout(800); }
  }
  if (dg && (!dg.length || !dg.every(Boolean))) errors.push('desktop: answer-set photos are not links with an href');
  await b.close();
  console.log(JSON.stringify({errors}));
})().catch((e) => { console.log(JSON.stringify({errors: ['crash: ' + e.message]})); });
