// node night_ground.cjs <url> night|night-high|day-down  -> {"errors": [...]}
let chromium; try { ({ chromium } = require('playwright')); } catch (e) { process.exit(3); }
const [, , url, mode] = process.argv, errors = [];
const ok = (c, t) => { if (!c) errors.push(t); };
(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const g = await (await browser.newContext({ viewport: { width: 390, height: 640 }, isMobile: true, hasTouch: true })).newPage();
  await g.addInitScript((m) => { localStorage.setItem('geo.tier.v1', m === 'night-high' ? 'high' : 'medium'); localStorage.setItem('geo.3d.v1', '1'); localStorage.setItem('geo.night.v1', m === 'day-down' ? '0' : '1'); }, mode);
  g.on('pageerror', (e) => errors.push(e.message));
  // stand-in elevation tiles (flat ground at 10 m); every other outside server is off, so there is no river or lake in view
  const dem = Buffer.from(await g.evaluate(() => { const c = Object.assign(document.createElement('canvas'), { width: 256, height: 256 }), x = c.getContext('2d'); x.fillStyle = 'rgb(128,10,0)'; x.fillRect(0, 0, 256, 256); return c.toDataURL('image/png').split(',')[1]; }), 'base64');
  await g.route((u) => u.hostname !== '127.0.0.1', (r) => (/elevation-tiles-prod/.test(r.request().url())
    ? r.fulfill({ contentType: 'image/png', headers: { 'access-control-allow-origin': '*' }, body: dem }) : r.abort()));
  await g.goto(url + '#globe', { waitUntil: 'load' });
  await g.waitForFunction(() => window.__map && __map.getLayer('b-hill') && __map.getLayer('b-sat'), null, { timeout: 40000 });
  await g.waitForTimeout(1500);
  // how much of the picture is the sea blue that lies under the imagery (Munnar is far inland)
  const blue = async () => { const s = (await g.screenshot()).toString('base64');
    return g.evaluate(async (q) => { const i = new Image(); i.src = 'data:image/png;base64,' + q; await i.decode(); const c = Object.assign(document.createElement('canvas'), { width: i.width, height: i.height }), x = c.getContext('2d'); x.drawImage(i, 0, 0);
      const d = x.getImageData(0, 0, i.width, i.height).data; let n = 0; for (let k = 0; k < d.length; k += 4) if (Math.abs(d[k] - 23) < 14 && Math.abs(d[k + 1] - 55) < 14 && Math.abs(d[k + 2] - 92) < 14) n++; return Math.round(400 * n / d.length); }, s); };
  for (const z of [16.5, 17.6, 18.5]) {
    await g.evaluate((q) => __map.jumpTo({ center: [77.0603, 10.0866], zoom: q, pitch: 48, bearing: 40 }), z);
    let b = 100; for (let k = 0; k < 5 && b > 3; k++) { await g.waitForTimeout(2000); b = await blue(); } // a slow computer may need a few looks
    ok(b <= 3, `zoom ${z}: ${b}% of the ground is sea blue`);
  }
  ok(await g.evaluate(() => !!__map.getTerrain()), 'the raised ground was not on, so nothing was tested');
  if (mode === 'night') { // switching Day and night off and on again close up keeps everything in place
    const ids = () => g.evaluate(() => __map.getStyle().layers.slice(0, 5).map((l) => l.id).join(' '));
    await g.evaluate(() => document.querySelector('#g-night').click()); const day = await ids();
    ok(/^b-bg b-sat b-sat-near b-sharp /.test(day), 'by day the layers are out of order: ' + day);
    await g.evaluate(() => document.querySelector('#g-night').click()); const night = await ids();
    ok(/^b-bg b-sat b-sat-near o-land-c/.test(night), 'by night the layers are out of order: ' + night);
  }
  await browser.close();
  console.log(JSON.stringify({ errors }));
})().catch((e) => { console.log(JSON.stringify({ errors: errors.concat(String(e)) })); process.exit(0); });
