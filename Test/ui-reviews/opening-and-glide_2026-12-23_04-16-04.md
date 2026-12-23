# UI review 4: opening-and-glide (check of the fixes)

## Verdict
**PASS.** Both problems from the last review are fixed, and the normal layouts still look and work well.

## Method
- Delegated, read-only review of the fixes only. Design change: yes; the rest was covered by the earlier reviews.
- **Not run, as agreed: `Test/ui_review.py`** (its text checks and pixel comparison with main) and the Impeccable detector. Those parts are **unverified** in this round, and no screens were flagged.
- The page served at port 8101 has the same `site/` files as the staged task.
- I opened every panel at each size below, measured it, and looked at a picture of it with the button focused.
- The old browser was imitated by removing `OffscreenCanvas`; a real old phone was not tried.

## Blocking problems
None.

## What was checked
| Case | Result |
|---|---|
| No `OffscreenCanvas`, 390x780 and 360x640 | Phone layout. Tapping each of the four buttons left the landing page and opened the right tab. Buttons 44 px. |
| 568x320 and 568x300 | Sentence at most two lines, at least 8 px above the button. Buttons 44 px, nothing clipped, whole focus outline. |
| 667x331 and 844x390 | One-line sentence, at least 25 px above the button. Buttons 44 px, nothing clipped, whole focus outline. |
| 1366x768 | Fine. Buttons 38 px, the style guide's desktop size. |
| 390x780, normal | Fine. Buttons 44 px. |

No script errors and no sideways overflow in any case.

## Suggestions
- **P3:** on a phone on its side up to 370 px high, the panel heads are 40 px tall. This passes the 24 px minimum; the style guide asks for 44 px for main targets, but there is little height to spare.
- **P3, from the last review:** the words on the Earth cannot be reached by keyboard. Search on the Globe opens the same countries.

## Already on main
Not checked again; see the last review.

## Evidence
- Pictures, measurements script (temporary): `/tmp/uir4/` (`S-*.png` show the four panels together).
- Last full evidence folder: `Test/ui-reviews/opening-and-glide_2026-12-23_03-28-26/`.
