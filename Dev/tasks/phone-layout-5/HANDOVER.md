# Hand-over to testing: phone-layout-5

Time: 2026-12-16T18:07:42+00:00
main: ea78be8

## Expected result
- Key Card facts (phones), per the owner's sketch: ONE tile with Drives on the first line and Call under it, each "caption | value" with
  the dividers in one column (44px high in all). Language is a tile beside it, the same height, with "Language" above its name and the
  count and arrow on the right; it takes all the width that is left. The peek is 14px taller to fit.
- Study: the three stages (Beginner, Amateur, Pro) sit side by side as small cards, no arrows; progress is one line.
- Look-alikes: region chips are one row that slides sideways; empty photo slots are shorter; photo slots a little wider-shaped; credit line smaller.
- Practice: clue chips and filters are one row that slides sideways; intro is two lines; score is compact.
- Call uses the coloured telephone emoji (☎️).
- Globe (upright phone): the map fills the screen behind the tab bar; the bar slides away while the map is dragged or pinched and returns a second after the finger lifts; the Key Card, map buttons, credits and hint drop with it. Not on other tabs, not sideways.
- The lists rise in once, one after another (off under "reduce motion"). Desktop and tablets unchanged.

## Tests asked for
- Key Card facts: Drives over Call in one tile (same left edge/width, dividers aligned), Language beside it, both 44px high, Language wide; caption above its name (Japan, India, Mongolia, upright and sideways).
- Study stages in one row, no arrows; Look-alikes and Practice filters in one row; desktop Study keeps its arrows.
- Globe drag hides the tab bar and it returns; stage fills the screen on the Globe only; Call tile has the coloured telephone.

## Files to test (5)
- `site/desktop/app.js`
- `site/index.html`
- `site/mobile/keycard.js`
- `site/mobile/mobile.css`
- `site/mobile/nav.js`

## Development logs
- `Dev/logs/developer_2026-12-16_17-29-25.txt`
- `Dev/logs/developer_2026-12-16_17-42-19.txt`
- `Dev/logs/developer_2026-12-16_17-56-18.txt`
- `Dev/logs/developer_2026-12-16_18-07-41.txt`
