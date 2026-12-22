// node opening.cjs <url> first|phone|skip|glide  -> {"errors": [...]}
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
  const over = (g) => g.waitForFunction(() => window.__opening && __opening.over && !document.querySelector('#opening'), null, { timeout: 25000 });
  if (mode === 'first' || mode === 'phone') {
    const g = await open(mode === 'phone' ? { viewport: { width: 390, height: 780 }, hasTouch: true, isMobile: true } : {});
    await g.waitForFunction(() => { const v = document.querySelector('#opening video'); return v && v.currentTime > 0.1; }, null, { timeout: 15000 }).catch(() => errors.push('the film never played'));
    const words = await g.evaluate(() => { const o = document.querySelector('#opening'); return o ? o.innerText.replace(/\s+/g, ' ') : ''; });
    for (const t of ['Geodd', 'Adventure', 'Oddventure', "Let's learn the countries based on their meta, shall we?"]) ok(words.includes(t), 'the opening does not say "' + t + '": ' + words);
    await g.waitForSelector('#opening.act', { timeout: 20000 }).catch(() => errors.push('they never found the place'));
    await g.waitForSelector('#opening.go', { timeout: 20000 }).catch(() => errors.push('the map never took off'));
    await over(g);
    const s = await g.evaluate(() => { const c = __map.getCenter(); return { inert: document.querySelector('.app').inert, attr: document.documentElement.hasAttribute('data-opening'), lng: c.lng, lat: c.lat, r: 512 * 2 ** __map.getZoom() / (2 * Math.PI * Math.cos(c.lat * Math.PI / 180)), side: Math.min(__map.getCanvas().clientWidth, __map.getCanvas().clientHeight) }; });
    ok(!s.inert && !s.attr, 'the page is still locked after the opening');
    ok(Math.abs(s.lng - 68) < 0.1 && Math.abs(s.lat - 38) < 0.1, 'the globe does not start at the home view: ' + s.lng + ', ' + s.lat);
    ok(Math.abs(s.r - (s.side / 2 - 8)) < 3, 'the globe does not start at its home size: radius ' + s.r + ' in ' + s.side);
    ok(g.size > 1000 && g.size < 1e6, 'the opening is not under 1 MB: ' + g.size);
    if (mode === 'phone') { await g.reload(); await g.waitForSelector('#opening.again', { timeout: 15000 }); await g.keyboard.press('Space'); await over(g); }
  } else if (mode === 'skip') {
    for (const [o, h, t] of [[{}, '#globe/jp', 'a link to a country'], [{}, '#study', 'a link to Study'], [{ reducedMotion: 'reduce' }, '', 'Reduce motion']]) {
      const g = await open(o, h); await g.waitForFunction(() => window.__app, null, { timeout: 20000 });
      ok(!(await g.$('#opening')) && g.size < 40000, 'the opening shows for ' + t); await g.context().close();
    }
  } else {
    const g = await open({}); await over(g);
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
