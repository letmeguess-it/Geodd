// phone text fields are 16px (no iOS focus zoom); prints {"errors":[...]}
const base = process.argv[2], errors = [];
let chromium; try { ({chromium} = require('playwright')); } catch (e) { process.exit(3); }
const UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 16_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/16.0 Mobile/15E148 Safari/604.1';
(async () => {
  const b = await chromium.launch();
  const c = await b.newContext({viewport: {width: 390, height: 780}, hasTouch: true, isMobile: true, userAgent: UA});
  await c.route(/plonkit\.net|openfreemap|komoot|amazonaws/, (r) => r.abort());
  const p = await c.newPage(); p.on('pageerror', (e) => errors.push(e.message));
  const sizes = (sel) => p.evaluate((sel) => [...document.querySelectorAll(sel)].map((e) => parseFloat(getComputedStyle(e).fontSize)), sel);
  await p.goto(base + '#globe'); await p.waitForTimeout(2200);
  try { await p.click('.land-x', {timeout: 1500}); } catch (e) { /* no start screen */ }
  for (const s of await sizes('#sq')) if (s < 16) errors.push(`the search field is ${s}px: iPhone Safari would zoom the page when it is tapped`);
  await p.tap('.sin'); await p.waitForTimeout(500);
  const vv = await p.evaluate(() => window.visualViewport ? window.visualViewport.scale : 1);
  if (Math.abs(vv - 1) > 0.01) errors.push(`the page is zoomed (${vv}) after tapping search`);
  for (const v of ['practice', 'look-alikes']) { await p.goto(base + '#' + v); await p.waitForTimeout(1500);
    for (const s of await sizes('input:not([type=checkbox]):not([type=range]), select')) if (s < 16) errors.push(`${v}: a field is ${s}px (iPhone zoom)`); }
  await p.goto(base + '#globe/JP'); await p.waitForTimeout(2200);
  for (const s of await sizes('#card input:not([type=checkbox]), #card select')) if (s < 16) errors.push(`Key Card: a field is ${s}px (iPhone zoom)`);
  const d = await b.newContext({viewport: {width: 1300, height: 800}}); const q = await d.newPage();
  await q.goto(base + '#globe'); await q.waitForTimeout(2200);
  const ds = await q.evaluate(() => parseFloat(getComputedStyle(document.querySelector('#sq')).fontSize));
  if (ds >= 16) errors.push(`desktop search field grew to ${ds}px (should be unchanged)`);
  await b.close();
  console.log(JSON.stringify({errors}));
})().catch((e) => { console.log(JSON.stringify({errors: ['crash: ' + e.message]})); });
