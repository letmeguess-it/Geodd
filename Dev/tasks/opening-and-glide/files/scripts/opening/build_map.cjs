// The travellers' paper map (opening screen): the whole world, equirectangular, drawn from the site's own country shapes.
// node scripts/opening/build_map.cjs <address of the running site> <out.png>      (needs Playwright; the site served by any static server)
// The same picture is wrapped on the paper in Blender (travellers.py) and on the curling map in the browser (draw.js).
const { chromium } = require('playwright'), fs = require('fs');
(async () => {
  const [, , site, out] = process.argv, b = await chromium.launch(), g = await b.newPage({ viewport: { width: 800, height: 600 } });
  await g.goto(site + 'index.html', { waitUntil: 'commit' });
  await g.setContent('<body></body>');
  for (const f of ['shared/geo/world.js', 'shared/geo/geo_lite.js', 'shared/engine/globe.js']) await g.addScriptTag({ url: site + f });
  const png = await g.evaluate(() => {
    const W = 4096, H = 2048, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
    const WT = new FastGlobe.Topo(WORLD_TOPO), UT = new FastGlobe.Topo(UNIT_TOPO);
    const px = (lon) => (lon + 180) / 360 * W, py = (lat) => (90 - lat) / 180 * H;
    x.fillStyle = '#f7e9cb'; x.fillRect(0, 0, W, H);
    // paper: soft blotches and fibres
    let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 260; i++) { const r = 60 + rnd() * 260, a = rnd() * W, e = rnd() * H, gr = x.createRadialGradient(a, e, 0, a, e, r); gr.addColorStop(0, `rgba(205,160,95,${.035 + rnd() * .04})`); gr.addColorStop(1, 'rgba(205,160,95,0)'); x.fillStyle = gr; x.fillRect(a - r, e - r, 2 * r, 2 * r); }
    x.strokeStyle = 'rgba(38,110,112,.26)'; x.lineWidth = 3; x.beginPath(); // the grid, every 20 degrees
    for (let l = -160; l < 180; l += 20) { x.moveTo(px(l), 0); x.lineTo(px(l), H); } for (let l = -60; l < 90; l += 20) { x.moveTo(0, py(l)); x.lineTo(W, py(l)); } x.stroke();
    const by = new Map(); UT.objects.u.geometries.forEach((q) => { const k = q.properties.c; by.set(k, (by.get(k) || []).concat(q)); }); // the covered countries are in geo_lite.js, the others in world.js
    const boxes = [];
    const shapes = [...WT.objects.w.geometries.map((q) => [WT, [q]]), ...[...by.values()].map((q) => [UT, q])].map(([T, q]) => {
      const p = new Path2D(), sh = T.shape(q), bx = [1e9, 1e9, -1e9, -1e9, q[0].properties.c]; boxes.push(bx);
      for (const ring of sh.rings) { const pts = T.ringCoords(ring, T.TOP); if (pts.length < 4) continue; let prev = null, off = 0; pts.forEach((v, i) => { let lon = v[0]; if (prev !== null) { if (lon + off - prev > 180) off -= 360; else if (lon + off - prev < -180) off += 360; } lon += off; prev = lon; bx[0] = Math.min(bx[0], lon); bx[1] = Math.min(bx[1], v[1]); bx[2] = Math.max(bx[2], lon); bx[3] = Math.max(bx[3], v[1]); i ? p.lineTo(px(lon), py(v[1])) : p.moveTo(px(lon), py(v[1])); }); p.closePath(); }
      return p;
    });
    const all = (f) => { for (const o of [0, -W, W]) { x.save(); x.translate(o, 0); shapes.forEach(f); x.restore(); } };
    x.lineJoin = 'round';
    for (const [w, col] of [[64, 'rgba(47,143,136,1)'], [57, '#f3e6c9'], [40, 'rgba(47,143,136,1)'], [32, '#eee4c8'], [20, '#2f8f88'], [10, '#2f8f88']]) { x.lineWidth = w; x.strokeStyle = col; all((p) => x.stroke(p)); } // ripples along the coasts
    const PAL = ['#efaa35', '#e4603f', '#2b8a83', '#ec9a83', '#93a94d', '#f3c76a'];
    const area = (b) => (b[2] - b[0]) * (b[3] - b[1]), order = boxes.map((b, i) => i).sort((a, e) => area(boxes[e]) - area(boxes[a])), col = [], used = PAL.map(() => 0); // big countries first, each in a colour its neighbours do not have
    order.forEach((i) => { const b = boxes[i], cost = used.map((u) => u * .02); order.forEach((j) => { const o = boxes[j]; if (col[j] !== undefined && o[0] < b[2] + 1 && o[2] > b[0] - 1 && o[1] < b[3] + 1 && o[3] > b[1] - 1) cost[col[j]] += 1; }); col[i] = cost.indexOf(Math.min(...cost)); used[col[i]]++; });
    all((p) => { const i = shapes.indexOf(p); x.fillStyle = boxes[i][3] < -60 ? '#ead6a8' : PAL[col[i]]; x.fill(p, 'evenodd'); });
    x.lineWidth = 5; x.strokeStyle = '#fbf1da'; all((p) => x.stroke(p));
    // a compass rose, a dashed route, and the name
    const star = (a, e, r, n, k, f) => { x.fillStyle = f; x.beginPath(); for (let i = 0; i < 2 * n; i++) { const q = i * Math.PI / n - Math.PI / 2, m = i % 2 ? r * k : r; x.lineTo(a + m * Math.cos(q), e + m * Math.sin(q)); } x.fill(); };
    const cx = px(-122), cy = py(-27); x.lineWidth = 9; x.strokeStyle = '#143f45'; x.beginPath(); x.arc(cx, cy, 118, 0, 7); x.stroke(); x.save(); x.translate(cx, cy); x.rotate(Math.PI / 4); star(0, 0, 130, 4, .2, '#2b8a83'); x.restore(); star(cx, cy, 196, 4, .17, '#143f45'); star(cx, cy - 60, 62, 4, .3, '#e4603f');
    x.setLineDash([34, 26]); x.lineCap = 'round'; x.lineWidth = 11; x.strokeStyle = '#c8391f'; x.beginPath(); x.moveTo(px(-46), py(-23)); x.bezierCurveTo(px(-30), py(-50), px(5), py(-50), px(20), py(-34)); x.bezierCurveTo(px(30), py(-23), px(80), py(-52), px(112), py(-34)); x.stroke(); x.setLineDash([]);
    x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '700 390px "Liberation Serif"'; x.letterSpacing = '40px';
    x.lineWidth = 40; x.strokeStyle = '#f7e9cb'; x.strokeText('Geodd', px(8), py(-69)); x.fillStyle = '#143f45'; x.fillText('Geodd', px(8), py(-69));
    x.lineWidth = 56; x.strokeStyle = '#fdf6e6'; x.strokeRect(0, 0, W, H); x.lineWidth = 7; x.strokeStyle = '#143f45'; x.strokeRect(44, 44, W - 88, H - 88);
    return c.toDataURL('image/png').split(',')[1];
  });
  fs.writeFileSync(out, Buffer.from(png, 'base64')); await b.close();
})();
