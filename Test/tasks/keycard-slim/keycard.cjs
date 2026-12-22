// keycard-slim in Chromium: node keycard.cjs <task url> [folder for screenshots]; prints {"errors":[...]}
let chromium; try { ({chromium} = require('playwright')); } catch (e) { process.exit(3); }
const URL0 = process.argv[2], SHOTS = process.argv[3], errors = [], ok = (v, m) => { if (!v) errors.push(m); };
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
const SIZES = {desktop: {viewport: {width: 1440, height: 900}}, phone: {viewport: {width: 390, height: 844}, isMobile: true, hasTouch: true}, sideways: {viewport: {width: 844, height: 390}, isMobile: true, hasTouch: true}};
(async () => {
  const b = await chromium.launch();
  await Promise.all(Object.entries(SIZES).map(async ([name, opt]) => {
    const c = await b.newContext({...opt, reducedMotion: 'reduce', colorScheme: name === 'sideways' ? 'dark' : 'light', deviceScaleFactor: SHOTS ? 2 : 1});
    if (!SHOTS) await c.route(/^https?:\/\/(?!127\.0\.0\.1)/, (r) => (r.request().resourceType() === 'image' ? r.fulfill({contentType: 'image/png', body: PNG}) : r.abort()));
    const p = await c.newPage(); p.on('pageerror', (e) => errors.push(`${name}: script error: ${e.message}`));
    const shot = async (n) => { if (SHOTS) { await p.waitForTimeout(1500); await p.screenshot({path: `${SHOTS}/${name}-${n}.png`}); } };
    const press = (s) => (name === 'desktop' ? p.click(s) : p.tap(s));
    await p.goto(URL0 + '#globe/jp'); await p.waitForSelector('#card.open .pk-g', {timeout: 20000}); await p.waitForFunction(() => window.ROUTES && window.BIOME_SHARES); await p.waitForTimeout(800);
    if (name === 'phone') { await shot('peek'); await p.tap('.kc-grab'); await p.waitForTimeout(500); }
    ok((await p.$$eval('#card .kc-tab', (l) => l.map((x) => x.textContent).join())) === 'Clues,Routes', name + ': the tabs are not Clues and Routes');
    ok(!(await p.$('#card select, #card .kc-x, #card [data-cmpw]')), name + ': something of Compare is left in the card');
    const cr = await p.$eval('#card .pk-cr', (e) => e.textContent + [...e.querySelectorAll('a')].map((a) => a.href).join()); ok(/Plonk It/.test(cr) && /creativecommons\.org\/licenses\/by-nc-sa\/4\.0/.test(cr), name + ': the photo credit lost its source or licence');
    await press('#card .pk-c[data-pkc="plate"]'); await p.waitForTimeout(200); await shot('clues');
    await p.focus('#kct-c'); await p.keyboard.press('ArrowRight'); ok(await p.$eval('#kcp-r', (e) => !e.hidden) && await p.evaluate(() => document.activeElement.id) === 'kct-r', name + ': the right arrow does not open Routes');
    await shot('routes');
    const f = '#kcp-r details.rt-s', isOpen = () => p.$eval(f, (d) => d.open);
    await press(f + '>summary'); ok(await isOpen(), name + ': More does not open the rest'); await shot('routes-open');
    await p.focus(f + '>summary'); await p.keyboard.press('Enter'); ok(!(await isOpen()), name + ': Enter does not close the text again');
    const h = await p.$$eval('#kcp-r summary', (l) => Math.min(...l.map((x) => x.getBoundingClientRect().height))); ok(h >= 24, `${name}: More is only ${h}px tall`);
    ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth && [...document.querySelectorAll('#card .kc-r, #card .kc-b')].every((e) => e.scrollWidth <= e.clientWidth + 1)), name + ': sideways scrolling');
    // every country: nothing of the route texts or the clue summaries is lost
    const lost = await p.evaluate(() => {
      const out = [], norm = (s) => s.replace(/\s+/g, ' ').trim(), d = document.createElement('div');
      const text = (html) => { d.innerHTML = html; return norm(d.textContent); };
      let folds = 0;
      C.forEach((c) => {
        const R = (window.ROUTES || {})[c.code];
        if (R) { const t = text(routePane(c)); [R.s, R.t, R.n].filter(Boolean).forEach((x) => { if (!t.includes(norm(x))) out.push(c.n + ': route text changed'); }); folds += d.querySelectorAll('details').length;
          d.querySelectorAll('summary').forEach((s) => { if (s.textContent.length > 260) out.push(c.n + ': a first line of ' + s.textContent.length + ' letters'); }); }
        PK_CATS.forEach(([k]) => { const s = pkSummary(c, k); if (s && !text(kcFold(s, 'pk-sum')).includes(norm(s))) out.push(c.n + ' ' + k + ': clue text changed'); });
      });
      if (folds < 50) out.push('only ' + folds + ' route texts are folded');
      return out;
    });
    errors.push(...lost.map((x) => name + ': ' + x));
    if (name === 'desktop') { // Shift-click
      await p.evaluate(() => { pick('South Korea', {shiftKey: true}); }); await p.waitForTimeout(400);
      ok(await p.evaluate(() => S.sel === 'South Korea' && !S.cmp), 'a Shift-click still compares, or does not open the country');
      await p.evaluate(() => select(C.find((c) => !(window.PLONKIT_INDEX || {})[c.code]).n)); ok(await p.evaluate(() => { const e = document.querySelector('.kc-nog'); return !!e && !/Compare/.test(e.textContent); }), 'the no-guide line is missing or names Compare');
      ok(!/Shift-click|⇄ on a Key Card/.test(await p.$eval('#about', (e) => e.textContent)), 'About still describes the old Compare');
      await p.goto(URL0 + '#look-alikes'); await p.waitForSelector('.tw-cmp'); await p.click('.tw-cmp'); await p.waitForTimeout(500); ok(await p.$('.tw-cv'), 'Compare in Look-alikes no longer opens');
    }
    await c.close();
  }));
  await b.close(); console.log(JSON.stringify({errors}));
})().catch((e) => { console.log(JSON.stringify({errors: errors.concat('test stopped: ' + e.message)})); process.exit(0); });
