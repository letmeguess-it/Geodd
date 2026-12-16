// phone photos: no link menu on touch, long press shows the tip, desktop keeps links, type sizes; prints {"errors":[...]}
const base = process.argv[2], errors = [];
let chromium; try { ({chromium} = require('playwright')); } catch (e) { process.exit(3); }
const UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 16_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/16.0 Mobile/15E148 Safari/604.1';
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==', 'base64');
const mock = (c) => c.route(/plonkit\.net|openfreemap|komoot|amazonaws/, (r) => /plonkit\.net/.test(r.request().url()) && /\.(png|jpe?g|webp)|img/i.test(r.request().url()) ? r.fulfill({contentType: 'image/png', body: PNG}) : r.abort());
(async () => {
  const b = await chromium.launch();
  const c = await b.newContext({viewport: {width: 390, height: 780}, hasTouch: true, isMobile: true, userAgent: UA});
  await mock(c);
  const p = await c.newPage(); p.on('pageerror', (e) => errors.push('touch: ' + e.message));
  await p.goto(base + '#globe/JP'); await p.waitForTimeout(2500);
  const info = await p.evaluate(() => [...document.querySelectorAll('#card a.pk-ph, #card a.tw-ph')].map((a) => ({h: a.hasAttribute('href'), d: a.hasAttribute('data-href')})));
  if (!info.length) errors.push('touch: no Key Card photo found to test');
  if (info.some((x) => x.h || !x.d)) errors.push('touch: a Key Card photo still has an href (long press would offer link options)');
  // type sizes: only 11.2 / 13.02 / 19.6 inside the card header + Plonk It block
  const sizes = await p.evaluate(() => { const s = new Set(); document.querySelectorAll('#card .pk-c, #card .pk-n, #card .pk-hd b, #card .pk-hd span, #card .pk-sum, #card .pk-cap, #card .pk-cr, #card .kc-bio, #card .bio-k, #card .kc-dom').forEach((e) => { if (e.offsetParent) s.add(parseFloat(getComputedStyle(e).fontSize).toFixed(1)); }); return [...s]; });
  const ok = new Set(['11.2', '13.0']);
  if (sizes.some((s) => !ok.has(s))) errors.push('touch: Key Card text sizes are not limited to 11.2 and 13px: ' + sizes.join(', '));
  // long press shows the tip, opens nothing; a tap opens the page
  const ph = await p.$('#card a.pk-ph'); if (ph) {
    await ph.scrollIntoViewIfNeeded(); const r = await ph.boundingBox(); const x = r.x + r.width / 2, y = r.y + r.height / 2;
    let popups = 0; c.on('page', () => popups++);
    const cdp = await c.newCDPSession(p);
    await cdp.send('Input.dispatchTouchEvent', {type: 'touchStart', touchPoints: [{x, y}]}); await p.waitForTimeout(700);
    const tip = await p.evaluate(() => { const t = document.querySelector('.pk-tip, #tip, .tip'); return !!(t && t.offsetParent !== null || document.querySelector('[data-for="hold"]')); });
    await cdp.send('Input.dispatchTouchEvent', {type: 'touchEnd', touchPoints: []}); await p.waitForTimeout(500);
    if (!tip) errors.push('touch: a long press did not show the tooltip');
    if (popups) errors.push('touch: a long press opened a page');
    await p.waitForTimeout(300);
    const pop = p.waitForEvent('popup', {timeout: 2500}).then(() => true, () => false);
    await ph.tap(); if (!(await pop)) errors.push('touch: a short tap did not open the photo page');
  }
  // Compare: no hrefs on touch
  await p.goto(base + '#look-alikes?vs=SE,NO'); await p.waitForTimeout(2500);
  const cp = await p.evaluate(() => [...document.querySelectorAll('a.cmp-ph')].map((a) => a.hasAttribute('href')));
  if (cp.some(Boolean)) errors.push('touch: a Compare photo still has an href');
  // desktop (mouse): links stay
  const d = await b.newContext({viewport: {width: 1300, height: 800}}); await mock(d);
  const q = await d.newPage(); q.on('pageerror', (e) => errors.push('desktop: ' + e.message));
  await q.goto(base + '#globe/JP'); await q.waitForTimeout(2500);
  const dl = await q.evaluate(() => [...document.querySelectorAll('#card a.pk-ph')].map((a) => a.hasAttribute('href')));
  if (dl.length && !dl.every(Boolean)) errors.push('desktop: Key Card photos lost their links');
  await b.close();
  console.log(JSON.stringify({errors}));
})().catch((e) => { console.log(JSON.stringify({errors: ['crash: ' + e.message]})); });
