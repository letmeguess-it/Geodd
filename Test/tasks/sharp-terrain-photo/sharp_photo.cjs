// node sharp_photo.cjs <url> works|down  -> {"errors": [...]}
let chromium; try { ({ chromium } = require('playwright')); } catch (e) { process.exit(3); }
const [, , url, mode] = process.argv, errors = [];
const ok = (c, t) => { if (!c) errors.push(t); };
(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const g = await (await browser.newContext({ viewport: { width: 900, height: 600 } })).newPage();
  await g.addInitScript(() => localStorage.setItem('geo.tier.v1', 'high'));
  g.on('pageerror', (e) => errors.push(e.message));
  g.on('console', (m) => { if (/Content Security Policy/i.test(m.text())) errors.push('blocked by the page rules: ' + m.text().slice(0, 200)); });
  // the stand-in tile: left half EOX's open-sea blue, right half forest
  const tile = Buffer.from(await g.evaluate(() => { const c = Object.assign(document.createElement('canvas'), { width: 256, height: 256 }), x = c.getContext('2d');
    x.fillStyle = 'rgb(25,44,77)'; x.fillRect(0, 0, 128, 256); x.fillStyle = 'rgb(40,70,30)'; x.fillRect(128, 0, 128, 256); return c.toDataURL('image/jpeg', 1).split(',')[1]; }), 'base64');
  let asked = 0;
  await g.route((u) => u.hostname !== '127.0.0.1', (r) => {
    if (!r.request().url().startsWith('https://tiles.maps.eox.at/')) return r.abort();
    asked++; return r.fulfill({ status: mode === 'down' ? 503 : 200, contentType: 'image/jpeg', headers: { 'access-control-allow-origin': '*' }, body: mode === 'down' ? '' : tile });
  });
  await g.goto(url + '#globe', { waitUntil: 'load' });
  await g.waitForFunction(() => window.__map && __map.getLayer('b-hill') && __map.getLayer('b-sat'), null, { timeout: 40000 });
  await g.waitForTimeout(2500);
  const zoom = await g.evaluate(() => __map.getZoom());
  ok(zoom < 3 && asked === 0, `the sharp photo was asked for on the whole globe (zoom ${zoom.toFixed(1)}, ${asked} tiles)`);
  const go = async (z) => { await g.evaluate((q) => __map.jumpTo({ center: [10, 46], zoom: q }), z); await g.waitForTimeout(3500); };
  const has = () => g.evaluate(() => !!__map.getLayer('b-sharp'));
  const hill = () => g.evaluate(() => { const v = __map.getPaintProperty('b-hill', 'hillshade-exaggeration'); return v[v.indexOf(12) + 1]; });
  await go(5);
  if (mode === 'works') {
    ok(asked > 0 && await has(), 'zoomed in, the sharp photo was not asked for');
    const ids = await g.evaluate(() => __map.getStyle().layers.map((l) => l.id)), at = (n) => ids.indexOf(n);
    ok(at('b-sat') < at('b-sharp') && at('b-sharp') < at('b-res') && at('b-sharp') < at('b-hill') && at('b-sharp') < at('b-water'), 'the sharp photo is not between the old photo and the town areas: ' + ids.slice(0, 9));
    const credit = await g.evaluate(() => document.querySelector('.maplibregl-ctrl-attrib').textContent);
    ok(/EOxCloudless https:\/\/cloudless\.eox\.at by EOX IT Services GmbH \(Contains modified Copernicus Sentinel data 2021\)/.test(credit), 'the credit is not in the map corner: ' + credit);
    const hit = await g.evaluate(() => { const a = document.querySelector('.maplibregl-ctrl-attrib').getBoundingClientRect(); return [...document.querySelectorAll('.gctl button, #g-zs')].filter((b) => { const r = b.getBoundingClientRect(); return r.width && r.right > a.left && r.left < a.right && r.bottom > a.top && r.top < a.bottom; }).map((b) => b.id); });
    ok(!hit.length, 'the credits cover map buttons: ' + hit);
    const shot = (await g.screenshot()).toString('base64');
    const n = await g.evaluate(async (s) => { const i = new Image(); i.src = 'data:image/png;base64,' + s; await i.decode(); const c = Object.assign(document.createElement('canvas'), { width: i.width, height: i.height }), x = c.getContext('2d'); x.drawImage(i, 0, 0);
      const d = x.getImageData(0, 0, i.width, i.height).data, near = (k, t) => t.every((v, j) => Math.abs(d[k + j] - v) <= 9), o = { sea: 0, dark: 0, land: 0 };
      for (let k = 0; k < d.length; k += 4) { if (near(k, [27, 69, 126])) o.sea++; if (near(k, [37, 55, 86])) o.dark++; if (near(k, [51, 79, 41])) o.land++; } return o; }, shot);
    ok(n.sea > 40000 && n.dark < n.sea / 50, 'the open sea was not moved to the lighter blue: ' + JSON.stringify(n));
    ok(n.land > 40000, 'the land colour changed: ' + JSON.stringify(n));
    await g.evaluate(() => document.querySelector('#g-night').click()); await g.waitForTimeout(800);
    ok(!await has() && await hill() > 0.5, 'Day and night on: the sharp photo should go and the full shading come back');
    await g.evaluate(() => document.querySelector('#g-night').click()); await g.waitForTimeout(800);
    ok(await has() && await hill() < 0.3, 'Day and night off again: the sharp photo should return');
    ok(await g.evaluate(() => { const i = __map.getStyle().layers.map((l) => l.id); return i.indexOf('b-sharp') === i.indexOf('b-sat') + 1 && i.indexOf('b-sharp') < i.indexOf('b-res'); }), 'after Day and night, the photos came back above the town areas');
  } else {
    ok(asked >= 6, 'the test never reached the dead service: ' + asked);
    ok(!await has() && await hill() > 0.5, 'a dead photo service should bring back the old photo with full shading');
    const before = asked; await go(7);
    ok(asked === before, 'the dead service is still being asked after giving up: ' + (asked - before) + ' more');
    ok(await g.evaluate(() => !!__map.getLayer('b-sat')), 'the old photo is gone');
  }
  if (mode === 'works') for (const [w, h] of [[780, 390], [320, 640]]) { // a small phone, a Key Card open and the credits opened: the map buttons stay free
    const m = await (await browser.newContext({ viewport: { width: w, height: h }, isMobile: true, hasTouch: true })).newPage();
    await m.addInitScript(() => localStorage.setItem('geo.tier.v1', 'high'));
    await m.route((u) => u.hostname !== '127.0.0.1', (r) => (r.request().url().startsWith('https://tiles.maps.eox.at/') ? r.fulfill({ contentType: 'image/jpeg', headers: { 'access-control-allow-origin': '*' }, body: tile }) : r.abort()));
    await m.goto(url + '#globe', { waitUntil: 'load' });
    await m.waitForFunction(() => window.__app && window.__map && __map.getLayer('b-sharp'), null, { timeout: 40000 }); await m.evaluate(() => __app.select('Switzerland'));
    await m.waitForFunction(() => window.__map && __map.getLayer('b-sharp') && document.querySelector('.card.open'), null, { timeout: 40000 }); await m.waitForTimeout(3000);
    const over = await m.evaluate(() => { const c = document.querySelector('.maplibregl-ctrl-attrib'); c.classList.add('maplibregl-compact-show'); const a = c.getBoundingClientRect();
      if (!/EOxCloudless/.test(c.textContent)) return ['(no credit)'];
      return [...document.querySelectorAll('.gctl button')].filter((b) => { const r = b.getBoundingClientRect(); return r.width && r.right > a.left && r.left < a.right && r.bottom > a.top && r.top < a.bottom; }).map((b) => b.id || b.className); });
    ok(!over.length, `phone ${w}x${h}: the opened credits cover ${over}`);
  }
  await browser.close();
  console.log(JSON.stringify({ errors }));
})().catch((e) => { console.log(JSON.stringify({ errors: errors.concat('the run stopped: ' + e.message) })); process.exit(0); });
