// node opening.cjs <url> landing|phone|skip|glide  -> {"errors": [...]}
let chromium; try { ({ chromium } = require('playwright')); } catch (e) { process.exit(3); }
const [, , url, mode] = process.argv, errors = [];
const ok = (c, t) => { if (!c) errors.push(t); };
(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  // Plonk It's photos, answered here: the test needs no internet for them
  const photos = (g) => g.route(/www\.plonkit\.net\/images/, (r) => r.fulfill({ contentType: 'image/svg+xml', body: '<svg xmlns="http://www.w3.org/2000/svg" width="450" height="253"><rect width="450" height="253" fill="#7a9"/></svg>' }));
  const open = async (o, hash = '') => {
    const c = await browser.newContext({ viewport: { width: 900, height: 560 }, ...o }), g = await c.newPage(); g.size = 0; await photos(g);
    g.on('pageerror', (e) => errors.push(e.message));
    g.on('response', async (r) => { if (/shared\/opening\//.test(r.url())) g.size += (await r.body().catch(() => '')).length; });
    await g.goto(url + hash, { waitUntil: 'commit' }); return g;
  };
  const up = (g) => g.waitForFunction(() => window.LANDING && LANDING.state && LANDING.state.drawn && window.__app, null, { timeout: 25000 }).catch(() => errors.push('the landing page never drew its plate'));
  const over = (g, t) => g.waitForFunction(() => window.__app && window.LANDING && !LANDING.state && getComputedStyle(document.querySelector('#opening')).display === 'none', null, { timeout: 25000 }).catch(() => errors.push(t + ': the landing page never left'));
  const state = (g) => g.evaluate(() => ({ hash: location.hash, view: __app.S.view, sel: __app.S.sel, inert: document.querySelector('.app').inert, attr: document.documentElement.hasAttribute('data-opening') }));
  const nav = (v) => '#opening nav a[href="#' + v + '"]', country = (g) => g.evaluate(() => document.querySelector('.op-tell h2').textContent);
  const shows = (g, n, t) => g.waitForFunction((x) => document.querySelector('.op-tell h2').textContent === x, n, { timeout: 8000 }).catch(async () => errors.push(t + ': expected ' + n + ', shows ' + await country(g)));
  if (mode === 'landing') {
    const g = await open({ viewport: { width: 1100, height: 640 } }); await up(g); let s = await state(g);
    ok(s.hash === '' && s.inert, 'the landing page should keep the plain address and lock the page behind it: ' + JSON.stringify(s));
    await shows(g, 'Japan', 'the two changes by itself'); await g.waitForTimeout(3500);
    ok(await country(g) === 'Japan' && (await state(g)).inert, 'the page should rest on the third country and stay until a tab is picked: ' + await country(g));
    const words = await g.evaluate(() => document.querySelector('#opening').innerText.replace(/\s+/g, ' '));
    for (const t of ['Geodd', 'Globe', 'Open the Globe', 'Study', 'Look-alikes', 'Practice', 'Drives on the left', '.jp', '+81', 'Plonk It contributors', 'CC BY-NC-SA 4.0']) ok(words.includes(t), 'the landing page does not say "' + t + '": ' + words);
    ok(!/venture|shall we|Read the road/.test(words), 'words the owner took out are still there: ' + words);
    const ph = await g.evaluate(() => { const d = [...document.querySelectorAll('.op-ph div')].filter((x) => !x.hidden)[0], a = [...document.querySelectorAll('.op-clue')]; return { n: d ? [...d.children].filter((i) => i.naturalWidth).length : 0, sets: document.querySelectorAll('.op-ph div').length, links: a.filter((x) => /^https:\/\/www\.plonkit\.net\/japan#/.test(x.href) && x.textContent).length }; });
    ok(ph.n === 3 && ph.links === 3, 'Japan should have three photos with a caption and a link each: ' + JSON.stringify(ph)); ok(ph.sets <= 4, 'photos are fetched for ' + ph.sets + ' countries, not just the ones shown and the next');
    // every country: its own words, three photos in its data, reached from the row of domains
    const bad = await g.evaluate(() => OPENING_COUNTRIES.filter((p) => { const c = __app.BYC ? __app.BYC.get(p.k) : null; return p.ph.length !== 3 || p.ph.some((f) => !f.t || !f.id || !f.p) || (c && c.n !== p.n); }).map((p) => p.n)); ok(!bad.length, 'wrong country data: ' + bad);
    await g.keyboard.press('ArrowRight'); await shows(g, 'Brazil', 'the right arrow key'); await g.keyboard.press('ArrowLeft'); await shows(g, 'Japan', 'the left arrow key');
    await g.click('.op-dial button[aria-label="Norway"]'); await shows(g, 'Norway', 'a domain in the row'); await g.waitForTimeout(1500);
    await g.mouse.move(700, 330); await g.mouse.down(); for (let i = 1; i < 9; i++) { await g.mouse.move(700 - i * 40, 330); await g.waitForTimeout(16); } await g.mouse.up(); await shows(g, 'Netherlands', 'a drag to the left, past the last country'); await g.waitForTimeout(1200);
    ok((await state(g)).inert && g.context().pages().length === 1, 'a drag opened a link');
    await g.evaluate(() => { const o = document.querySelector('#opening'); window.flew = false; new MutationObserver(() => { if (o.classList.contains('go')) window.flew = true; }).observe(o, { attributes: true }); });
    await g.click('.op-go'); await over(g, 'Open the Globe'); s = await state(g);
    ok(s.hash === '#globe' && s.view === 'globe' && !s.inert && !s.attr, 'Open the Globe did not open the Globe tab: ' + JSON.stringify(s));
    ok(await g.evaluate(() => window.flew), 'the way in was not the flight');
    const m = await g.evaluate(() => { const c = __map.getCenter(); return { lng: c.lng, lat: c.lat, r: 512 * 2 ** __map.getZoom() / (2 * Math.PI * Math.cos(c.lat * Math.PI / 180)), side: Math.min(__map.getCanvas().clientWidth, __map.getCanvas().clientHeight) }; });
    ok(Math.abs(m.lng - 68) < 0.1 && Math.abs(m.lat - 38) < 0.1 && Math.abs(m.r - (m.side / 2 - 8)) < 3, 'the globe does not start at its home view: ' + JSON.stringify(m));
    await g.click('#home'); await up(g); s = await state(g); ok(s.hash === '' && s.inert, 'the Geodd title does not lead back to the landing page: ' + JSON.stringify(s));
    ok(await country(g) === 'Netherlands', 'the landing page forgot its country: ' + await country(g));
    await g.goBack(); await over(g, 'Back'); s = await state(g); ok(s.hash === '#globe' && !s.inert, 'Back does not return to the Globe: ' + JSON.stringify(s));
    await g.goForward(); await up(g);
    for (let i = 0; i < 9 && !(await g.evaluate(() => document.activeElement.matches('#opening nav a[href="#practice"]'))); i++) await g.keyboard.press('Tab');
    await g.keyboard.press('Enter'); await over(g, 'Practice by keyboard'); s = await state(g); ok(s.view === 'practice' && !s.inert, 'the keyboard does not open Practice: ' + JSON.stringify(s));
    // the section below: every picture loads, and its links open their tabs
    for (const v of ['look-alikes', 'study']) {
      await g.click('#home'); await up(g); const l = g.locator('.op-in a[href="#' + v + '"]'); await l.scrollIntoViewIfNeeded(); await g.waitForTimeout(700);
      ok(await l.locator('img.lt').evaluate((i) => i.naturalWidth > 0), 'the picture of ' + v + ' did not load'); await l.click(); await over(g, v); ok((await state(g)).view === v, 'the link below does not open ' + v);
    }
    ok(g.size > 1000 && g.size < 1e6, 'the landing page is not under 1 MB: ' + g.size);
  } else if (mode === 'phone') {
    const g = await open({ viewport: { width: 390, height: 780 }, hasTouch: true, isMobile: true }); await up(g); await shows(g, 'Japan', 'the two changes by itself'); await g.waitForTimeout(800);
    const low = await g.evaluate(() => [...document.querySelectorAll('#opening nav a, .op-go, .op-dial button')].filter((a) => { const r = a.getBoundingClientRect(); return r.height < 40 || r.right > innerWidth + 1 || r.left < 0; }).map((a) => a.textContent));
    ok(!low.length, 'too small or off the screen: ' + low); ok(await g.evaluate(() => { const o = document.querySelector('#opening'); return o.scrollWidth <= o.clientWidth; }), 'the page is wider than the phone');
    const seen = []; for (let i = 0; i < 6; i++) { await g.keyboard.press('Tab'); seen.push(await g.evaluate(() => { const a = document.activeElement; return a === document.body || a.closest('#opening') ? '' : a.className || a.tagName; })); }
    ok(!seen.some(Boolean), 'Tab reaches things hidden behind the landing page: ' + seen.filter(Boolean).join(', '));
    await g.tap('.op-dial button[aria-label="France"]'); await shows(g, 'France', 'a tapped domain');
    await g.tap(nav('study')); await over(g, 'Study'); ok((await state(g)).view === 'study', 'a tap on Study does not open it'); ok(g.size < 5e5, 'the landing page is over 500 KB on a phone: ' + g.size);
    // the smallest phones, with Plonk It out of reach: no caption under the plate, no notice that cannot be closed
    const z = await browser.newContext({ viewport: { width: 360, height: 640 }, hasTouch: true, isMobile: true }), y = await z.newPage(); await y.route(/www\.plonkit\.net/, (r) => r.abort()); await y.goto(url); await up(y); await shows(y, 'Japan', 'at 360 px'); await y.waitForTimeout(900);
    for (const n of ['Germany', 'South Africa']) { await y.tap('.op-dial button[aria-label="' + n + '"]'); await shows(y, n, 'at 360 px'); await y.waitForTimeout(900); const d = await y.evaluate(() => { const k = document.querySelector('.op-clue span').getBoundingClientRect(), a = document.querySelector('.op-clue').getBoundingClientRect(); return a.bottom - 12 - k.bottom; }); ok(d >= 0, 'at 360 px the first caption of ' + n + ' goes ' + Math.round(-d) + ' px under the plate'); }
    ok(await y.evaluate(() => [...document.querySelectorAll('.pk-down')].every((e) => getComputedStyle(e).display === 'none')), 'the photo notice lies over the landing page, where it cannot be closed'); await z.close();
    // a browser that cannot draw the page: a plain plate, and the links still work
    const o = await browser.newContext({ viewport: { width: 390, height: 780 }, hasTouch: true, isMobile: true }), q = await o.newPage(); q.on('pageerror', (e) => errors.push('no WebGL: ' + e.message)); await photos(q);
    await q.addInitScript(() => { const f = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (t, ...a) { return /webgl/.test(t) && this.closest('#opening') ? null : f.call(this, t, ...a); }; });
    await q.goto(url); await up(q); ok(await q.evaluate(() => { const c = document.querySelector('#opening canvas'), d = c.getContext('2d').getImageData(c.width / 2, 40, 1, 1).data; return !LANDING.state.webgl && d[3] > 0; }), 'without WebGL the plain plate is missing');
    await q.tap(nav('look-alikes')); await over(q, 'without WebGL');
  } else if (mode === 'skip') {
    for (const [h, t] of [['#globe/jp', 'a link to a country'], ['#study', 'a link to Study']]) {
      const g = await open({}, h); await g.waitForFunction(() => window.__app, null, { timeout: 20000 });
      ok(!(await g.evaluate(() => LANDING.state)) && !(await state(g)).inert && g.size < 80000, 'the landing page shows, or its pictures are fetched, for ' + t + ': ' + g.size); await g.context().close();
    }
    const g = await open({ reducedMotion: 'reduce' }); await up(g); await g.waitForTimeout(5500); ok(await country(g) === 'Netherlands', 'the page changes country by itself with Reduce motion');
    ok(await g.evaluate(() => document.querySelector('#opening').getAnimations({ subtree: true }).length) === 0, 'something moves with Reduce motion');
    await g.keyboard.press('ArrowRight'); await shows(g, 'Germany', 'the arrow key with Reduce motion');
    await g.click('.op-go'); await over(g, 'the Globe with Reduce motion'); ok((await state(g)).view === 'globe', 'the Globe button does not open the Globe with Reduce motion');
  } else {
    const g = await open({}, '#globe'); await g.waitForFunction(() => window.__app && window.__map && __map.isStyleLoaded(), null, { timeout: 25000 }); await g.waitForTimeout(1500);
    await g.evaluate(() => { const m = __map; window.log = []; window.ends = 0; m.on('move', () => log.push(m.getZoom())); m.on('moveend', (e) => { if (!e.glide) ends++; }); });
    const rest = async (what) => { await g.waitForFunction(() => window.ends > 0, null, { timeout: 25000 }).catch(() => errors.push(what + ': never came to rest')); await g.waitForTimeout(700); };
    const start = () => g.evaluate(() => { log.length = 0; ends = 0; return __map.getZoom(); });
    await start();
    const p = await g.evaluate(() => { const q = __map.project([79, 22]), r = document.querySelector('#gmap').getBoundingClientRect(); return [q.x + r.left, q.y + r.top]; });
    await g.mouse.click(...p); await rest('pin drop');
    let s = await g.evaluate(() => ({ back: log.some((z, i) => i && z < log[i - 1] - 0.02), ends, z: __map.getZoom(), sel: __app.S.sel }));
    ok(s.sel === 'India', 'the pin opened ' + s.sel); ok(s.z > 3, 'the pin drop did not zoom in: ' + s.z); ok(!s.back, 'the pin drop zoomed back on the way'); ok(s.ends === 1, 'the pin drop is ' + s.ends + ' movements, not one');
    await start(); await g.evaluate(() => document.querySelector('#g-globe').click()); await rest('whole globe');
    const z0 = await start(); await g.evaluate(() => { const b = document.querySelector('#g-in'); b.click(); setTimeout(() => b.click(), 60); }); await rest('+ twice');
    s = await g.evaluate(() => ({ z: __map.getZoom(), ends })); ok(Math.abs(s.z - z0 - 2) < 0.05 && s.ends === 1, '+ twice went from ' + z0 + ' to ' + s.z + ' in ' + s.ends + ' movements');
    const q = await g.evaluate(() => { const r = document.querySelector('#gmap').getBoundingClientRect(), l = __map.unproject([300, 200]); window.LL = l; return [300 + r.left, 200 + r.top]; });
    await g.mouse.move(...q); await start(); for (let i = 0; i < 3; i++) await g.mouse.wheel(0, -100); await rest('wheel');
    s = await g.evaluate(() => { const a = __map.project(LL); return Math.hypot(a.x - 300, a.y - 200); }); ok(s < 6, 'the wheel let the place under the pointer slip by ' + Math.round(s) + ' px');
    s = await g.evaluate(() => __map.getZoom()); ok(s > z0 + 2.8, 'the wheel hardly zoomed: ' + s);
  }
  console.log(JSON.stringify({ errors })); await browser.close();
})().catch((e) => { console.log(JSON.stringify({ errors: errors.concat(String(e).slice(0, 300)) })); process.exit(0); });
