# Hand-over to testing: german-plate-notes

Time: 2026-12-23T03:39:05+00:00
main: 826d282

## Expected result
Owner's pick (23 Dec 2026): "Notes and German plate". No new look-alike pairs and nothing new in Compare or Look-alikes.
- Germany's Key Card, Plates: a photo of a real German plate first, the state crests second; the plate photo credits
  its author and opens its Wikimedia Commons page. Compare and Practice use the same photo and credit.
- One-line notes above the photos: Guatemala and Lesotho (Bollards), Andorra and North Macedonia (Poles).
- The plate photo is public domain and stored in the repo, because Wikimedia limits direct loading.

## Tests asked for
- The four notes are in data.js; the look-alike pairs are still the same 99.
- In a browser: Germany's Plates tab shows our photo first (loaded, linked to Commons, credited) and the crests second;
  the other countries' Plonk It links and credits are unchanged.

## Files to test (12)
- `CREDITS.md`
- `data/csv/2D Visual Clues.csv`
- `scripts/meta/README.md`
- `scripts/meta/build_data.py`
- `scripts/meta/meta_extra.json`
- `site/desktop/boot.js`
- `site/desktop/compare.js`
- `site/desktop/keycard.js`
- `site/desktop/lookalikes.js`
- `site/desktop/play.js`
- `site/shared/data/data.js`
- `site/shared/data/photos/de-plate.webp`

## Development logs
- `Dev/logs/developer_2026-12-23_03-28-57.txt`
- `Dev/logs/developer_2026-12-23_03-30-24.txt`
- `Dev/logs/developer_2026-12-23_03-39-04.txt`
