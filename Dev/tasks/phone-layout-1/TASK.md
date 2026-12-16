# phone-layout-1

Idea: Phone layout step 1: Study gets its own tab (5 tabs), phones turned sideways get a landscape layout with a slim left rail instead of the bottom bar
Started: 2026-12-16T16:07:13+00:00
main at start: 31e891d

## Layers (bottom to top: finish each before the next)
- [x] n/a 1. Data / backend: source tables (data/csv), meta_extra.json, generator scripts (scripts/)
- [x] 2. Middle (layout.js, and how app.js / map.js frame the map): generated payloads rebuilt from layer 1, engine code (site/shared/engine, search, render)
- [x] 3. Frontend: screens, layout and styles (site/index.html, site/desktop, site/mobile)

Mark a layer "n/a" if the task does not touch it.

## Files in this task
Working copies live in `files/`, at their repository path (files/site/desktop/app.js = site/desktop/app.js).

## Expected result (what the owner should see)
Step 1 of the phone layout plan (mock-up v2 in /mnt/project-files/phone-layout/):
- Upright phone: the bottom bar has 5 tabs, Globe, Study, Look-alikes, Practice, More. Study is no longer inside More.
- Phone turned sideways (screen 500px tall or less): the mobile layout stays on (it used to switch to the desktop layout).
  The tab bar becomes a slim rail on the left; the Key Card is a panel on the right (about 360px) that slides in; the map
  frames the country in the space left of the panel; Compare fills the screen to the right of the rail.
- Tablets on their side keep the desktop layout. Desktop is unchanged.
- Not in this step (later steps): keycard redesign, Compare redesign, floating Globe buttons, Study/Look-alikes/Practice
  re-layouts, animations beyond the card's slide-in.

## Task-specific tests the Tester should add
- Phone upright: 5 tabs in order, bar along the bottom, Key Card opens, no sideways scroll.
- Phone sideways (844x390): data-orient=landscape, rail on the left, Key Card is a side panel inside the screen, rail labels fit.
- Tablet sideways (1024x768): still the desktop layout.
- Changed files have a 2026-12-16 ?v= stamp.
