// Used by test_page_smoke.py: node page_smoke.cjs <url>. Prints one JSON line: {"errors": [...]}.
// Exit code 3 when Playwright is not installed (the test is then skipped).
let chromium;
try { ({ chromium } = require('playwright')); } catch (e) { process.exit(3); }
(async () => {
  const url = process.argv[2], errors = [];
  const browser = await chromium.launch();
  const sizes = [['desktop', { viewport: { width: 1366, height: 850 } }],
                 ['phone', { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }]];
  for (const [label, opts] of sizes) {
    const page = await browser.newPage(opts);
    page.on('pageerror', e => errors.push(label + ': ' + (e && e.message || String(e))));
    await page.goto(url, { waitUntil: 'load', timeout: 60000 });
    await page.waitForTimeout(4000);
    for (const v of ['#study', '#look-alikes', '#practice', '#globe']) {
      await page.evaluate(h => { location.hash = h; }, v);
      await page.waitForTimeout(800);
    }
    await page.close();
  }
  await browser.close();
  console.log(JSON.stringify({ errors }));
})().catch(e => { console.log(JSON.stringify({ errors: ['browser run failed: ' + e.message] })); });
