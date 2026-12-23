/* Credits registry for map layers and their data sources (Phase 0 of the imagery plan).
   One row per source. A layer's MapLibre source takes its corner credit from here (CREDITS.attr), so the credit shows exactly
   while the layer is on the map; the About popover lists every row whose layer has been registered (CREDITS.aboutHTML).
   Rows marked legacy are already written into the About text by hand (app.js) and are not listed twice.
   Keep CREDITS.md in step with this file. Fields:
     id        stable key, used by layers.js and map.js
     name      source as people know it; url its home page
     licence   short licence name; licenceUrl where to read it
     attr      the short credit for the map corner (HTML, links open in a new tab)
     changes   what we did to it (resized, recoloured, cut into tiles...)
     files     where it lives in this repository, or 'streamed' when nothing is stored
     legacy    true when app.js's About text already credits it */
(function () {
  'use strict';
  const a = (href, text) => `<a href="${href}" target="_blank" rel="noopener">${text}</a>`;
  const list = [
    // Phase 1 (not drawn until its layer is registered)
    {id: 'bluemarble', name: 'NASA Blue Marble: Next Generation', url: 'https://visibleearth.nasa.gov/images/73909', licence: 'Public domain (NASA)', licenceUrl: 'https://www.nasa.gov/nasa-brand-center/images-and-media/',
      attr: `Imagery: ${a('https://visibleearth.nasa.gov/images/73909', 'NASA Blue Marble')}`, changes: 'December 2004 with topography and bathymetry, 5,400 px, resized and cut into map tiles', files: 'site/shared/imagery/day/'},
    {id: 's2cloudless', name: 'EOxCloudless 2021 (Sentinel-2 cloudless) by EOX IT Services GmbH', url: 'https://cloudless.eox.at', licence: 'CC BY-NC-SA 4.0', licenceUrl: 'https://creativecommons.org/licenses/by-nc-sa/4.0/',
      attr: `${a('https://cloudless.eox.at', 'EOxCloudless https://cloudless.eox.at')} by EOX IT Services GmbH (Contains modified Copernicus Sentinel data 2021), ${a('https://creativecommons.org/licenses/by-nc-sa/4.0/', 'CC BY-NC-SA 4.0')}`, changes: 'Shown from zoom 3, a little brighter, with the open sea recoloured to match Blue Marble', files: 'streamed'},
    {id: 'blackmarble', name: 'NASA Black Marble 2016', url: 'https://science.nasa.gov/earth/earth-observatory/earth-at-night/maps', licence: 'Public domain (NASA)', licenceUrl: 'https://www.nasa.gov/nasa-brand-center/images-and-media/',
      attr: `Night lights: ${a('https://science.nasa.gov/earth/earth-observatory/earth-at-night/maps', 'NASA Black Marble 2016')}`, changes: 'Colour, 3 km (13,500 px); dark tones lifted slightly (gamma 0.85), resized and cut into map tiles; blended with Blue Marble by the live sun position', files: 'site/shared/imagery/night/'},
    {id: 'etopo', name: 'NOAA ETOPO1 Global Relief Model (Amante and Eakins 2009)', url: 'https://www.ncei.noaa.gov/products/etopo-global-relief-model', licence: 'Public domain (US Government)',
      attr: `Relief: ${a('https://doi.org/10.7289/V5C8276M', 'NOAA ETOPO1')}`, changes: 'Read every 4 arc-minutes; hill shading and sea-depth tint computed, cut into map tiles (zoom 0-2)', files: 'site/shared/imagery/relief/'},
    // Phase 3
    {id: 'nerivers', name: 'Natural Earth 1:10m rivers and lake centerlines', url: 'https://www.naturalearthdata.com/downloads/10m-physical-vectors/10m-rivers-lake-centerlines/', licence: 'Public domain (Natural Earth)', licenceUrl: 'https://www.naturalearthdata.com/about/terms-of-use/',
      attr: `Rivers: ${a('https://www.naturalearthdata.com/', 'Natural Earth')}`, changes: 'Global file only (no regional supplements); lake centerlines left out; pieces of one river joined, simplified and encoded', files: 'site/shared/data/rivers.js'},
    {id: 'resolve', name: 'RESOLVE Ecoregions 2017 (Dinerstein et al. 2017)', url: 'https://ecoregions.appspot.com/', licence: 'CC BY 4.0', licenceUrl: 'https://creativecommons.org/licenses/by/4.0/',
      attr: `Biomes: ${a('https://ecoregions.appspot.com/', 'RESOLVE Ecoregions 2017')} (${a('https://creativecommons.org/licenses/by/4.0/', 'CC BY 4.0')})`, changes: '846 ecoregions merged into their 14 biomes plus Rock and Ice; simplified to about 5 km; islands under 250 km² left out; shares per region computed against our region shapes', files: 'site/shared/data/biomes.js, site/shared/data/biome_shares.js'},
    // our own test layer (?debug=grid): no third-party data
    {id: 'debug-grid', name: 'Tile test grid (ours)', licence: 'MIT', attr: 'Test grid', changes: '', files: 'site/shared/engine/layers.js', legacy: true}
  ];
  const by = new Map(list.map((r) => [r.id, r]));
  const shown = new Set(); // rows whose layer has been registered this visit
  window.CREDITS = {
    list,
    get: (id) => by.get(id) || null,
    attr: (id) => (by.get(id) || {}).attr || '',
    markShown(id) { if (by.has(id)) shown.add(id); },
    isShown: (id) => shown.has(id),
    // one sentence for the About popover: every registered layer's source that the hand-written text does not already name
    aboutHTML() {
      const rows = list.filter((r) => shown.has(r.id) && !r.legacy);
      if (!rows.length) return '';
      return 'Map layers: ' + rows.map((r) => `${r.url ? a(r.url, r.name) : r.name} (${r.licence}${r.changes ? '; ' + r.changes.toLowerCase() : ''})`).join('; ') + '.';
    }
  };
})();
