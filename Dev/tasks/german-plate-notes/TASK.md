# german-plate-notes

Idea: Four pole and bollard notes (Guatemala, Lesotho, Andorra, North Macedonia) and a real German number plate photo
Started: 2026-12-23T03:27:53+00:00
main at start: 826d282

## Layers (bottom to top: finish each before the next)
- [x] 1. Data / backend: source tables (data/csv), meta_extra.json, generator scripts (scripts/)
- [x] 2. Middle: generated payloads rebuilt from layer 1, engine code (site/shared/engine, search, render)
- [x] 3. Frontend: screens, layout and styles (site/index.html, site/desktop, site/mobile)

Mark a layer "n/a" if the task does not touch it.

Design change: no
(write "yes" if the task changes how a screen looks on purpose: a new layout, colours, spacing or motion; the UI Reviewer
then looks at every changed screen's pictures, not only the ones its checks flag)

## Files in this task
Working copies live in `files/`, at their repository path (files/site/desktop/app.js = site/desktop/app.js).
`base/` keeps main's copy of each file as it was at checkout, so main's later changes can be merged in (refresh).

## Expected result (what the owner should see)
Owner's pick (23 Dec 2026): "Notes and German plate". No new look-alike pairs and nothing new in Compare or Look-alikes.
- Germany's Key Card, Plates: a photo of a real German plate first, the state crests second; the plate photo credits
  its author and opens its Wikimedia Commons page. Compare and Practice use the same photo and credit.
- One-line notes above the photos: Guatemala and Lesotho (Bollards), Andorra and North Macedonia (Poles).
- The plate photo is public domain and stored in the repo, because Wikimedia limits direct loading.

## Task-specific tests the Tester should add
- The four notes are in data.js; the look-alike pairs are still the same 99.
- In a browser: Germany's Plates tab shows our photo first (loaded, linked to Commons, credited) and the crests second;
  the other countries' Plonk It links and credits are unchanged.
