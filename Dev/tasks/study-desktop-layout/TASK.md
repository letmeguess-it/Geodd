# study-desktop-layout

Idea: Simplify the desktop Study tab: fixed 'Meta learning order' title top left, Beginner, Amateur and Pro stacked on the left, the picked step in the centre, a Key-Card-wide right pane
Started: 2026-12-20T08:07:38+00:00
main at start: 4049592

## Layers (bottom to top: finish each before the next)
- [x] 1. n/a. Data / backend: source tables (data/csv), meta_extra.json, generator scripts (scripts/)
- [x] 2. n/a. Middle: generated payloads rebuilt from layer 1, engine code (site/shared/engine, search, render)
- [x] 3. Frontend: screens, layout and styles (site/index.html, site/desktop, site/mobile)

Mark a layer "n/a" if the task does not touch it.

## Files in this task
Working copies live in `files/`, at their repository path (files/site/desktop/app.js = site/desktop/app.js).

## Expected result (what the owner should see)
- Desktop Study tab has three panes. Left: "Meta learning order" at the top left (it does not scroll away), then
  Beginner, arrow down, Amateur, arrow down, Pro, stacked vertically, each listing its steps.
- Clicking a step opens it in the centre pane: its title, short points, example countries, Done and Next step.
- The right pane is exactly as wide as the Key Card; clicking a country opens its Key Card inside that pane.
- Less text: no intro paragraph, no "why" line, no "Next up" tag, no "Continue to" button.
- Phone layout unchanged.

## Task-specific tests the Tester should add
- Desktop #study: .sd3 has three columns; the right column is 537px; .sd3-left h2 reads "Meta learning order".
- The three .sd3-lv sections are in Beginner, Amateur, Pro order, one above the other.
- Clicking a step button (data-pick) changes the centre title; scrolling the centre does not move the left title.
- Clicking a country chip opens #card.open and its left edge lines up with the right pane.
- Phone (data-ui=mobile) still renders the old .sd-stages layout.

## Parked (21 Dec 2026)
Folded into `split-screens` at the owner's request (one pull request into dev-test, then main). Its changes now live
there, on top of the per-screen file split; its tests moved to `Test/tasks/split-screens/`. Do not promote this task on
its own: its whole-file copies predate the split and would undo it. Next: nothing here; follow split-screens.
