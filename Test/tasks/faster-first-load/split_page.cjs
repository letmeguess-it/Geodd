// Used by test_split_page.py: node split_page.cjs <url> <desktop|phone|nogl|broken>. Prints one JSON line {"errors": [...]}.
let chromium; try { ({chromium} = require('playwright')); } catch (e) { process.exit(3); }
(async () => {
  const [, , url, mode] = process.argv, bad = [], got = [];
  const browser = await chromium.launch({args: mode === 'nogl' ? ['--disable-gpu', '--disable-software-rasterizer', '--disable-webgl'] : ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist']});
  const page = await browser.newPage(mode === 'phone' ? {viewport: {width: 390, height: 844}, isMobile: true, hasTouch: true} : {viewport: {width: 1366, height: 850}});
  page.on('pageerror', (e) => bad.push('script error: ' + (e.stack || e.message).slice(0, 300)));
  const host = new URL(url).host; let broken = mode === 'broken';
  await page.route('**/*', (r) => { const u = new URL(r.request().url());
    if (u.host === 'photon.komoot.io') return r.fulfill({json: {features: [{properties: {name: 'Tyrol', countrycode: 'AT', type: 'state', osm_value: 'administrative', country: 'Austria'}, geometry: {coordinates: [11.4, 47.2]}}]}});
    if (u.host !== host) return u.protocol.startsWith('http') ? r.abort() : r.continue();
    if (broken && /geo\/(borders|towns)\//.test(u.pathname)) return r.abort();
    const m = u.pathname.match(/shared\/geo\/(.+)$/); if (m) got.push(m[1]); return r.continue(); });
  const until = (f, a, what, ms = 20000) => page.waitForFunction(f, a, {timeout: ms}).catch(() => { bad.push('never happened: ' + what); });
  const S = () => page.evaluate(() => { const {S, view} = window.__app; return {sel: S.sel, r: S.hp && S.hp.regions, t: S.hp && S.hp.towns, map: !!view.map}; });
  await page.goto(url + (mode === 'nogl' || mode === 'broken' ? '#globe' : '#globe'), {waitUntil: 'load'});
  await until(() => window.__app && window.__app.view, null, 'the globe opened');
  if (mode !== 'nogl') await until(() => window.__globeReady, null, 'the map was ready');
  await page.waitForTimeout(mode === 'desktop' ? 6000 : 1000);
  const start = got.filter((f) => /^(geo\.js|places|borders|towns)/.test(f)); if (start.length) bad.push('fetched before anything was opened: ' + start);
  if (mode === 'nogl') { if ((await S()).map) bad.push('WebGL was on, so the drawn globe was not tested'); await page.evaluate(() => window.__app.select('India')); }
  else await page.evaluate(() => { const m = window.__app.view.map; m.fire('click', {point: m.project([78.5, 11]), lngLat: {lng: 78.5, lat: 11}, originalEvent: {shiftKey: false}}); });
  if (mode === 'broken') { // no country file arrives: the card still opens, and a later try works
    await page.waitForTimeout(1500); if ((await S()).sel !== 'India') bad.push('the country did not open without its border file');
    broken = false; await page.waitForTimeout(15500); await page.evaluate(() => window.__app.select('India'));
  }
  await until(() => !window.__app.GEO.isLite('India') && window.__app.GEO.regionAt('India', [78.5, 11]), null, "India's regions arrived");
  if (mode === 'desktop' || mode === 'phone') {
    await until(() => window.__app.S.hp && window.__app.S.hp.regions.length === 1, null, 'the state under the click was picked');
    if (got.some((f) => f.startsWith('places'))) bad.push('a click on the map fetched the town list');
  }
  if (!got.includes('borders/IN.js')) bad.push("India's border file was not fetched");
  // a town, by name
  await page.evaluate(() => { location.hash = '#globe?q=Innsbruck'; });
  await until(() => window.TOWNS && window.__app.S.hp && window.__app.S.hp.towns.length === 1 && Number.isFinite(window.TOWNS.x[window.__app.S.hp.towns[0]]), null, 'Innsbruck was found with its position', 40000);
  if (mode === 'desktop') {
    await until(() => { const c = window.__app.view.map.getCenter(); return Math.hypot(c.lng - 11.5, c.lat - 47.2) < 1; }, null, 'the map flew to Innsbruck');
    // a state from the map search: selected as our region (its outline fetched when needed)
    await page.evaluate(() => { location.hash = '#globe'; }); await page.waitForTimeout(300);
    await page.fill('#sq', 'Tyrol'); await page.waitForSelector('#ssug .ty-map'); await page.waitForTimeout(400); await page.click('#ssug li');
    await until(() => window.__app.S.sel === 'Austria' && window.__app.S.hp && window.__app.S.hp.regions.length === 1, null, 'the state from the map search was selected');
  }
  const masters = got.filter((f) => f === 'geo.js' || f === 'places.js'); if (masters.length) bad.push('the page still fetches ' + masters);
  if (new Set(got).size !== got.length && mode !== 'broken') bad.push('fetched twice: ' + got.filter((f, i) => got.indexOf(f) !== i));
  await browser.close(); console.log(JSON.stringify({errors: bad}));
})().catch((e) => { console.log(JSON.stringify({errors: ['browser run failed: ' + e.message]})); process.exit(0); });
