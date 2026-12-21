// Used by ui_review.py (workflow.md Rule 7A). Two modes:
//
//   node ui_shots.cjs <url> <out dir>
//     Screenshots desktop (1366x850) and phone (390x844), light and dark, on Study, Look-alikes, Practice and Globe,
//     and runs text checks on each screen: script errors, sideways overflow, text contrast (WCAG AA), touch targets
//     under 24x24 px on the phone, buttons and links with no name, images with no alt text.
//     Prints one JSON line: {"shots": [...], "checks": {"<shot>": [...problems]}, "maps": {"<shot>": {cell, cols, bits}}, "errors": [...]}.
//
//   node ui_shots.cjs --diff <main dir> <task dir> <out dir> [maps.json]
//     Compares each pair of same-named screenshots pixel by pixel. Changes where the map itself shows (the 8 px grid in
//     maps.json, from either side) are counted apart, as mapPct, because map labels and tiles vary a little between runs.
//     For a pair that differs it writes <out dir>/<name>-diff.png (main faded, changed pixels red, map changes orange) and small JPEG copies for the report page
//     (<out dir>/<name>-task.jpg, -main.jpg, -diff.jpg). Prints one JSON line: {"<shot name>": {"pct", "mapPct", "box", "w", "h"}}.
//
// The page runs with a fixed random seed and reduced motion, so the same code gives the same pictures each time.
// Exit code 3 when Playwright is missing.
let chromium;
try { ({ chromium } = require('playwright')); } catch (e) { process.exit(3); }
const fs = require('fs');
const path = require('path');

// The checks, run inside the page. Each problem is a short sentence without positions, so the same problem on main
// and in the task copy reads the same and can be told apart from a new one.
function pageChecks(isPhone) {
  const out = new Set();
  const vis = (el) => {
    const r = el.getBoundingClientRect(), s = getComputedStyle(el);
    return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none' && +s.opacity !== 0 &&
      r.bottom > 0 && r.right > 0 && r.top < innerHeight && r.left < innerWidth && !el.closest('[hidden],[aria-hidden="true"],[inert]') &&
      !clipped(el, r);
  };
  // hidden by a parent that cuts off its overflow (a collapsed panel), or covered by something else at its centre
  const clipped = (el, r) => {
    for (let e = el.parentElement; e && e !== document.body; e = e.parentElement) {
      const s = getComputedStyle(e);
      if (s.overflow !== 'visible' || s.overflowX !== 'visible' || s.overflowY !== 'visible') {
        const q = e.getBoundingClientRect();
        if (r.right <= q.left + 1 || r.left >= q.right - 1 || r.bottom <= q.top + 1 || r.top >= q.bottom - 1) return true;
      }
    }
    const x = Math.min(innerWidth - 1, Math.max(0, r.left + r.width / 2)), y = Math.min(innerHeight - 1, Math.max(0, r.top + r.height / 2));
    const top = document.elementFromPoint(x, y);
    return !!top && top !== el && !el.contains(top) && !top.contains(el);
  };
  const name = (el) => {
    let s = el.tagName.toLowerCase();
    if (el.id) return s + '#' + el.id;
    const c = [...el.classList].slice(0, 2).join('.');
    return c ? s + '.' + c : s;
  };
  const where = (el) => { const p = el.parentElement; return (p ? name(p) + ' > ' : '') + name(el); };
  const rgba = (c) => { const m = c.match(/rgba?\(([^)]+)\)/); if (!m) return null; const v = m[1].split(/[ ,/]+/).filter(Boolean).map(parseFloat); return [v[0], v[1], v[2], v.length > 3 ? v[3] : 1]; };
  const lum = ([r, g, b]) => { const f = (x) => { x /= 255; return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4); }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
  const blend = (top, under) => { const a = top[3]; return [0, 1, 2].map((i) => top[i] * a + under[i] * (1 - a)).concat(1); };
  // the solid colour behind an element, or null when a picture, gradient, map or see-through layer is in the way
  const bgOf = (el) => {
    const layers = [];
    for (let e = el; e; e = e.parentElement) {
      const s = getComputedStyle(e);
      if (s.backgroundImage !== 'none' || s.backdropFilter && s.backdropFilter !== 'none' || e.tagName === 'CANVAS' || e.tagName === 'IMG' || e.tagName === 'VIDEO') return null;
      const c = rgba(s.backgroundColor);
      if (c && c[3] > 0) { layers.push(c); if (c[3] >= 1) break; }
    }
    if (!layers.length || layers[layers.length - 1][3] < 1) return null;
    let col = layers.pop();
    while (layers.length) col = blend(layers.pop(), col);
    return col;
  };
  if (document.documentElement.scrollWidth > innerWidth + 1) out.add('page scrolls sideways: content is ' + document.documentElement.scrollWidth + ' px wide in a ' + innerWidth + ' px window');
  let low = 0;
  for (const el of document.querySelectorAll('body *')) {
    if (low >= 25) break;
    const own = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim().length > 1);
    if (!own || !vis(el) || ['SCRIPT', 'STYLE', 'NOSCRIPT', 'OPTION'].includes(el.tagName)) continue;
    const s = getComputedStyle(el), fg = rgba(s.color), bg = bgOf(el);
    if (!fg || !bg) continue;
    const c = fg[3] < 1 ? blend(fg, bg) : fg;
    const L1 = lum(c), L2 = lum(bg), ratio = (Math.max(L1, L2) + 0.05) / (Math.min(L1, L2) + 0.05);
    const px = parseFloat(s.fontSize), bold = parseInt(s.fontWeight, 10) >= 700, large = px >= 24 || (bold && px >= 18.66);
    const need = large ? 3 : 4.5;
    if (ratio < need) {
      low++;
      out.add(`low text contrast ${ratio.toFixed(1)}:1 (needs ${need}:1) at ${where(el)}: "${el.textContent.trim().slice(0, 40)}"`);
    }
  }
  const controls = 'button, a[href], input:not([type=hidden]), select, textarea, [role=button], [role=tab], [role=link], [role=checkbox], [role=switch]';
  for (const el of document.querySelectorAll(controls)) {
    if (!vis(el)) continue;
    const r = el.getBoundingClientRect();
    const label = (el.getAttribute('aria-label') || el.getAttribute('title') || el.textContent || '').trim() ||
      (el.getAttribute('aria-labelledby') || '').split(' ').map((id) => (document.getElementById(id) || {}).textContent || '').join('').trim() ||
      [...el.querySelectorAll('img[alt]')].map((i) => i.alt).join('').trim() ||
      (el.labels && [...el.labels].map((l) => l.textContent).join('').trim()) || (el.placeholder || '').trim();
    if (!label) out.add('control with no name for screen readers: ' + where(el));
    // inline links inside a sentence are exempt from the size rule (WCAG 2.5.8)
    const inline = el.tagName === 'A' && getComputedStyle(el).display === 'inline';
    if (isPhone && !inline && (r.width < 24 || r.height < 24)) out.add(`touch target under 24x24 px: ${where(el)} "${label.slice(0, 30)}" (${Math.round(r.width)}x${Math.round(r.height)})`);
  }
  for (const img of document.querySelectorAll('img')) if (vis(img) && !img.hasAttribute('alt')) out.add('image with no alt text: ' + where(img));
  return [...out];
}

async function shoot(url, out) {
  const shots = [], errors = [], checks = {}, maps = {};
  const browser = await chromium.launch();
  const sizes = [['desktop', { viewport: { width: 1366, height: 850 } }],
                 ['phone', { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }]];
  for (const [size, opts] of sizes) {
    for (const scheme of ['light', 'dark']) {
      const page = await browser.newPage({ ...opts, colorScheme: scheme, reducedMotion: 'reduce', deviceScaleFactor: 1 });
      await page.addInitScript(() => { let a = 20261221; Math.random = () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; });
      let viewErrors = [];
      page.on('pageerror', (e) => viewErrors.push('script error: ' + ((e && e.message) || String(e)).slice(0, 200)));
      page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|net::ERR/.test(m.text())) viewErrors.push('console error: ' + m.text().slice(0, 200)); });
      await page.goto(url, { waitUntil: 'load', timeout: 60000 });
      await page.waitForTimeout(4000);
      for (const v of ['study', 'look-alikes', 'practice', 'globe']) {
        await page.evaluate((h) => { location.hash = h; }, '#' + v);
        await page.waitForTimeout(1200);
        const name = `${size}-${scheme}-${v}.png`;
        await page.screenshot({ path: path.join(out, name) });
        shots.push(name);
        let found = [];
        try { found = await page.evaluate(pageChecks, size === 'phone'); } catch (e) { errors.push(name + ': checks did not run: ' + e.message); }
        checks[name] = [...new Set(viewErrors)].concat(found);
        // where the map is drawn: its labels and tiles can come out a little different on every run
        // an 8 px grid: 1 where the map itself is on top (not a panel or button drawn over it)
        maps[name] = await page.evaluate(() => {
          const cell = 8, cols = Math.ceil(innerWidth / cell), rows = Math.ceil(innerHeight / cell);
          let bits = '';
          for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
            const e = document.elementFromPoint(Math.min(innerWidth - 1, x * cell + 4), Math.min(innerHeight - 1, y * cell + 4));
            bits += e && (e.tagName === 'CANVAS' || e.closest('.maplibregl-map,.maplibregl-canvas-container')) && !e.closest('button,a,[role=button],.maplibregl-ctrl') ? '1' : '0';
          }
          return { cell, cols, bits };
        });
        errors.push(...viewErrors.map((e) => size + '/' + scheme + '/' + v + ': ' + e));
        viewErrors = [];
      }
      await page.close();
    }
  }
  await browser.close();
  return { shots, checks, maps, errors };
}

async function diff(mainDir, taskDir, out, mapsFile) {
  const maps = mapsFile && fs.existsSync(mapsFile) ? JSON.parse(fs.readFileSync(mapsFile, 'utf8')) : {};
  const browser = await chromium.launch();
  const page = await browser.newPage();
  const res = {};
  fs.mkdirSync(out, { recursive: true });
  const names = fs.readdirSync(taskDir).filter((n) => n.endsWith('.png') && fs.existsSync(path.join(mainDir, n))).sort();
  for (const n of names) {
    const a = 'data:image/png;base64,' + fs.readFileSync(path.join(mainDir, n)).toString('base64');
    const b = 'data:image/png;base64,' + fs.readFileSync(path.join(taskDir, n)).toString('base64');
    const r = await page.evaluate(async ([a, b, rects]) => {
      const load = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
      const [ia, ib] = await Promise.all([load(a), load(b)]);
      const w = Math.max(ia.width, ib.width), h = Math.max(ia.height, ib.height);
      const ctx = (img) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.drawImage(img, 0, 0); return [c, x]; };
      const [, xa] = ctx(ia), [cb, xb] = ctx(ib);
      const da = xa.getImageData(0, 0, w, h).data, db = xb.getImageData(0, 0, w, h).data;
      const [cd, xd] = ctx(ia);
      const out = xd.getImageData(0, 0, w, h), o = out.data;
      let changed = 0, onMap = 0, x0 = w, y0 = h, x1 = -1, y1 = -1;
      const inMap = (x, y) => rects.some((m) => m.bits[((y / m.cell) | 0) * m.cols + ((x / m.cell) | 0)] === '1');
      for (let i = 0, p = 0; i < da.length; i += 4, p++) {
        const d = Math.max(Math.abs(da[i] - db[i]), Math.abs(da[i + 1] - db[i + 1]), Math.abs(da[i + 2] - db[i + 2]));
        if (d > 32 && rects.length && inMap(p % w, (p / w) | 0)) { onMap++; o[i] = 240; o[i + 1] = 160; o[i + 2] = 40; o[i + 3] = 255; }
        else if (d > 32) {
          changed++; o[i] = 230; o[i + 1] = 30; o[i + 2] = 40; o[i + 3] = 255;
          const x = p % w, y = (p / w) | 0; if (x < x0) x0 = x; if (y < y0) y0 = y; if (x > x1) x1 = x; if (y > y1) y1 = y;
        } else { const g = (da[i] + da[i + 1] + da[i + 2]) / 3; o[i] = o[i + 1] = o[i + 2] = 255 - (255 - g) * 0.3; o[i + 3] = 255; }
      }
      const pct = (100 * changed) / (w * h), mapPct = (100 * onMap) / (w * h);
      if (!changed && !onMap) return { pct: 0, mapPct: 0, box: null, w, h };
      xd.putImageData(out, 0, 0);
      const small = (c) => { const s = Math.min(1, 700 / w), t = document.createElement('canvas'); t.width = Math.round(w * s); t.height = Math.round(h * s); t.getContext('2d').drawImage(c, 0, 0, t.width, t.height); return t.toDataURL('image/jpeg', 0.72); };
      const [cm] = ctx(ia);
      return { pct, mapPct, box: changed ? [x0, y0, x1 - x0 + 1, y1 - y0 + 1] : null, w, h, diff: cd.toDataURL('image/png'), jt: small(cb), jm: small(cm), jd: small(cd) };
    }, [a, b, [(maps.task || {})[n], (maps.main || {})[n]].filter(Boolean)]);
    const save = (file, url) => fs.writeFileSync(path.join(out, file), Buffer.from(url.split(',')[1], 'base64'));
    if (r.diff) {
      const stem = n.replace(/\.png$/, '');
      save(stem + '-diff.png', r.diff); save(stem + '-task.jpg', r.jt); save(stem + '-main.jpg', r.jm); save(stem + '-diff.jpg', r.jd);
    }
    res[n] = { pct: +r.pct.toFixed(3), mapPct: +r.mapPct.toFixed(3), box: r.box, w: r.w, h: r.h };
  }
  await browser.close();
  return res;
}

(async () => {
  const a = process.argv.slice(2);
  if (a[0] === '--diff') console.log(JSON.stringify(await diff(a[1], a[2], a[3], a[4])));
  else console.log(JSON.stringify(await shoot(a[0], a[1])));
})().catch((e) => {
  console.log(JSON.stringify(process.argv[2] === '--diff' ? { error: 'diff failed: ' + e.message } : { shots: [], checks: {}, errors: ['browser run failed: ' + e.message] }));
});
