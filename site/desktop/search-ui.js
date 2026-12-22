/* Geodd: the search line (Decode): type what you read, the globe lights up the countries it could be. Uses app.js. */
'use strict';
/* ---------- SEARCH LINE (Decode): type what you read, the globe lights up the countries it could be ---------- */
let searchSet = null, searchReapply = null, searchShow = null, searchRegion = null, searchClear = null;
function mountSearch() {
  const inp = $('#sq'), xb = $('#sx'), ul = $('#ssug'), res = $('#sres'), cl = $('#scl');
  const EX = [['Kungsgatan', 'Swedish street word'], ['ß', 'German letter'], ['M25', 'route code'], ['.pl', 'country domain'], ['Tyrol', 'region'], ['Innsbruck', 'town'], ['Neustadt', 'a town name found in many places'], ['Rruga', 'Albanian street'],
    ['Jalan', 'Indonesian street word'], ['ถนน', 'Thai for street'], ['0361', 'phone area code'], ['Kerala', 'Indian state'], ['Mombasa', 'town in Kenya'], ['Рио', 'Cyrillic letters']];
  const tryList = () => EX.map(([k, m]) => { const r = CLUES.decode(k); return {type: 'try', k, m, cs: r ? r.items.filter((x) => x.strong || r.mode === 'script').map((x) => x.code) : []}; });
  let sug = [], act = -1, cur = null, ft = 0;
  // places on the map (OpenStreetMap through Photon, photon.komoot.io): any named place, bridge, street or village, for names our town list lacks
  let mapSug = {q: '', items: []}, mapT = 0, mapAbort = null, mapWait = '';
  const mapCache = new Map(), mapOK = (q) => q.length >= 3 && !/^[.+0-9]/.test(q);
  const KIND = {house: 'address', street: 'street', locality: 'place', district: 'district', city: 'town', county: 'county', state: 'region', country: 'country', other: 'place'};
  const ZOOM = {house: 17, street: 16, locality: 15, district: 14, city: 12, county: 9, state: 7, country: 5, other: 15};
  function fetchMap(q) {
    clearTimeout(mapT); if (mapAbort) { mapAbort.abort(); mapAbort = null; }
    if (!mapOK(q)) { mapSug = {q, items: []}; mapWait = ''; return; } // domains, phone codes and route numbers: not place names
    const b = VIEW && VIEW.bias ? VIEW.bias() : null, key = q + (b ? '@' + b.map((v) => v.toFixed(0)).join(',') : '');
    if (mapCache.has(key)) { mapSug = {q, items: mapCache.get(key)}; mapWait = ''; return; }
    mapWait = q;
    mapT = setTimeout(() => {
      const ac = new AbortController(); mapAbort = ac;
      const near = b ? `&lat=${b[1].toFixed(3)}&lon=${b[0].toFixed(3)}&zoom=${Math.round(b[2])}&location_bias_scale=0.25` : ''; // a street name you just saw: places near the map's view come first
      fetch('https://photon.komoot.io/api/?limit=6&lang=en' + near + '&q=' + encodeURIComponent(q), {signal: ac.signal}).then((r) => r.json()).then((j) => {
        if (mapWait === q) mapWait = '';
        if (inp.value.trim() !== q) return;
        const seen = new Set();
        mapSug = {q, items: (j.features || []).map((f) => {
          const p = f.properties || {}, cc = (p.countrycode || '').toUpperCase(), c = BYC.get(cc) || (cc === 'GB' ? BYC.get('UK') : null);
          const what = p.osm_key === 'highway' ? 'road' : p.osm_value && !['yes', 'administrative'].includes(p.osm_value) ? p.osm_value.replace(/_/g, ' ') : KIND[p.type] || 'place';
          const where = [p.city || p.town || p.village || p.county, p.state, p.country].filter((v, i, a) => v && v !== p.name && a.indexOf(v) === i).join(', ');
          const key = p.name + '|' + where; if (!p.name || seen.has(key)) return null; seen.add(key);
          return {type: 'map', k: p.name, m: `${what}${where ? ' · ' + where : ''}`, cs: c ? [c.code] : [], ll: f.geometry.coordinates, ext: p.extent, zoom: ZOOM[p.type] || 14, country: p.country || '', on: !!c, pt: p.type, ov: p.osm_value || ''};
        }).filter(Boolean)};
        mapCache.set(key, mapSug.items); if (mapCache.size > 200) mapCache.delete(mapCache.keys().next().value);
        if (document.activeElement === inp) drawSug();
      }).catch(() => { if (mapWait === q) { mapWait = ''; if (document.activeElement === inp) drawSug(); } });
    }, 140);
  }
  const flag = (c) => `<span class="fl">${c.flag}</span>`;
  function closeSug() { sug = []; act = -1; ul.hidden = true; cl.hidden = true; inp.setAttribute('aria-expanded', 'false'); inp.removeAttribute('aria-activedescendant'); }
  function drawSug() {
    if (document.activeElement !== inp) { closeSug(); return; }
    const q = inp.value.trim();
    const PLACE = new Set(['country', 'region', 'town']); // the search finds places; clue words, letters and codes are not suggested
    const onMap = mapSug.q === q ? mapSug.items : mapWait === q ? [{type: 'wait', k: 'Searching the map…', m: '', cs: []}] : [];
    const rec = q || !window.RECENT ? [] : RECENT.list().map((e, i) => Object.assign({}, e, {rec: true, ri: i})); // an empty box: the places picked before, kept in this browser (recent.js)
    sug = q ? onMap.concat(CLUES.suggest(inp.value).filter((e) => PLACE.has(e.type))) : rec.length ? rec.concat([{type: 'clear', k: 'Clear recent searches', m: '', cs: []}]) : []; act = -1; inp.removeAttribute('aria-activedescendant'); // the map's places first
    ul.hidden = !sug.length; cl.hidden = !sug.length; inp.setAttribute('aria-expanded', String(!!sug.length));
    ul.innerHTML = sug.map((e, i) => { const cs = e.cs.map((x) => BYC.get(x)).filter(Boolean); if (e.type === 'clear') return `<li role="option" id="so${i}" data-i="${i}" aria-selected="false" class="clr">${esc(e.k)}</li>`;
      return `<li role="option" id="so${i}" data-i="${i}" aria-selected="false"${e.rec ? ' class="rec"' : ''}><span class="ty${e.rec ? ' ty-rec' : e.type === 'map' || e.type === 'wait' ? ' ty-map' : ''}">${esc(e.rec ? 'Recent' : e.type === 'try' ? 'Try' : e.type === 'map' || e.type === 'wait' ? 'Map' : (CLUES.TYPE_LABEL[e.type] || e.type))}</span><b class="k">${esc(e.k)}</b><span class="m">${esc(e.m || '')}</span><span class="fls">${cs.slice(0, 4).map(flag).join('')}${cs.length > 4 ? `<span class="more">+${cs.length - 4}</span>` : ''}</span>${e.rec ? `<button type="button" class="ib rm" tabindex="-1" data-rm="${e.ri}" aria-label="Remove ${esc(e.k)} from recent searches" title="Remove (Delete key)">✕</button>` : ''}</li>`; }).join('');
  }
  const sugWarm = (e) => { const c = e && e.cs && e.cs.length === 1 ? BYC.get(e.cs[0]) : null; pkHover(c ? c.n : null); }; // a suggestion in one country: its card's photos
  ul.addEventListener('pointerover', (ev) => { const li = ev.target.closest('li[data-i]'); if (li && ev.pointerType === 'mouse') sugWarm(sug[+li.dataset.i]); });
  res.addEventListener('pointerover', (ev) => { const b = ev.target.closest('button[data-n]'); if (b && ev.pointerType === 'mouse') pkHover(b.dataset.n); });
  function mark(i) { act = i; sugWarm(sug[i]); [...ul.children].forEach((li, k) => li.setAttribute('aria-selected', String(k === i))); if (i >= 0) { inp.setAttribute('aria-activedescendant', 'so' + i); ul.children[i].scrollIntoView({block: 'nearest'}); } else inp.removeAttribute('aria-activedescendant'); }
  function placeText(P, text) { // one line saying what the globe is showing
    const I = CLUES.pinfo, rs = P.regions.map((id) => I('region', id)), ts = P.towns.map((id) => I('town', id));
    if (P.area) return `area code ${text}: ${rs.slice(0, 3).map((r) => `${r.name} (${r.sub})`).join(', ')}${rs.length > 3 ? ` +${rs.length - 3} more` : ''}`;
    if (P.partial) return `${rs.length + ts.length} places start with “${text.length > 14 ? text.slice(0, 13) + '…' : text}”`;
    if (ts.length === 1) return `${ts[0].name} · ${ts[0].sub}`;
    if (ts.length > 1) { const n = new Set(ts.map((t) => t.code)).size; return `${ts[0].name}: ${ts.length} places` + (n > 1 ? ` in ${n} countries` : ` in ${ts[0].sub.split(', ').pop()}`); }
    return rs.length === 1 ? `${rs[0].name} · region of ${rs[0].sub}` : `${rs[0].name} and ${rs.length - 1} more regions`;
  }
  let shown = null; // a clue clicked on the Key Card: shown on the globe, the search box left as it was
  function apply(quiet, text) { // quiet: a background refresh (the town index arrived), which must not switch the view
    if (text == null && shown != null && !inp.value) text = shown;
    const q = text != null ? text : inp.value;
    xb.hidden = !inp.value; S.q = text != null ? '' : inp.value;
    const r = CLUES.decode(q); cur = null;
    let focus = [], pl = null;
    if (!r || r.mode === 'empty') {
      S.hl = S.hw = S.why = S.hp = null; S.hlq = '';
      res.hidden = !r; if (r) res.innerHTML = `<span class="nt">${esc(r.note)}</span>`;
    } else {
      const items = r.items.map((x) => Object.assign({c: BYC.get(x.code)}, x)).filter((x) => x.c);
      const main = items.filter((x) => x.strong || r.mode === 'script'), rest = items.filter((x) => !main.includes(x));
      S.hl = new Set(main.map((x) => x.c.n)); S.hw = new Set(rest.map((x) => x.c.n)); S.hlq = q.trim();
      S.why = new Map(items.map((x) => [x.c.n, x.why.join(' · ')]));
      pl = r.places || null; S.hp = pl;
      cur = {main, rest, r};
      const txt = pl ? placeText(pl, S.hlq) : r.mode === 'script' ? `No clear clue: ${items.length} countries use this alphabet` : `${main.length} likely${rest.length ? ` · ${rest.length} possible` : ''}`;
      const fl = r.mode === 'script' ? '' : `<span class="fls">${main.slice(0, 8).map((x) => `<button data-n="${esc(x.c.n)}" aria-label="${esc(x.c.short)}" title="${esc(x.c.short + (x.why.length ? ': ' + x.why.join(' · ') : ''))}">${flag(x.c)}</button>`).join('')}${main.length > 8 ? `<span class="more">+${main.length - 8}</span>` : ''}</span>`;
      res.hidden = false; res.innerHTML = `${fl}<span class="nt">${text != null ? `<b>${esc(q)}</b> · ` : ''}${esc(txt)}</span>${text != null ? '<button class="ib sclr" data-clr="1" aria-label="Clear this from the globe" title="Clear">✕</button>' : ''}`;
      if (r.mode !== 'script') focus = [...S.hl];
    }
    if (q.trim()) S.landing = false;
    if (S.view !== 'globe' && !quiet) setView('globe'); else refresh();
    if (quiet && S.view !== 'globe') return;
    clearTimeout(ft); ft = setTimeout(() => { if (VIEW && VIEW.focusOn) VIEW.focusOn(focus, pl); }, 350);
  }
  const isArea = (e) => ['state', 'county'].includes(e.pt) || ['island', 'archipelago', 'state', 'province', 'region', 'territory'].includes(e.ov);
  // a state, province, territory or island from the map search that is one of our regions: which one (by name, else by where it is)
  function regionFor(e, c) {
    const RG = window.REGIONS; if (!RG || !c) return -1;
    const code = c.code, nk = CLUES.fold(e.k), mine = [];
    RG.forEach((r, i) => { if (r.c === code) mine.push(i); });
    const byName = mine.find((i) => { const r = RG[i]; return [r.n, r.n.replace(/ \(.*\)$/, ''), ...(r.a || '').split('|')].some((x) => x && CLUES.fold(x) === nk); });
    if (byName != null) return byName;
    if (isArea(e)) { const q = GEO.regionAt(c.n, e.ll); if (q) return q.r; }
    return -1;
  }
  const remember = (e) => { if (window.RECENT && e && ['map', 'country', 'region', 'town'].includes(e.type)) RECENT.add(e); }; // recent searches (recent.js)
  let placeTok = 0;
  function choosePlace(e, go) { // a place from the map search: a country or a state is selected; anything else gets a pin, close up
    if (!go) remember(e);
    const tok = ++placeTok;
    const c0 = e.cs.length ? BYC.get(e.cs[0]) : null;
    if (c0 && (e.pt === 'country' || e.ov === 'country')) { inp.value = ''; S.q = ''; xb.hidden = true; closeSug(); S.hp = null; S.hl = null; res.hidden = true; select(c0.n); return; }
    if (c0 && !go && GEO.wants(c0.n) && isArea(e)) { // which of our states it is may need their outlines: fetched first (at most 3 s)
      inp.value = e.k; closeSug(); const text = inp.value;
      Promise.race([Promise.all([loadRegionNames(), GEO.load(c0.n)]), new Promise((ok) => setTimeout(ok, 3000))]).then(() => { if (tok === placeTok && inp.value === text) choosePlace(e, true); });
      return;
    }
    const ri = c0 && e.pt !== 'house' && e.pt !== 'street' ? regionFor(e, c0) : -1;
    if (ri >= 0 && searchRegion) { closeSug(); searchRegion(ri); if (S.sel !== c0.n) select(c0.n); return; }
    inp.value = e.k; xb.hidden = false; S.q = e.k; closeSug();
    const c = e.cs.length ? BYC.get(e.cs[0]) : null;
    S.hl = c ? new Set([c.n]) : null; S.hw = null; S.hp = null; S.hlq = e.k; S.why = c ? new Map([[c.n, e.m]]) : null; cur = null;
    res.hidden = false; res.innerHTML = `${c ? `<span class="fls"><button data-n="${esc(c.n)}" aria-label="Open ${esc(c.short)}" title="Open the ${esc(c.short)} Key Card">${flag(c)}</button></span>` : ''}<span class="nt">${esc(e.k)} · ${esc(e.m)}${c || !e.country ? '' : ' (not on the sheet)'}</span>`;
    S.landing = false;
    if (S.view !== 'globe') setView('globe'); else refresh();
    clearTimeout(ft); ft = setTimeout(() => { if (VIEW && VIEW.focusPlace) VIEW.focusPlace({name: e.k, ll: e.ll, ext: e.ext, zoom: e.zoom}); }, 120);
  }
  // a town or region picked from the list: show exactly that one (not every place sharing its name), close up.
  // Picked before the town list has loaded: kept and finished once it arrives.
  let picked = null; // {e, text, pl}
  function resolvePick(e) {
    if (e.place) return e.place;
    if (e.type !== 'town' && e.type !== 'region') return null;
    const nk = CLUES.fold(e.k), x = CLUES.suggest(e.k, 30).find((y) => y.place && CLUES.fold(y.k) === nk && (!e.cs.length || y.cs[0] === e.cs[0]));
    return x ? x.place : null;
  }
  function showPick(pl, fly, click) {
    const c = BYC.get(pl.code);
    S.hp = {regions: pl.kind === 'region' ? [pl.id] : [], towns: pl.kind === 'town' ? [pl.id] : [], click: !!click};
    if (c) { S.hl = new Set([c.n]); S.hw = null; }
    res.hidden = false; res.innerHTML = `${c ? `<span class="fls"><button data-n="${esc(c.n)}" aria-label="Open ${esc(c.short)}" title="Open the ${esc(c.short)} Key Card">${flag(c)}</button></span>` : ''}<span class="nt">${esc(pl.name)} · ${pl.kind === 'region' ? 'region of ' : ''}${esc(pl.sub)}</span>`;
    refresh();
    clearTimeout(ft); if (fly) ft = setTimeout(() => { if (VIEW && VIEW.focusOn) VIEW.focusOn([], S.hp); }, 120);
  }
  const placesReady = () => !!(window.TOWNS && window.REGIONS && CLUES.pinfo('town', 0));
  function lookupOnMap(e) { // a name on our clue list with no outline or town of its own (South Tyrol, say): ask the map search, in that country
    picked.looked = true;
    const want = e.cs[0], text = picked.text;
    fetch('https://photon.komoot.io/api/?limit=8&lang=en&q=' + encodeURIComponent(e.k)).then((r) => r.json()).then((j) => {
      if (!picked || picked.text !== text || inp.value !== text) return;
      const f = (j.features || []).find((x) => { const cc = ((x.properties || {}).countrycode || '').toUpperCase(); return !want || cc === want || (cc === 'GB' && want === 'UK'); });
      if (!f) return;
      const p = f.properties;
      const c = BYC.get(want);
      S.hp = null; if (c) { S.hl = new Set([c.n]); S.hw = null; }
      res.hidden = false; res.innerHTML = `${c ? `<span class="fls"><button data-n="${esc(c.n)}" aria-label="Open ${esc(c.short)}" title="Open the ${esc(c.short)} Key Card">${flag(c)}</button></span>` : ''}<span class="nt">${esc(p.name || e.k)}${p.country ? ' · ' + esc(p.country) : ''}</span>`;
      refresh();
      clearTimeout(ft); if (VIEW && VIEW.focusPlace) VIEW.focusPlace({name: p.name || e.k, ll: f.geometry.coordinates, ext: p.extent, zoom: ZOOM[p.type] || 9});
    }).catch(() => {});
  }
  function choose(i) {
    const e = sug[i]; if (!e || e.type === 'wait') return;
    if (e.type === 'clear') { if (window.RECENT) RECENT.clear(); closeSug(); return; }
    if (e.type === 'map') { picked = null; choosePlace(e); return; }
    remember(e);
    if (e.type === 'country' && e.cs.length && BYC.get(e.cs[0])) { inp.value = ''; S.q = ''; xb.hidden = true; closeSug(); S.hl = S.hp = null; res.hidden = true; select(BYC.get(e.cs[0]).n); return; } // a country: open it
    inp.value = e.type === 'try' || e.rec ? e.k : CLUES.complete(inp.value, e); closeSug(); apply(); // a recent search: its name as it was picked
    picked = e.type === 'town' || e.type === 'region' ? {e, text: inp.value, pl: resolvePick(e)} : null;
    if (picked && picked.pl && picked.pl.kind === 'region') { const pl = picked.pl, c = BYC.get(pl.code); showPick(pl, true, true); if (c && S.sel !== c.n) select(c.n); } // a state: selected, its country opened
    else if (picked && picked.pl) showPick(picked.pl, true);
    else if (picked && placesReady()) lookupOnMap(e);
  }
  function setText(t) { if (t) loadPlaces(); shown = null; inp.value = t; closeSug(); apply(); }
  searchSet = setText;
  searchClear = () => { shown = null; picked = null; inp.value = ''; xb.hidden = true; closeSug(); res.hidden = true; }; // quietly: no view change
  searchRegion = (id) => { // a state or province clicked on the map
    const r = window.REGIONS && window.REGIONS[id]; if (!r) return;
    const c = BYC.get(r.c) || (r.c === 'GB' ? BYC.get('UK') : null);
    picked = null; shown = null; inp.value = ''; closeSug(); xb.hidden = true; S.q = '';
    showPick({kind: 'region', id, name: r.n.replace(/ \(.*\)$/, ''), sub: c ? c.short : '', code: c ? c.code : r.c}, true, true);
    res.innerHTML += '<button class="ib sclr" data-clr="1" aria-label="Clear the state" title="Clear">✕</button>';
  };
  searchShow = (t) => { loadPlaces(); picked = null; shown = t; inp.value = ''; closeSug(); apply(false, t); }; // a Key Card clue: the globe only
  searchReapply = () => { // runs once the region and town files have arrived
    if (!inp.value) { if (shown != null) apply(true); else if (document.activeElement === inp && inp.value) drawSug(); return; }
    apply(true);
    if (picked && picked.text === inp.value) {
      const had = !!picked.pl; picked.pl = picked.pl || resolvePick(picked.e);
      if (picked.pl) showPick(picked.pl, !had); else if (!picked.looked && placesReady()) lookupOnMap(picked.e);
    }
  };
  let quietFocus = false;
  inp.addEventListener('input', () => { picked = null; shown = null; const q = inp.value.trim(); fetchMap(q); if (q) drawSug(); else closeSug(); apply(); }); // emptied: no suggestions pop up
  inp.addEventListener('focus', () => { if (!quietFocus) drawSug(); });
  inp.addEventListener('blur', closeSug);
  inp.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); if (!sug.length) drawSug(); if (sug.length) mark((act + 1) % sug.length); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); if (sug.length) mark(act <= 0 ? sug.length - 1 : act - 1); }
    else if (e.key === 'Enter') {
      e.preventDefault();
      if (act >= 0) choose(act);
      else if (!cur && mapSug.q === inp.value.trim() && mapSug.items.length) choosePlace(mapSug.items[0]); // nothing on our lists: the first place on the map
      else { closeSug(); if (cur && cur.main.length === 1 && cur.r.mode !== 'script') select(cur.main[0].c.n); }
    } else if (e.key === 'Delete' && !inp.value && act >= 0 && sug[act] && sug[act].rec) { // a recent search, marked: removed
      e.preventDefault(); const keep = act; RECENT.remove(sug[act].ri); drawSug(); if (sug.length) mark(Math.min(keep, sug.length - 2));
    } else if (e.key === 'Escape') {
      if (!ul.hidden) { e.stopPropagation(); closeSug(); }
      else if (inp.value) { e.stopPropagation(); setText(''); }
    }
  });
  ul.addEventListener('mousedown', (e) => e.preventDefault()); // keep the caret in the box
  ul.addEventListener('click', (e) => {
    const rm = e.target.closest('[data-rm]'); if (rm) { e.stopPropagation(); RECENT.remove(+rm.dataset.rm); drawSug(); inp.focus(); return; } // the ✕ on a recent search
    const li = e.target.closest('li'); if (li) { choose(+li.dataset.i); inp.focus(); }
  });
  xb.onclick = () => { setText(''); quietFocus = true; inp.focus(); quietFocus = false; }; // cleared: the caret stays, the list does not pop up
  // Close: hides the suggestions but keeps what was typed; clicking the box again brings them back
  cl.addEventListener('mousedown', (e) => e.preventDefault());
  cl.onclick = () => closeSug();
  inp.addEventListener('click', () => { if (ul.hidden) drawSug(); });
  // a press anywhere outside the search box (the globe, the map, the sidebar, the page) closes the suggestions. The globe's
  // drag handler stops the input from losing focus, so blur alone is not enough; listen early, before it can.
  document.addEventListener('pointerdown', (e) => { if (!ul.hidden && !e.target.closest('#sbox')) closeSug(); }, true);
  res.addEventListener('click', (e) => { if (e.target.closest('[data-clr]')) { setText(''); return; } const b = e.target.closest('[data-n]'); if (b) pick(b.dataset.n); });
}
// Region names (regions.js, 1 MB) and town names (places_lite.js, 3 MB) are only fetched when needed: region names when a country is
// opened (its region hover names them), both as soon as the search line is used (they feed its index). Outlines and town
// positions come country by country (borders/<CC>.js, towns/<CC>.js).
// Every map file carries the same build stamp. Region numbers in the borders and towns point into regions.js, so files from
// two different builds (an old one still in the browser cache, say) would put one country's regions on another. If the
// stamps differ, fetch again past the cache once; if they still differ, leave regions and towns off rather than show wrong ones.
