# UI review: german-plate-notes

## Verdict
PASS. The plate photo and the four notes look finished on desktop, phone and in dark mode, and nothing the task adds blocks it. One credit line in Compare should be corrected (P2 below).

## Method
- Delegated read-only run: Impeccable critique (Assessment A, inline) and audit, one reviewer, no questions asked.
- Detector ran on the task copy and on main: 0 findings added, 0 fixed, 5 already on main.
- Text checks and pixel comparison ran on 16 screens: 0 new problems, no screen flagged, so none of those pictures were opened.
- Those 16 screens do not show the Key Card. The eight Key Card screenshots supplied with the request were opened instead: Germany (desktop with tooltip, dark, phone), Guatemala, Lesotho, Andorra, North Macedonia (desktop and phone).
- The reviewer also opened the staged copy in a browser for Compare: Germany and France from the Globe (desktop light, phone light and dark), and Germany and Austria in Look-alikes. No script errors and no sideways scrolling. Pictures looked at: Globe Compare on desktop light and phone dark, Look-alikes on desktop light.
- Unverified by eye: the plate in Practice (question and answer). It was judged from the code and the passed test only. The Key Card was not run through the automatic contrast and touch-size checks.
- Motion: the task adds no animation or transition, and no CSS at all.

## What works
- The plate is first and the state crests second. The whole plate stays visible in the Key Card, the tooltip and Compare, including the wider phone crop.
- The space around the plate is see-through, so it takes the theme's own grey in light and dark.
- In the Key Card, the tooltip, the link name and the credit all say Wikimedia Commons. "On Plonk It" still opens Plonk It.
- The four notes use the existing note style. Guatemala and Lesotho wrap to two lines on desktop; longer text folds behind "More".
- Rule 3: no new library, outside server or font. The photo is stored in the site (13 KB), and its text and credit are escaped.

## Blocking problems
None.

## Suggestions
- P2, Compare, `site/desktop/compare.js` line 101: the line at the bottom still says all photos are by "Plonk It contributors, CC BY-NC-SA 4.0, shown from plonkit.net, not copied; each opens its guide". For the German plate that is wrong: it is public domain, stored in our site and opens Wikimedia Commons. The right credit shows only in the photo's tooltip. TASK.md asks for the same credit in Compare, so add the plate's credit to this line when Germany is compared.
- P2, Look-alikes, `site/desktop/lookalikes.js` line 17: the same sentence is fixed at the bottom of the page. It is wrong whenever the plate shows there (Germany compared, with "All" rows or a plate difference). Same fix, or softer wording such as "Photos: Plonk It contributors, unless the photo says otherwise".
- P3, Practice, `site/desktop/play.js` lines 40 and 43: the picture's description for screen readers still says "A Plonk It photo" for our own plate.
- P3, Look-alikes, `site/desktop/lookalikes.js` line 26: the link name always says "Plonk It". Germany has no number-plate pair today, so it does not show yet.
- P3, North Macedonia, Poles: the "Greek lamps" part sits behind "More". Only "Concrete poles, often with stork nests." shows at first, while the first photo is of the lamp.
- P3, phone, Germany: the caption is cut after "blue strip with a white...". A shorter first sentence would read better.

## Already on main
- Grey credit text (`--muted`) is about 3.9:1, under the 4.5:1 goal. The plate credit uses this same existing style.
- In dark mode the Key Card is see-through over the light map, so the credit line and "On Plonk It" are hard to read. The task does not change this.
- On the phone, the focus ring around the clue buttons is cut off at the top.
- The other items are in `checks.md` and `detector.md`.

## Evidence
`Test/ui-reviews/german-plate-notes_2026-12-23_03-33-32/`
