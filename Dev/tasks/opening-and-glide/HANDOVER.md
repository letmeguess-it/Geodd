# Hand-over to testing: opening-and-glide

Time: 2026-12-23T03:36:10+00:00
main: 826d282

## Expected result
- Opening the site with no tab in the address: a landing page. "Geodd" in gold, "Adventure" struck out, "Oddventure" with "Odd" in coral,
  the line below, and links: Open the Globe (main), Study, Look-alikes, Practice. Beside them a real Earth: drag to spin it, the sun
  follows the pointer, pointing at a link shows that tab's labels on it, clicking a label opens its country.
- Open the Globe: the Earth flies to the map's own first view with no jump, the name goes to the top bar, the Globe tab is open.
- The "Geodd" title in the top bar and the Back button lead to the landing page again. Links to a tab or a country skip it.
- Works on a phone upright and sideways, by keyboard, in light and dark. Reduce motion: nothing moves by itself. Under 1 MB.
- A pin drop is one continuous flight (no slide, stop, fly). The + and - buttons, the slider, the wheel and flights to a place in
  view share one soft glide; pressing again on the way bends it. Streets are fetched at the click and fade in on arrival.
- The spin from the Americas at the start is gone, and a missing imagery tile is sea blue, not cream.

## Tests asked for
- test_opening: the landing page shows, its links and labels open the right place, lands on the map's own view, under 1 MB, title and
  Back return to it, keyboard, phone, skipped for links, Reduce motion; a pin drop is one unbroken movement; the wheel keeps the
  place under the pointer.

## Files to test (14)
- `CREDITS.md`
- `scripts/imagery/build_opening.py`
- `site/desktop/app.js`
- `site/desktop/boot.js`
- `site/desktop/start.js`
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
- `Dev/logs/developer_2026-12-22_21-58-11.txt`
- `Dev/logs/developer_2026-12-22_22-09-34.txt`
- `Dev/logs/developer_2026-12-23_03-23-22.txt`
- `Dev/logs/developer_2026-12-23_03-26-50.txt`
- `Dev/logs/developer_2026-12-23_03-36-09.txt`
