# Text checks: opening-and-glide

Time: 2026-12-22_22-00-39
Design change (TASK.md): yes
Changed files under site/: `site/index.html`, `site/shared/engine/map.js`, `site/shared/opening/day-s.webp`, `site/shared/opening/day.webp`, `site/shared/opening/draw.js`, `site/shared/opening/map.webp`, `site/shared/opening/opening.css`, `site/shared/opening/opening.js`, `site/shared/opening/tall-act.mp4`, `site/shared/opening/tall-act.webm`, `site/shared/opening/tall-loop.mp4`, `site/shared/opening/tall-loop.webm`, `site/shared/opening/tall.webp`, `site/shared/opening/wide-act.mp4`, `site/shared/opening/wide-act.webm`, `site/shared/opening/wide-loop.mp4`, `site/shared/opening/wide-loop.webm`, `site/shared/opening/wide.webp`

**Look at the pictures of these screens only: desktop-dark-globe, desktop-dark-look-alikes, desktop-dark-practice, desktop-light-globe, desktop-light-look-alikes, desktop-light-practice, phone-dark-globe, phone-dark-look-alikes, phone-light-globe, phone-light-look-alikes**
(pictures: `task/<screen>.png`, `main/<screen>.png`, `diff/<screen>-diff.png` with the changed pixels in red)

Changes inside the map are counted apart ("Map changed"): map labels and tiles come out a little different on every
run, so they flag a screen only when the task changes map code (site/shared/engine/) or is a design change.

| Screen | Pixels changed | Map changed | Changed area (x, y, width, height) | New problems | Flagged |
|---|---|---|---|---|---|
| desktop-dark-globe | 0.03% | 8.04% | 103, 814, 172, 16 | 0 | **yes**: 8.0% of the map changed and the task changes map code |
| desktop-dark-look-alikes | 11.77% | - | 747, 258, 594, 449 | 0 | **yes**: 11.8% of the screen changed |
| desktop-dark-practice | 11.03% | - | 299, 81, 1036, 738 | 0 | **yes**: 11.0% of the screen changed |
| desktop-dark-study | 0.00% | - | - | 0 | no |
| desktop-light-globe | 0.03% | 7.53% | 103, 814, 172, 17 | 0 | **yes**: 7.5% of the map changed and the task changes map code |
| desktop-light-look-alikes | 10.89% | - | 747, 258, 594, 449 | 0 | **yes**: 10.9% of the screen changed |
| desktop-light-practice | 7.88% | - | 299, 81, 1036, 738 | 0 | **yes**: 7.9% of the screen changed |
| desktop-light-study | 0.00% | - | - | 0 | no |
| phone-dark-globe | 0.00% | 15.28% | - | 0 | **yes**: 15.3% of the map changed and the task changes map code |
| phone-dark-look-alikes | 13.27% | - | 23, 226, 344, 349 | 0 | **yes**: 13.3% of the screen changed |
| phone-dark-practice | 0.00% | - | - | 0 | no |
| phone-dark-study | 0.00% | - | - | 0 | no |
| phone-light-globe | 0.00% | 13.16% | - | 0 | **yes**: 13.2% of the map changed and the task changes map code |
| phone-light-look-alikes | 7.17% | - | 23, 226, 344, 105 | 0 | **yes**: 7.2% of the screen changed |
| phone-light-practice | 0.00% | - | - | 0 | no |
| phone-light-study | 0.00% | - | - | 0 | no |

## New problems the task copy has and main does not (0)
None.

## Problems the task fixes (3)
- desktop-dark-practice: low text contrast 4.3:1 (needs 4.5:1) at section.pl-q > div.pl-kind: "Plates · new card"
- desktop-light-practice: low text contrast 3.9:1 (needs 4.5:1) at section.pl-q > div.pl-kind: "Plates · new card"
- desktop-light-practice: low text contrast 3.9:1 (needs 4.5:1) at section.pl-q > p.pl-phcr: "Photo: Plonk It contributors · CC BY-NC-"

## Already on main, not blocking (31, each listed once)
- low text contrast 1.0:1 (needs 4.5:1) at button.mn > span: "Globe"
- low text contrast 1.0:1 (needs 4.5:1) at button.mn > span: "Look-alikes"
- low text contrast 1.0:1 (needs 4.5:1) at button.mn > span: "Practice"
- low text contrast 1.0:1 (needs 4.5:1) at button.mn > span: "Study"
- low text contrast 1.1:1 (needs 4.5:1) at button.tab > span.tab-n: "Globe"
- low text contrast 1.1:1 (needs 4.5:1) at button.tab > span.tab-n: "Look-alikes"
- low text contrast 1.1:1 (needs 4.5:1) at button.tab > span.tab-n: "Practice"
- low text contrast 1.1:1 (needs 4.5:1) at button.tab > span.tab-n: "Study"
- low text contrast 3.9:1 (needs 4.5:1) at aside.pl-side > p.pl-cr: "Photos: Plonk It contributors, CC BY-NC-"
- low text contrast 3.9:1 (needs 4.5:1) at b > small: "/ 816"
- low text contrast 3.9:1 (needs 4.5:1) at button.chip.tw-r > span.n: "11"
- low text contrast 3.9:1 (needs 4.5:1) at button.chip.tw-r > span.n: "15"
- low text contrast 3.9:1 (needs 4.5:1) at button.chip.tw-r > span.n: "22"
- low text contrast 3.9:1 (needs 4.5:1) at button.chip.tw-r > span.n: "99"
- low text contrast 3.9:1 (needs 4.5:1) at button.sd-stage > span.sd-sc: "0/3"
- low text contrast 3.9:1 (needs 4.5:1) at div > span: "in a row (best 0)"
- low text contrast 3.9:1 (needs 4.5:1) at div > span: "right this visit (0 of 0)"
- low text contrast 3.9:1 (needs 4.5:1) at div.pl-wide > span: "cards learnt (right three times in a row"
- low text contrast 3.9:1 (needs 4.5:1) at div.sd-t > span.sd-tag: "Next up"
- low text contrast 3.9:1 (needs 4.5:1) at section.pl-q > div.pl-kind: "Road lines · new card"
- low text contrast 3.9:1 (needs 4.5:1) at section.pl-q > p.pl-phcr: "Photo: Plonk It contributors · CC BY-NC-"
- low text contrast 3.9:1 (needs 4.5:1) at span.sd-st > span: "Read the roadside"
- low text contrast 3.9:1 (needs 4.5:1) at span.sd-st > span: "Split the hard pairs"
- low text contrast 4.3:1 (needs 4.5:1) at b > span: "/10"
- low text contrast 4.3:1 (needs 4.5:1) at button.sd-stage.on > span.sd-sc: "0/4"
- low text contrast 4.3:1 (needs 4.5:1) at div.sd-prog > span: "steps done"
- low text contrast 4.3:1 (needs 4.5:1) at div.sd-t > span.sd-tag: "Next up"
- low text contrast 4.3:1 (needs 4.5:1) at div.twv > p.tw-cr: "Photos: Plonk It contributors, CC BY-NC-"
- low text contrast 4.3:1 (needs 4.5:1) at section.pl-q > div.pl-kind: "Road lines · new card"
- low text contrast 4.3:1 (needs 4.5:1) at span.sd-st > span: "Read the signs"
- touch target under 24x24 px: label.sd-done > input "Done" (18x18)

