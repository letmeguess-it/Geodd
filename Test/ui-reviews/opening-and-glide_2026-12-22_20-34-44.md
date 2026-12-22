# UI review: opening-and-glide (second review)

## Verdict
**PASS.** The deeper dark-mode sky works, the sun now shows on every screen shape tried, and the style guide states the wait. In light mode the name still dips out of sight for a moment, only a little shorter than before. Nothing blocks.

## Method
- Delegated, read-only run of Impeccable's critique and audit, plus the style guide. A design change by the lead, who also updated the style guide.
- This review covers the three changes since `opening-and-glide_2026-12-22_20-24-55.md`. Findings for unchanged parts are carried over from that report, not checked again (keyboard, links that skip the opening).
- The detector, the text checks and the pixel comparison all ran. Flagged: Globe on computer and phone, light and dark. I opened their task and main pictures, not the red difference pictures. No other screen changed.
- Those pictures use Reduce motion, which skips the opening. For the name I froze a test copy of the opening at nine points of the pull-back (1440x900, light and dark) and measured the name against the sky behind it. The site files were not changed.
- For the sun I used the ready-made computer and phone stills, plus my own at 820x1180, 844x390 and 2200x900.
- Not verified: smoothness (no graphics chip here), and the exact timing of the name against the sky on a real computer. They run on two separate clocks.

## The three changes
1. **Name colour, light mode: slightly better, not solved.** Measured contrast: 9.7:1 at 42% of the pull-back, 2.7:1 at 47%, 2.4:1 at 52%, 8.0:1 at 56%. Calculated between those points, it touches 1:1 near 50%. It is under 3:1 for about 0.11 s of the 1.9 s, against about 0.14 s before.
2. **Dark-mode sky: good.** The name never measured under 7:1, and the blue settles into the dark page colour cleanly.
3. **Sun: good.** It is visible above the edge on every shape tried. On the upright phone it can be seen coming over the edge.
4. **Style guide: good.** The 2.5 s wait (0.5 s on a reload) matches `opening.js`.

## Checks explained
- `checks.md`: 0 new problems.
- `detector.md`: 2 warnings, both false positives. It compares the opening's pale text with the light page colour, but the text sits on the opening's own night sky (17.9:1 and 13.8:1, measured in the first review).

## Blocking problems
None.

## Suggestions (not blocking)
- P2, all screens (carried over): nothing says a click or key hurries the opening. Add a small quiet hint, or shorten the 2.5 s (`MIN` in `opening.js`).
- P3, computer, light mode (was P2; lowered because it lasts about a tenth of a second and hides nothing the visitor needs): the name's dip above. Going from pale to dark while the sky goes from dark to pale must cross once, so only a quicker switch helps. In `opening.css`, `#opening.go .op-t`, a colour change of `.04` starting at `.48` would cut the time under 3:1 to about 0.04 s by calculation. Check it on a real computer, because of the two clocks.
- P3, all screens (carried over): the "street" words are mostly readable only during the pull-back, for about a second.

## Already on main
25 text-check items (small grey `--muted` text at 3.9 to 4.3:1, one 18 px checkbox) and 5 detector items. None come from this task.

## Evidence
`Test/ui-reviews/opening-and-glide_2026-12-22_20-34-44/` (in `task/`: `name-light.jpg`, `name-dark.jpg` and `sun-shapes.jpg` are the opening stills; pictures are not committed).
