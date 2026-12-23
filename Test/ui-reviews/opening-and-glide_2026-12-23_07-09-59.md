# UI review: opening-and-glide

## Verdict
**FAIL.** Two small faults the task causes on the new home page: a caption is cut off by the plate on a 360 px phone, and the
"photos can't be reached" notice covers the row of countries and cannot be closed.

## Method
- Delegated read-only run. The detector, text checks and pixel comparison against main all ran.
- Flagged: the Globe, desktop and phone, light and dark. Opened: phone dark, phone light and desktop dark (task and main).
  Desktop light was not opened: 0.03% of it changed, in the zoom slider, as in dark.
- `ui_review.py` opens the four tabs, not the home page. The home page was measured by its own script: all 12 countries, light and
  dark, at 360, 390, 768 and 1366 px and on a phone on its side (844 x 390), with Reduce motion and grey stand-ins for the photos.

## Blocking problems
1. **Caption cut off (360 px phone, Germany, light and dark).** The first caption takes six lines and its last word, "reflectors", goes
   under the number plate. Germany is one of the two countries the page changes to by itself.
   Change `site/shared/opening/opening.js`, `size()`, the `tall` scene: `a = W * .57` to `a = W * (W < 390 ? .5 : .57)`.
   Tried on a temporary copy: at 360, 375 and 389 px every country's caption ends at least 21 px above the plate.
2. **Notice that cannot be closed (offline, or plonkit.net down).** The site's notice "Plonk It photos can't be reached right now" lies
   over the home page. The page makes everything behind it unreachable, so the notice's x does nothing. At 360 px it covers the row of
   countries and the photo credit, and it was still there after 21 seconds. On main the x works.
   Change `site/shared/opening/opening.css`, add: `html[data-opening] .pk-down{display:none}`.
   Tried on a temporary copy: hidden on the home page, shown after "Open the Globe", and there the x works.

## Checked and fine
- White text on the flags: 6.4:1 or more everywhere except the caption above (limit 4.5:1).
- Keyboard order: four tabs, three captions, Open the Globe, the row of countries, the four pictures, footer. Every stop shows its outline.
  Enter on "Open the Globe" opens the Globe and moves the focus to its tab.
- Tap targets are 24 px or more. The footer's "Plonk It" link is 18 px high, which is allowed inside a sentence.
- No sideways scrolling, no text over other text or photos, no script errors.
- Reduce motion: after 6 seconds the page is still on the Netherlands. The CSS turns all its transitions off.
- `checks.md`: no new problems.
- Detector, two warnings added, both false positives: "image with no src" (`opening.js` sets the Practice photo's address) and "cramped
  padding" (`.op-in` has 104 px below it on desktop, 64 px on the phone).
- Design review of 07-05-22: it had no must-fix findings. Its values are in the style guide.

## Suggestions
- P2: at 320 px, four countries' first captions would still run 8 px under the plate after fix 1.
- P2: the home page has no main heading (`h1`): "Geodd" is a plain paragraph. Making `.op-n` an `h1` helps screen readers.
- P3: with Reduce motion on, the code still tilts the plate softly after the pointer. Holding it flat would be calmer.

## Already on main
33 text-check items and 5 detector items, listed in `checks.md` and `detector.md`.

## Not checked
Smoothness of the flight (no graphics card here), a real phone, and the real photos (stand-ins were used).

## Evidence
`Test/ui-reviews/opening-and-glide_2026-12-23_07-09-59/`. Home page pictures, outside the repository: `/tmp/wd/uir/`.
