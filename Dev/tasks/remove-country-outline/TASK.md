# remove-country-outline

Idea: Remove the thick black outline drawn around the selected and hovered country on the map (it does not follow the coastline when zoomed in)
Started: 2026-12-20T11:03:59+00:00
main at start: 4049592

## Layers (bottom to top: finish each before the next)
- [x] 1. n/a. Data / backend: source tables (data/csv), meta_extra.json, generator scripts (scripts/)
- [x] 2. Middle (engine: site/shared/engine/map.js): generated payloads rebuilt from layer 1, engine code (site/shared/engine, search, render)
- [x] 3. Frontend (index.html: new ?v= stamp only): screens, layout and styles (site/index.html, site/desktop, site/mobile)

Mark a layer "n/a" if the task does not touch it.

## Files in this task
Working copies live in `files/`, at their repository path (files/site/desktop/app.js = site/desktop/app.js).

## Expected result (what the owner should see)
- No thick black outline (or white glow) around the selected or hovered country on the map, zoomed in or out.
- Everything else unchanged: clicking and hovering countries, the Key Card, tooltips, state picking, district codes, search, the street map's own grey borders.

## Task-specific tests the Tester should add
- o-hover-line, o-sel-halo and o-sel-line exist but have visibility none; hover fill, district fill and street-map borders stay visible.
- map.js has a new ?v= stamp.

## Parked (21 Dec 2026)
Folded into `split-screens` at the owner's request (one pull request into dev-test, then main). Its changes now live
there, on top of the per-screen file split; its tests moved to `Test/tasks/split-screens/`. Do not promote this task on
its own: its whole-file copies predate the split and would undo it. Next: nothing here; follow split-screens.
