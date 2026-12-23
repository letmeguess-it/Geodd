# Geodd

An interactive globe for learning GeoGuessr metas across all 143 countries with official coverage.

Live site: [letmeguess-it.github.io/Geodd](https://letmeguess-it.github.io/Geodd/) (published from `main`).

> Unofficial fan project, not affiliated with GeoGuessr. Much of the data was drafted with AI and then curated, so double-check anything important.

## Features
- **Globe:** a real map in the colours of Google Maps, the map GeoGuessr shows (MapLibre, OpenStreetMap data): a globe with green and cream land when zoomed out, a flat street map with roads, towns and buildings when zoomed in. Open a country for its region lines; the Right / Left filter greys out the other countries.
- **Key Card:** plates, driving side, calling code and language, the Plonk It photos and notes for each clue (shown from plonkit.net, CC BY-NC-SA 4.0), regions and route numbering for each country.
- **Real photos:** the Key Card's Clues tab shows the photos and notes of the country's Plonk It guide, one sub-tab per clue, narrowed to the state you clicked (shown from plonkit.net, CC BY-NC-SA 4.0).
- **Decode search:** type what you read on a sign and the matching countries, regions and towns light up. Pick a town or any place name (even a bridge or a hamlet, from OpenStreetMap) and the map flies to that exact spot with a red pin.
- **Study, Look-alikes:** a 10-step learning path and 99 confusable pairs, each with Plonk It photos.
- **Practice:** practise with real Plonk It photos: one photo, four countries, with spaced repetition so the ones you miss come back sooner. A miss shows both photos and the comparison without leaving Practice.
- **3D view:** 3D in the Map layers button tilts the map as you zoom in and raises mountains and buildings.
- **Compare and share:** two countries side by side; every view has its own link.

## Known gaps
- **Google sign-in is a placeholder.** The Google sign-in button (the G at the right of the top bar on desktop, under More on phones) is there so you can later track your Practice and Study progress across devices, but there is no real sign-in yet. Until then, progress is saved in your browser only and is lost if site data is cleared.
- **The street map and the place search need the internet.** Offline, the globe still shows the satellite imagery (stored in the repo), countries and regions, and the search still finds the 71,000 towns on our list.
- More gaps and ideas, including the Room for improvement list, are in the [project notes](docs/notes.md).

## Run locally
```
cd site && python3 -m http.server 8000
```
Opened straight from disk (`site/index.html`), the page uses the simpler drawn globe: MapLibre 6 is an ES module, which browsers only load from a server.

## Folders
- `site/index.html`: the page (layout and script order).
- `site/desktop/`: the screens and controls, used by both layouts, one file per screen so changes to different screens don't clash:
  `app.js` (the core: data, state, top bar, address bar, tooltip), `globe-view.js`, `search-ui.js`, `keycard.js`, `compare.js`,
  `lookalikes.js` and `study.js` (loaded when their screen first opens), `play.js` (Practice), `start.js`, `boot.js` (starts the page)
  and `welcome.js`. The styles: `shared.css` (colours, fonts, buttons) plus one stylesheet per screen (`topbar.css`, `globe.css`,
  `keycard.css`, `compare.css`, `lookalikes.css`, `study.css`, `practice.css`, `start.css`).
- `site/mobile/`: what only the mobile layout adds (the snapping Key Card sheet). `site/shared/engine/layout.js` picks the layout per device: mouse → desktop; phone or tablet → mobile in portrait, desktop in landscape; About → "Switch to … view" overrides it.
- `site/shared/data/`: country data, clues, photo links, routes, flags, land colours. Built from `data/csv/` and `scripts/`; do not edit by hand.
- `site/shared/geo/`: borders, regions, towns and districts. One release set: rebuilt and published together (see `scripts/borders/README.md`).
- `site/shared/engine/`: map, canvas globe, search and clue drawings, used by every layout.
- `site/shared/vendor/`: third-party libraries (MapLibre, d3) with their licences.
- `data/csv/`: source tables. `scripts/`: the generators that turn them into `site/shared/`.

## More
- [Project notes](docs/notes.md): feature details, what's new, repository layout, known gaps and ideas.
- Plonk It photos and notes: `site/shared/data/plonkit/`, built by [scripts/refs/build_plonkit.py](scripts/refs/build_plonkit.py); see [scripts/refs/README.md](scripts/refs/README.md).
- Publishing: `.github/workflows/pages.yml` publishes `main`'s `site/` to GitHub Pages.

## Credits and licences
Meta references: [Plonk It](https://www.plonkit.net), [Geometas](https://www.geometas.com), [GeoCoach](https://www.geocoach.me) and [geoguessr-statistics](https://github.com/Crrrrrrr/geoguessr-statistics). Clue text is our own. Photos and captions in the Key Card, Compare, Look-alikes and Practice: Plonk It contributors, [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/); the photos are shown from plonkit.net, not copied. Map: © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors, tiles by [OpenFreeMap](https://openfreemap.org), drawn with [MapLibre GL JS](https://maplibre.org/); satellite and night imagery: NASA Blue Marble and Black Marble (public domain); relief: NOAA ETOPO1 and Mapzen Terrain Tiles; borders and rivers: [Natural Earth](https://www.naturalearthdata.com/); biomes: RESOLVE Ecoregions 2017 (CC BY 4.0); towns: [GeoNames](https://www.geonames.org/) (CC BY 4.0); extra names: Unicode CLDR and Wikidata; place search by [Photon](https://photon.komoot.io). Details in [CREDITS.md](CREDITS.md).

Code: MIT ([LICENSE](LICENSE)) · Content: CC BY 4.0 ([LICENSE-DATA](LICENSE-DATA)) · Plonk It captions (`site/shared/data/plonkit/`) keep CC BY-NC-SA 4.0 · Map data, imagery, towns and flags keep their own licences.
