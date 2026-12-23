// Opens the Key Cards on desktop and phone (Plonk It blocked: only our own photo has to load) and prints a JSON list of problems.
let chromium;
try { ({ chromium } = require('playwright')); } catch (e) { process.exit(3); }
(async () => {
  const base = process.argv[2], bad = [], b = await chromium.launch();
  const one = async (name, vp) => {
    const p = await (await b.newContext(vp)).newPage(), say = (m) => bad.push(name + ': ' + m);
    p.on('pageerror', (e) => say('script error ' + e.message));
    await p.route((u) => u.hostname !== '127.0.0.1', (r) => r.abort());
    const open = async (code, cat) => {
      await p.goto('about:blank'); await p.goto(base + '#globe/' + code);
      await p.waitForSelector('#pkt-' + cat, { state: 'attached', timeout: 30000 });
      await p.evaluate((k) => document.getElementById('pkt-' + k).click(), cat);
      await p.waitForSelector('#pkt-' + cat + '[aria-selected="true"]', { state: 'attached' });
    };
    await open('de', 'plate'); await p.waitForTimeout(800);
    const de = await p.evaluate(() => ({ n: document.querySelectorAll('.pk-ph').length, foot: document.querySelector('.pk-cr').textContent, more: document.querySelector('.pk-hd a').href,
      ph: [...document.querySelectorAll('.pk-ph')].map((a) => ({ src: a.querySelector('img').getAttribute('src'), w: a.querySelector('img').naturalWidth, to: a.getAttribute('href') || a.dataset.href, lab: a.getAttribute('aria-label') })) }));
    if (de.n !== 2) say('Germany shows ' + de.n + ' plate photos, expected 2');
    if (de.ph[0].src !== 'shared/data/photos/de-plate.webp' || de.ph[0].w !== 600) say('our plate photo is not first or did not load: ' + JSON.stringify(de.ph[0]));
    if (!/^https:\/\/commons\.wikimedia\.org\//.test(de.ph[0].to) || !/Wikimedia Commons, opens/.test(de.ph[0].lab)) say('plate photo does not open Wikimedia Commons');
    if (!/plonkit\.net\/germany#aFr3$/.test(de.ph[1].to) || !/Plonk It, opens/.test(de.ph[1].lab)) say('crests no longer link to Plonk It');
    if (!/plonkit\.net/.test(de.more)) say('"On Plonk It" does not open Plonk It');
    if (!/Plate photo: Mhi, Wikimedia Commons, public domain\. Photos and notes: Plonk It/.test(de.foot)) say('credit line: ' + de.foot);
    for (const [code, cat, words] of [['gt', 'bollard', 'two black stripes'], ['ls', 'bollard', 'Nyakosoba'], ['ad', 'pole', 'snow poles'], ['mk', 'pole', 'Greek lamps']]) {
      await open(code, cat);
      const t = await p.evaluate(() => ({ s: document.querySelector('#pkp').textContent, f: document.querySelector('.pk-cr').textContent }));
      if (!t.s.includes(words)) say(code + ' note not shown');
      if (!t.f.startsWith('Photos and notes: Plonk It')) say(code + ' credit line changed: ' + t.f);
    }
    await p.goto('about:blank'); await p.goto(base + '#look-alikes'); await p.waitForSelector('.tw-cr', { state: 'attached' });
    const cr = await p.evaluate(() => document.querySelector('.tw-cr').textContent);
    if (!/Germany's plate photo: Mhi, Wikimedia Commons, public domain\.$/.test(cr)) say('Look-alikes credit line: ' + cr);
    // the same photo and credit everywhere else it can appear: a comparison, a Practice question and its tooltip
    const other = await p.evaluate(() => new Promise((ok) => pkLoad('DE', () => { const c = BYC.get('DE'); ok({ cmp: cmpPhoto(c, 'plate'), quiz: cmpPhoto(c, 'plate', false), tip: pkTip(c, 'plate'), boll: pkTip(c, 'bollard') }); })));
    if (!/de-plate\.webp/.test(other.cmp) || !/commons\.wikimedia/.test(other.cmp)) say('Compare does not use the plate photo');
    if (!/Photo: Mhi, Wikimedia Commons/.test(other.quiz) || !/Photo: Mhi, Wikimedia Commons/.test(other.tip)) say('plate credit missing in Practice or the tooltip');
    if (!/Plonk It contributors/.test(other.boll)) say('bollard tooltip lost its Plonk It credit');
  };
  await Promise.all([one('desktop', { viewport: { width: 1440, height: 900 } }), one('phone', { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })]);
  await b.close(); console.log(JSON.stringify(bad));
})().catch((e) => { console.error(e.stack); process.exit(1); });
