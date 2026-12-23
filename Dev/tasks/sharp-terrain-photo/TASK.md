# sharp-terrain-photo

Idea: Sharp satellite photo (Sentinel-2, 10 m) under Terrain when zoomed in
Started: 2026-12-23T19:24:37+00:00
main at start: 6a3bce6

## Layers (bottom to top: finish each before the next)
- [x] 1. Data / backend: n/a (the photo is streamed; no data table or script changes)
- [x] 2. Middle: site/shared/engine/map.js (the sharp photo, sea colours, layer order, fallback), site/shared/data/credits.js
- [x] 3. Frontend: site/index.html (allowed servers), site/desktop/app.js (About text), site/desktop/globe.css (credits wrap beside the zoom slider), site/mobile/mobile.css (opened credits stay clear of the map buttons), CREDITS.md, docs/notes.md

Mark a layer "n/a" if the task does not touch it.

Design change: yes
(write "yes" if the task changes how a screen looks on purpose: a new layout, colours, spacing or motion; the UI Reviewer
then looks at every changed screen's pictures, not only the ones its checks flag)

## Files in this task
Working copies live in `files/`, at their repository path (files/site/desktop/app.js = site/desktop/app.js).
`base/` keeps main's copy of each file as it was at checkout, so main's later changes can be merged in (refresh).

Owner's words (project thread, 24 Dec 2026, India time): "The added Terrain feature looks unsatisfactory when zoomed in...", then
"Go with Full-detail photo. But, I need a mockup with zooming-in.", then, on the video mockup: "I like the zooming and terrain now.
Fix the 3 points that you mentioned above as well." (the three points: keep the lighter sea blues, bring back the pale town areas,
add the photo's credit).

## Expected result (what the owner should see)
- Zooming in on the Globe, the ground stays sharp (snow, forest, rock, fields) instead of blurring; the whole globe looks as before.
- While the sharp photo loads, today's photo shows under it. If the service is down, the map looks as it did before this task.
- The sea keeps Blue Marble's lighter blues as you zoom in; the pale town areas show close up, as before.
- The map corner credits EOxCloudless while the photo shows, without covering the zoom slider; About names it too.
- Day and night on: no sharp photo, so the night side stays right.

## Task-specific tests the Tester should add
- test_sharp_photo: with a stand-in photo service: nothing fetched on the whole globe; fetched when zoomed in; credit in the corner;
  town areas above the photo; sea pixels moved to the lighter blue and land pixels untouched; Day and night removes and restores it;
  a dead service gives up after a few tiles, with full shading back.
- shared test_offline: tiles.maps.eox.at added to the known outside servers (its fallback is Blue Marble).
