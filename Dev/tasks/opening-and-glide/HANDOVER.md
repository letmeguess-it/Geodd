# Hand-over to testing: opening-and-glide

Time: 2026-12-22T20:31:42+00:00
main: 3232c5c

## Expected result
- Opening the site on the plain globe: night over the Earth with city lights, the sun rises over its edge as the site loads,
  "street" in the languages of street signs lights up with the daylight, then the camera pulls back and the picture becomes the
  real globe with no jump. About 0.55 MB on a computer, 0.15 MB on a phone. It leaves when the map is ready; a click or a key
  hurries it. Links to a country or another tab, Reduce motion and Data Saver skip it.
- A pin drop is one continuous flight (no slide, stop, fly). The + and - buttons, the slider, the wheel and flights to a place in
  view share one soft glide; pressing again on the way bends it. Streets are fetched at the click and fade in on arrival.
- The spin from the Americas at the start is gone, and a missing imagery tile is sea blue, not cream.

## Tests asked for
- test_opening: shows, leaves by itself, lands on the map's own view, under 1 MB, hurries on a key, skipped for links and Reduce motion;
  a pin drop is one unbroken movement; the wheel keeps the place under the pointer.

## Files to test (11)
- `CREDITS.md`
- `scripts/imagery/build_opening.py`
- `site/index.html`
- `site/shared/engine/map.js`
- `site/shared/opening/day-s.webp`
- `site/shared/opening/day.webp`
- `site/shared/opening/draw.js`
- `site/shared/opening/night-s.webp`
- `site/shared/opening/night.webp`
- `site/shared/opening/opening.css`
- `site/shared/opening/opening.js`

## Development logs
- `Dev/logs/developer_2026-12-22_20-23-03.txt`
- `Dev/logs/developer_2026-12-22_20-31-40.txt`
