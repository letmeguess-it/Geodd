// Used by test_language_list.py: node language_list.cjs <url>. Prints one JSON line {"errors": [...]}.
let chromium; try { ({chromium} = require('playwright')); } catch (e) { process.exit(3); }
(async () => {
  const url = process.argv[2], bad = [], got = [];
  const browser = await chromium.launch({args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist']});
  const page = await browser.newPage(process.argv[3] === 'mouse' ? {viewport: {width: 1366, height: 850}} : {viewport: {width: 390, height: 844}, isMobile: true, hasTouch: true}); // a phone fetches nothing ahead
  page.on('pageerror', (e) => bad.push('script error: ' + e.message));
  const host = new URL(url).host;
  await page.route('**/*', async (r) => { const u = new URL(r.request().url());
    if (u.host !== host) return u.protocol.startsWith('http') ? r.abort() : r.continue();
    got.push(u.pathname); if (u.pathname.endsWith('/regions.js')) await new Promise((ok) => setTimeout(ok, 2500)); // slow: the language is picked first
    return r.continue(); });
  await page.goto(url + '#globe', {waitUntil: 'load'});
  await page.waitForFunction(() => window.__globeReady, null, {timeout: 20000});
  await page.evaluate(() => window.__app.select('Switzerland'));
  await page.waitForSelector('#card [data-lgi]', {state: 'attached'});
  // French, then Italian: the last one picked wins
  const pick = (name) => page.evaluate((n) => { const i = window.WELCOME.Switzerland.findIndex((l) => l[0].includes(n)); document.querySelector(`#card [data-lgi="${i}"]`).click(); return i; }, name);
  const state = () => page.evaluate(() => { const {S} = window.__app; return S.hp && {lang: S.hp.lang, isos: S.hp.regions.map((id) => window.REGIONS[id].i).sort()}; });
  if (process.argv[3] === 'mouse') { await page.waitForFunction(() => window.REGIONS, null, {timeout: 15000}); }
  const early = await page.evaluate(() => !window.REGIONS);
  await pick('French'); await pick('Italian');
  if (!early && process.argv[3] !== 'mouse') bad.push('the region names had already arrived, so the early pick was not tested');
  const lit = () => page.waitForFunction(() => window.__app.S.hp && window.__app.S.hp.lang === 'Switzerland', null, {timeout: 15000});
  await lit().catch(() => bad.push('picked early: no regions lit up'));
  let s = await state(); if (!s || !s.isos.includes('CH-TI') || s.isos.includes('CH-GE')) bad.push('Italian lit up ' + JSON.stringify(s));
  if (process.argv[3] === 'mouse') { // the tooltip of a lit region names its country without the search index
    await page.waitForTimeout(3000);
    const at = await page.evaluate(() => { const m = window.__app.view.map, r = window.REGIONS.find((x) => x.i === 'CH-TI'), p = m.project([r.x, r.y]), b = m.getCanvas().getBoundingClientRect(); return [b.left + p.x, b.top + p.y]; });
    await page.mouse.move(at[0] + 4, at[1]); await page.mouse.move(at[0], at[1]); await page.waitForTimeout(400);
    const tip = await page.evaluate(() => [...document.querySelectorAll('.tp')].map((x) => x.textContent).join(' | '));
    if (!tip.includes('Region · Switzerland')) bad.push('the tooltip reads: ' + tip);
  }
  await pick('French'); await page.waitForTimeout(1500);
  s = await state(); if (!s || !s.isos.includes('CH-GE')) bad.push('French lit up ' + JSON.stringify(s));
  const towns = got.filter((p) => /places|\/towns\//.test(p)); if (towns.length) bad.push('town data was fetched: ' + towns);
  await browser.close(); console.log(JSON.stringify({errors: bad}));
})().catch((e) => { console.log(JSON.stringify({errors: ['browser run failed: ' + e.message]})); });
