# UI review 3: opening-and-glide (the sliding panels)

## Verdict
**FAIL.** In current browsers the panels look and work well. On an upright phone with an older browser, all four "Open" buttons are cut off, so a finger cannot get past the landing page.

## Method
- Delegated, read-only review of the landing page's text column only. Design change: yes.
- **`Test/ui_review.py` was not run**, as asked: its four-tab pictures are unchanged since the last review. So there is no new `checks.md` and nothing was flagged by it. The standard text checks and the comparison with main are **unverified** in this round.
- I ran the Impeccable detector directly on the staged task and on main.
- I measured and looked at the page with each panel open at 1366x768, 390x780, 360x640, 667x331, 568x320 and 820x1180. I measured light mode at 1366x768 and 390x780. The page is always night, and its colours are the same in both.
- I tested the keyboard at 1366x768, 390x780, 667x331 and 568x320, Reduce motion at 1366x768, 390x780 and 568x320, and the older-browser version at 390x780 and 360x640.
- Not verified: a real phone, a real old browser (I imitated one by removing `OffscreenCanvas`), a real screen reader, and smoothness (no graphics chip here).

## Blocking problems
1. **P1: upright phone, older browser, no way in by touch.**
   - Who: browsers without `OffscreenCanvas`, for example Safari on iPhone before iOS 16.4.
   - What happens at 390x780: the panels are only 140 px wide, and the open panel's button falls below its cut-off edge. Globe: button starts at 486 px, panel ends at 448. Study 585 and 504. Look-alikes 663 and 560. Practice 696 and 616. I checked the whole screen in 4 px steps with each panel open: no point reaches a button. A second tap on an open head does nothing on a phone, by design. At 360x640 the Globe button is cut off too (414 and 376).
   - Why: in `site/shared/opening/opening.js`, `draw()` stops at line 133 (`bare`) before line 136 adds the `tall` class, so the phone gets the computer layout.
   - Change: set `tall` before that early return. When only the drawing fails later, `tall` is already set and the page is fine (checked at both sizes).

## Suggestions
- **P2, small phone on its side (568x320 and 568x300), Look-alikes open:** the sentence takes three lines and touches the button (0 px between them). The button is cut by 0.6 px, and the bottom of its focus outline is cut off. The other panels there, and all panels from 600 px wide, are fine. A shorter sentence or slightly wider panels at this size would settle it. Please fix it together with the blocking problem.
- **P3, phone on its side:** buttons are 38 px tall and heads 40 px (44 px at 371 to 520 px high). Both pass the 24 px minimum, but the style guide asks for 44 px for main ones. Upright phones have 44 px buttons and 46 to 48 px heads.
- **P3, still open:** the words on the Earth cannot be reached by keyboard. Search on the Globe opens the same countries.

## What is good
- **Text contrast** (needs 4.5:1), lowest measured: list text and level names 7.2:1 on Study, 7.6:1 on Globe, 7.7:1 on Look-alikes and Practice; button text 11.5:1; sentence 11.2:1 on Globe. Text outside the panels is about 12:1 or more. A few single pixels are lower where a star sits behind a letter (at most 5 of 21,125), which does not affect reading.
- **Nothing cut off or overlapping** at the six sizes in a current browser, apart from the 568x320 point. No sideways overflow and no script errors.
- **Keyboard:** Tab goes Globe, Open the Globe, Study, Look-alikes, Practice. Closed panels' buttons cannot be reached. Enter opens a panel, and Tab then lands on its button. `aria-expanded` is right each time.
- **Focus outline** is whole on heads and buttons in the pictures I opened, apart from the 568x320 point.
- **Mouse and touch:** resting opens a panel, a click on the open head goes in, a tap opens, and the button leads to its tab.
- **Motion:** the slide moves steadily with no overshoot and settles in about 0.6 s, as the style guide lists. With Reduce motion the panels swap at once.
- **Detector:** 7 findings, 5 of them on main. The two added warnings are false positives: gold "Geodd" is on `#060b18`, not the light page colour, and the "halo" is the simple Earth for old browsers.

## Already on main
The 5 detector findings above. Otherwise unchanged; see the first review.

## Evidence
- Pictures and scripts from this review (temporary): `/tmp/uir3/`. The blocking problem is in `Y.png` (left two), the 568x320 point in `zoom.png`.
- Newest full evidence folder: `Test/ui-reviews/opening-and-glide_2026-12-23_03-28-26/`. Its landing page pictures show the old text column.
