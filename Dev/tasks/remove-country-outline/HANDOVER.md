# Hand-over to testing: remove-country-outline

Time: 2026-12-20T11:04:14+00:00
main: 4049592

## Expected result
- No thick black outline (or white glow) around the selected or hovered country on the map, zoomed in or out.
- Everything else unchanged: clicking and hovering countries, the Key Card, tooltips, state picking, district codes, search, the street map's own grey borders.

## Tests asked for
- o-hover-line, o-sel-halo and o-sel-line exist but have visibility none; hover fill, district fill and street-map borders stay visible.
- map.js has a new ?v= stamp.

## Files to test (2)
- `site/index.html`
- `site/shared/engine/map.js`

## Development logs
- `Dev/logs/claude_2026-12-20_11-04-13.txt`
