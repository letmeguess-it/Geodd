// Flags, and a reader for the coded clue columns:
//  - geoFlag(country)   -> simplified 2D flag SVG string
//  - clueParts(text)    -> {key: value} from "key=value; key=value" (the plate, pole, bollard and road columns of data.js),
//                          used to group look-alikes; nothing is drawn from it (clues are shown as photos or words)
(function () {
  const W = 60, H = 40;
  const r = (x, y, w, h, f) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${f}"/>`;
  const hs = (cols, ratios) => { const t = (ratios || cols.map(() => 1)).reduce((a, b) => a + b, 0); let y = 0; return cols.map((c, i) => { const h = H * (ratios ? ratios[i] : 1) / t; const s = r(0, y, W, h + 0.3, c); y += h; return s; }).join(''); };
  const vs = (cols) => cols.map((c, i) => r(i * W / cols.length, 0, W / cols.length + 0.3, H, c)).join('');
  const nordic = (bg, cross, inner) => r(0, 0, W, H, bg) + r(16, 0, 8, H, cross) + r(0, 16, W, 8, cross) + (inner ? r(18, 0, 4, H, inner) + r(0, 18, W, 4, inner) : '');
  const shield = (x, y, s, fill, stroke) => `<path d="M${x} ${y} h${s} v${s * 0.7} q0 ${s * 0.5} -${s / 2} ${s * 0.7} q-${s / 2} -${s * 0.2} -${s / 2} -${s * 0.7} z" fill="${fill}" stroke="${stroke || '#7a5c00'}" stroke-width="0.6"/>`;
  const star = (cx, cy, R, f) => { let p = ''; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5; const rr = i % 2 ? R * 0.4 : R; p += `${(cx + rr * Math.cos(a)).toFixed(2)},${(cy + rr * Math.sin(a)).toFixed(2)} `; } return `<polygon points="${p}" fill="${f}"/>`; };
  const RED = '#d52b1e', BLUE = '#0039a6', WHITE = '#ffffff', GOLD = '#f5c400', GREEN = '#009a44', BLACK = '#000000';
  const F = {
    'Åland Islands': () => nordic('#0064ad', '#ffd300', '#da0e15'),
    'Albania': () => r(0, 0, W, H, '#e41e20') + `<path d="M30 9 l-4 4 -9 -3 4 6 -6 1 7 3 -4 4 8 -1 1 6 3 -4 3 4 1 -6 8 1 -4 -4 7 -3 -6 -1 4 -6 -9 3 z" fill="${BLACK}"/>`,
    'Andorra': () => vs(['#10069f', '#fedd00', '#d50032']) + shield(26, 13, 8, '#c7a000'),
    'Austria': () => hs(['#ed2939', WHITE, '#ed2939']),
    'Belarus': () => hs(['#c8313e', '#4aa657'], [2, 1]) + r(0, 0, 7, H, WHITE) + Array.from({length: 8}, (_, i) => `<polygon points="3.5,${i * 5 + 0.5} 6,${i * 5 + 2.5} 3.5,${i * 5 + 4.5} 1,${i * 5 + 2.5}" fill="#c8313e"/>`).join(''),
    'Belgium': () => vs([BLACK, '#fdda24', '#ef3340']),
    'Bosnia and Herzegovina': () => r(0, 0, W, H, '#002395') + `<polygon points="16,0 44,0 44,40" fill="#fecb00"/>` + [0, 1, 2, 3, 4, 5, 6].map((i) => star(13 + i * 4.6, 2 + i * 5.6, 2.3, WHITE)).join(''),
    'Bulgaria': () => hs([WHITE, '#00966e', '#d62612']),
    'Croatia': () => hs(['#ff0000', WHITE, '#171796']) + `<g transform="translate(24.5 10)"><path d="M0 0 h11 v8 q0 6 -5.5 8 q-5.5 -2 -5.5 -8 z" fill="${WHITE}" stroke="#ff0000" stroke-width="0.6"/>${[0, 1, 2, 3, 4].map((y) => [0, 1, 2, 3, 4].map((x) => (x + y) % 2 ? '' : `<rect x="${x * 2.2}" y="${y * 2.6}" width="2.2" height="2.6" fill="#ff0000"/>`).join('')).join('')}</g>`,
    'Cyprus': () => r(0, 0, W, H, WHITE) + `<path d="M17 18 q8 -6 20 -5 q6 0 9 -3 q-1 5 -7 7 q-6 3 -14 4 q-6 1 -8 -3 z" fill="#d57800"/><path d="M22 28 q8 5 16 0" stroke="#4e5b31" stroke-width="2" fill="none"/>`,
    'Czechia (Czech Republic)': () => hs([WHITE, '#d7141a']) + `<polygon points="0,0 30,20 0,40" fill="#11457e"/>`,
    'Denmark': () => nordic('#c8102e', WHITE),
    'Estonia': () => hs(['#0072ce', BLACK, WHITE]),
    'Faroe Islands': () => nordic(WHITE, '#005eb8', '#ef303e'),
    'Finland': () => nordic(WHITE, '#002f6c'),
    'France': () => vs(['#002654', WHITE, '#ce1126']),
    'Germany': () => hs([BLACK, '#dd0000', '#ffce00']),
    'Gibraltar': () => hs([WHITE, '#da000c'], [2, 1]) + `<g fill="#da000c"><rect x="22" y="11" width="16" height="13"/><rect x="20" y="8" width="5" height="6"/><rect x="27.5" y="6" width="5" height="8"/><rect x="35" y="8" width="5" height="6"/></g><rect x="28.5" y="18" width="3" height="6" fill="${BLACK}"/>`,
    'Greece': () => Array.from({length: 9}, (_, i) => r(0, i * H / 9, W, H / 9 + 0.2, i % 2 ? WHITE : '#0d5eaf')).join('') + r(0, 0, 22.2, 22.2, '#0d5eaf') + r(8.9, 0, 4.4, 22.2, WHITE) + r(0, 8.9, 22.2, 4.4, WHITE),
    'Hungary': () => hs(['#cd2a3e', WHITE, '#436f4d']),
    'Iceland': () => nordic('#02529c', WHITE, '#dc1e35'),
    'Ireland': () => vs(['#169b62', WHITE, '#ff883e']),
    'Isle of Man': () => r(0, 0, W, H, '#cf142b') + `<g stroke="${WHITE}" stroke-width="2.6" fill="none" stroke-linecap="round"><path d="M30 20 l0 -11 l5 -2"/><path d="M30 20 l9.5 5.5 l0 5.5"/><path d="M30 20 l-9.5 5.5 l-5 -3"/></g>`,
    'Italy': () => vs(['#009246', WHITE, '#ce2b37']),
    'Jersey': () => r(0, 0, W, H, WHITE) + `<path d="M0 0 L60 40 M60 0 L0 40" stroke="#df112d" stroke-width="6"/>` + shield(26.5, 3, 7, '#df112d', '#f9dd16'),
    'Kosovo': () => r(0, 0, W, H, '#244aa5') + `<path d="M23 16 l6 -3 6 2 4 5 -2 6 -6 3 -6 -1 -3 -5 z" fill="#d0a650"/>` + [0, 1, 2, 3, 4, 5].map((i) => star(19 + i * 4.4, 10 - Math.sin((i + 0.5) / 6 * Math.PI) * 3, 1.7, WHITE)).join(''),
    'Latvia': () => hs(['#9e3039', WHITE, '#9e3039'], [2, 1, 2]),
    'Liechtenstein': () => hs(['#002b7f', '#ce1126']) + `<path d="M10 11 l2 -5 2 3 2 -4 2 4 2 -3 2 5 z" fill="#ffd83d" stroke="${BLACK}" stroke-width="0.3"/>`,
    'Lithuania': () => hs(['#fdb913', '#006a44', '#c1272d']),
    'Luxembourg': () => hs(['#ed2939', WHITE, '#00a1de']),
    'Malta': () => vs([WHITE, '#cf142b']) + `<path d="M5 4 h5 v-1 h3 v3 h-1 v4 h1 v3 h-3 v-1 h-5 v1 h-3 v-3 h1 v-4 h-1 v-3 h3 z" fill="#a0a0a0" stroke="#cf142b" stroke-width="0.4"/>`,
    'Monaco': () => hs(['#ce1126', WHITE]),
    'Montenegro': () => r(0, 0, W, H, '#c40308') + `<rect x="1.5" y="1.5" width="57" height="37" fill="none" stroke="#d3ae3b" stroke-width="2"/><path d="M30 11 l-3 3 -7 -2 3 5 -4 1 6 2 -2 4 6 -1 1 5 1 -5 6 1 -2 -4 6 -2 -4 -1 3 -5 -7 2 z" fill="#d3ae3b"/>`,
    'Netherlands': () => hs(['#ae1c28', WHITE, '#21468b']),
    'North Macedonia': () => r(0, 0, W, H, '#d20000') + `<g stroke="#ffe600" stroke-width="4"><line x1="30" y1="20" x2="0" y2="0"/><line x1="30" y1="20" x2="60" y2="0"/><line x1="30" y1="20" x2="0" y2="40"/><line x1="30" y1="20" x2="60" y2="40"/><line x1="30" y1="20" x2="30" y2="0"/><line x1="30" y1="20" x2="30" y2="40"/><line x1="30" y1="20" x2="0" y2="20"/><line x1="30" y1="20" x2="60" y2="20"/></g><circle cx="30" cy="20" r="6" fill="#d20000"/><circle cx="30" cy="20" r="4.6" fill="#ffe600"/>`,
    'Norway': () => nordic('#ba0c2f', WHITE, '#00205b'),
    'Poland': () => hs([WHITE, '#dc143c']),
    'Portugal': () => r(0, 0, 24, H, '#006600') + r(24, 0, 36, H, '#ff0000') + `<circle cx="24" cy="20" r="8" fill="none" stroke="#ffcc00" stroke-width="2"/>` + shield(20.5, 15, 7, WHITE, '#ff0000'),
    'Romania': () => vs(['#002b7f', '#fcd116', '#ce1126']),
    'Russia': () => hs([WHITE, '#0039a6', '#d52b1e']),
    'San Marino': () => hs([WHITE, '#5eb6e4']) + shield(26.5, 13, 7, '#5eb6e4', '#c6a000'),
    'Serbia': () => hs(['#c6363c', '#0c4076', WHITE]) + `<g transform="translate(13 9)">` + shield(0, 2, 9, '#c6363c', '#d4a33a') + `<path d="M2 1 h5 l-1 -2 h-3 z" fill="#d4a33a"/></g>`,
    'Slovakia': () => hs([WHITE, '#0b4ea2', '#ee1c25']) + `<g transform="translate(12 9)"><path d="M0 0 h13 v10 q0 7 -6.5 9 q-6.5 -2 -6.5 -9 z" fill="#ee1c25" stroke="${WHITE}" stroke-width="1"/><path d="M6 3 v11 M3.5 6 h5 M3 9 h6" stroke="${WHITE}" stroke-width="1.4"/><path d="M1.5 15 q2.5 -3 5 0 q2.5 -3 5 0 q-2 3 -5 3.5 q-3 -0.5 -5 -3.5" fill="#0b4ea2"/></g>`,
    'Slovenia': () => hs([WHITE, '#005da4', '#ed1c24']) + `<g transform="translate(11 6)"><path d="M0 0 h10 v7 q0 5 -5 7 q-5 -2 -5 -7 z" fill="#005da4" stroke="#ed1c24" stroke-width="0.8"/><path d="M1 9 l2 -3 2 -3 2 3 2 3 z" fill="${WHITE}"/></g>`,
    'Spain': () => hs(['#aa151b', '#f1bf00', '#aa151b'], [1, 2, 1]) + shield(14, 14, 7, '#aa151b', '#8a6a00'),
    'Svalbard': () => nordic('#ba0c2f', WHITE, '#00205b'),
    'Sweden': () => nordic('#006aa7', '#fecc02'),
    'Switzerland': () => r(10, 0, 40, 40, '#da291c') + r(26.5, 8, 7, 24, WHITE) + r(18, 16.5, 24, 7, WHITE),
    'Türkiye (Turkey)': () => r(0, 0, W, H, '#e30a17') + `<circle cx="22" cy="20" r="10" fill="${WHITE}"/><circle cx="24.5" cy="20" r="8" fill="#e30a17"/>` + star(36, 20, 4.5, WHITE),
    'Ukraine': () => hs(['#0057b7', '#ffd700']),
    'United Kingdom': () => r(0, 0, W, H, '#012169') + `<path d="M0 0 L60 40 M60 0 L0 40" stroke="${WHITE}" stroke-width="8"/><path d="M0 0 L60 40 M60 0 L0 40" stroke="#c8102e" stroke-width="2.6"/><path d="M30 0 V40 M0 20 H60" stroke="${WHITE}" stroke-width="12"/><path d="M30 0 V40 M0 20 H60" stroke="#c8102e" stroke-width="7"/>`
  };
  window.geoFlag = (country) => {
    const f = F[country];
    if (!f) return (window.EXTRA_FLAGS && window.EXTRA_FLAGS[country]) || '';
    const sq = country === 'Switzerland';
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${sq ? '10 0 40 40' : '0 0 60 40'}">${f()}</svg>`;
  };
})();

(function () {
  const parse = (s) => {
    const o = {};
    String(s || '').split(';').forEach((p) => {
      const i = p.indexOf('=');
      if (i > 0) o[p.slice(0, i).trim()] = p.slice(i + 1).trim();
    });
    return o;
  };
  window.clueParts = parse;
})();
