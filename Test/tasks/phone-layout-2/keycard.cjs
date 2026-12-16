// the phone Key Card: three fact tiles, peek and full heights, swipes; prints {"errors":[...]}
const base = process.argv[2], errors = [];
let chromium; try { ({chromium} = require('playwright')); } catch (e) { process.exit(3); }
const UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 16_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/16.0 Mobile/15E148 Safari/604.1';
const state = (p) => p.evaluate(() => { const e = document.querySelector('#card'), r = e.getBoundingClientRect(); return {cls: e.className, h: Math.round(r.height), top: Math.round(r.top)}; });
const swipe = async (p, dy) => { await p.evaluate(async (dy) => { const h = document.querySelector('.kc-h'), r = h.getBoundingClientRect(), x = r.left + 60, y = r.top + 20;
  const ev = (t, X, Y) => h.dispatchEvent(new PointerEvent(t, {pointerId: 7, pointerType: 'touch', isPrimary: true, bubbles: true, cancelable: true, clientX: X, clientY: Y, button: 0, buttons: t === 'pointerup' ? 0 : 1}));
  ev('pointerdown', x, y); for (let i = 1; i <= 6; i++) { await new Promise((r) => setTimeout(r, 16)); ev('pointermove', x, y + dy * i / 6); } ev('pointerup', x, y + dy); }, dy); await p.waitForTimeout(700); return state(p); };
(async () => {
  const b = await chromium.launch();
  for (const [name, w, h, land] of [['phone upright', 390, 664, false], ['phone sideways', 844, 390, true]]) {
    const c = await b.newContext({viewport: {width: w, height: h}, hasTouch: true, isMobile: true, userAgent: UA});
    await c.route(/plonkit\.net|openfreemap|komoot|amazonaws/, (r) => r.abort());
    for (const code of ['JP', 'IN']) { // Japan: one language; India: a language dropdown
      const p = await c.newPage(); p.on('pageerror', (e) => errors.push(`${name} ${code}: ${e.message}`));
      await p.goto(base + '#globe/' + code); await p.waitForTimeout(2500);
      const t = await p.evaluate(() => [...document.querySelectorAll('#card .kc-l2>.pill, #card .kc-l2>details>summary')].map((e) => { const r = e.getBoundingClientRect(); return {w: Math.round(r.width), h: Math.round(r.height), cap: getComputedStyle(e, '::before').content}; }));
      if (t.length !== 3) errors.push(`${name} ${code}: expected 3 fact tiles, found ${t.length}`);
      else {
        if (!t.every((x) => x.h === t[0].h)) errors.push(`${name} ${code}: fact tiles differ in height ${JSON.stringify(t.map((x) => x.h))}`);
        const caps = t.map((x) => x.cap.replace(/"/g, '')).join('|'); if (caps !== 'Drives|Call|Language') errors.push(`${name} ${code}: tile captions are ${caps}`);
      }
      const s0 = await state(p);
      if (!land) {
        if (!(s0.cls.includes('snap-peek') && s0.h <= Math.round(h * 0.41) + 1)) errors.push(`${name} ${code}: peek is ${s0.h}px (${s0.cls})`);
        if (!(await p.$('.kc-grab'))) errors.push(`${name} ${code}: no bar on top of the sheet`);
        if (await p.evaluate(() => getComputedStyle(document.querySelector('#card .kc-tabs')).display) !== 'none') errors.push(`${name} ${code}: the section tabs show at peek`);
        if (code === 'JP') {
          const up = await swipe(p, -150); if (!(up.cls.includes('snap-full') && up.h > s0.h + 150)) errors.push(`${name}: swiping up did not open the full card (${up.cls} ${up.h}px)`);
          if (await p.evaluate(() => getComputedStyle(document.querySelector('#card .kc-tabs')).display) === 'none') errors.push(`${name}: the section tabs are missing at full height`);
          const dn = await swipe(p, 150); if (!dn.cls.includes('snap-peek')) errors.push(`${name}: swiping down did not go back to peek (${dn.cls})`);
          const cl = await swipe(p, 200); if (cl.cls.includes(' open')) errors.push(`${name}: pulling the peeking card down did not close it`);
        }
      } else {
        if (s0.h < h - 24) errors.push(`${name} ${code}: the side panel is ${s0.h}px tall in a ${h}px screen`);
        if (code === 'JP') { const v = await swipe(p, -150); if (v.h !== s0.h) errors.push(`${name}: a vertical swipe resized the side panel (${s0.h} to ${v.h})`); }
      }
      await p.close();
    }
    await c.close();
  }
  await b.close();
  console.log(JSON.stringify({errors}));
})().catch((e) => { console.log(JSON.stringify({errors: ['run failed: ' + e.message]})); });
