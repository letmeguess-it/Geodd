# design-polish

Idea: Design polish from the 17-tip reel: shared text sizes and colours, link preview, phone-safe heights, clear active tab, one-line buttons, keycard polish
Started: 2026-12-16T15:25:26+00:00
main at start: 935b170

## Layers (bottom to top: finish each before the next)
- [x] n/a 1. Data / backend: source tables (data/csv), meta_extra.json, generator scripts (scripts/)
- [x] n/a 2. Middle: generated payloads rebuilt from layer 1, engine code (site/shared/engine, search, render)
- [x] 3. Frontend: screens, layout and styles (site/index.html, site/desktop, site/mobile)

Mark a layer "n/a" if the task does not touch it.

## Files in this task
Working copies live in `files/`, at their repository path (files/site/desktop/app.js = site/desktop/app.js).

## Expected result (what the owner should see)
- One small set of text sizes (11.2, 12, 13, 14, 16, 19.6px) instead of ~17; no normal text under 12px. Only short UPPERCASE
  labels and counters use 11.2px (was as small as 7.8px on phones in the Key Card's Plonk It tabs).
- Corners come from four steps (--r-sm/md/lg/xl) and one green/red pair (--ok/--bad) instead of hand-typed values.
- Sharing the link shows a preview card (title, description, og.png 1200x630).
- Phone tab bar: the open tab is a solid coloured tile.
- Phones: the map credits line no longer covers the layers button.
- Practice: right and wrong answers carry a ✓ / ✗ as well as green / red.

## Task-specific tests the Tester should add
- index.html has og:title, og:description, og:image and twitter:card; site/og.png exists and is 1200x630.
- No font-size below .8rem in index.html / mobile.css CSS rules (except the map's own px labels).
- :root defines --fs-xs..--fs-xl, --r-sm..--r-xl, --ok, --bad; no raw #1f8a4c / #c33a32 left outside :root.
- mobile.css ?v= stamp changed.
