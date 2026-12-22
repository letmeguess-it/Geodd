# Text checks: matching-corners

Time: 2026-12-22_20-30-34
Design change (TASK.md): yes
Changed files under site/: `site/desktop/app.js`, `site/desktop/compare.css`, `site/desktop/globe.css`, `site/desktop/keycard.css`, `site/desktop/lookalikes.css`, `site/desktop/practice.css`, `site/desktop/shared.css`, `site/desktop/start.css`, `site/desktop/study.css`, `site/desktop/topbar.css`, `site/mobile/mobile.css`

**Look at the pictures of these screens only: desktop-dark-globe, desktop-dark-look-alikes, desktop-dark-practice, desktop-dark-study, desktop-light-globe, desktop-light-look-alikes, desktop-light-practice, desktop-light-study, phone-dark-globe, phone-dark-look-alikes, phone-dark-practice, phone-dark-study, phone-light-globe, phone-light-look-alikes, phone-light-practice, phone-light-study**
(pictures: `task/<screen>.png`, `main/<screen>.png`, `diff/<screen>-diff.png` with the changed pixels in red)

Changes inside the map are counted apart ("Map changed"): map labels and tiles come out a little different on every
run, so they flag a screen only when the task changes map code (site/shared/engine/) or is a design change.

| Screen | Pixels changed | Map changed | Changed area (x, y, width, height) | New problems | Flagged |
|---|---|---|---|---|---|
| desktop-dark-globe | 0.97% | 1.09% | 10, 8, 1344, 832 | 1 | **yes**: 1.0% of the screen changed; 1 new check problem(s); 1.1% of the map changed |
| desktop-dark-look-alikes | 1.04% | - | 11, 8, 1343, 812 | 1 | **yes**: 1.0% of the screen changed; 1 new check problem(s) |
| desktop-dark-practice | 5.13% | - | 11, 8, 1343, 811 | 1 | **yes**: 5.1% of the screen changed; 1 new check problem(s) |
| desktop-dark-study | 1.91% | - | 11, 8, 1347, 834 | 1 | **yes**: 1.9% of the screen changed; 1 new check problem(s) |
| desktop-light-globe | 0.97% | 0.03% | 10, 4, 1344, 836 | 1 | **yes**: 1.0% of the screen changed; 1 new check problem(s) |
| desktop-light-look-alikes | 1.02% | - | 11, 4, 1343, 816 | 1 | **yes**: 1.0% of the screen changed; 1 new check problem(s) |
| desktop-light-practice | 5.67% | - | 11, 4, 1343, 834 | 1 | **yes**: 5.7% of the screen changed; 1 new check problem(s) |
| desktop-light-study | 2.04% | - | 11, 4, 1347, 838 | 1 | **yes**: 2.0% of the screen changed; 1 new check problem(s) |
| phone-dark-globe | 1.40% | - | 10, 787, 352, 50 | 1 | **yes**: 1.4% of the screen changed; 1 new check problem(s) |
| phone-dark-look-alikes | 13.94% | - | 9, 55, 371, 782 | 1 | **yes**: 13.9% of the screen changed; 1 new check problem(s) |
| phone-dark-practice | 1.61% | - | 26, 506, 336, 331 | 1 | **yes**: 1.6% of the screen changed; 1 new check problem(s) |
| phone-dark-study | 1.55% | - | 9, 153, 370, 684 | 1 | **yes**: 1.5% of the screen changed; 1 new check problem(s) |
| phone-light-globe | 1.63% | - | 10, 787, 352, 50 | 1 | **yes**: 1.6% of the screen changed; 1 new check problem(s) |
| phone-light-look-alikes | 15.08% | - | 9, 55, 371, 782 | 1 | **yes**: 15.1% of the screen changed; 1 new check problem(s) |
| phone-light-practice | 1.79% | - | 26, 506, 336, 331 | 1 | **yes**: 1.8% of the screen changed; 1 new check problem(s) |
| phone-light-study | 1.57% | - | 9, 153, 371, 684 | 1 | **yes**: 1.6% of the screen changed; 1 new check problem(s) |

## New problems the task copy has and main does not (16)
- desktop-dark-globe: low text contrast 1.1:1 (needs 4.5:1) at button.tab > span.tab-n: "Globe"
- desktop-dark-look-alikes: low text contrast 1.1:1 (needs 4.5:1) at button.tab > span.tab-n: "Look-alikes"
- desktop-dark-practice: low text contrast 1.1:1 (needs 4.5:1) at button.tab > span.tab-n: "Practice"
- desktop-dark-study: low text contrast 1.1:1 (needs 4.5:1) at button.tab > span.tab-n: "Study"
- desktop-light-globe: low text contrast 1.1:1 (needs 4.5:1) at button.tab > span.tab-n: "Globe"
- desktop-light-look-alikes: low text contrast 1.1:1 (needs 4.5:1) at button.tab > span.tab-n: "Look-alikes"
- desktop-light-practice: low text contrast 1.1:1 (needs 4.5:1) at button.tab > span.tab-n: "Practice"
- desktop-light-study: low text contrast 1.1:1 (needs 4.5:1) at button.tab > span.tab-n: "Study"
- phone-dark-globe: low text contrast 1.0:1 (needs 4.5:1) at button.mn > span: "Globe"
- phone-dark-look-alikes: low text contrast 1.0:1 (needs 4.5:1) at button.mn > span: "Look-alikes"
- phone-dark-practice: low text contrast 1.0:1 (needs 4.5:1) at button.mn > span: "Practice"
- phone-dark-study: low text contrast 1.0:1 (needs 4.5:1) at button.mn > span: "Study"
- phone-light-globe: low text contrast 1.0:1 (needs 4.5:1) at button.mn > span: "Globe"
- phone-light-look-alikes: low text contrast 1.0:1 (needs 4.5:1) at button.mn > span: "Look-alikes"
- phone-light-practice: low text contrast 1.0:1 (needs 4.5:1) at button.mn > span: "Practice"
- phone-light-study: low text contrast 1.0:1 (needs 4.5:1) at button.mn > span: "Study"

## Problems the task fixes (0)
None.

## Already on main, not blocking (25, each listed once)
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
- low text contrast 3.9:1 (needs 4.5:1) at section.pl-q > div.pl-kind: "Plates · new card"
- low text contrast 3.9:1 (needs 4.5:1) at section.pl-q > div.pl-kind: "Road lines · new card"
- low text contrast 3.9:1 (needs 4.5:1) at section.pl-q > p.pl-phcr: "Photo: Plonk It contributors · CC BY-NC-"
- low text contrast 3.9:1 (needs 4.5:1) at span.sd-st > span: "Read the roadside"
- low text contrast 3.9:1 (needs 4.5:1) at span.sd-st > span: "Split the hard pairs"
- low text contrast 4.3:1 (needs 4.5:1) at b > span: "/10"
- low text contrast 4.3:1 (needs 4.5:1) at button.sd-stage.on > span.sd-sc: "0/4"
- low text contrast 4.3:1 (needs 4.5:1) at div.sd-prog > span: "steps done"
- low text contrast 4.3:1 (needs 4.5:1) at div.sd-t > span.sd-tag: "Next up"
- low text contrast 4.3:1 (needs 4.5:1) at div.twv > p.tw-cr: "Photos: Plonk It contributors, CC BY-NC-"
- low text contrast 4.3:1 (needs 4.5:1) at section.pl-q > div.pl-kind: "Plates · new card"
- low text contrast 4.3:1 (needs 4.5:1) at section.pl-q > div.pl-kind: "Road lines · new card"
- low text contrast 4.3:1 (needs 4.5:1) at span.sd-st > span: "Read the signs"
- touch target under 24x24 px: label.sd-done > input "Done" (18x18)

