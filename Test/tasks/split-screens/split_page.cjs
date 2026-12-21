// split-screens in Chromium: node split_page.cjs <main url> <task url>; prints {"errors":[...]}
// 1. Look-alikes and Study scripts are fetched only when their screen first opens; direct links still open them.
// 2. Every element's computed style is the same as on main, on desktop and phone, on the main screens.
let chromium; try { ({chromium} = require('playwright')); } catch (e) { process.exit(3); }
const [, , MAIN, TASK] = process.argv, errors = [];
const STATES = [['#globe', []], ['#globe/jp', []], ['#globe/jp', ['[data-tab=routes]']], ['#globe/jp', ['[data-tab=compare]']], ['#globe/jp?vs=jp,kr', []],
  ['#study', []], ['#study', ['[data-pick="3"]']], ['#study', ['.sd-ex .chip']], ['#look-alikes', []], ['#practice', []], ['#globe', ['#info']]];
const CONFIGS = [['desktop', {viewport: {width: 1366, height: 850}}], ['phone', {viewport: {width: 390, height: 844}, isMobile: true, hasTouch: true}],
  ['desktop dark', {viewport: {width: 1366, height: 850}, colorScheme: 'dark'}]];
function dump() {
  const SKIP = /^(SCRIPT|TEMPLATE|LINK|STYLE|META|TITLE|HEAD)$/, out = {};
  const path = (e) => { const p = []; for (let x = e; x && x.nodeType === 1; x = x.parentElement) { let i = 0; for (let s = x; (s = s.previousElementSibling);) if (!SKIP.test(s.tagName)) i++; p.unshift(x.tagName + i); } return p.join('/'); };
  for (const e of document.querySelectorAll('html, body, body *')) {
    if (SKIP.test(e.tagName) || e.closest('.maplibregl-canvas-container, .pk-down')) continue;
    const fixed = e.matches('.sd3-prog, .sd3-prog *, .sd3-lv .sd-sc'); // desktop Study counters: colour raised to AA on purpose (21 Dec)
    const s = getComputedStyle(e), a = [];
    for (let i = 0; i < s.length; i++) if (!/^(transition|animation)|^--p$/.test(s[i]) && s[i] !== 'background-image' && !(fixed && /color/.test(s[i]))) a.push(s[i] + ':' + s.getPropertyValue(s[i]));
    out[path(e)] = a.sort().join(';');
  }
  return out;
}
const ctxOf = async (b, opt) => { const c = await b.newContext({...opt, reducedMotion: 'reduce'}); await c.route(/^https?:\/\/(?!127\.0\.0\.1)/, (r) => r.abort());
  await c.addInitScript(() => { let s = 42; Math.random = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; }); return c; };
(async () => {
  const b = await chromium.launch();
  // 1. loading on demand
  {
    const c = await ctxOf(b, CONFIGS[0][1]); const p = await c.newPage(); const got = [];
    p.on('pageerror', (e) => errors.push('script error: ' + e.message));
    p.on('request', (r) => { const m = r.url().match(/desktop\/(lookalikes|study)\.js/); if (m) got.push(m[1]); });
    await p.goto(TASK + '#globe'); await p.waitForTimeout(2500);
    if (got.length) errors.push('opening the globe already fetched ' + got.join(', ') + '.js');
    await p.click('.tab[data-v="look-alikes"]'); await p.waitForTimeout(1200);
    if (!got.includes('lookalikes')) errors.push('opening Look-alikes did not fetch lookalikes.js');
    if (!(await p.$('.tw-row'))) errors.push('Look-alikes shows no pairs after its script loaded');
    if (got.includes('study')) errors.push('opening Look-alikes fetched study.js too');
    await p.click('.tab[data-v="study"]'); await p.waitForTimeout(1200);
    if (!(await p.$('.sd-step, .sd3-st'))) errors.push('Study shows no steps after its script loaded');
    const n = got.length; await p.click('.tab[data-v="look-alikes"]'); await p.waitForTimeout(600);
    if (got.length !== n) errors.push('opening Look-alikes a second time fetched its script again');
    for (const [h, sel] of [['#study', '.sd-step, .sd3-st'], ['#look-alikes', '.tw-row']]) {
      const q = await c.newPage(); q.on('pageerror', (e) => errors.push('script error (' + h + ' link): ' + e.message));
      await q.goto(TASK + h); await q.waitForTimeout(2500);
      if (!(await q.$(sel))) errors.push('a direct link to ' + h + ' opens an empty screen');
      await q.close();
    }
    await c.close();
  }
  // 2. same look as main
  for (const [cn, opt] of CONFIGS) {
    const cs = [await ctxOf(b, opt), await ctxOf(b, opt)];
    for (const [h, clicks] of STATES) {
      const [A, B] = await Promise.all([MAIN, TASK].map(async (u, k) => {
        const p = await cs[k].newPage(); p.on('pageerror', (e) => { if (k) errors.push(`script error (${cn} ${h}): ${e.message}`); });
        await p.goto(u + h); await p.waitForTimeout(2000);
        let miss = ''; for (const s of clicks) { try { await p.click(s, {timeout: 2000}); } catch (e) { miss += s; } await p.waitForTimeout(800); }
        await p.mouse.move(0, 0); await p.waitForTimeout(300);
        const d = await p.evaluate(dump); d['clicks failed'] = miss; await p.close(); return d; // a button out of reach on main too (phone layout) is not a problem
      }));
      const ka = Object.keys(A), kb = Object.keys(B);
      if (ka.length !== kb.length) { errors.push(`${cn} ${h} ${clicks.join(' ')}: ${ka.length} elements on main, ${kb.length} in the task`); continue; }
      const diff = ka.filter((k) => A[k] !== B[k]);
      if (diff.length) {
        const k = diff[0], pa = A[k].split(';'), pb = new Set((B[k] || '').split(';'));
        errors.push(`${cn} ${h} ${clicks.join(' ')}: ${diff.length} element(s) look different from main, e.g. ${k.slice(-60)}: ${pa.filter((x) => !pb.has(x)).slice(0, 3).join(' ')}`);
      }
    }
    await Promise.all(cs.map((c) => c.close()));
  }
  await b.close();
  console.log(JSON.stringify({errors}));
})();
