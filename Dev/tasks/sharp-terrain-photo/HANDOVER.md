# Hand-over to testing: sharp-terrain-photo

Time: 2026-12-23T19:41:52+00:00
main: 6a3bce6

## Expected result
- Zooming in on the Globe, the ground stays sharp (snow, forest, rock, fields) instead of blurring; the whole globe looks as before.
- While the sharp photo loads, today's photo shows under it. If the service is down, the map looks as it did before this task.
- The sea keeps Blue Marble's lighter blues as you zoom in; the pale town areas show close up, as before.
- The map corner credits EOxCloudless while the photo shows, without covering the zoom slider; About names it too.
- Day and night on: no sharp photo, so the night side stays right.

## Tests asked for
- test_sharp_photo: with a stand-in photo service: nothing fetched on the whole globe; fetched when zoomed in; credit in the corner;
  town areas above the photo; sea pixels moved to the lighter blue and land pixels untouched; Day and night removes and restores it;
  a dead service gives up after a few tiles, with full shading back.
- shared test_offline: tiles.maps.eox.at added to the known outside servers (its fallback is Blue Marble).

## Files to test (8)
- `CREDITS.md`
- `docs/notes.md`
- `site/desktop/app.js`
- `site/desktop/globe.css`
- `site/index.html`
- `site/mobile/mobile.css`
- `site/shared/data/credits.js`
- `site/shared/engine/map.js`

## Development logs
- `Dev/logs/developer_2026-12-23_19-26-18.txt`
- `Dev/logs/developer_2026-12-23_19-28-46.txt`
- `Dev/logs/developer_2026-12-23_19-38-40.txt`
