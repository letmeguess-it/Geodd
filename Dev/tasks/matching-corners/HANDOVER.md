# Hand-over to testing: matching-corners

Time: 2026-12-22T20:37:15+00:00
main: 3232c5c

## Expected result
- One corner shape per kind of item on every screen (approved mockup, 23 Dec): circles for icon-only buttons, pills for small
  choices and labels, 9px for worded buttons, photos and inner boxes, 12px for panels, menus and pop-ups, 16px only on top of
  the phone's slide-up sheet, 6px and 3px for tiny items.
- Everything at the side of a view sits on one line: 12px from the edge on desktop, 10px on the phone. The round map buttons
  are all one size, with their centres in line.
- Desktop top bar, "Expand Pill" (owner's reel): the open view is a filled pill with its icon and name; the others are round
  icons; switching grows one pill while the other closes, in 0.4 s, and the group keeps its width. GitHub shows its name while
  pointed at. Reduced motion switches at once. 
  The upright phone's bottom tabs move the same way
  (owner, 23 Dec); sideways, the rail at the left keeps its names under the icons, because a pill would not fit.
- The style guide lists the shapes, the edge line and the new motion.

## Tests asked for
- No stylesheet uses a corner size outside the shared set.
- In the browser: the open tab shows its name and the others do not, the group's width never changes, the pill's text has
  4.5:1 contrast in light and dark, reduced motion has no transition; map buttons share a size and a centre line; screens
  share the 12px (desktop) and 10px (phone) edges; clue types are pills and the close button is a circle.

## Files to test (11)
- `site/desktop/app.js`
- `site/desktop/compare.css`
- `site/desktop/globe.css`
- `site/desktop/keycard.css`
- `site/desktop/lookalikes.css`
- `site/desktop/practice.css`
- `site/desktop/shared.css`
- `site/desktop/start.css`
- `site/desktop/study.css`
- `site/desktop/topbar.css`
- `site/mobile/mobile.css`

## Development logs
- `Dev/logs/developer_2026-12-22_19-39-24.txt`
- `Dev/logs/developer_2026-12-22_19-41-31.txt`
- `Dev/logs/developer_2026-12-22_19-50-45.txt`
- `Dev/logs/developer_2026-12-22_20-00-47.txt`
- `Dev/logs/developer_2026-12-22_20-02-15.txt`
- `Dev/logs/developer_2026-12-22_20-21-19.txt`
- `Dev/logs/developer_2026-12-22_20-37-14.txt`
- `Dev/logs/tester_2026-12-22_20-03-56.txt`
- `Dev/logs/tester_2026-12-22_20-23-37.txt`
- `Dev/logs/tester_2026-12-22_20-26-02.txt`
