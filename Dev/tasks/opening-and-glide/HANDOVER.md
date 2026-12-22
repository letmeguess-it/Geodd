# Hand-over to testing: opening-and-glide

Time: 2026-12-22T22:12:28+00:00
main: 826d282

## Expected result
- Opening the site on the plain globe: a man, a woman, a dog and a cat with backpacks puzzle over a big paper map that says "Geodd".
  "Geodd" in gold; "Adventure" gets a pen stroke through it and "Oddventure" appears beside it with "Odd" in coral; the line below.
  When the globe is ready she points, a pin drops, they let go, and the flat map curls into a ball, turns into the satellite Earth
  from the pin outwards and lands as the real globe with no jump. Under 1 MB on a computer, less on a phone. A click or a key hurries it.
  A reload in the same visit starts at the finding. Links to a country or another tab, Reduce motion and Data Saver skip it.
- A pin drop is one continuous flight (no slide, stop, fly). The + and - buttons, the slider, the wheel and flights to a place in
  view share one soft glide; pressing again on the way bends it. Streets are fetched at the click and fade in on arrival.
- The spin from the Americas at the start is gone, and a missing imagery tile is sea blue, not cream.

## Tests asked for
- test_opening: shows, leaves by itself, lands on the map's own view, under 1 MB, hurries on a key, skipped for links and Reduce motion;
  a pin drop is one unbroken movement; the wheel keeps the place under the pointer.

## Files to test (23)
- `CREDITS.md`
- `scripts/imagery/build_opening.py`
- `scripts/opening/build_films.py`
- `scripts/opening/build_map.cjs`
- `scripts/opening/travellers.py`
- `site/index.html`
- `site/shared/engine/map.js`
- `site/shared/opening/day-s.webp`
- `site/shared/opening/day.webp`
- `site/shared/opening/draw.js`
- `site/shared/opening/map.webp`
- `site/shared/opening/opening.css`
- `site/shared/opening/opening.js`
- `site/shared/opening/tall-act.mp4`
- `site/shared/opening/tall-act.webm`
- `site/shared/opening/tall-loop.mp4`
- `site/shared/opening/tall-loop.webm`
- `site/shared/opening/tall.webp`
- `site/shared/opening/wide-act.mp4`
- `site/shared/opening/wide-act.webm`
- `site/shared/opening/wide-loop.mp4`
- `site/shared/opening/wide-loop.webm`
- `site/shared/opening/wide.webp`

## Development logs
- `Dev/logs/developer_2026-12-22_20-23-03.txt`
- `Dev/logs/developer_2026-12-22_20-31-40.txt`
- `Dev/logs/developer_2026-12-22_21-58-11.txt`
- `Dev/logs/developer_2026-12-22_22-09-34.txt`
