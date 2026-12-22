# matching-corners

Idea: One shared set of corner shapes on every screen, and top-bar tabs that expand to show their names
Started: 2026-12-22T19:31:38+00:00
main at start: 3232c5c

## Layers (bottom to top: finish each before the next)
- [x] 1. (n/a) Data / backend: source tables (data/csv), meta_extra.json, generator scripts (scripts/)
- [x] 2. (n/a) Middle: generated payloads rebuilt from layer 1, engine code (site/shared/engine, search, render)
- [x] 3. Frontend: screens, layout and styles (site/index.html, site/desktop, site/mobile)

Mark a layer "n/a" if the task does not touch it.

Design change: yes
(write "yes" if the task changes how a screen looks on purpose: a new layout, colours, spacing or motion; the UI Reviewer
then looks at every changed screen's pictures, not only the ones its checks flag)

## Files in this task
Working copies live in `files/`, at their repository path (files/site/desktop/app.js = site/desktop/app.js).
`base/` keeps main's copy of each file as it was at checkout, so main's later changes can be merged in (refresh).

## Expected result (what the owner should see)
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

## Task-specific tests the Tester should add
- No stylesheet uses a corner size outside the shared set.
- In the browser: the open tab shows its name and the others do not, the group's width never changes, the pill's text has
  4.5:1 contrast in light and dark, reduced motion has no transition; map buttons share a size and a centre line; screens
  share the 12px (desktop) and 10px (phone) edges; clue types are pills and the close button is a circle.
