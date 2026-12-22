// lookalikes-groups in Chromium: node lookalikes.cjs <task url>; prints {"errors":[...]}
let chromium; try { ({chromium} = require('playwright')); } catch (e) { process.exit(3); }
const URL0 = process.argv[2], errors = [], ok = (v, m) => { if (!v) errors.push(m); };
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
const D = {viewport: {width: 1440, height: 900}}, P = {viewport: {width: 390, height: 844}, isMobile: true, hasTouch: true};
(async () => {
  const b = await chromium.launch();
  const open = async (opt, hash, what) => {
    const c = await b.newContext({...opt, reducedMotion: 'reduce'});
    await c.route(/^https?:\/\/(?!127\.0\.0\.1)/, (r) => (r.request().resourceType() === 'image' ? r.fulfill({contentType: 'image/png', body: PNG}) : r.abort()));
    const p = await c.newPage(); p.on('pageerror', (e) => errors.push(`script error (${what}): ${e.message}`));
    await p.goto(URL0 + hash); await p.waitForTimeout(3000); p.done = () => c.close(); return p;
  };
  const ticks = (p) => p.$$eval('.tw-tk[aria-checked="true"]', (l) => l.map((x) => x.dataset.n));
  const layout = async (p, tag) => { // no box, flag or name overlaps another, on every continent
    for (const r of ['Europe', 'Asia', 'Africa', 'Americas', 'Oceania', 'All']) {
      await p.click(`.tw-r[data-r="${r}"]`); await p.waitForTimeout(120);
      const bad = await p.evaluate(() => {
        const out = [], box = (e) => e.getBoundingClientRect(), hit = (a, b) => a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1;
        const gs = [...document.querySelectorAll('.gt')].map(box), bs = [...document.querySelectorAll('.nodeg')].map((n) => [n.dataset.n, box(n.querySelector('.ring')), box(n.querySelector('text'))]);
        gs.forEach((a, i) => gs.forEach((c, j) => { if (i < j && hit(a, c)) out.push('two group boxes overlap'); }));
        bs.forEach(([n, r, t], i) => { if (!gs.some((g) => Math.min(r.left, t.left) >= g.left && Math.max(r.right, t.right) <= g.right && r.top >= g.top && t.bottom <= g.bottom + 1)) out.push(n + ' is outside every group box'); bs.forEach(([m, q, u], j) => { if (i < j && (hit(r, q) || hit(t, u))) out.push(n + ' and ' + m + ' overlap'); }); });
        return out;
      });
      bad.forEach((x) => errors.push(`${tag} ${r}: ${x}`));
    }
  };
  const jobs = [
    async () => { for (const w of [1024, 1240, 1280, 1366]) { const p = await open({viewport: {width: w, height: 768}}, '#look-alikes', 'width ' + w); await layout(p, w + ' px,'); await p.done(); } },
    async () => { // the network and the pairs, desktop
      const p = await open(D, '#look-alikes', 'pairs');
      const w = await p.$eval('.tw-list', (e) => e.getBoundingClientRect().width); ok(w > 670 && w < 690, 'the side panel is ' + w + ' px wide at 1440, not about 680'); await layout(p, '1440 px,');
      for (const r of ['Europe', 'Asia', 'Africa', 'Americas', 'Oceania', 'All']) {
        await p.click(`.tw-r[data-r="${r}"]`); await p.waitForTimeout(150);
        const n = await p.$$eval('.tw-item', (l) => l.length), want = +(await p.$eval(`.tw-r[data-r="${r}"] .n`, (e) => e.textContent)), cmp = await p.$$eval('.tw-item .tw-cmp', (l) => l.length);
        ok(n === want && cmp === want, `${r}: ${want} pairs expected, ${n} shown, ${cmp} Compare buttons`);
      }
      await p.click('.tw-r[data-r="Europe"]'); await p.waitForTimeout(1500);
      const ph = await p.$('.tw-ph[data-c]'); ok(ph, 'no pair photo loaded');
      if (ph) { await ph.hover(); await p.waitForTimeout(200); ok(await p.$eval('#tip', (t) => !t.hidden && !!t.querySelector('.tph img')), 'hovering a pair photo shows no large photo'); }
      await p.click('.gb[data-g="German-speaking"] .gl', {force: true}); await p.waitForTimeout(400);
      ok(await p.$eval('.tw-sec[data-g="German-speaking"]', (e) => Math.abs(e.getBoundingClientRect().top - e.parentNode.getBoundingClientRect().top) < 3), 'clicking a group does not bring its pairs to the top of the panel');
      await p.click('.nodeg[data-n="Russia"]'); await p.waitForTimeout(500); ok(/^#look-alikes\/ru/.test(await p.evaluate(() => location.hash)), 'clicking a flag does not open its Key Card'); await p.done();
    },
    async () => { // comparing, desktop
      const p = await open(D, '#look-alikes', 'compare');
      await p.click('.tw-several[data-g="German-speaking"]'); await p.waitForTimeout(1200);
      ok((await ticks(p)).length === 4 && await p.$eval('.tw-hc', (e) => e.dataset.n) === 'Germany', 'Compare several does not start with Germany and 3 look-alikes');
      await p.click('.tw-tk[data-n="Liechtenstein"]', {force: true}); ok((await ticks(p)).length === 4, 'a fifth country could be ticked');
      await p.click('.tw-tk[data-n="Luxembourg"]'); await p.click('.tw-tk[data-n="Liechtenstein"]'); ok((await ticks(p)).includes('Liechtenstein'), 'a freed place cannot be ticked');
      ok(await p.evaluate(() => document.activeElement.dataset.n) === 'Liechtenstein', 'the keyboard focus is lost after a tick');
      await p.focus('.nodeg[data-n="Liechtenstein"]'); await p.keyboard.press('Tab'); await p.keyboard.press('Shift+Tab');
      ok(await p.$eval('.nodeg[data-n="Liechtenstein"] .fr', (e) => getComputedStyle(e).stroke !== 'none'), 'a ticked flag shows no keyboard focus');
      await p.click('.nodeg[data-n="Liechtenstein"]'); ok(!(await ticks(p)).includes('Liechtenstein'), 'clicking a ticked flag on the network does not untick it');
      await p.keyboard.press('Escape'); await p.waitForTimeout(200); ok(await p.$('.tw-item') && !(await p.$('.tw-cv')), 'Esc does not go back to the pairs');
      ok(await p.evaluate(() => document.activeElement.dataset.g) === 'German-speaking', 'closing does not return the focus to the button that opened it');
      await p.goBack(); await p.waitForTimeout(400); await p.done();
    },
    async () => { // a link to four countries: who stands out, tooltips, notes
      const p = await open(D, '#look-alikes?vs=de,at,ch,lu', 'link of four');
      const rows = await p.$$eval('.tw-rw', (l) => l.map((x) => x.getAttribute('aria-label') + ': ' + (x.querySelector('.tw-vd') || {textContent: ''}).textContent));
      ok(rows.includes('Poles: Luxembourg stands out'), 'Poles should say Luxembourg stands out; rows: ' + rows.join(' | '));
      ok(/driving side/.test(await p.$eval('.tw-same', (e) => e.textContent)), 'the matching rows are not listed');
      ok(await p.$eval('#cmp', (e) => e.hidden), 'the old full-page comparison opened as well');
      const n = await p.$$eval('.tw-rw .cmp-ph', (l) => l.length); ok(n > 8, 'only ' + n + ' photos in the comparison');
      for (const h of (await p.$$('.tw-rw .cmp-ph')).slice(0, 8)) { await p.mouse.move(5, 5); await h.scrollIntoViewIfNeeded(); await h.hover(); await p.waitForTimeout(120); ok(await p.$eval('#tip', (t) => !t.hidden && !!t.querySelector('.tph img') && t.textContent.length > 40), 'a comparison photo has no tooltip'); }
      await p.mouse.move(5, 5); await p.click('.tw-nt[data-k="Poles"]'); ok(await p.$('.tw-notes'), 'Notes does not open');
      await p.click('.tw-seg [data-rows="all"]'); ok((await p.$$('.tw-rw')).length > rows.length, 'All shows no more rows than Differs'); ok(!(await p.$('.nodeg.off')), 'All fades the flags (it switched the driving-side filter on)'); await p.done();
    },
    async () => { // small windows with a Key Card open: a tidy network, or none and a full panel; it comes back when the card closes
      for (const w of [1024, 1100, 1160, 1200, 1280]) {
        const p = await open({viewport: {width: w, height: 768}}, '#look-alikes/lu', 'Key Card at ' + w);
        if (await p.$eval('.tw-graph', (e) => e.clientWidth > 0)) await layout(p, w + ' px with a Key Card,');
        else { ok(await p.$eval('.tw-list', (e) => e.clientWidth > 380), w + ' px: the panel does not take the space of the hidden network');
          await p.keyboard.press('Escape'); await p.waitForTimeout(500); ok(await p.$eval('.tw-graph', (e) => e.clientWidth > 380), w + ' px: the network does not come back'); await layout(p, w + ' px, card closed,'); }
        await p.done();
      }
    },
    async () => { // the narrowest panels: nothing runs past its column, with and without a Key Card
      for (const [w, h] of [[1440, '#look-alikes/lu?vs=de,at,ch,lu'], [1024, '#look-alikes?vs=de,at,ch,lu'], [1024, '#look-alikes/lu?vs=de,at,ch,lu']]) {
        const p = await open({viewport: {width: w, height: 900}}, h, 'narrow panel'); await p.click('.tw-seg [data-rows="all"]', {force: true}); await p.waitForTimeout(500);
        const bad = await p.evaluate(() => { const l = document.querySelector('.tw-list'), out = l.scrollWidth > l.clientWidth ? ['the panel scrolls sideways'] : []; document.querySelectorAll('.tw-c').forEach((c) => { const r = document.createRange(); r.selectNodeContents(c); if (r.getBoundingClientRect().right > c.getBoundingClientRect().right + 1) out.push('text runs past its column in ' + c.closest('.tw-rw').getAttribute('aria-label')); }); return [...new Set(out)]; });
        bad.forEach((x) => errors.push(`${w} px ${h}: ${x}`)); await p.done();
      }
    },
    async () => { // links from before
      let p = await open(D, '#globe/jp?vs=jp,kr', 'old pair link'); ok((await ticks(p)).length === 2, 'an old look-alike pair link does not open in Look-alikes'); await p.done();
      p = await open(D, '#globe?vs=jp,br', 'old link, not a pair'); ok(await p.$eval('#cmp', (e) => !e.hidden && !!e.querySelector('.cmp-row')), 'a link to two countries that are not a pair no longer opens'); await p.done();
    },
    async () => { // phone: two at a time
      const p = await open(P, '#look-alikes', 'phone');
      ok(await p.$eval('.tw-graph', (e) => getComputedStyle(e).display === 'none'), 'the network shows on the phone');
      await p.tap('.tw-several[data-g="German-speaking"]'); await p.waitForTimeout(800); ok((await ticks(p)).length === 2, 'the phone does not start with 2 ticked');
      const first = (await ticks(p))[0]; await p.tap('.tw-tk[data-n="Luxembourg"]'); const t = await ticks(p); ok(t.length === 2 && t.includes(first) && t.includes('Luxembourg'), 'a third tick does not take the second place: ' + t);
      ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'the phone page scrolls sideways');
      await p.tap('#tw-back'); await p.waitForTimeout(300); ok(await p.$('.tw-item'), 'Pairs does not go back'); await p.done();
      const q = await open(P, '#look-alikes?vs=de,at,ch,lu', 'phone, link of four'); ok((await ticks(q)).length === 2, 'a link of four shows more than two on the phone'); await q.done();
    }];
  await Promise.all(jobs.map((j) => j().catch((e) => errors.push('stopped: ' + e.message.slice(0, 300)))));
  await b.close(); console.log(JSON.stringify({errors}));
})();
