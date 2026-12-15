// Used by test_offline.py and Test/tasks/keep-running-offline: node offline_smoke.cjs <url> [practice].
// Opens the page with every request to another server blocked (as if offline, or every outside service down), visits
// each view at desktop and phone sizes, and prints one JSON line: {"errors": [...], "hosts": {host: count}, "practice": {...}}.
// Exit code 3 when Playwright is not installed (the test is then skipped).
let chromium;
try { ({ chromium } = require('playwright')); } catch (e) { process.exit(3); }
(async () => {
  const url = process.argv[2], checkPractice = process.argv[3] === 'practice', errors = [], hosts = {}, out = {};
  const local = new URL(url).host;
  const browser = await chromium.launch();
  const sizes = [['desktop', { viewport: { width: 1366, height: 850 } }],
                 ['phone', { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }]];
  for (const [label, opts] of sizes) {
    const page = await browser.newPage(opts);
    await page.route('**/*', (r) => {
      const u = new URL(r.request().url());
      if (u.host === local || u.protocol === 'data:' || u.protocol === 'blob:') return r.continue();
      hosts[u.hostname] = (hosts[u.hostname] || 0) + 1;
      return r.abort('internetdisconnected');
    });
    page.on('pageerror', (e) => errors.push(label + ': ' + (e && e.message || String(e))));
    await page.goto(url, { waitUntil: 'load', timeout: 60000 });
    await page.waitForTimeout(4000);
    for (const v of ['#study', '#look-alikes', '#practice', '#globe']) {
      await page.evaluate((h) => { location.hash = h; }, v);
      await page.waitForTimeout(1200);
      if (v === '#practice' && checkPractice) {
        await page.waitForSelector('.pl-paused', { timeout: 10000 }).catch(() => {});
        out[label] = await page.evaluate(() => ({
          paused: !!document.querySelector('.pl-q .pl-paused'),
          noAnswers: !document.querySelector('.pl-q .pl-o'),
          retry: !!document.querySelector('.pl-paused .pl-retry'),
          notice: !!document.querySelector('.pk-down:not([hidden])'),
        }));
        const n = await page.$('.pl-paused .pl-retry');
        if (n) { await n.click(); await page.waitForSelector('.pl-paused', { timeout: 10000 }).catch(() => {}); out[label].stillPausedAfterRetry = !!(await page.$('.pl-q .pl-paused')); }
      }
    }
    await page.close();
  }
  await browser.close();
  console.log(JSON.stringify({ errors, hosts, practice: out }));
})().catch((e) => { console.log(JSON.stringify({ errors: ['browser run failed: ' + e.message], hosts: {}, practice: {} })); });
