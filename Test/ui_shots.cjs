// Used by ui_review.py: node ui_shots.cjs <url> <out dir>. Takes the screenshots the UI Reviewer looks at:
// desktop (1366x850) and phone (390x844), light and dark, on Study, Look-alikes, Practice and Globe.
// Prints one JSON line: {"shots": [...file names], "errors": [...]}. Exit code 3 when Playwright is missing.
let chromium;
try { ({ chromium } = require('playwright')); } catch (e) { process.exit(3); }
const path = require('path');
(async () => {
  const [url, out] = process.argv.slice(2), shots = [], errors = [];
  const browser = await chromium.launch();
  const sizes = [['desktop', { viewport: { width: 1366, height: 850 } }],
                 ['phone', { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }]];
  for (const [size, opts] of sizes) {
    for (const scheme of ['light', 'dark']) {
      const page = await browser.newPage({ ...opts, colorScheme: scheme, deviceScaleFactor: 1 });
      page.on('pageerror', e => errors.push(size + '/' + scheme + ': ' + (e && e.message || String(e))));
      await page.goto(url, { waitUntil: 'load', timeout: 60000 });
      await page.waitForTimeout(4000);
      for (const v of ['study', 'look-alikes', 'practice', 'globe']) {
        await page.evaluate(h => { location.hash = h; }, '#' + v);
        await page.waitForTimeout(1200);
        const name = `${size}-${scheme}-${v}.png`;
        await page.screenshot({ path: path.join(out, name) });
        shots.push(name);
      }
      await page.close();
    }
  }
  await browser.close();
  console.log(JSON.stringify({ shots, errors }));
})().catch(e => { console.log(JSON.stringify({ shots: [], errors: ['browser run failed: ' + e.message] })); });
