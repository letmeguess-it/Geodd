// opens the staged site as a phone upright, a phone on its side and a tablet on its side; prints {"errors":[...]}
const base = process.argv[2], errors = [];
let chromium; try { ({chromium} = require('playwright')); } catch (e) { process.exit(3); }
const UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 16_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/16.0 Mobile/15E148 Safari/604.1';
(async () => {
  const b = await chromium.launch();
  const cases = [['phone upright', 390, 664, 'mobile', ''], ['phone sideways', 844, 390, 'mobile', 'landscape'], ['tablet sideways', 1024, 768, 'desktop', '']];
  for (const [name, w, h, ui, orient] of cases) {
    const c = await b.newContext({viewport: {width: w, height: h}, hasTouch: true, isMobile: true, userAgent: UA});
    await c.route(/plonkit\.net|openfreemap|komoot|amazonaws/, (r) => r.abort());
    const p = await c.newPage(); p.on('pageerror', (e) => errors.push(name + ': ' + e.message));
    await p.goto(base + '#globe/JP'); await p.waitForTimeout(2500);
    const r = await p.evaluate(() => {
      const d = document.documentElement, tabs = [...document.querySelectorAll('.mnav .mn')].map((x) => x.textContent.trim()), nav = document.querySelector('.mnav');
      const card = document.querySelector('#card'), cr = card && card.getBoundingClientRect(), nr = nav && nav.getBoundingClientRect();
      return {ui: d.dataset.ui, orient: d.dataset.orient || '', tabs, hscroll: d.scrollWidth > innerWidth, cardOpen: !!card && card.classList.contains('open'),
        card: cr && [cr.left, cr.top, cr.width, cr.height], nav: nr && [nr.left, nr.top, nr.width, nr.height], vw: innerWidth, vh: innerHeight};
    });
    if (r.ui !== ui) errors.push(`${name}: layout is ${r.ui}, expected ${ui}`);
    if (r.orient !== orient) errors.push(`${name}: data-orient is "${r.orient}", expected "${orient}"`);
    if (r.hscroll) errors.push(`${name}: the page scrolls sideways`);
    if (ui === 'mobile') {
      if (r.tabs.join('|') !== 'Globe|Study|Look-alikes|Practice|More') errors.push(`${name}: tabs are ${r.tabs.join('|')}`);
      if (!r.cardOpen) errors.push(`${name}: the Key Card did not open for #globe/JP`);
    }
    if (orient === 'landscape' && r.nav && r.card) {
      if (!(r.nav[2] < 100 && r.nav[3] >= r.vh - 2)) errors.push(`${name}: the tab bar is not a left rail (${r.nav})`);
      if (!(r.card[0] > r.nav[2] && r.card[0] + r.card[2] <= r.vw && r.card[1] >= 0 && r.card[1] + r.card[3] <= r.vh + 1)) errors.push(`${name}: the Key Card does not fit as a side panel (${r.card})`);
      // the rail must not hide any label: each button's text fits inside the rail
      const over = await p.evaluate(() => [...document.querySelectorAll('.mnav .mn span')].filter((s) => s.scrollWidth > s.parentElement.clientWidth + 1).map((s) => s.textContent));
      if (over.length) errors.push(`${name}: rail labels are wider than the rail: ${over.join(', ')}`);
    }
    if (ui === 'mobile' && orient === '') {
      if (!(r.nav && r.nav[1] + r.nav[3] >= r.vh - 1 && r.nav[2] >= r.vw - 1)) errors.push(`${name}: the tab bar is not along the bottom (${r.nav})`);
    }
    await c.close();
  }
  await b.close();
  console.log(JSON.stringify({errors}));
})().catch((e) => { console.log(JSON.stringify({errors: ['run failed: ' + e.message]})); });
