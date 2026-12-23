# Text checks: opening-and-glide

Time: 2026-12-22_20-24-55
Design change (TASK.md): yes
Changed files under site/: `site/index.html`, `site/shared/engine/map.js`, `site/shared/opening/day-s.webp`, `site/shared/opening/day.webp`, `site/shared/opening/draw.js`, `site/shared/opening/night-s.webp`, `site/shared/opening/night.webp`, `site/shared/opening/opening.css`, `site/shared/opening/opening.js`

**Look at the pictures of these screens only: desktop-dark-globe, desktop-light-globe, phone-dark-globe, phone-light-globe**
(pictures: `task/<screen>.png`, `main/<screen>.png`, `diff/<screen>-diff.png` with the changed pixels in red)

Changes inside the map are counted apart ("Map changed"): map labels and tiles come out a little different on every
run, so they flag a screen only when the task changes map code (site/shared/engine/) or is a design change.

| Screen | Pixels changed | Map changed | Changed area (x, y, width, height) | New problems | Flagged |
|---|---|---|---|---|---|
| desktop-dark-globe | 0.03% | 7.58% | 93, 818, 172, 16 | 0 | **yes**: 7.6% of the map changed and the task changes map code |
| desktop-dark-look-alikes | 0.00% | - | - | 0 | no |
| desktop-dark-practice | 0.00% | - | - | 0 | no |
| desktop-dark-study | 0.00% | - | - | 0 | no |
| desktop-light-globe | 0.03% | 7.53% | 93, 818, 172, 17 | 0 | **yes**: 7.5% of the map changed and the task changes map code |
| desktop-light-look-alikes | 0.00% | - | - | 0 | no |
| desktop-light-practice | 0.00% | - | - | 0 | no |
| desktop-light-study | 0.00% | - | - | 0 | no |
| phone-dark-globe | 0.00% | 15.28% | - | 0 | **yes**: 15.3% of the map changed and the task changes map code |
| phone-dark-look-alikes | 0.00% | - | - | 0 | no |
| phone-dark-practice | 0.00% | - | - | 0 | no |
| phone-dark-study | 0.00% | - | - | 0 | no |
| phone-light-globe | 0.00% | 13.16% | - | 0 | **yes**: 13.2% of the map changed and the task changes map code |
| phone-light-look-alikes | 0.00% | - | - | 0 | no |
| phone-light-practice | 0.00% | - | - | 0 | no |
| phone-light-study | 0.00% | - | - | 0 | no |

## New problems the task copy has and main does not (0)
None.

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

