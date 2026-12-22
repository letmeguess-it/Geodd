// matching-corners: node corners.cjs <url>. Prints {"errors": [...]}. Exit code 3 when Playwright is missing.
let chromium;
try { ({ chromium } = require('playwright')); } catch (e) { process.exit(3); }
const url = process.argv[2], errors = [];
const need = (ok, msg) => { if (!ok) errors.push(msg); };
const box = (p, s) => p.evaluate((q) => { const r = document.querySelector(q).getBoundingClientRect(); return { l: r.left, r: innerWidth - r.right, w: r.width, h: r.height, x: r.left + r.width / 2, y: r.top + r.height / 2 }; }, s);
const near = (a, b) => Math.abs(a - b) <= 0.6;
const view = async (p, v) => { await p.evaluate((h) => { location.hash = h; }, '#' + v); await p.waitForTimeout(900); };
const card = async (p) => { await p.fill('#sq', 'japan'); await p.waitForTimeout(700); await p.keyboard.press('Enter'); await p.waitForSelector('.card.open .pk-c', { timeout: 15000 }); await settled(p, '.card'); };
// wait until a sliding panel has stopped: the same place for 5 looks in a row (a busy computer slides slowly)
const settled = async (p, s) => { for (let i = 0, last = '', same = 0; i < 80 && same < 5; i++) { await p.waitForTimeout(100); const b = JSON.stringify(await box(p, s)); same = b === last ? same + 1 : 0; last = b; } };
const radius = (p, s) => p.evaluate((q) => getComputedStyle(document.querySelector(q)).borderRadius, s);

async function open(b, opts) {
  const p = await (await b.newContext(opts)).newPage();
  p.on('pageerror', (e) => errors.push('script error: ' + e.message));
  await p.goto(url); await p.waitForSelector('.gctl .ib', { timeout: 20000 }); await p.waitForTimeout(1200);
  return p;
}
async function desktop(b, scheme) {
  const p = await open(b, { viewport: { width: 1366, height: 850 }, colorScheme: scheme });
  const w = (await box(p, '#tabs')).w;
  for (const v of ['globe', 'study', 'look-alikes', 'practice']) {
    await p.click(`#tabs [data-v="${v}"]`); await p.mouse.move(500, 600); await p.waitForTimeout(700);
    const t = await p.evaluate(() => [...document.querySelectorAll('#tabs .tab')].map((e) => {
      const n = e.querySelector('.tab-n'); // colours through a canvas, so color-mix() becomes plain numbers
      const rgb = (c) => { const x = Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d'); x.fillStyle = c; x.fillRect(0, 0, 1, 1); return [...x.getImageData(0, 0, 1, 1).data]; };
      const lum = (c) => { const f = (k) => { k /= 255; return k <= 0.03928 ? k / 12.92 : ((k + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]); };
      const s = getComputedStyle(e), a = lum(rgb(s.color)), g = lum(rgb(s.backgroundColor));
      return { v: e.dataset.v, on: e.getAttribute('aria-selected') === 'true', name: n.getBoundingClientRect().width, cut: n.scrollWidth > n.clientWidth + 1, con: (Math.max(a, g) + 0.05) / (Math.min(a, g) + 0.05) };
    }));
    for (const x of t) {
      need(x.on === (x.v === v), `${v}: wrong tab is open (${x.v})`);
      if (x.on) { need(x.name > 30 && !x.cut, `${v}: the open tab does not show its whole name`); need(x.con >= 4.5, `${v} (${scheme}): name contrast ${x.con.toFixed(2)}:1`); }
      else need(x.name < 1, `${v}: closed tab ${x.v} shows its name`);
    }
    need(near((await box(p, '#tabs')).w, w), `${v}: the tab group changed width`);
    if (v === 'look-alikes') need(near((await box(p, '.tw-bar .chip')).l, 12), 'look-alikes: chips are not on the 12px line');
    if (v === 'practice') need(near((await box(p, '.pl-q')).r, 12), 'practice: panel is not on the 12px line');
  }
  await view(p, 'globe');
  const btn = await p.evaluate(() => [...document.querySelectorAll('.gctl>.ib:not(.lyr)')].map((e) => { const r = e.getBoundingClientRect(); return { id: e.id, w: r.width, h: r.height, x: r.left + r.width / 2, y: r.top + r.height / 2 }; }));
  for (const x of btn) need(near(x.w, btn[0].w) && near(x.h, x.w), `map button ${x.id} is ${x.w}x${x.h}`);
  const lay = btn.find((x) => x.id === 'g-lay'), glo = btn.find((x) => x.id === 'g-globe');
  if (lay && glo) need(near(lay.x, glo.x), 'the layers button is not centred over the globe button');
  need(near((await box(p, '#sq')).y, (await box(p, '#gfilt-b')).y), 'search and filter buttons are not level');
  await p.click('#info'); await p.waitForTimeout(300); need(near((await box(p, '#about')).r, 12), 'the About panel does not end on the 12px line'); await p.click('#info');
  await card(p);
  need(near((await box(p, '.card')).r, 12) && near((await box(p, '#info .ib')).r, 12), 'Key Card and About do not end on the 12px line');
  need((await radius(p, '.pk-c')) === '999px', 'clue types are not pills');
  need((await radius(p, '.card .kc-h .ib')) === '50%', 'the close button is not a circle');
  need((await radius(p, '.card')) === '12px', 'the Key Card corner is not 12px');
  await p.context().close();
}
async function still(b) {
  const p = await open(b, { viewport: { width: 1366, height: 850 }, reducedMotion: 'reduce' });
  need(await p.evaluate(() => [...document.querySelectorAll('#tabs .tab, #tabs .tab-n, #tabs .tab svg')].every((e) => getComputedStyle(e).transitionProperty === 'none' || parseFloat(getComputedStyle(e).transitionDuration) < 0.01)), 'reduced motion: the tabs still animate');
  await p.context().close();
}
async function phone(b) {
  const p = await open(b, { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' });
  await view(p, 'look-alikes'); need(near((await box(p, '.tw-item')).l, 10), 'phone look-alikes: panels are not on the 10px line');
  await view(p, 'study'); need((await radius(p, '.sd-stage')) === '9px', 'phone study: stages are not 9px');
  await view(p, 'globe'); await card(p);
  const a = await box(p, '.card .kc-l2>.pill'), c = await box(p, '.card .pk-c');
  need(near(a.l, c.l), 'phone Key Card: facts and clue types do not share a left edge');
  need((await radius(p, '.card')) === '16px 16px 0px 0px', 'phone Key Card: top corners are not 16px');
  await p.click('.mn-more'); await p.waitForTimeout(400); need(near((await box(p, '.mnav-more')).r, 10), 'phone: the More menu does not end on the 10px line');
  await p.context().close();
  const q = await open(b, { viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' });
  if (await q.locator('.maplibregl-compact-show').count() === 0) await q.locator('.maplibregl-ctrl-attrib-button').click();
  await q.waitForTimeout(300); need(near((await box(q, '.maplibregl-ctrl-attrib')).r, 10), 'phone sideways: the opened map credits do not end on the 10px line');
  await card(q); need(near((await box(q, '.card')).r, 10), 'phone sideways: the Key Card does not end on the 10px line');
  await q.context().close();
}
(async () => {
  const b = await chromium.launch();
  await Promise.all([['desktop light', () => desktop(b, 'light')], ['desktop dark', () => desktop(b, 'dark')], ['reduced motion', () => still(b)], ['phone', () => phone(b)]]
    .map(([n, f]) => f().catch((e) => errors.push(n + ': ' + e.message.split('\n')[0]))));
  await b.close();
  console.log(JSON.stringify({ errors: [...new Set(errors)] }));
})();
