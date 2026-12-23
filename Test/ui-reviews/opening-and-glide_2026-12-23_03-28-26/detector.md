# Impeccable detector: opening-and-glide

Time: 2026-12-23_03-28-26
main: 826d282
Task files under site/ (12):
- `site/desktop/app.js`
- `site/desktop/boot.js`
- `site/desktop/start.js`
- `site/index.html`
- `site/shared/engine/map.js`
- `site/shared/opening/day-s.webp`
- `site/shared/opening/day.webp`
- `site/shared/opening/draw.js`
- `site/shared/opening/night-s.webp`
- `site/shared/opening/night.webp`
- `site/shared/opening/opening.css`
- `site/shared/opening/opening.js`

## Added by this task (6)
| Severity | Rule | Where | What |
|---|---|---|---|
| warning | Low contrast text | `site/index.html`:40 | 1.5:1 (need 4.5:1) — text #ffc53d on #fcfcfb |
| warning | Low contrast text | `site/index.html`:41 | 2.4:1 (need 4.5:1) — text #98a5c0 on #fcfcfb |
| warning | Low contrast text | `site/index.html`:41 | 2.1:1 (need 4.5:1) — text #ff917c on #fcfcfb |
| warning | Low contrast text | `site/index.html`:42 | 1.4:1 (need 4.5:1) — text #cfd6e6 on #fcfcfb |
| warning | Low contrast text | `site/index.html`:45 | 1.8:1 (need 4.5:1) — text #b3bed3 on #fcfcfb (and 2 more) |
| warning | Radial-gradient background halo | `site/index.html` | radial-gradient halo (#2d5f96 → transparent) on dark page |

## Fixed by this task (0)
None.

## Already on main (not blocking) (5)
| Severity | Rule | Where | What |
|---|---|---|---|
| advisory | Bounce or elastic easing | `site/desktop/globe.css`:10 | cubic-bezier(.3, 1.4, .6, 1) |
| advisory | Positioned child clipped by overflow container | `site/index.html`:79 | main.stage clips positioned div.gfilt-m |
| warning | Overused font | `site/index.html` | Primary font: roboto |
| warning | Pulsing status dot | `site/index.html` | .maplibregl-user-location-dot:before — 15x15px dot with infinite "maplibregl-user-location-dot-pulse" animation |
| advisory | Bounce or elastic easing | `site/mobile/mobile.css`:157 | cubic-bezier(.2, .9, .25, 1.2) |

## Screenshots
Same file names in `task/` and `main/` (size-scheme-view.png); `checks.md` says which to open.
- task copy: 16, main: 16

