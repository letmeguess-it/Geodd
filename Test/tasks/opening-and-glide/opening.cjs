// node opening.cjs <url> landing|phone|skip|glide  -> {"errors": [...]}
let chromium; try { ({ chromium } = require('playwright')); } catch (e) { process.exit(3); }
const [, , url, mode] = process.argv, errors = [];
const ok = (c, t) => { if (!c) errors.push(t); };
(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const open = async (o, hash = '') => {
    const c = await browser.newContext({ viewport: { width: 900, height: 560 }, ...o }), g = await c.newPage(); g.size = 0;
    g.on('pageerror', (e) => errors.push(e.message));
    g.on('response', async (r) => { if (/shared\/opening\//.test(r.url())) g.size += (await r.body().catch(() => '')).length; });
    await g.goto(url + hash, { waitUntil: 'commit' }); return g;
  };
  const up = (g) => g.waitForFunction(() => window.LANDING && LANDING.state && LANDING.state.drawn && window.__app, null, { timeout: 25000 }).catch(() => errors.push('the landing page never drew its Earth'));
  const over = (g, t) => g.waitForFunction(() => window.__app && window.LANDING && !LANDING.state && getComputedStyle(document.querySelector('#opening')).display === 'none', null, { timeout: 25000 }).catch(() => errors.push(t + ': the landing page never left'));
  const state = (g) => g.evaluate(() => ({ hash: location.hash, view: __app.S.view, sel: __app.S.sel, inert: document.querySelector('.app').inert, attr: document.documentElement.hasAttribute('data-opening') }));
  const link = (v) => '.op-tab a[href="#' + v + '"]', head = (v) => '.op-tab[data-v="' + v + '"] button';
  const opened = (g) => g.evaluate(() => [...document.querySelectorAll('.op-tab')].filter((t) => t.querySelector('button').getAttribute('aria-expanded') === 'true' && !t.querySelector('.op-in').inert).map((t) => t.dataset.v).join());
  if (mode === 'landing') {
    const g = await open({}); await up(g); await g.waitForTimeout(2500);
    let s = await state(g); ok(s.hash === '' && s.inert, 'the landing page should keep the plain address and lock the page behind it: ' + JSON.stringify(s));
    ok(await g.evaluate(() => document.activeElement === document.body), 'the landing page closed and opened again while the site started');
    const words = await g.evaluate(() => document.querySelector('#opening').innerText.replace(/\s+/g, ' '));
    for (const t of ['Geodd', 'Globe', 'Open the Globe', 'Study', 'Look-alikes', 'Practice']) ok(words.includes(t), 'the landing page does not say "' + t + '": ' + words);
    ok(!/venture|shall we/.test(words), 'the words the owner took out are still there: ' + words); ok(await opened(g) === 'globe', 'the Globe panel is not the open one at the start: ' + await opened(g));
    const cap = () => g.evaluate(() => document.querySelector('.op-c').textContent), was = await cap();
    // the panels slide: sampled every frame, also when the pointer changes its mind half way
    await g.evaluate(() => { window.S1 = []; const T = [...document.querySelectorAll('.op-tab')]; const f = () => { S1.push(T.map((t) => { const s = getComputedStyle(t); return [new DOMMatrix(s.transform).m42, parseFloat(s.clipPath.split(' ')[2]) || 0, t.offsetHeight]; })); if (window.S1.length < 400) requestAnimationFrame(f); }; f(); });
    await g.hover(head('look-alikes')); await g.waitForTimeout(330); ok((await cap()) !== was, 'pointing at Look-alikes does not change the Earth'); await g.hover(head('study')); await g.waitForTimeout(1100);
    ok(await opened(g) === 'study', 'pointing at Study does not open its panel alone: ' + await opened(g));
    const sl = await g.evaluate(() => { let lap = 0, moved = 0; for (const f of S1) for (let i = 0; i < 3; i++) lap = Math.max(lap, f[i][0] + f[i][2] - f[i][1] - f[i + 1][0]); for (let k = 1; k < S1.length; k++) if (Math.abs(S1[k][2][0] - S1[k - 1][2][0]) > 0.2) moved++; return { lap, moved, n: S1.length }; });
    ok(sl.lap < 1.5, 'the panels run over each other while they slide, by ' + sl.lap.toFixed(1) + ' px'); ok(sl.moved > 4, 'the panels jump instead of sliding: ' + JSON.stringify(sl));
    await g.hover(head('globe')); await g.waitForTimeout(2600);
    await g.evaluate(() => { const o = document.querySelector('#opening'); window.flew = false; new MutationObserver(() => { if (o.classList.contains('go')) window.flew = true; }).observe(o, { attributes: true }); });
    await g.click(link('globe')); await over(g, 'Open the Globe'); s = await state(g);
    ok(s.hash === '#globe' && s.view === 'globe' && !s.inert && !s.attr, 'Open the Globe did not open the Globe tab: ' + JSON.stringify(s));
    ok(await g.evaluate(() => window.flew), 'the way in was not the flight');
    const m = await g.evaluate(() => { const c = __map.getCenter(); return { lng: c.lng, lat: c.lat, r: 512 * 2 ** __map.getZoom() / (2 * Math.PI * Math.cos(c.lat * Math.PI / 180)), side: Math.min(__map.getCanvas().clientWidth, __map.getCanvas().clientHeight) }; });
    ok(Math.abs(m.lng - 68) < 0.1 && Math.abs(m.lat - 38) < 0.1 && Math.abs(m.r - (m.side / 2 - 8)) < 3, 'the globe does not start at its home view: ' + JSON.stringify(m));
    ok(g.size > 1000 && g.size < 1e6, 'the landing page is not under 1 MB: ' + g.size);
    await g.click('#home'); await up(g); s = await state(g); ok(s.hash === '' && s.inert, 'the Geodd title does not lead back to the landing page: ' + JSON.stringify(s));
    await g.goBack(); await over(g, 'Back'); s = await state(g); ok(s.hash === '#globe' && !s.inert, 'Back does not return to the Globe: ' + JSON.stringify(s));
    await g.goForward(); await up(g);
    for (let i = 0; i < 9 && !(await g.evaluate(() => document.activeElement.matches('[data-v="practice"] > button'))); i++) await g.keyboard.press('Tab');
    await g.keyboard.press('Enter'); ok(await opened(g) === 'practice', 'Enter does not open the Practice panel'); await g.keyboard.press('Tab'); await g.keyboard.press('Enter'); await over(g, 'Practice by keyboard'); s = await state(g); ok(s.view === 'practice' && !s.inert, 'the keyboard does not open Practice: ' + JSON.stringify(s));
  } else if (mode === 'phone') {
    const g = await open({ viewport: { width: 390, height: 780 }, hasTouch: true, isMobile: true }); await up(g); await g.waitForTimeout(2500);
    const low = await g.evaluate(() => [...document.querySelectorAll('.op-tab button, .op-tab.on a')].filter((a) => { const r = a.getBoundingClientRect(); return r.height < 44 || r.bottom > innerHeight || r.right > innerWidth; }).length);
    ok(!low, low + ' links are too small or off the screen');
    const seen = []; for (let i = 0; i < 8; i++) { await g.keyboard.press('Tab'); seen.push(await g.evaluate(() => { const a = document.activeElement; return a === document.body || a.closest('#opening') ? '' : a.className || a.tagName; })); }
    ok(!seen.some(Boolean), 'Tab reaches things hidden behind the landing page: ' + seen.filter(Boolean).join(', '));
    await g.tap(head('practice')); await g.waitForTimeout(900); ok(await opened(g) === 'practice' && (await state(g)).inert, 'a tap on Practice should open its panel and stay on the page'); await g.tap(head('globe')); await g.waitForTimeout(2600);
    // a tap on a word opens its country: the middle of the Earth is tried first, then around it
    const box = await g.evaluate(() => { const l = document.querySelector('.op-t').getBoundingClientRect(), c = document.querySelector('.op-c').getBoundingClientRect(); return [innerWidth / 2, (l.bottom + c.top) / 2]; });
    let hit = false; for (const [x, y] of [[0, 0], [-40, -40], [0, -40], [40, -40], [-40, -70], [0, -70], [40, -70], [0, 80], [-20, 80]]) { await g.touchscreen.tap(box[0] + x, box[1] + y); await g.waitForTimeout(300); if (await g.evaluate(() => !LANDING.state || LANDING.state.want)) { hit = true; break; } }
    ok(hit, 'no word on the Earth answers a tap'); if (hit) { await over(g, 'a word'); await g.waitForFunction(() => __app.S.sel, null, { timeout: 8000 }).catch(() => errors.push('a tapped word did not open its country')); }
    ok(g.size < 5e5, 'the landing page is over 500 KB on a phone: ' + g.size);
    // an older phone that cannot draw the Earth: the panels and their links still work
    const o = await browser.newContext({ viewport: { width: 390, height: 780 }, hasTouch: true, isMobile: true }), q = await o.newPage(); await q.addInitScript(() => { delete window.OffscreenCanvas; });
    await q.goto(url); await q.waitForFunction(() => window.__app, null, { timeout: 25000 }); await q.tap(head('look-alikes')); await q.waitForTimeout(900);
    await q.tap(link('look-alikes'), { timeout: 5000 }).catch(() => errors.push('without the drawing, the button into Look-alikes cannot be tapped')); await over(q, 'without the drawing');
  } else if (mode === 'skip') {
    for (const [h, t] of [['#globe/jp', 'a link to a country'], ['#study', 'a link to Study']]) {
      const g = await open({}, h); await g.waitForFunction(() => window.__app, null, { timeout: 20000 });
      ok(!(await g.evaluate(() => LANDING.state)) && !(await state(g)).inert && g.size < 60000, 'the landing page shows for ' + t); await g.context().close();
    }
    const g = await open({ reducedMotion: 'reduce' }); await up(g);
    ok(await g.evaluate(() => document.querySelector('#opening').getAnimations({ subtree: true }).length) === 0, 'something moves with Reduce motion');
    await g.click(head('study')); await g.click(link('study')); await over(g, 'Study with Reduce motion'); ok((await state(g)).view === 'study', 'the Study link does not open Study');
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
