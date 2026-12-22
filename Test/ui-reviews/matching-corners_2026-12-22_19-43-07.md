# UI review: matching-corners

## Verdict
**PASS.** The shapes now match, the edges line up and the Expand Pill works; nothing meets a failing rule. Three small alignment leftovers, all already on main, are worth fixing before the owner looks (suggestions 1 to 3).

## Method
- DEGRADED: single-context (delegated read-only run). The detector, the text checks and the pixel comparison all ran. No usability scores or saved critique snapshot. Questions skipped: delegated run.
- Flagged: 14 of 16 screens (all but the two phone Globe ones). Opened: the task pictures of desktop light Globe, Look-alikes and Practice; desktop dark Study, Look-alikes and Practice; phone light (all four, three beside main) and phone dark Look-alikes, Practice and Study; and the desktop light Study difference picture. Not opened: desktop light Study and desktop dark Globe task pictures.
- Extra: I ran the tested copy in a browser and measured positions, corners, colours and the animation, for the Key Card, language list, layers, filter, About, search, comparison, a Practice answer and the phone sideways. Also opened: the lead's "after" pictures for the phone, and its phone-sideways Key Card before and after.
- Not verified: OpenFreeMap street tiles (blocked here), real phones, and how smooth the motion feels on a real computer.

### The 11 "new problems" are not caused by this task
- Eight say the open tab's name has 1.1:1 contrast. False: the script cannot read the mixed colour behind the text. Measured: light 4.82 (Study) to 6.86, dark 8.37 to 10.67; 4.5 is needed.
- Three are the small blue question label in Practice (3.9:1 light, 4.3:1 dark). Its style did not change; the random question gave it different words. It is on main too.

### What was measured
- Desktop: title, Key Card, Study box, Look-alikes cards, Practice panels, map buttons, map credits and the About circle all sit 12px from the side.
- Phone: Study, Look-alikes, Practice, search, filter and map buttons all sit 10px from the side.
- Bottom map buttons: all 32px on desktop, one shared centre line.
- Tabs: the group stays 344px wide on every view and in every frame. Names are not cut off once open. GitHub opens on pointing and on keyboard focus. The focus ring shows. No sideways overflow from 1366 down to 640px.
- Motion: 0.4 s, no overshoot, not endless, and switched off with reduced motion. It animates width, which the owner asked for and the style guide now lists.

## Blocking problems
None.

## Suggestions
1. **P2, Globe on desktop:** the round search button sits 1px higher than the filter button beside it (top 63 and 64). `site/desktop/topbar.css`, last `.sbar` rule: `top:calc(100% + 13px)`.
2. **P2, About panel on desktop:** it ends 8px from the edge, not 12px, so it sticks out past the About circle and the Key Card line. `site/desktop/topbar.css`, `.about`: `right:12px`.
3. **P2, phone sideways:** the Key Card ends 8px from the right edge; the other phone items use 10px. `site/mobile/mobile.css`, landscape `.card`: `right:calc(10px + ...)`, and check the gaps to the map buttons.
4. **P2, worded buttons that are still pills:** "Done" in the phone language list (`.dd-done`) and "Switch to mobile view" in About (`.lay-sw`). The guide says 9px for buttons with words.
5. **P3, view icons:** circles in the desktop bar, rounded squares in the phone's bottom tabs and More menu. The task keeps the phone tabs on purpose, but the guide says "round icon"; either match them or write the exception down.
6. **P3, menu rows:** search and layers rows are 9px, language rows 6px. Pick one.
7. **P3, comparison:** photos start 5px inside the line used by the headings (739 and 734), from the padding on `.tw-c`.
8. **P3, phone map credits:** when opened out, the credit strip ends 17px from the edge, not 10px. This keeps its "i" centred over the buttons.
9. **P3, motion:** opening Look-alikes held the page for about 0.13 s in this test browser, so the start of the pill's growth was skipped. Drawing the view one frame later would show all of it.

## Already on main
- Suggestions 1 and 2 were measured the same on main; the rules behind 3, 4, 6 and 7 are not changed by this task.
- Small grey counters and hints under 4.5:1, the Practice label, and the 18px "Done" tick box in Study on the phone (`checks.md`).
- Five detector findings, none added by this task (`detector.md`).

## Evidence
`Test/ui-reviews/matching-corners_2026-12-22_19-43-07/`
