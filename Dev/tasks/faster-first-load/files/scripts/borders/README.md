# Borders and regions build

Builds the map files in `site/`:
- `geo.js`: covered countries, one shape per sheet region;
- `world.js`: grey base layer for the other countries;
- `regions.js`: region names, ISO codes and phone area codes;
- the town-to-region links in `places.js`;
- the region links in `clues_world.js`.

## Sources
- [Natural Earth](https://www.naturalearthdata.com/) 10m admin-1, admin-0 countries and map units (public domain). These give the country outlines and most regions.
- [geoBoundaries](https://www.geoboundaries.org/) gbOpen ADM1/ADM2/ADM3 (CC BY 4.0). These give regions where Natural Earth is out of date, and newer provinces built from districts.

## How each country is built
`recipes.py` is the source of truth. In short:
- **Default:** Natural Earth admin-1 units grouped into the regions listed in `data/csv/Countries_Fact.csv`.
- **`src`:** geoBoundaries ADM1, cut to the Natural Earth country outline. Slivers between the two are given to the region they touch most.
- **`layers`:** shapes that take priority over the base. These are newer provinces built from districts (Kazakhstan 2022, Indonesia's Papua provinces, Negros Island Region, Vatovavy / Fitovinany, Kavango West, Songwe, Ménaka, Taoudénit, Palestine's governorates, Naso Tjër Di), or cities carved out of districts (Bishkek, Botswana's towns).
- **`assign`:** Natural Earth unit to sheet region, for regrouped or renamed regions (Vietnam's 2025 merger, Norway's 2024 counties, FATA into Khyber Pakhtunkhwa, Moscow / Kyiv swaps, etc.).
- **Swaps fixed:** Natural Earth (or the previous links) had these pairs the wrong way round, so `assign` corrects them: Napo / Tungurahua (Ecuador), City of Zagreb / Zagreb County, Sofia city / province, Minsk city / region, Moscow city / oblast, Kyiv city / oblast, Almaty, Vientiane.
- **geoBoundaries instead of Natural Earth** where Natural Earth's own shapes are off: Egypt, San Marino, Liechtenstein, plus the countries above.
- **The Americas (2026-11-19):** the United States, Mexico, Guatemala, Colombia, Peru, Chile, Paraguay, Uruguay and Costa Rica now come from geoBoundaries too. A test against GeoNames (every town carries its state or province code) showed geoBoundaries puts far fewer towns in the wrong state: US 1 against 69 (Natural Earth drew St. Louis inside Illinois), Guatemala 3 against 16, Colombia 5 against 20, Mexico 211 against 323 (the rest are GeoNames' own errors around the State of Mexico). Natural Earth stays for Argentina and Brazil, where it scored better (geoBoundaries' Argentina file has no Entre Ríos), and for Canada, Bolivia, Ecuador and the Dominican Republic, where both tie. geoBoundaries gives Mexico City the State of Mexico's ISO code, so an `alias` links it by name; an alias now always wins over the source's ISO code.
- **Africa (2026-11-24):** the same GeoNames test moved Nigeria (13 towns off against 18: Natural Earth drew Ondo and Ile-Oluji inside Osun and Opobo inside Akwa Ibom), Tanzania (6 against 9: Biharamulo inside Geita) and Eswatini (0 against 1: Lobamba inside Manzini) to geoBoundaries. Uganda ties but moved too, so its 4 regions no longer depend on district names from the previous `regions.js`. South Africa, Namibia, Senegal, Mali, Rwanda and Lesotho tie and stay on Natural Earth. Egypt stays on geoBoundaries although Natural Earth puts fewer towns off (3 against 9): Natural Earth still has the pre-2009 governorates (Luxor a city speck, the valley governorates without their desert), and the towns that geoBoundaries puts off carry GeoNames' old codes. Pinned in `assign`: Caprivi to Zambezi (Namibia), Timbuktu to Tombouctou (Mali), Kigali City to Kigali (Rwanda). Eswatini's landline codes (24 Hhohho, 25 Manzini, 23 Lubombo, 22 Shiselweni) were added to the sheet.
- **Pinned links:** Brod-Posavina (Croatia), Pomoravlje (Serbia, two Natural Earth units share the name Pomoravski), Abuja (its name folds to nothing) and Slovenia's 12 statistical regions are linked in `assign`, so a clean rebuild no longer depends on names left over in the previous `regions.js`.
- `common.load_gb` repairs names stored as UTF-8 read as Latin-1 (geoBoundaries' Chile file: "RegiÃ³n" becomes "Región").
- **Frame fixes in `step1_frames.py`:**
  - A Natural Earth unit always goes to its own country, even when a region with the same name exists next door. The French Jura department had been drawn as part of Switzerland's Jura.
  - The Auckland Islands are not part of the Auckland region.
  - Crimea and Sevastopol go with Ukraine.
  - Svalbard and Jan Mayen form their own territory.
  - Martinique and Réunion are not duplicated in France.
  - Bouvet Island is dropped.
  - Matsu is added to Taiwan.

`sheet_patch.json` holds the region rows changed in the sheet in this release: Madagascar's 23 regions, Botswana's town districts and Panama's Naso Tjër Di.

## Run
Needs Python 3 with `shapely`, and Node.
```
pip install shapely
npm install                           # topojson-server, topojson-simplify
./fetch_sources.sh                    # downloads into ./work (or $BORDERS_WORK)
node prepare_inputs.mjs               # reads site/ -> work/work_in.json
python3 step1_frames.py               # Natural Earth units per country
python3 step2_regions.py              # one shape per sheet region (prints problems per country; report in work/report.json)
python3 step3_export.py               # units.geojson, world.geojson, REGIONS.json, areas.json, town links
python3 step3b_clean_names.py         # drops other-names that point to another region or another country's town
node step4_topo.mjs work/units.geojson ../../site/shared/geo/geo.js UNIT_TOPO u 2e5 1e-8
node step4_topo.mjs work/world.geojson ../../site/shared/geo/world.js WORLD_TOPO w 2e5 1e-8
BUILD=2026-11-24a python3 step5_write_site.py   # regions.js, places.js links, clues_world.js, build stamps, ?v= in index.html
node make_geo_lite.cjs ../../site/shared/geo     # geo_lite.js (countries only, the file the globe starts from); run after step5 so it carries the stamp
node split_countries.cjs ../../site/shared/geo   # borders/<CC>.js, towns/<CC>.js, places_lite.js: what the page fetches; run last, and after any change to geo.js or places.js
python3 check_towns.py                # optional: regions named after a town must contain that town (flags need a human look)
```

### Build stamp
Region numbers in `geo.js` (and town links in `places.js`) point into `regions.js`. Files from two different builds would put one country's regions on another, for example an old `geo.js` still in the browser cache with a new `regions.js` showing Gujarat inside Vietnam. To stop this:
- `step5_write_site.py` writes one stamp into `geo.js`, `regions.js`, `places.js` and `clues_world.js`, and adds `?v=<stamp>` to the script tags in `index.html`. `make_geo_lite.cjs` copies the stamp from `geo.js` into `geo_lite.js`.
- `split_countries.cjs` copies that stamp into every per-country file. `geo.js` and `places.js` are the masters the scripts read; the page never fetches them.
- The page loads `borders/<CC>.js`, `regions.js`, `places_lite.js` and `towns/<CC>.js` on demand (`GEO.load`, `loadRegionNames`, `loadPlaces`, `loadTowns`) with the same `?v=`, and checks that every stamp matches.
- If the stamps differ, it fetches past the cache once. If they still differ, it leaves regions and towns off rather than showing wrong ones.
- The region tooltip also refuses a region whose country is not the one under the pointer.

Always publish all stamped files together.
`step4_topo.mjs` arguments: input, output, global variable, object name, quantization, and the smallest spherical triangle area kept (steradians). 1e-8 keeps outlines sharp at full zoom.

`prepare_inputs.mjs` reads the region list that is currently in `site/`. Name matches are tried first, so re-running against the files built by this release gives the same result. The release itself was built against the previous version of `site/`, and re-running against that version reproduces it byte for byte.

## Districts
The districts inside each state, shown when a state is selected. Source: geoBoundaries gbOpen ADM2 (CC BY 4.0), or ADM3 where ADM2 is the state level itself (Belgium, Germany, Greece, Italy).

The sheet tables are the source the page is built from:
- `data/csv/Districts.csv`: one row per district with country, state (Region ID and name from `regions.js`), district name, District Key, geoBoundaries ID, label spot, area, a Split flag, and its calling code (`Calling Code` as dialled in the country, `Calling Code Intl`, and `Code Matched To`, the source place it came from);
- `data/csv/District Borders.csv`: District Key and its border. Lon/lat at 1e-5°, zig-zag deltas, 5 bits a character (+63), the same scheme as the arcs in `geo.js`; rings of a polygon are separated by a space, polygons by `;`.

How a district is placed: it goes to the state holding most of it and is cut to that state's outline as drawn on the page, so district lines always sit inside the state line. A second piece is kept only when it holds 40% of the district or more. Gaps inside a state (the two sources draw borders a little differently) go to the district they touch most when under 2% of the state; bigger gaps get the piece of whichever district covers them. Borders are simplified with shared borders kept identical (triangles under 1e-9 steradians, about 0.04 km², dropped), then stored as one topology per country.

```
./districts_0_fetch.sh                # geoBoundaries ADM2 (+ ADM3 for BE, DE, GR, IT) into work/districts/gb
node districts_1_regions.cjs          # the state shapes as drawn, from site/shared/geo/geo.js + site/shared/geo/regions.js
python3 districts_2_assign.py         # district pieces per state (work/districts/pieces/<CC>.geojson); add country codes to redo some
node districts_3_sheet.mjs 1e-9       # the two sheet tables in data/csv/
python3 districts_3b_codes.py         # calling codes into Districts.csv (libphonenumber geocoding, Apache 2.0)
node districts_4_site.mjs             # site/shared/geo/districts/<CC>.js + index.js, from the sheet tables
python3 districts_5_check.py          # keys, region numbers, build stamps, coverage, overlap and sizes
python3 boundary_licences.py          # data/csv/Boundary Licences.csv: the licence of every geoBoundaries file used (states and districts)
```

Calling codes: libphonenumber's geocoding data maps dialling prefixes to place names. A district takes the code of the place matching its own name (exactly, else a spelling variant 88% alike, such as Tiruchchirappalli), else of its largest town that matches; only places in the same state count when the source names one. A district still without a code takes the code of the nearest town that has one, in the same state and within 50 km (`Code Matched To` then says "nearest: …"). Release 2026-12-03: 23,840 of 43,051 districts (55%) have a code, 12,658 by name and 11,182 from the nearest town. Countries with closed numbering plans have no area codes (France, Denmark, Norway, the Baltic states, Singapore, Costa Rica, Guatemala, Qatar and others), so their districts show none. Known slip: Istanbul's Asian districts can show 0212 (the European side) because the source names both sides "Istanbul".

Licences: geoBoundaries files carry different licences per country (CC BY, ODbL, CC BY-SA, public domain, national open licences); `boundary_licences.py` lists them from geoBoundaries' metadata. Oman is left out of the districts (`EXCLUDE` in step 3): its file is a direct permission to geoBoundaries, not an open licence. In the page files a calling code taken from the nearest town is stored with a leading ≈ and shown as approximate.

Region numbers in the district files point into `regions.js`, so **the districts belong to the stamped release set**: after any rebuild of `geo.js` / `regions.js`, run the district steps again (from step 1) and publish `site/shared/geo/districts/` with the other stamped files. Each district file carries the `regions.js` stamp, and the page ignores a file whose stamp differs.

Release 2026-12-03: 43,051 districts in 1,932 states of 109 countries; state coverage median 100% (101 states under 95%), overlap between districts at most 0.02%; `site/shared/geo/districts/` 15.1 MB, 9.5 MB gzipped, median country file 35 KB gzipped, largest Brazil 1.3 MB and Russia 1.1 MB gzipped.

## Known gaps
- No outline: Osh (city), and Tuzi and Zeta in Montenegro (no open data).
- Approximate: Taoudénit (Mali) is the old Salam commune; Naso Tjër Di (Panama) is the old Teribe corregimiento; Kavango West (Namibia) is three old constituencies. Kazakhstan's Aksuat district stays with East Kazakhstan.
- Regions follow the sheet. Where ISO 3166-2 is older (Madagascar), the ISO code column carries the former province's code.
