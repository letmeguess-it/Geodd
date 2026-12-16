# phone-layout-5

Idea: Phone layout step 5: Study, Look-alikes and Practice re-layouts for phones; Key Card facts: Drives|Call tile and a two-line Language tile (caption above, data below) of equal height
Started: 2026-12-16T17:22:28+00:00
main at start: ea78be8

## Layers (bottom to top: finish each before the next)
- [x] n/a 1. Data / backend
- [x] n/a 2. Middle
- [x] 3. Frontend (mobile.css, keycard.js, index.html stamps): screens, layout and styles (site/index.html, site/desktop, site/mobile)

Mark a layer "n/a" if the task does not touch it.

## Files in this task
Working copies live in `files/`, at their repository path (files/site/desktop/app.js = site/desktop/app.js).

## Expected result (what the owner should see)
- Key Card facts (phones), per the owner's sketch: ONE tile with Drives on the first line and Call under it, each "caption | value" with
  the dividers in one column (44px high in all). Language is a tile beside it, the same height, with "Language" above its name and the
  count and arrow on the right; it takes all the width that is left. The peek is 14px taller to fit.
- Study: the three stages (Beginner, Amateur, Pro) sit side by side as small cards, no arrows; progress is one line.
- Look-alikes: region chips are one row that slides sideways; empty photo slots are shorter; photo slots a little wider-shaped; credit line smaller.
- Practice: clue chips and filters are one row that slides sideways; intro is two lines; score is compact.
- Call uses the coloured telephone emoji (☎️).
- Globe (upright phone): the map fills the screen behind the tab bar; the bar slides away while the map is dragged or pinched and returns a second after the finger lifts; the Key Card, map buttons, credits and hint drop with it. Not on other tabs, not sideways.
- Search only on the Globe (phones): a round magnifier button before the filter button; a tap opens it into a full bar (keyboard up), it shrinks back when empty and unfocused. The top bar is gone on Study, Look-alikes, Practice and More. Map credits (i) moved to the top right under the two buttons.
- Key Card tooltips on every meta: flag, domain, Drives, Call, Language, tabs (Clues, Routes, Compare), clue chips, Biomes (hover on desktop; long press on phones for the tab and chip buttons, short tap still works them).
- Desktop top pane: "Geodd" at the left; the grouped tabs, 3D, sign-in and About at the right. Search and filter leave the bar and float at the top left of the Globe: a round search button that stretches into a bar on hover or focus (the filter button slides along), then a round filter button. No search on the other views.
- The lists rise in once, one after another (off under "reduce motion"). Desktop and tablets unchanged.

## Task-specific tests the Tester should add
- Key Card facts: Drives over Call in one tile (same left edge/width, dividers aligned), Language beside it, both 44px high, Language wide; caption above its name (Japan, India, Mongolia, upright and sideways).
- Study stages in one row, no arrows; Look-alikes and Practice filters in one row; desktop Study keeps its arrows.
- Globe drag hides the tab bar and it returns; stage fills the screen on the Globe only; Call tile has the coloured telephone.
- Search circle at rest, opens on tap, shrinks back; no search bar on other tabs; credits at the top; tooltips on flag/domain/tabs/chips (hover and touch long press).
- Desktop: title left, tabs right, search circle (stretches on hover) and filter float at the top left of the globe, no search on other views.
