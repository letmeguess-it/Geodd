# UI review: matching-corners (fourth review)

## Verdict
**FAIL.** With reduced motion switched on, the phone's new pill still fades in over 0.3 s, and its name is hard to read while it does. The task promises that reduced motion switches at once. Everything else about the new phone tabs is good; the fix is one selector.

## Method
- DEGRADED: single-context (delegated read-only run). The detector, the text checks and the pixel comparison all ran. No usability scores.
- All 16 screens were flagged. Opened: the task and main pictures of all 16, side by side on contact sheets. The red difference pictures were not opened.
- I also ran the tested copy in a browser, upright at 320, 360, 390 and 430 px wide and sideways at 844x390.
- Not verified: real phones (including ones with a notch), OpenFreeMap street tiles (blocked here), a screen reader itself (only the names the browser hands to it), pinching the globe (only dragging), and dark mode at 320 and 430 px.

## Blocking problems
1. **Reduced motion does not switch the pill at once** (upright phone, all four views). Severity P2 by itself; it blocks because it breaks this task's expected result ("Reduced motion switches at once") and the style guide's rule that every transition is turned off for reduced motion.
   - File: `site/mobile/mobile.css`, the `prefers-reduced-motion` line of the new "Expand Pill" block.
   - What happens: the width and name change at once, but the pill's colour takes 0.3 s. In light mode the near-white name sits on an almost white bar at first (picture taken at 50 ms: a pale beige pill with a white "Study").
   - Why: the transition is set on both `.mn::before` and `.mn[aria-current="page"]::before`. The second selector is stronger than the `.mn::before` in the reduced-motion line, so it wins.
   - What to change: add `html[data-ui="mobile"]:not([data-orient="landscape"]) .mn[aria-current="page"]::before` to the selectors in that reduced-motion line. Tried in the browser: 0.3 s becomes 0 s.
   - For the Tester: the test should also read the `::before` of the open tab with reduced motion on.

## What was checked and is right
| What | Result |
|---|---|
| Alignment | Icons share one centre line at every width; the names sit 1px higher. Closed icons are evenly spaced, with equal space on both sides of a pill in the middle. The group always runs from 10px to 10px from the sides, and so does a pill at the left end |
| Widths 320 to 430 | Nothing cut off, no sideways scrolling |
| Name contrast (4.5 needed) | Light 4.82 (Study) to 6.86; dark 8.37 to 10.67 |
| Tap areas | 57px tall; narrowest 44.8px (320 wide, Look-alikes open) |
| Names of closed tabs | Globe, Study, Look-alikes, Practice and More are all still announced as buttons |
| Mid-motion | One pill grows while the other closes, no overlap, group width constant, done in 0.4 s |
| Quick switching | Seven switches 40 ms apart end on the right tab; the page and bar agree |
| Keyboard | Tab, Enter and Escape work; the focus ring shows; Escape returns to More |
| More menu | Opens 10px from the right; its button darkens |
| Dragging the globe | The bar slides away and comes back with the pill intact |
| Larger text | Up to double size at 320 and 390: names fit, nothing overflows |
| Sideways rail | Every position and size equals main's; names stay under the icons |
| Rotating | Sideways, upright, sideways: right layout each time, and the same as at the start |
| Script errors | None |

The 16 "new problems" in `checks.md` are false: the script cannot read the mixed colour. The real figures are in the table (the desktop pill uses the same colours).

## Suggestions
1. **P3, focus ring:** it is a 9px-cornered box drawn over the sides of the pill and close to the screen's bottom. A pill-shaped ring around the drawn pill would match the new shape.
2. **P3, larger text:** at double text size on a 320px phone the closed tabs' tap areas narrow to 34.5px (still above the 24px minimum).
3. **P3, switching to Globe:** on this slow machine drawing the map holds the page, so the pill jumps most of the way. It ends up right.
4. **P3, style guide:** the Colours section still says the pill colour is for "the desktop top bar" only; it should name the phone's bottom tabs too.

## Already on main
- Small grey counters and hints under 4.5:1, and the 18px "Done" tick box in Study on the phone (`checks.md`).
- Five detector findings; none added by this task (`detector.md`).

## Evidence
`Test/ui-reviews/matching-corners_2026-12-22_20-30-34/`
