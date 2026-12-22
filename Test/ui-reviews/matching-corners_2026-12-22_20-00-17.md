# UI review: matching-corners (second review)

## Verdict
**PASS.** Six of the eight fixes from the first review work fully. Two work only partly (suggestions 1 and 2): neither is worse than before the fix, and neither breaks anything.

## Method
- DEGRADED: single-context (delegated read-only run). The detector, the text checks and the pixel comparison all ran. No usability scores. Questions skipped: delegated run.
- All 16 screens were flagged. Opened: the task pictures of all 16, with main's beside them for the eight phone ones, on contact sheets. The red difference pictures were not opened.
- I also ran the tested copy in a browser at 1366x850, 800x700, 390x844, 844x390 and 740x360, and measured positions, corners, colours and the tab motion frame by frame. For the motion I compared it with the same page without the new "wait one frame" step.
- Not verified: OpenFreeMap street tiles (blocked here), real phones (including ones with a notch), and how the motion feels on a real computer with a graphics card.

### The first review's suggestions, checked again
| No. | What | Result |
|---|---|---|
| 1 | Globe search button level with the filter | Fixed: both 64 to 104px from the top |
| 2 | About panel 12px from the right | Fixed, also in an 800px wide window |
| 3 | Phone sideways: Key Card 10px from the right | Fixed. It is 18px clear of the filter and map buttons at 844 wide; the credits clear it too. No overlaps |
| 4 | "Done" and the layout switch 9px | Fixed |
| 5 | Round view icons on the phone | Fixed in the tabs and the More menu, upright and sideways |
| 6 | Language rows 9px | Fixed on desktop and phone |
| 8 | Phone credits | Upright: fixed (10px open, "i" centred when closed). Sideways: closed is right, **open still ends 17px in** (suggestion 1) |
| 9 | Pill growth seen from its start | Right for Study, Look-alikes and Practice. **Globe still skips most of it** (suggestion 2) |

### Tab marking
- The right tab ended up open every time: first load of all four views and of a country link, five clicks at once, clicks 40 ms apart, fast mouse clicks, Back, Forward, two Backs at once, and the keyboard.
- No frame showed two open tabs, and the group stayed 344px wide. Only on first load are all the tabs closed for a moment (3 to about 240 ms here) before one opens; without the new step, Globe was marked from the first frame.
- Reduced motion still switches at once.

### The 11 "new problems" in checks.md are not caused by this task
- Eight say the open tab's name is 1.1:1. False: the script cannot read the mixed colour. Measured 4.82 (Study) to 6.86 in light, 8.37 to 10.67 in dark; 4.5 is needed.
- Three are the small blue question label in Practice (3.9:1 and 4.3:1). Its style did not change; a random question gave it other words. It is on main too.

## Blocking problems
None.

## Suggestions
1. **P2, phone sideways, open map credits:** the strip ends 17px from the edge, not 10px; with the Key Card open it ends at 395px while the buttons end at 388px. In `site/mobile/mobile.css` the new `:has(.maplibregl-compact-show)` rule is beaten by the two sideways rules just after it. Add sideways versions with `right:10px` and, with the card open, `right:calc(360px + 28px)`.
2. **P3, switching to Globe on desktop:** the pill goes from 59 to 78 of its 80px in one step, because drawing the map holds the page for about 0.15 s. The one-frame wait made no measurable difference on any tab. `requestAnimationFrame` runs before that frame is painted. Waiting two frames (`requestAnimationFrame` inside `requestAnimationFrame`) showed more of the growth in a quick trial, though not all of it. Either use that, or go back to the simple line.
3. **P3, phone More menu:** it ends 8px from the right edge, not 10px (`.mnav-more` in `site/mobile/mobile.css`). Its rule is not changed by this task.
4. **P3, comparison photos** start 5px in: left alone on purpose.

## Already on main
- Small grey counters and hints under 4.5:1, the Practice label, and the 18px "Done" tick box in Study on the phone (`checks.md`).
- Five detector findings; none added by this task (`detector.md`).

## Evidence
`Test/ui-reviews/matching-corners_2026-12-22_19-52-29/`
