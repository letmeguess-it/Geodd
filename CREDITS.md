# Credits and licences

This project combines our own work with open data and libraries. Each keeps its own licence.

## Our own work
| What | Files | Licence |
|---|---|---|
| Source code | `site/index.html`, `site/desktop/app.js`, `site/desktop/play.js` (Practice), `site/desktop/welcome.js`, `site/mobile/*` (the phone layout), `site/shared/engine/layout.js`, `site/shared/engine/search.js`, `site/shared/engine/render.js`, `site/shared/engine/globe.js`, `site/shared/engine/map.js` (the MapLibre globe, its map style and colours), `site/shared/engine/tier.js`, `site/shared/engine/layers.js`, `site/shared/data/credits.js` (device tiers, the map-layer registry and its credits), `site/shared/vendor/maplibre-boot.js` | MIT, see `LICENSE` |
| Route numbering, border, imagery, name and landscape build scripts | `scripts/routes/*`, `scripts/borders/*`, `scripts/imagery/*`, `scripts/names/*`, `scripts/landscape/*`, `scripts/refs/build_plonkit.py` | MIT, see `LICENSE` |
| Clue content: country rows, sign and road-line specs, bollard and pole specs, language notes, hand-written search clues, route numbering rules and schematics | `site/shared/data/data.js`, `site/shared/data/clues.js`, `site/shared/geo/clues_world.js`, `site/shared/data/routes.js`, `data/csv/*.csv` | CC BY 4.0, see `LICENSE-DATA` |

## Third-party data
| What | Source | Licence | Notes |
|---|---|---|---|
| Country borders and region outlines (admin-1) | [Natural Earth](https://www.naturalearthdata.com/) | Public domain | Simplified for the web. No credit required; we give it anyway. |
| Country outlines on the route maps (admin-0, 10m) | [Natural Earth](https://www.naturalearthdata.com/) | Public domain | Simplified for the web. |
| Current regions where Natural Earth is out of date, and districts used to build newer provinces | [geoBoundaries](https://www.geoboundaries.org/) gbOpen (Runfola et al. 2020) | **Per country**: CC BY, ODbL, CC BY-SA, public domain or a national open licence, listed in `data/csv/Boundary Licences.csv` | **Credit required.** Shown in the About popover. Cut to the Natural Earth country outlines and simplified. |
| Districts inside each state (names and borders) | [geoBoundaries](https://www.geoboundaries.org/) gbOpen ADM2, or ADM3 for Belgium, Germany, Greece and Italy (Runfola et al. 2020) | **Per country**, listed in `data/csv/Boundary Licences.csv` (Oman left out: its file is a direct permission to geoBoundaries, not an open licence) | **Credit required.** Shown in the About popover. Cut to our state outlines and simplified; tables in `data/csv/Districts.csv` and `District Borders.csv`. |
| District calling codes | [libphonenumber](https://github.com/google/libphonenumber) geocoding data (Google) | Apache 2.0 | Dialling prefix to place name, matched to districts by name or their largest towns. Shown in the About popover. |
| Terrain (mountain shading and colour by height) | [Terrain Tiles](https://registry.opendata.aws/terrain-tiles/) by Mapzen on AWS Open Data. United States 3DEP (formerly NED) and global GMTED2010 and SRTM terrain data courtesy of the U.S. Geological Survey; global ETOPO1 terrain data U.S. National Oceanic and Atmospheric Administration; Australia © Commonwealth of Australia (Geoscience Australia) 2017; Austria © offene Daten Österreichs – Digitales Geländemodell (DGM) Österreich; Canada: contains information licensed under the Open Government Licence – Canada; Europe: produced using Copernicus data and information funded by the European Union – EU-DEM layers; Mexico: INEGI, Continental relief, 2016; New Zealand: Crown copyright, Land Information New Zealand; Norway © Kartverket; United Kingdom © Environment Agency copyright and/or database right 2015, all rights reserved; ArcticDEM from DigitalGlobe, Inc. imagery ([full list](https://github.com/tilezen/joerd/blob/master/docs/attribution.md)) | Free open access; attribution required | Shown in the map footer and the About popover. Fetched from AWS only for the area on screen, from zoom 2.5, while the Terrain button is on. If AWS ever limits browser use (its old service notes aimed the S3 tiles at AWS servers), [Mapterhorn](https://mapterhorn.com/) serves the same Terrarium format for web maps. |
| World base layer (countries without coverage) | [Natural Earth](https://www.naturalearthdata.com/) 10m admin-0 | Public domain | |
| Satellite view imagery (`site/shared/imagery/day/`) | [NASA Blue Marble: Next Generation](https://visibleearth.nasa.gov/images/73909), December 2004, with topography and bathymetry, 5,400 × 2,700 (`world.topo.bathy.200412.3x5400x2700.jpg`), taken from the `basemap-data` package (`mpl_toolkits/basemap_data/bmng.jpg`) | Public domain (NASA) | **Credit given** in the map corner while Satellite is on, and in About. Cut into web-map tiles, zoom 0–4, by `scripts/imagery/build_tiles.py`. |
| Sharp satellite photo when zoomed in (streamed, nothing stored) | [EOxCloudless](https://cloudless.eox.at) (Sentinel-2 cloudless 2021) by EOX IT Services GmbH (Contains modified Copernicus Sentinel data 2021), from `tiles.maps.eox.at` | CC BY-NC-SA 4.0; EOX's public tile service is free for **non-commercial** use | **Credit required**, given in the map corner while it shows and in About. Drawn a little brighter, open sea recoloured to match Blue Marble. If Geodd ever carries ads or payments, a commercial licence from EOX or another photo is needed. |
| Night view city lights (`site/shared/imagery/night/`) | [NASA Black Marble 2016](https://science.nasa.gov/earth/earth-observatory/earth-at-night/maps), colour, 3 km (13,500 × 6,750, `BlackMarble_2016_3km.jpg`) | Public domain (NASA) | **Credit given** in the map corner while Day and night is on, and in About. Dark tones lifted slightly (gamma 0.85), cut into tiles zoom 0–4 by `scripts/imagery/build_tiles.py`; blended in the browser with the Blue Marble tiles by the live sun position. |
| Landing page (`site/shared/opening/`) | The Globe picture is a photograph of Geodd's own map (NASA Blue Marble); the Study, Look-alikes and Practice pictures are photographs of Geodd's own tabs. Roadside photos: Plonk It contributors, street imagery © Google | NASA: public domain. Plonk It: CC BY-NC-SA 4.0 | The roadside photos are shown from plonkit.net with a link to each country's guide; none is stored here, and the Practice picture is stored without its photo. The number plates are drawn by `plate.js`. |
| Relief and sea depth on the zoomed-out globe (`site/shared/imagery/relief/`) | NOAA ETOPO1 1 Arc-Minute Global Relief Model, ice surface (Amante and Eakins 2009, doi:10.7289/V5C8276M), read every 4 arc-minutes from NOAA's [ERDDAP server](https://coastwatch.pfeg.noaa.gov/erddap/griddap/etopo180.html) | Public domain (US Government) | **Credit given** in the map corner while Terrain is on, and in About. Hill shading and a sea-depth tint computed by `scripts/imagery/build_relief.py`, cut into tiles zoom 0–2 (lossy alpha). Loaded after the first picture; not drawn under Satellite. |
| Rivers layer (`site/shared/data/rivers.js`) | [Natural Earth](https://www.naturalearthdata.com/) 1:10m rivers and lake centerlines (global file; lake centerlines left out). HydroSHEDS HydroRIVERS was considered and not used: its v1 licence requires end-user licences and forbids stand-alone distribution. | Public domain | `scripts/landscape/build_rivers.py` |
| Biomes layer, Key Card biome line and Compare row (`site/shared/data/biomes.js`, `site/shared/data/biome_shares.js`) | [RESOLVE Ecoregions 2017](https://ecoregions.appspot.com/) (Dinerstein et al. 2017, "An Ecoregion-Based Approach to Protecting Half the Terrestrial Realm", BioScience 67(6)), merged into 14 biomes plus Rock and Ice, simplified to about 5 km with mapshaper; region shares computed against our own region shapes. Colours are RESOLVE's own biome colours. | CC BY 4.0 | `scripts/landscape/build_biomes.py` |
| Extra country names for search (`site/shared/data/names_extra.js`) | [Unicode CLDR](https://cldr.unicode.org/) 49 territory names in each territory's official languages, from the npm packages `cldr-localenames-full` and `cldr-core` | Unicode License v3 (notice in `site/shared/data/names_extra.UNICODE-LICENSE.txt`) | Only names search did not know yet (21 in 21 countries); long administrative forms left out. Built by `scripts/names/build_names_extra.py`. Credited in About. |
| Extra region names for search (`site/shared/data/names_regions.js`) | [Wikidata](https://www.wikidata.org/) labels of each region (matched by ISO 3166-2 code, P300) in its country's national official languages (from Unicode CLDR), fetched from query.wikidata.org on 2026-12-13 into `data/names/wikidata_regions.json` | CC0 1.0 | No credit required; given anyway in About. Only names search did not know (1,119 for 883 regions). Built by `scripts/names/wikidata_regions.py` and `build_names_extra.py`. The Wikidata download and the review list of possible alias errors (`data/names/Region Name Review.csv`) are build outputs kept out of the repository; rerun the scripts to recreate them. |
| Region capitals (`site/shared/data/region_capitals.js`), corrections and additions of 2026-12-13 | [Wikidata](https://www.wikidata.org/) capitals (P36, CC0) checked against [SimpleMaps World Cities Basic](https://simplemaps.com/data/world-cities) v1.91.4 (© Pareto Software, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)); only facts are used: names and positions come from our GeoNames towns. The SimpleMaps file itself is not in the repo. | CC0 / CC BY 4.0 | `scripts/names/decide_capitals.py`, `scripts/names/apply_capitals.py`, `scripts/names/region_capital_manual.csv` |
| Towns (name, position, population) | [GeoNames](https://www.geonames.org/) via the npm package `all-the-cities` | CC BY 4.0 | **Credit required.** Data from GeoNames, https://www.geonames.org, licensed under CC BY 4.0. |
| `all-the-cities` package (build step only) | npm | MIT | |
| Place search for names not on our town list (the search line's "Map" results) | [Photon](https://photon.komoot.io) by komoot, OpenStreetMap data | Free public service (fair use); data ODbL | **Credit given** in About. Asked only after a pause in typing, at most once per search. |
| Street map under the globe (roads, water, land cover, place names) | [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors, served as vector tiles by [OpenFreeMap](https://openfreemap.org) in the [OpenMapTiles](https://openmaptiles.org) schema | ODbL (data), free tile service | **Credit required.** Shown in the map's corner and in About. Loaded from the internet at view time; nothing is stored in this repository. |

### Licence of the files made from these outlines
`site/shared/geo/geo.js`, `site/shared/geo/geo_lite.js`, `site/shared/geo/regions.js`, `site/shared/geo/districts/*.js`, `data/csv/Districts.csv` and `data/csv/District Borders.csv` are made from the outlines above and are **not** covered by our CC BY 4.0 (`LICENSE-DATA`). Each country's part keeps its source's licence, listed in `data/csv/Boundary Licences.csv`: where the source is ODbL 1.0, that part is offered under ODbL 1.0 (Contains information from geoBoundaries, which is made available under the ODbL); where it is CC BY-SA, under the same CC BY-SA version; otherwise under the source's terms, with its credit.

## Third-party libraries
| Library (files in `site/`) | Licence |
|---|---|
| [d3](https://d3js.org/) v7 | ISC |
| [MapLibre GL JS](https://maplibre.org/) v6.21 (`maplibre-gl.mjs`, `maplibre-gl-worker.mjs`, `maplibre-gl.css`, loaded by `maplibre-boot.js`; licence in `maplibre-gl.LICENSE.txt`) | BSD-3-Clause |
| [country-flag-icons](https://gitlab.com/catamphetamine/country-flag-icons) | MIT |

Keep each library's licence header in its file if you copy it.

## Meta references
Clue content (bollards, utility poles, signs, language notes) was written in our own words, using these community guides as references. No text or photos were copied.

| Resource | Website | Used for |
|---|---|---|
| Plonk It | https://www.plonkit.net | Country guides; clue details and cross-checks |
| Geometas | https://www.geometas.com | Country and category meta pages; clue content and cross-checks |
| GeoCoach | https://www.geocoach.me | Bollard and utility pole guides (`scripts/meta/geocoach_2026_11.py`): front and back reflectors, post shapes, pole details |

## Route numbering references
The route numbering rules were written in our own words from public references, mainly Marcel Monterie's road numbering systems pages, Wikipedia articles on national road networks, and roads.org.uk for Great Britain. The routes are drawn by hand through real town positions; no route geometry was copied.

## Our own copies of photos
| What | Source | Licence | Notes |
|---|---|---|---|
| German number plate (`site/shared/data/photos/de-plate.webp`) | [Mhi, Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Germany_(D)_European_Union_license_plate_-_Number_KA_PA_777.jpg), 2005 | Public domain | No credit required; given anyway under the photo. Resized, with clear space added above and below. Shown before Plonk It's picture of state crests; Plonk It has no photo of a German plate. |

## Photo references
`data/csv/Visual Clue Sources.csv` lists Wikimedia Commons file paths. The images themselves are not stored here. Each keeps its own licence and author credit on its Commons page.

## AI assistance
Much of the data and code was drafted with Claude (Anthropic) and curated by the project owner. Treat clue details as learning aids and check anything important.

## Not affiliated
This is an unofficial fan project. It is not affiliated with, endorsed by or sponsored by GeoGuessr or its owners. "GeoGuessr" is a trademark of its owner and is used here only to describe what the project helps you practise.

## Plonk It photos and captions in the Key Card
The Key Card's Clues tab shows the photos and captions of each country's [Plonk It](https://www.plonkit.net) guide.

| What | Owner and licence | How it is used |
|---|---|---|
| Photos (screenshots and graphics in the guides) | Plonk It contributors, [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/), as stated on every Plonk It guide | Shown straight from plonkit.net (`https://www.plonkit.net/images/resize/…`); no image is stored in this repository. To show at once, a country's first few photos may be fetched by the visitor's browser just before its card opens (pointer resting on the country, or the Top 50 countries on Wi-Fi, at most every 3 days); they stay in the browser's own cache |
| Captions, guide sections, tip ids | Plonk It contributors, CC BY-NC-SA 4.0 | Stored in `site/shared/data/plonkit/<CODE>.js` (130 countries, 5,088 tips, read 12 Dec 2026), bold marks and link targets removed. These files are **not** under our CC BY 4.0 data licence: they keep CC BY-NC-SA 4.0 (non-commercial, share alike) and must keep this credit when reused |
| Street View imagery inside the screenshots | © Google | Unchanged, as Plonk It shows it |

Every Key Card names the guide it shows ("<country> on Plonk It"), the contributors and the licence, and each photo links back to its tip on plonkit.net. Countries without a Plonk It guide show a one-line note instead. The same photos and captions appear in Compare, Look-alikes and Practice. A licence notice sits beside the files (`site/shared/data/plonkit/LICENSE.md`). If Plonk It asks for changes, rebuild without the affected guides (`scripts/refs/README.md`).
