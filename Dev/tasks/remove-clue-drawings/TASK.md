# remove-clue-drawings

Idea: Remove the leftover code that draws number plates, bollards, poles and road lines
Started: 2026-12-23T06:10:35+00:00
main at start: 5bb4ed4

## Layers (bottom to top: finish each before the next)
- [x] 1. n/a (the coded clue columns stay: Look-alikes groups countries by them). Data / backend: source tables (data/csv), meta_extra.json, generator scripts (scripts/)
- [x] 2. render.js: the drawing code is gone, the flags and the reader for the coded columns stay. Middle: generated payloads rebuilt from layer 1, engine code (site/shared/engine, search, render)
- [x] 3. app.js uses the reader; the "Hover a drawing in the card" help line is gone. Frontend: screens, layout and styles (site/index.html, site/desktop, site/mobile)

Mark a layer "n/a" if the task does not touch it.

Design change: no
(write "yes" if the task changes how a screen looks on purpose: a new layout, colours, spacing or motion; the UI Reviewer
then looks at every changed screen's pictures, not only the ones its checks flag)

## Files in this task
Working copies live in `files/`, at their repository path (files/site/desktop/app.js = site/desktop/app.js).
`base/` keeps main's copy of each file as it was at checkout, so main's later changes can be merged in (refresh).

## Expected result (what the owner should see)
- Owner, 23 Dec 2026: "I thought we removed the illustrated or drawn metas completely from our project. [...] I want them completely gone."
- Nothing looks different (the drawings were already hidden since 15 Dec), except the help text no longer mentions drawings.
- No code that can draw a number plate, bollard, pole or road is left. Look-alikes, comparisons and Study still group and pick the same countries.

## Task-specific tests the Tester should add
- render.js has no drawing code, geo2d is gone everywhere, flags still work, and every coded clue reads the same as on main.
