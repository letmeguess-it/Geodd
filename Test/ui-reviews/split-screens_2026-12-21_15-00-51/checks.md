# Text checks: split-screens

Time: 2026-12-21_15-00-51
Design change (TASK.md): yes
Changed files under site/: `site/desktop/app.js`, `site/desktop/boot.js`, `site/desktop/compare.css`, `site/desktop/compare.js`, `site/desktop/globe-view.js`, `site/desktop/globe.css`, `site/desktop/keycard.css`, `site/desktop/keycard.js`, `site/desktop/lookalikes.css`, `site/desktop/lookalikes.js`, `site/desktop/practice.css`, `site/desktop/search-ui.js`, `site/desktop/shared.css`, `site/desktop/start.css`, `site/desktop/start.js`, `site/desktop/study.css`, `site/desktop/study.js`, `site/desktop/topbar.css`, `site/index.html`, `site/shared/engine/map.js`

**Look at the pictures of these screens only: desktop-dark-study, desktop-light-study**
(pictures: `task/<screen>.png`, `main/<screen>.png`, `diff/<screen>-diff.png` with the changed pixels in red)

Changes inside the map are counted apart ("Map changed"): map labels and tiles come out a little different on every
run, so they flag a screen only when the task changes map code (site/shared/engine/) or is a design change.

| Screen | Pixels changed | Map changed | Changed area (x, y, width, height) | New problems | Flagged |
|---|---|---|---|---|---|
| desktop-dark-globe | 0.00% | - | - | 0 | no |
| desktop-dark-look-alikes | 0.00% | - | - | 0 | no |
| desktop-dark-practice | 0.00% | - | - | 0 | no |
| desktop-dark-study | 7.58% | - | 16, 60, 1342, 786 | 0 | **yes**: 7.6% of the screen changed |
| desktop-light-globe | 0.00% | - | - | 0 | no |
| desktop-light-look-alikes | 0.00% | - | - | 0 | no |
| desktop-light-practice | 0.00% | - | - | 0 | no |
| desktop-light-study | 8.00% | - | 0, 52, 1358, 798 | 3 | **yes**: 8.0% of the screen changed; 3 new check problem(s) |
| phone-dark-globe | 0.00% | - | - | 0 | no |
| phone-dark-look-alikes | 0.00% | - | - | 0 | no |
| phone-dark-practice | 0.00% | - | - | 0 | no |
| phone-dark-study | 0.00% | - | - | 0 | no |
| phone-light-globe | 0.00% | - | - | 0 | no |
| phone-light-look-alikes | 0.00% | - | - | 0 | no |
| phone-light-practice | 0.00% | - | - | 0 | no |
| phone-light-study | 0.00% | - | - | 0 | no |

## New problems the task copy has and main does not (3)
- desktop-light-study: low text contrast 4.3:1 (needs 4.5:1) at div.sd3-prog > span: "0/10 done"
- desktop-light-study: low text contrast 4.3:1 (needs 4.5:1) at h3 > span.sd-sc: "0/4"
- desktop-light-study: low text contrast 4.3:1 (needs 4.5:1) at h3 > span.sd-sc: "0/3"

## Problems the task fixes (9)
- desktop-dark-study: low text contrast 4.3:1 (needs 4.5:1) at div.sd-t > span.sd-tag: "Next up"
- desktop-light-study: low text contrast 4.3:1 (needs 4.5:1) at b > span: "/10"
- desktop-light-study: low text contrast 4.3:1 (needs 4.5:1) at div.sd-prog > span: "steps done"
- desktop-light-study: low text contrast 4.3:1 (needs 4.5:1) at span.sd-st > span: "Read the signs"
- desktop-light-study: low text contrast 4.3:1 (needs 4.5:1) at button.sd-stage.on > span.sd-sc: "0/4"
- desktop-light-study: low text contrast 3.9:1 (needs 4.5:1) at span.sd-st > span: "Read the roadside"
- desktop-light-study: low text contrast 3.9:1 (needs 4.5:1) at button.sd-stage > span.sd-sc: "0/3"
- desktop-light-study: low text contrast 3.9:1 (needs 4.5:1) at span.sd-st > span: "Split the hard pairs"
- desktop-light-study: low text contrast 3.9:1 (needs 4.5:1) at div.sd-t > span.sd-tag: "Next up"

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
- low text contrast 3.9:1 (needs 4.5:1) at span.sd-st > span: "Read the roadside"
- low text contrast 3.9:1 (needs 4.5:1) at span.sd-st > span: "Split the hard pairs"
- low text contrast 3.9:1 (needs 4.5:1) at span.tw-pr > span.kind: "Road lines"
- low text contrast 3.9:1 (needs 4.5:1) at span.tw-pr > span.kind: "Script & words"
- low text contrast 4.3:1 (needs 4.5:1) at b > span: "/10"
- low text contrast 4.3:1 (needs 4.5:1) at button.sd-stage.on > span.sd-sc: "0/4"
- low text contrast 4.3:1 (needs 4.5:1) at div.sd-prog > span: "steps done"
- low text contrast 4.3:1 (needs 4.5:1) at div.sd-t > span.sd-tag: "Next up"
- low text contrast 4.3:1 (needs 4.5:1) at span.sd-st > span: "Read the signs"
- touch target under 24x24 px: div.pk-down > button.pk-down-x "Hide this notice" (15x16)
- touch target under 24x24 px: label.sd-done > input "Done" (18x18)

