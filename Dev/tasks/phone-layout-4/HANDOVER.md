# Hand-over to testing: phone-layout-4

Time: 2026-12-16T17:11:38+00:00
main: 1531b81

## Expected result
- Globe on phones: the map fills the whole screen. The search line floats over it as a rounded pill, the filter is a round button beside it,
  no bar or divider line. The map buttons (layers, whole globe, zoom +, zoom -, back) are one column of round buttons down the
  right edge above the Key Card; the zoom slider is gone on phones (pinch still zooms). The map credits (i) sit bottom left.
  The hint is a small pill that fades. Items slide in once. Sideways: same, right of the rail and left of the Key Card panel.
- Practice answer set (after a wrong answer): the answer's photos are links again (single click or tap opens Plonk It), with the hover
  tooltip on desktop and long press on phones (no link menu), and NO credit line. The question photo keeps no link and its credit line.
- Desktop and tablets unchanged.

## Tests asked for
- Globe (upright and sideways): search pill floats at top and is under 44px; filter button beside it; layers, zoom in, zoom out and
  whole-globe buttons 36-44px, in one column at the right edge (upright); no slider; credits bottom left; nothing overlaps; Map layers
  rows one line; with a country open no control sits on the Key Card.
- Practice (touch): after a wrong answer the answer-set photos are links with data-href and no href, no credit lines; question photo
  keeps its credit; desktop answer-set photos keep href.

## Files to test (4)
- `site/desktop/app.js`
- `site/desktop/play.js`
- `site/index.html`
- `site/mobile/mobile.css`

## Development logs
- `Dev/logs/developer_2026-12-16_17-11-37.txt`
