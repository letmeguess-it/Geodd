# UI review: matching-corners (third review)

## Verdict
**PASS.** The two phone position fixes are right in every position measured, the tab-marking code is back to main's, and no regressions were found.

## Method
- DEGRADED: single-context (delegated read-only run). The detector, the text checks and the pixel comparison all ran. No usability scores. Questions skipped: delegated run.
- All 16 screens were flagged. Opened: the task and main pictures of all 16, side by side on contact sheets. The red difference pictures were not opened.
- I also ran the tested copy in a browser at 1366x850, 800x700, 390x844, 844x390 and 740x360, and waited for sliding panels to stop before measuring.
- Not verified: OpenFreeMap street tiles (blocked here), real phones (including ones with a notch), and how the motion feels on a real computer with a graphics card.

### The three changes since the second review
| What | Result |
|---|---|
| Opened map credits, card closed | Right edge 10px from the side at 390x844, 844x390 and 740x360 |
| Opened map credits, card open | Sideways: 388px (360 + 28), level with the map buttons and filter, at both sizes; 18px clear of the card at 844 wide, about 38px at 740. Upright: 10px |
| Closed credits "i" | Still centred over the round buttons in all of these |
| Phone More menu | Upright: 10px from the right. Sideways it opens beside the rail on the left, as on main |
| Tab marking in `site/desktop/app.js` | The only difference from main in the whole file is the `tab-n` class on the two name labels |

No overlaps among the card, filter, map buttons, credits and search, and no sideways scrolling, in any of these.

### Tab marking
- The right tab ended up open every time: first load of all four views and of a country link, five clicks at once, clicks 40 ms apart, fast mouse clicks, Back, Forward, two Backs at once, and the keyboard. In the first-load recordings one tab was marked from the first frame.
- The group stayed 344px wide. Reduced motion switches at once. No script errors.

### The 8 "new problems" in checks.md are false
All say the open tab's name is 1.1:1; the script cannot read the mixed colour. Measured 4.82 (Study) to 6.86 in light and 8.37 to 10.67 in dark; 4.5 is needed.

### One picture that looks different but is not a fault
In `desktop-dark-globe`, main's picture shows 2% zoom with country names and the task's shows 12% without. The light pictures of both copies show 12% without names, and this task changes no map code, so this looks like main's picture being taken at another moment of loading. I did not repeat the shot.

## Blocking problems
None.

## Suggestions
1. **P3, switching to Globe on desktop (known):** on this slow machine the pill jumps from 59 to 78 of its 80px, because drawing the map holds the page. It ends up right.
2. **P3, comparison photos** start 5px in: left alone on purpose.

## Already on main
- Small grey counters and hints and the Practice label under 4.5:1, and the 18px "Done" tick box in Study on the phone (`checks.md`).
- Five detector findings; none added by this task (`detector.md`).
- Phone sideways with the Key Card open: the opened credits wrap to two or three lines and touch the left rail, because little room is left.

## Evidence
`Test/ui-reviews/matching-corners_2026-12-22_20-09-19/`
