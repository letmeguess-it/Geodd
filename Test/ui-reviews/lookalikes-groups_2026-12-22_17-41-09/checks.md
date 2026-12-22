# Text checks: lookalikes-groups

Time: 2026-12-22_17-41-09
Design change (TASK.md): yes
Changed files under site/: `site/desktop/app.js`, `site/desktop/compare.js`, `site/desktop/lookalikes.css`, `site/desktop/lookalikes.js`, `site/mobile/mobile.css`, `site/shared/data/data.js`

**Look at the pictures of these screens only: desktop-dark-globe, desktop-dark-look-alikes, desktop-dark-practice, desktop-light-globe, desktop-light-look-alikes, desktop-light-practice, phone-dark-look-alikes, phone-dark-practice, phone-light-look-alikes**
(pictures: `task/<screen>.png`, `main/<screen>.png`, `diff/<screen>-diff.png` with the changed pixels in red)

Changes inside the map are counted apart ("Map changed"): map labels and tiles come out a little different on every
run, so they flag a screen only when the task changes map code (site/shared/engine/) or is a design change.

| Screen | Pixels changed | Map changed | Changed area (x, y, width, height) | New problems | Flagged |
|---|---|---|---|---|---|
| desktop-dark-globe | 0.03% | 1.46% | 93, 818, 172, 16 | 0 | **yes**: 1.5% of the map changed |
| desktop-dark-look-alikes | 30.47% | - | 13, 109, 1339, 711 | 0 | **yes**: 30.5% of the screen changed |
| desktop-dark-practice | 15.49% | - | 305, 85, 515, 558 | 1 | **yes**: 15.5% of the screen changed; 1 new check problem(s) |
| desktop-dark-study | 0.00% | - | - | 0 | no |
| desktop-light-globe | 0.03% | 1.41% | 93, 818, 172, 17 | 0 | **yes**: 1.4% of the map changed |
| desktop-light-look-alikes | 29.07% | - | 12, 100, 1341, 720 | 0 | **yes**: 29.1% of the screen changed |
| desktop-light-practice | 10.64% | - | 305, 85, 515, 558 | 1 | **yes**: 10.6% of the screen changed; 1 new check problem(s) |
| desktop-light-study | 0.00% | - | - | 0 | no |
| phone-dark-globe | 0.00% | - | - | 0 | no |
| phone-dark-look-alikes | 42.02% | - | 11, 55, 367, 689 | 0 | **yes**: 42.0% of the screen changed |
| phone-dark-practice | 18.30% | - | 23, 148, 344, 429 | 1 | **yes**: 18.3% of the screen changed; 1 new check problem(s) |
| phone-dark-study | 0.00% | - | - | 0 | no |
| phone-light-globe | 0.00% | - | - | 0 | no |
| phone-light-look-alikes | 38.48% | - | 11, 55, 367, 689 | 0 | **yes**: 38.5% of the screen changed |
| phone-light-practice | 0.00% | - | - | 0 | no |
| phone-light-study | 0.00% | - | - | 0 | no |

## New problems the task copy has and main does not (3)
- desktop-dark-practice: low text contrast 4.3:1 (needs 4.5:1) at section.pl-q > div.pl-kind: "Guardrails · new card"
- desktop-light-practice: low text contrast 3.9:1 (needs 4.5:1) at section.pl-q > div.pl-kind: "Landscape · new card"
- phone-dark-practice: low text contrast 4.3:1 (needs 4.5:1) at section.pl-q > div.pl-kind: "Plates · new card"

## Problems the task fixes (7)
- desktop-dark-practice: low text contrast 4.3:1 (needs 4.5:1) at section.pl-q > div.pl-kind: "Poles · new card"
- desktop-light-look-alikes: low text contrast 3.9:1 (needs 4.5:1) at span.tw-pr > span.kind: "Road lines"
- desktop-light-look-alikes: low text contrast 3.9:1 (needs 4.5:1) at span.tw-pr > span.kind: "Script & words"
- desktop-light-practice: low text contrast 3.9:1 (needs 4.5:1) at section.pl-q > div.pl-kind: "Plates · new card"
- phone-dark-practice: low text contrast 4.3:1 (needs 4.5:1) at section.pl-q > div.pl-kind: "Road lines · new card"
- phone-light-look-alikes: low text contrast 3.9:1 (needs 4.5:1) at span.tw-pr > span.kind: "Road lines"
- phone-light-look-alikes: low text contrast 3.9:1 (needs 4.5:1) at span.tw-pr > span.kind: "Script & words"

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
- low text contrast 3.9:1 (needs 4.5:1) at section.pl-q > div.pl-kind: "Road lines · new card"
- low text contrast 3.9:1 (needs 4.5:1) at section.pl-q > p.pl-phcr: "Photo: Plonk It contributors · CC BY-NC-"
- low text contrast 3.9:1 (needs 4.5:1) at span.sd-st > span: "Read the roadside"
- low text contrast 3.9:1 (needs 4.5:1) at span.sd-st > span: "Split the hard pairs"
- low text contrast 4.3:1 (needs 4.5:1) at b > span: "/10"
- low text contrast 4.3:1 (needs 4.5:1) at button.sd-stage.on > span.sd-sc: "0/4"
- low text contrast 4.3:1 (needs 4.5:1) at div.sd-prog > span: "steps done"
- low text contrast 4.3:1 (needs 4.5:1) at div.sd-t > span.sd-tag: "Next up"
- low text contrast 4.3:1 (needs 4.5:1) at div.twv > p.tw-cr: "Photos: Plonk It contributors, CC BY-NC-"
- low text contrast 4.3:1 (needs 4.5:1) at span.sd-st > span: "Read the signs"
- touch target under 24x24 px: label.sd-done > input "Done" (18x18)

