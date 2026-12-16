# Hand-over to testing: design-polish

Time: 2026-12-16T15:30:27+00:00
main: 935b170

## Expected result
- One small set of text sizes (11.2, 12, 13, 14, 16, 19.6px) instead of ~17; no normal text under 12px. Only short UPPERCASE
  labels and counters use 11.2px (was as small as 7.8px on phones in the Key Card's Plonk It tabs).
- Corners come from four steps (--r-sm/md/lg/xl) and one green/red pair (--ok/--bad) instead of hand-typed values.
- Sharing the link shows a preview card (title, description, og.png 1200x630).
- Phone tab bar: the open tab is a solid coloured tile.
- Phones: the map credits line no longer covers the layers button.
- Practice: right and wrong answers carry a ✓ / ✗ as well as green / red.

## Tests asked for
- index.html has og:title, og:description, og:image and twitter:card; site/og.png exists and is 1200x630.
- No font-size below .8rem in index.html / mobile.css CSS rules (except the map's own px labels).
- :root defines --fs-xs..--fs-xl, --r-sm..--r-xl, --ok, --bad; no raw #1f8a4c / #c33a32 left outside :root.
- mobile.css ?v= stamp changed.

## Files to test (3)
- `site/index.html`
- `site/mobile/mobile.css`
- `site/og.png`

## Development logs
- `Dev/logs/developer_2026-12-16_15-30-26.txt`
