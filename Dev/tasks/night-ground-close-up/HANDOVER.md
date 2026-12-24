# Hand-over to testing: night-ground-close-up

Time: 2026-12-23T20:31:24+00:00
main: 8e8e1a1

## Expected result
- 3D view and Day and night on, zoomed past 100% on land: dark ground, with blue only where the river is.
- The same by day when the sharp photo is unavailable. Nothing else looks different, and nothing more is downloaded.

## Tests asked for
- test_night_ground: Munnar at zoom 16.5, 17.6 and 18.5 in 3D is not sea blue: night at both picture depths, and day with the photo
  service down; layer order kept when Day and night is switched off and on.

## Files to test (1)
- `site/shared/engine/map.js`

## Development logs
- `Dev/logs/developer_2026-12-23_20-31-23.txt`
