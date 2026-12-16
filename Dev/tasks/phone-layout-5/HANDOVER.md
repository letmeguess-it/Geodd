# Hand-over to testing: phone-layout-5

Time: 2026-12-16T17:29:25+00:00
main: ea78be8

## Expected result
- Key Card facts (phones): "Drives | Call" stay one joined tile (caption, then value), now 44px high. Language is a tile of the same
  height with its caption ("Language") above and its name below (dropdown count and arrow on the right). The peek is 14px taller to fit.
- Study: the three stages (Beginner, Amateur, Pro) sit side by side as small cards, no arrows; progress is one line.
- Look-alikes: region chips are one row that slides sideways; empty photo slots are shorter; photo slots a little wider-shaped; credit line smaller.
- Practice: clue chips and filters are one row that slides sideways; intro is two lines; score is compact.
- The lists rise in once, one after another (off under "reduce motion"). Desktop and tablets unchanged.

## Tests asked for
- Key Card facts: three cells, equal height about 44px, Drives and Call joined, Language caption above its name inside the cell (Japan, India, Mongolia, upright and sideways).
- Study stages in one row, no arrows; Look-alikes and Practice filters in one row; desktop Study keeps its arrows.

## Files to test (3)
- `site/index.html`
- `site/mobile/keycard.js`
- `site/mobile/mobile.css`

## Development logs
- `Dev/logs/developer_2026-12-16_17-29-25.txt`
