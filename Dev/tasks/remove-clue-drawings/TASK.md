# remove-clue-drawings

Idea: Remove the leftover code that draws number plates, bollards, poles and road lines
Started: 2026-12-23T06:10:35+00:00
main at start: 5bb4ed4

## Layers (bottom to top: finish each before the next)
- [ ] 1. Data / backend: source tables (data/csv), meta_extra.json, generator scripts (scripts/)
- [ ] 2. Middle: generated payloads rebuilt from layer 1, engine code (site/shared/engine, search, render)
- [ ] 3. Frontend: screens, layout and styles (site/index.html, site/desktop, site/mobile)

Mark a layer "n/a" if the task does not touch it.

Design change: no
(write "yes" if the task changes how a screen looks on purpose: a new layout, colours, spacing or motion; the UI Reviewer
then looks at every changed screen's pictures, not only the ones its checks flag)

## Files in this task
Working copies live in `files/`, at their repository path (files/site/desktop/app.js = site/desktop/app.js).
`base/` keeps main's copy of each file as it was at checkout, so main's later changes can be merged in (refresh).

## Expected result (what the owner should see)
-

## Task-specific tests the Tester should add
-
