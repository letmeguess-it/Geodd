# night-ground-close-up

Idea: Day and night with 3D view: the ground turns blue when zoomed past 100% (Munnar Bazaar)
Started: 2026-12-23T20:26:03+00:00
main at start: 8e8e1a1

## Layers (bottom to top: finish each before the next)
- [x] 1. Data / backend: n/a
- [x] 2. Middle: site/shared/engine/map.js (a street-level copy of the base picture, cut into finer pieces on the device)
- [x] 3. Frontend: n/a

Mark a layer "n/a" if the task does not touch it.

Design change: no
(write "yes" if the task changes how a screen looks on purpose: a new layout, colours, spacing or motion; the UI Reviewer
then looks at every changed screen's pictures, not only the ones its checks flag)

## Files in this task
Working copies live in `files/`, at their repository path (files/site/desktop/app.js = site/desktop/app.js).
`base/` keeps main's copy of each file as it was at checkout, so main's later changes can be merged in (refresh).

Owner's words (project thread, 24 Dec 2026, India time): "I zoomed in on 'Munnar Bazaar' ... the river's blue kind of splatters into
the building. Which is not right at all. Any way to fix that?" (screenshots: phone, 3D view and Day and night on.)

Cause: with the 3D view on, MapLibre 6 places a coarse tile on a finer ground tile with 8192 >> (difference in zoom), which is 0 from
14 steps on. The base picture stops at zoom 3 or 4, so past about 17.4 (18 on fast devices) it was not drawn, and the sea-blue
backdrop showed. By day the sharp photo covers it, unless that service is down.

## Expected result (what the owner should see)
- 3D view and Day and night on, zoomed past 100% on land: dark ground, with blue only where the river is.
- The same by day when the sharp photo is unavailable. Nothing else looks different, and nothing more is downloaded.

## Task-specific tests the Tester should add
- test_night_ground: Munnar at zoom 16.5, 17.6 and 18.5 in 3D is not sea blue: night at both picture depths, and day with the photo
  service down; layer order kept when Day and night is switched off and on.
