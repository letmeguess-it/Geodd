# UI review: matching-corners (fifth review)

## Verdict
**PASS.** With reduced motion the phone's pill now switches at once, which was the one problem that failed the last review. One small flaw remains in the new keyboard focus ring; it is a suggestion, not a failure.

## Method
- DEGRADED: single-context (delegated read-only run). The detector, the text checks and the pixel comparison all ran. No usability scores.
- All 16 screens were flagged (the task is a design change). Opened: the task and main pictures of all 16, side by side on contact sheets. The red difference pictures were not opened.
- Also run in a browser on the tested copy: upright at 320x568 and 390x844, sideways at 844x390, light and dark.
- This round measured only what changed since the fourth review, plus the evidence run. Results for larger text, dragging the globe, rotating and quick switching come from that review and were not repeated.
- Not verified: real phones (including ones with a notch), Safari and Firefox, OpenFreeMap street tiles (blocked here), a real screen reader.

## Blocking problems
None.

## What was checked and is right
| What | Result |
|---|---|
| Reduced motion, 390 wide, all four tabs, light and dark | Colour, width and name are final in the same instant; no animation runs |
| Normal motion, same tabs | Study, Look-alikes and Practice finish in 0.36 to 0.40 s. Globe took about 0.6 s, because drawing the map holds this slow machine |
| Focus ring, upright | 80 cases (5 tabs, 4 open views, 2 widths, light and dark): never cut by the screen edge or the bar, at least 5px clear of the bottom. 68 are whole; see suggestion 1 for the other 12 |
| Focus ring, sideways rail | Shows whole on all five buttons, light and dark |
| Tapping Study with a finger | No ring appears |
| More menu | Enter opens it, Escape closes it and the ring returns to More |
| Style guide | The Colours line now names the phone's bottom tabs |
| Script errors | None |

The 16 "new problems" in `checks.md` are false: the script cannot read the mixed colour. The fourth review measured the phone names at 4.82 or better; the colours have not changed.

## Suggestions
1. **P3, focus ring beside the open pill** (upright phone, `site/mobile/mobile.css`): when the focused tab is just left of the open one, the pill covers a short piece of the ring's right side (about a fifth of that curved end). It happens for Globe with Study open, Study with Look-alikes open, and Look-alikes with Practice open. The ring is still easy to see, so it does not block. Fix: add `z-index:1` to `html[data-ui="mobile"]:not([data-orient="landscape"]) .mn:focus-visible`. Tried in the browser at 320 wide with Study open: the ring is whole.
2. **P3, larger text** (from the fourth review): at double text size on a 320px phone the closed tabs narrow to 34.5px, still above the 24px minimum.
3. **P3, switching to Globe:** on a slow machine drawing the map holds the page, so the pill jumps most of the way. It ends up right.

## Already on main
- Small grey counters and hints under 4.5:1, and the 18px "Done" tick box in Study on the phone (`checks.md`).
- Five detector findings; none added by this task (`detector.md`).

## Evidence
`Test/ui-reviews/matching-corners_2026-12-22_20-38-49/`
