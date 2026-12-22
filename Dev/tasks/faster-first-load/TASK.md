# faster-first-load

Idea: Split the big town and map files (places.js, geo.js) into one small file per country, so opening the globe or a country downloads far less
Started: 2026-12-22T18:34:31+00:00
main at start: 4e39871

## Layers (bottom to top: finish each before the next)
- [x] 1. Data / backend: new generator scripts/borders/split_countries.cjs (geo.js and places.js are not rebuilt or changed)
- [x] 2. Middle: site/shared/geo/borders/, towns/ and places_lite.js generated; globe.js patches one country at a time; map.js asks per country
- [x] 3. Frontend: loading code in app.js, globe-view.js, search-ui.js; no change to any screen's look

Mark a layer "n/a" if the task does not touch it.

Design change: no
(write "yes" if the task changes how a screen looks on purpose: a new layout, colours, spacing or motion; the UI Reviewer
then looks at every changed screen's pictures, not only the ones its checks flag)

## Files in this task
Working copies live in `files/`, at their repository path (files/site/desktop/app.js = site/desktop/app.js).
`base/` keeps main's copy of each file as it was at checkout, so main's later changes can be merged in (refresh).

Owner's go-ahead: "go" in the project chat, 22 Dec 2026, to item 1 of the coordinator's list (split the big town and map
files per country).

## Expected result (what the owner should see)
- The site looks and works the same, but downloads much less. Site files as sent compressed, map pictures, tiles and photos
  left out: opening it on a computer 3.4 MB -> 1.9 MB; the first tap on a country on a phone 3.8 MB -> 0.85 MB.
- Not smaller: what a phone downloads just to open the page (1.6 MB), and most of the search line's town list (1.5 -> 1.2 MB).
- The Key Card's language list (keycard.js, being changed in another task) still loads the town list, which it does not need.

## Task-specific tests the Tester should add
- Shared: test_country_split (country files match geo.js / places.js exactly).
- Task: test_split_page (what is fetched and when: desktop, phone, no WebGL, files unreachable).
