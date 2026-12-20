# UI review: remove-country-outline

Time: 2026-12-20_11-12-06 (UTC)
main: 4049592

## Verdict
PASS. The task only hides the thick black outline and white glow around the hovered or selected country, which is what the owner asked for. Nothing else on screen changes and no rule is broken.

## Method
- Delegated read-only run of Impeccable `critique` (Assessment A) and `audit`. No live mode, no dev server.
- Detector: ran twice through `Test/ui_review.py`. It found 0 new problems, fixed 0, and 4 were already on main.
- Screenshots: taken twice, 16 per side (desktop and phone, light and dark; Study, Look-alikes, Practice, Globe). 14 of the 16 pairs were byte-identical. Only the two desktop Globe shots differed.
  - Why the Globe shots differed: the task's shots caught the globe while it was still zooming in at startup (12% on the zoom slider, so the country names were not drawn yet). Main's shots were mostly taken at 2%. Main's dark shot at 12% in run 2 still had its names, so to make sure the task was not to blame I loaded both versions again in my own browser check and waited longer. That check had the same 4-second wait, the same screen visits and a 5-second settle. Task and main came out **pixel-identical** in light and dark mode, with country names showing and no page errors. The difference came from the screenshot tool's timing, not from this task.
- Not verified here: the sandbox blocks the street-map tiles (openfreemap) and Plonk It photos, so zoomed-in street-map views and a hover or click on a country could not be photographed. I judged those from the code instead: the three layers get `visibility: 'none'` and nothing in the code turns them back on.

## What changed (code)
- `site/shared/engine/map.js`: the layers `o-hover-line`, `o-sel-halo` and `o-sel-line` stay on the map but are now hidden. Their filters are still updated, which does no harm. The comment explains why.
- `site/index.html`: map.js stamp `?v=2026-12-16a` becomes `?v=2026-12-20a`.

## Blocking problems
None.

## Suggestions (P2/P3, for the owner, not failures)
1. **P2: the selected country no longer has any mark on the map.** Before, the black outline showed which country was open. Now the faint hover tint (`o-hover-fill`) skips the selected country on purpose, so the only sign of the choice is the Key Card. If that turns out to be confusing, a later task could give the selected country a soft tint, for example a selection version of `o-hover-fill` in `map.js`. A soft tint does not show stray edges the way a thick line does.
2. **P3: hover feedback is now very faint.** The only hover sign left is a 4 to 8% dark tint. That is hard to see on the satellite imagery and in dark mode. Tooltips still appear, so it is only a suggestion.
3. **P3: tidy-up.** The three hidden layers and their `setFilter` calls could be removed completely in a later clean-up. Hiding them is the smaller and safer change for now.
- Side note for the test tools (not this task): `Test/ui_shots.cjs` sometimes takes the Globe shot while the opening zoom is still running, which makes false differences. A longer wait before the Globe shot would make the comparisons more reliable.

## Audit
- Accessibility: no change to text, contrast, labels, focus or touch targets.
- Responsive (390 px phone): phone screenshots are identical to main's.
- Dark mode: identical in the steady state. The removed white glow was only a map line.
- Motion: no animation added or changed.
- Performance: slightly better, because three line layers are no longer drawn.
- Geodd rules (Rule 3): no new library, framework, build step, server, font or CDN. No new text from data. The changed file has a new `?v=` stamp.

## Already on main (not blocking)
- advisory: the clipped positioned child `div.gfilt-m` inside `main.stage` (`site/index.html`:900)
- warning: overused font (Roboto)
- warning: pulsing user-location dot (MapLibre's own CSS, endless animation)
- advisory: elastic easing `cubic-bezier(.2, .9, .25, 1.2)` (`site/mobile/mobile.css`:142)

## Evidence
- /home/user/Geodd/Test/ui-reviews/remove-country-outline_2026-12-20_11-05-11/ (run 1)
- /home/user/Geodd/Test/ui-reviews/remove-country-outline_2026-12-20_11-07-52/ (run 2)
