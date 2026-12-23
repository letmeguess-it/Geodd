# UI review: opening-and-glide (second look, after the two fixes)

## Verdict
**PASS.** Both faults from the review of 07-09-59 are fixed, and nothing overlaps on small phones.

## Method
- Delegated read-only run, kept to the two changes. `git diff` shows only two lines changed in the task's files since that review:
  one in `opening.js`, one in `opening.css`. The built copy serves exactly those two files.
- The detector, text checks and pixel comparison were **not run again**. Their results, and everything else, come from
  `opening-and-glide_2026-12-23_07-09-59.md`.
- The home page was measured with its own script: all 12 countries, light and dark, at 360 x 740, 360 x 640, 375 x 667, 389 x 844 and
  390 x 844, with Reduce motion and grey stand-ins for the photos.
- Pictures opened (Germany): 360 light and dark, 375 light, 390 light.

## Blocking problems
None.
1. **Caption cut off: fixed.** Every first caption now ends at least 21 px above the plate at 360 px, 42 px at 375 and 45 px at 390.
   No text lies over other text or a photo, nothing goes off the side, and there were no script errors.
2. **Notice that cannot be closed: fixed.** With the photos unreachable, the notice is hidden on the home page. It appears after
   "Open the Globe", and its x closes it.

## Suggestions
Unchanged from the first review:
- P2: at 320 px, four countries' first captions run 8 px under the plate (measured in the first review).
- P2: the home page has no main heading (`h1`).
- P3: with Reduce motion on, the plate still tilts softly after the pointer.

## Already on main
As listed in the first review: 33 text-check items and 5 detector items.

## Not checked
Smoothness of the flight, a real phone, and the real photos (stand-ins were used).

## Evidence
First review's folder: `Test/ui-reviews/opening-and-glide_2026-12-23_07-09-59/`. New pictures, outside the repository: `/tmp/wd/uir2/`.
