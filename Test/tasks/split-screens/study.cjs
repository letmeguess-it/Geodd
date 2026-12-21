// desktop Study: three panes, fixed title, stages stacked, card in the right pane; phone unchanged. Prints {"errors":[...]}
const base = process.argv[2], errors = [];
let chromium; try { ({chromium} = require('playwright')); } catch (e) { process.exit(3); }
const UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 16_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/16.0 Mobile/15E148 Safari/604.1';
(async () => {
  const b = await chromium.launch();
  for (const w of [1440, 1200]) {
    const c = await b.newContext({viewport: {width: w, height: 800}}); await c.route(/plonkit\.net|openfreemap|komoot|amazonaws/, (r) => r.abort());
    const p = await c.newPage(); p.on('pageerror', (e) => errors.push(`desktop ${w}: ${e.message}`));
    await p.goto(base + '#study'); await p.waitForTimeout(2200);
    const a = await p.evaluate(() => {
      const g = document.querySelector('.sd3'); if (!g) return null;
      const cols = getComputedStyle(g).gridTemplateColumns.split(' ');
      const lv = [...document.querySelectorAll('.sd3-lv h3')].map((h) => [h.textContent.replace(/[\d/✓]/g, '').trim(), h.getBoundingClientRect().top]);
      return {cols, title: (document.querySelector('.sd3-left h2') || {}).textContent, lv, mid: document.querySelector('.sd3-mid h3').textContent,
        right: document.querySelector('.sd3-right').getBoundingClientRect().left, titleTop: document.querySelector('.sd3-left h2').getBoundingClientRect().top};
    });
    if (!a) { errors.push(`desktop ${w}: no three-pane Study layout`); await c.close(); continue; }
    if (a.cols.length !== 3 || a.cols[2] !== '537px') errors.push(`desktop ${w}: columns are ${a.cols.join(' ')}, the right one should be 537px`);
    if (a.title !== 'Meta learning order') errors.push(`desktop ${w}: left title is "${a.title}"`);
    if (a.lv.map((x) => x[0]).join() !== 'Beginner,Amateur,Pro' || !(a.lv[0][1] < a.lv[1][1] && a.lv[1][1] < a.lv[2][1])) errors.push(`desktop ${w}: stages not stacked in order ${JSON.stringify(a.lv)}`);
    await p.click('[data-pick="4"]'); await p.waitForTimeout(300);
    const t2 = await p.evaluate(() => document.querySelector('.sd3-mid h3').textContent);
    if (t2 === a.mid || t2 !== 'Road lines and signs') errors.push(`desktop ${w}: picking step 5 shows "${t2}"`);
    await p.mouse.move(Math.round(w / 2) - 100, 500); await p.mouse.wheel(0, 900); await p.waitForTimeout(300);
    const top2 = await p.evaluate(() => document.querySelector('.sd3-left h2').getBoundingClientRect().top);
    if (Math.abs(top2 - a.titleTop) > 1) errors.push(`desktop ${w}: the title moved when scrolling (${a.titleTop} -> ${top2})`);
    await p.click('.sd-ex .chip'); await p.waitForTimeout(700);
    const k = await p.evaluate(() => { const c = document.querySelector('#card'); return {open: c.classList.contains('open'), left: c.getBoundingClientRect().left, still: !!document.querySelector('.sd3')}; });
    if (!k.open) errors.push(`desktop ${w}: clicking a country did not open the Key Card`);
    if (!k.still) errors.push(`desktop ${w}: opening a country left the Study tab`);
    if (Math.abs(k.left - (a.right)) > 2) errors.push(`desktop ${w}: Key Card left edge ${k.left} is not the right pane's ${a.right}`);
    await c.close();
  }
  const c = await b.newContext({viewport: {width: 390, height: 780}, hasTouch: true, isMobile: true, userAgent: UA}); await c.route(/plonkit\.net|openfreemap|komoot|amazonaws/, (r) => r.abort());
  const p = await c.newPage(); p.on('pageerror', (e) => errors.push(`phone: ${e.message}`));
  await p.goto(base + '#study'); await p.waitForTimeout(2200);
  const m = await p.evaluate(() => ({sd3: !!document.querySelector('.sd3'), old: !!document.querySelector('.sd-stages')}));
  if (m.sd3 || !m.old) errors.push(`phone: Study layout changed ${JSON.stringify(m)}`);
  await b.close();
  console.log(JSON.stringify({errors}));
})().catch((e) => { console.log(JSON.stringify({errors: [String(e)]})); });
