// no start screen: the Globe opens at once; prints {"errors":[...]}
const base = process.argv[2], errors = [];
let chromium; try { ({chromium} = require('playwright')); } catch (e) { process.exit(3); }
const UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 16_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/16.0 Mobile/15E148 Safari/604.1';
(async () => {
  const b = await chromium.launch();
  for (const [name, opts] of [['desktop', {viewport: {width: 1300, height: 800}}], ['phone', {viewport: {width: 390, height: 780}, hasTouch: true, isMobile: true, userAgent: UA}]]) {
    const c = await b.newContext(opts); await c.route(/plonkit\.net|openfreemap|komoot|amazonaws/, (r) => r.abort());
    const p = await c.newPage(); p.on('pageerror', (e) => errors.push(`${name}: ${e.message}`));
    for (const hash of ['', '#home', '#globe']) {
      await p.goto(base + hash); await p.waitForTimeout(2200);
      const st = await p.evaluate(() => ({landing: document.querySelector('#stage').classList.contains('landing'), land: (() => { const e = document.querySelector('#land'); return !!e && !e.hidden && getComputedStyle(e).display !== 'none'; })(), onGlobe: document.querySelector('#stage').classList.contains('on-globe'), gmap: !!document.querySelector('#gwrap')}));
      if (st.landing || st.land) errors.push(`${name} ${hash || '(no hash)'}: the start screen still shows`);
      if (!st.onGlobe || !st.gmap) errors.push(`${name} ${hash || '(no hash)'}: the Globe did not open ${JSON.stringify(st)}`);
    }
    // search still works from the Globe
    await p.goto(base + '#globe'); await p.waitForTimeout(1800);
    if (name === 'desktop') await p.hover('#sbar'); else await p.tap('.sin');
    await p.fill('.sin', 'jap'); await p.waitForTimeout(700);
    const n = await p.evaluate(() => document.querySelectorAll('#ssug li, #ssug [role="option"]').length);
    if (!n) errors.push(`${name}: search gave no suggestions for "jap"`);
    await c.close();
  }
  await b.close();
  console.log(JSON.stringify({errors}));
})().catch((e) => { console.log(JSON.stringify({errors: ['crash: ' + e.message]})); });
