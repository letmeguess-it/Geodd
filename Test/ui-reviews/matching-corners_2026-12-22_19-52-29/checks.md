# Text checks: matching-corners

Time: 2026-12-22_19-52-29
Design change (TASK.md): yes
Changed files under site/: `site/desktop/app.js`, `site/desktop/compare.css`, `site/desktop/globe.css`, `site/desktop/keycard.css`, `site/desktop/lookalikes.css`, `site/desktop/practice.css`, `site/desktop/shared.css`, `site/desktop/start.css`, `site/desktop/study.css`, `site/desktop/topbar.css`, `site/mobile/mobile.css`

**Look at the pictures of these screens only: desktop-dark-globe, desktop-dark-look-alikes, desktop-dark-practice, desktop-dark-study, desktop-light-globe, desktop-light-look-alikes, desktop-light-practice, desktop-light-study, phone-dark-globe, phone-dark-look-alikes, phone-dark-practice, phone-dark-study, phone-light-globe, phone-light-look-alikes, phone-light-practice, phone-light-study**
(pictures: `task/<screen>.png`, `main/<screen>.png`, `diff/<screen>-diff.png` with the changed pixels in red)

Changes inside the map are counted apart ("Map changed"): map labels and tiles come out a little different on every
run, so they flag a screen only when the task changes map code (site/shared/engine/) or is a design change.

| Screen | Pixels changed | Map changed | Changed area (x, y, width, height) | New problems | Flagged |
|---|---|---|---|---|---|
| desktop-dark-globe | 0.78% | 0.03% | 10, 8, 1344, 832 | 1 | **yes**: 0.8% of the screen changed; 1 new check problem(s) |
| desktop-dark-look-alikes | 1.04% | - | 11, 8, 1343, 812 | 1 | **yes**: 1.0% of the screen changed; 1 new check problem(s) |
| desktop-dark-practice | 6.01% | - | 11, 8, 1343, 811 | 1 | **yes**: 6.0% of the screen changed; 1 new check problem(s) |
| desktop-dark-study | 1.91% | - | 11, 8, 1347, 834 | 1 | **yes**: 1.9% of the screen changed; 1 new check problem(s) |
| desktop-light-globe | 0.82% | 1.45% | 10, 4, 1344, 836 | 1 | **yes**: 0.8% of the screen changed; 1 new check problem(s); 1.4% of the map changed |
| desktop-light-look-alikes | 1.02% | - | 11, 4, 1343, 816 | 1 | **yes**: 1.0% of the screen changed; 1 new check problem(s) |
| desktop-light-practice | 15.72% | - | 11, 4, 1343, 834 | 2 | **yes**: 15.7% of the screen changed; 2 new check problem(s) |
| desktop-light-study | 2.04% | - | 11, 4, 1347, 838 | 1 | **yes**: 2.0% of the screen changed; 1 new check problem(s) |
| phone-dark-globe | 0.04% | - | 28, 792, 28, 28 | 0 | **yes**: design change |
| phone-dark-look-alikes | 12.18% | - | 9, 55, 371, 765 | 0 | **yes**: 12.2% of the screen changed |
| phone-dark-practice | 16.10% | - | 23, 148, 344, 672 | 1 | **yes**: 16.1% of the screen changed; 1 new check problem(s) |
| phone-dark-study | 0.12% | - | 9, 153, 370, 667 | 0 | **yes**: design change |
| phone-light-globe | 0.05% | - | 28, 792, 104, 28 | 0 | **yes**: design change |
| phone-light-look-alikes | 13.07% | - | 9, 55, 371, 765 | 0 | **yes**: 13.1% of the screen changed |
| phone-light-practice | 17.04% | - | 23, 148, 344, 672 | 1 | **yes**: 17.0% of the screen changed; 1 new check problem(s) |
| phone-light-study | 0.14% | - | 9, 153, 371, 667 | 0 | **yes**: design change |

## New problems the task copy has and main does not (11)
- desktop-dark-globe: low text contrast 1.1:1 (needs 4.5:1) at button.tab > span.tab-n: "Globe"
- desktop-dark-look-alikes: low text contrast 1.1:1 (needs 4.5:1) at button.tab > span.tab-n: "Look-alikes"
- desktop-dark-practice: low text contrast 1.1:1 (needs 4.5:1) at button.tab > span.tab-n: "Practice"
- desktop-dark-study: low text contrast 1.1:1 (needs 4.5:1) at button.tab > span.tab-n: "Study"
- desktop-light-globe: low text contrast 1.1:1 (needs 4.5:1) at button.tab > span.tab-n: "Globe"
- desktop-light-look-alikes: low text contrast 1.1:1 (needs 4.5:1) at button.tab > span.tab-n: "Look-alikes"
- desktop-light-practice: low text contrast 1.1:1 (needs 4.5:1) at button.tab > span.tab-n: "Practice"
- desktop-light-practice: low text contrast 3.9:1 (needs 4.5:1) at section.pl-q > div.pl-kind: "Guardrails · new card"
- desktop-light-study: low text contrast 1.1:1 (needs 4.5:1) at button.tab > span.tab-n: "Study"
- phone-dark-practice: low text contrast 4.3:1 (needs 4.5:1) at section.pl-q > div.pl-kind: "Road lines · new card"
- phone-light-practice: low text contrast 3.9:1 (needs 4.5:1) at section.pl-q > div.pl-kind: "Road lines · new card"

## Problems the task fixes (3)
- desktop-light-practice: low text contrast 3.9:1 (needs 4.5:1) at section.pl-q > div.pl-kind: "Road lines · new card"
- phone-dark-practice: low text contrast 4.3:1 (needs 4.5:1) at section.pl-q > div.pl-kind: "Plates · new card"
- phone-light-practice: low text contrast 3.9:1 (needs 4.5:1) at section.pl-q > div.pl-kind: "Landscape · new card"

## Already on main, not blocking (22, each listed once)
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
- low text contrast 3.9:1 (needs 4.5:1) at section.pl-q > p.pl-phcr: "Photo: Plonk It contributors · CC BY-NC-"
- low text contrast 3.9:1 (needs 4.5:1) at span.sd-st > span: "Read the roadside"
- low text contrast 3.9:1 (needs 4.5:1) at span.sd-st > span: "Split the hard pairs"
- low text contrast 4.3:1 (needs 4.5:1) at b > span: "/10"
- low text contrast 4.3:1 (needs 4.5:1) at button.sd-stage.on > span.sd-sc: "0/4"
- low text contrast 4.3:1 (needs 4.5:1) at div.sd-prog > span: "steps done"
- low text contrast 4.3:1 (needs 4.5:1) at div.sd-t > span.sd-tag: "Next up"
- low text contrast 4.3:1 (needs 4.5:1) at div.twv > p.tw-cr: "Photos: Plonk It contributors, CC BY-NC-"
- low text contrast 4.3:1 (needs 4.5:1) at section.pl-q > div.pl-kind: "Guardrails · new card"
- low text contrast 4.3:1 (needs 4.5:1) at span.sd-st > span: "Read the signs"
- touch target under 24x24 px: label.sd-done > input "Done" (18x18)

