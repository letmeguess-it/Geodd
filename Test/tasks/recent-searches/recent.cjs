// recent searches on the globe search box (shared/engine/recent.js + desktop/app.js); prints {"errors":[...]}
const base = process.argv[2], errors = [];
let chromium; try { ({chromium} = require('playwright')); } catch (e) { process.exit(3); }
const KEY = 'geo.recent.v1';
(async () => {
  const b = await chromium.launch();
  const c = await b.newContext({viewport: {width: 1300, height: 800}});
  await c.route(/plonkit\.net|openfreemap|komoot|amazonaws/, (r) => r.abort());
  const p = await c.newPage(); p.on('pageerror', (e) => errors.push('script error: ' + e.message));
  const rows = () => p.$$eval('#ssug li', (l) => l.map((x) => (x.classList.contains('clr') ? 'CLEAR' : x.querySelector('.k') ? x.querySelector('.k').textContent : '')));
  const stored = () => p.evaluate((k) => JSON.parse(localStorage.getItem(k) || '[]'), KEY);
  await p.goto(base + '#globe'); await p.waitForTimeout(2500);
  try { await p.click('.land-x', {timeout: 1000}); } catch (e) { /* no start screen */ }
  await p.click('#sq'); await p.waitForTimeout(300);
  if ((await rows()).length) errors.push('a fresh visit shows suggestions in the empty box');
  for (const t of ['Kerala', 'Japan']) {
    await p.fill('#sq', ''); await p.type('#sq', t, {delay: 20}); await p.waitForTimeout(700);
    const li = await p.$('#ssug li'); if (!li) { errors.push(`no suggestion for ${t}`); continue; } await li.click(); await p.waitForTimeout(700);
  }
  const s1 = await stored();
  if (s1.map((e) => e.k).join(',') !== 'Japan,Kerala') errors.push('stored after picking Kerala then Japan: ' + JSON.stringify(s1.map((e) => e.k)));
  if (JSON.stringify(s1).includes('"place"')) errors.push('internal place data was stored');
  await p.fill('#sq', ''); await p.click('#sq'); await p.waitForTimeout(300); // after picking a country the box empties itself
  let r = await rows();
  if (r.join(',') !== 'Japan,Kerala,CLEAR') errors.push('empty box shows ' + JSON.stringify(r));
  await p.click('#ssug li.rec >> nth=1'); await p.waitForTimeout(900);
  if (await p.inputValue('#sq') !== 'Kerala') errors.push('picking the recent Kerala did not search for it');
  if ((await stored())[0].k !== 'Kerala') errors.push('a recent search picked again did not move to the top');
  if ((await stored()).length !== 2) errors.push('picking a recent search again made a copy');
  await p.fill('#sq', ''); await p.click('#sq'); await p.waitForTimeout(300);
  await p.click('#ssug li.rec >> nth=0 >> .rm'); await p.waitForTimeout(300);
  if ((await stored()).map((e) => e.k).join() !== 'Japan') errors.push('✕ did not remove the entry');
  if ((await rows()).join() !== 'Japan,CLEAR') errors.push('after ✕ the list shows ' + JSON.stringify(await rows()));
  await p.keyboard.press('ArrowDown'); await p.keyboard.press('Delete'); await p.waitForTimeout(300);
  if ((await stored()).length) errors.push('Delete on a marked recent search did not remove it');
  // the cap, a map place replayed, Clear, and broken data
  await p.evaluate((k) => localStorage.setItem(k, JSON.stringify(Array.from({length: 12}, (_, i) => ({type: 'country', k: 'C' + i, cs: ['JP']})))), KEY);
  await p.evaluate(() => window.RECENT.add({type: 'country', k: 'Japan', cs: ['JP']}));
  if ((await stored()).length !== 8) errors.push('more than 8 recent searches kept');
  await p.evaluate((k) => localStorage.setItem(k, JSON.stringify([{type: 'map', k: 'Golden Gate Bridge', m: 'bridge · San Francisco', cs: ['US'], ll: [-122.4786, 37.8199], zoom: 15, pt: 'other', ov: 'bridge'}])), KEY);
  await p.fill('#sq', ''); await p.click('body', {position: {x: 5, y: 790}}); await p.click('#sq'); await p.waitForTimeout(300);
  await p.click('#ssug li.rec >> nth=0'); await p.waitForTimeout(900);
  if (!/Golden Gate Bridge/.test(await p.textContent('#sres'))) errors.push('a recent map place did not show again');
  await p.fill('#sq', ''); await p.click('body', {position: {x: 5, y: 790}}); await p.click('#sq'); await p.waitForTimeout(300);
  await p.click('#ssug li.clr'); await p.waitForTimeout(300);
  if (await p.evaluate((k) => localStorage.getItem(k), KEY) !== null) errors.push('Clear recent searches left data behind');
  if (!(await p.$eval('#ssug', (u) => u.hidden))) errors.push('the list stayed open after Clear');
  await p.evaluate((k) => localStorage.setItem(k, '{not json'), KEY);
  await p.reload(); await p.waitForTimeout(2000); await p.click('#sq'); await p.waitForTimeout(300);
  if ((await rows()).length) errors.push('broken stored data showed rows');
  await b.close();
  console.log(JSON.stringify({errors}));
})().catch((e) => { console.log(JSON.stringify({errors: ['crash: ' + e.message]})); });
