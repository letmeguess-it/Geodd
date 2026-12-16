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
- Key Card facts (phones): "Drives | Call" stay one joined tile (caption, then value), now 44px high. Language is a tile of the same
  height with its caption ("Language") above and its name below (dropdown count and arrow on the right). The peek is 14px taller to fit.
- Study: the three stages (Beginner, Amateur, Pro) sit side by side as small cards, no arrows; progress is one line.
- Look-alikes: region chips are one row that slides sideways; empty photo slots are shorter; photo slots a little wider-shaped; credit line smaller.
- Practice: clue chips and filters are one row that slides sideways; intro is two lines; score is compact.
- The lists rise in once, one after another (off under "reduce motion"). Desktop and tablets unchanged.

## Task-specific tests the Tester should add
- Key Card facts: three cells, equal height about 44px, Drives and Call joined, Language caption above its name inside the cell (Japan, India, Mongolia, upright and sideways).
- Study stages in one row, no arrows; Look-alikes and Practice filters in one row; desktop Study keeps its arrows.
