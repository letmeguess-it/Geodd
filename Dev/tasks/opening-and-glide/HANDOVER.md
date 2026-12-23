# Hand-over to testing: opening-and-glide

Time: 2026-12-23T07:15:16+00:00
main: 5bb4ed4

## Expected result
- Opening the site with no tab in the address: the home page. "GEODD" is pressed into a Dutch number plate on the toned Dutch flag, with three
  real roadside photos, their captions, the driving side, domain, calling code, language and sample words. It changes to Germany and Japan,
  then rests. Drag, the arrow keys or the row of domains lead to twelve countries.
- It stays until a tab is picked: Globe, Study, Look-alikes and Practice at the top, and again below with a picture of each.
- Open the Globe: the page closes into the Earth on the map's own first view, the plate goes to the title, the Globe tab is open.
- The "Geodd" title in the top bar and the Back button lead to the home page again, on the country it was left on. Links to a tab or a country skip it.
- Works on a phone upright and sideways, by keyboard, in light and dark, and without WebGL (a plain plate). Reduce motion: nothing moves by
  itself. Under 1 MB without the photos, which come from plonkit.net after the first paint.
- A pin drop is one continuous flight (no slide, stop, fly). The + and - buttons, the slider, the wheel and flights to a place in
  view share one soft glide; pressing again on the way bends it. Streets are fetched at the click and fade in on arrival.
- The spin from the Americas at the start is gone, and a missing imagery tile is sea blue, not cream.

## Tests asked for
- test_opening: the home page shows, changes twice and rests, its words, photos and links are right, drag, keys and domains change the country,
  the flight lands on the map's own view, under 1 MB, title and Back return to it, keyboard, phone, no WebGL, skipped for links, Reduce
  motion; a pin drop is one unbroken movement; the wheel keeps the place under the pointer.

## Files to test (17)
- `CREDITS.md`
- `site/desktop/app.js`
- `site/desktop/boot.js`
- `site/desktop/start.js`
- `site/index.html`
- `site/shared/engine/map.js`
- `site/shared/opening/countries.js`
- `site/shared/opening/globe.webp`
- `site/shared/opening/look-alikes-dark.webp`
- `site/shared/opening/look-alikes.webp`
- `site/shared/opening/opening.css`
- `site/shared/opening/opening.js`
- `site/shared/opening/plate.js`
- `site/shared/opening/practice-dark.webp`
- `site/shared/opening/practice.webp`
- `site/shared/opening/study-dark.webp`
- `site/shared/opening/study.webp`

## Development logs
- `Dev/logs/caption-fix_2026-12-23_07-05-51.txt`
- `Dev/logs/developer_2026-12-22_20-23-03.txt`
- `Dev/logs/developer_2026-12-22_20-31-40.txt`
- `Dev/logs/developer_2026-12-22_21-58-11.txt`
- `Dev/logs/developer_2026-12-22_22-09-34.txt`
- `Dev/logs/developer_2026-12-23_03-23-22.txt`
- `Dev/logs/developer_2026-12-23_03-26-50.txt`
- `Dev/logs/developer_2026-12-23_03-36-09.txt`
- `Dev/logs/developer_2026-12-23_04-01-50.txt`
- `Dev/logs/developer_2026-12-23_04-04-20.txt`
- `Dev/logs/developer_2026-12-23_04-11-29.txt`
- `Dev/logs/home-page_2026-12-23_07-00-29.txt`
- `Dev/logs/ui-review-fixes_2026-12-23_07-15-13.txt`
