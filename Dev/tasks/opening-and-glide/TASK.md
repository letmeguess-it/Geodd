# opening-and-glide

Idea: An opening screen (sunrise over the real globe) that hides the first load, and one smooth glide for every zoom and pin drop
Started: 2026-12-22T20:13:13+00:00
main at start: 3232c5c

## Layers (bottom to top: finish each before the next)
- [x] 1. Data / backend: scripts/imagery/build_opening.py (new)
- [x] 2. Middle: site/shared/opening/*.webp generated; map.js: one glide for every zoom and flight
- [x] 3. Frontend: the opening screen (site/shared/opening/, index.html)

Mark a layer "n/a" if the task does not touch it.

Design change: yes
(write "yes" if the task changes how a screen looks on purpose: a new layout, colours, spacing or motion; the UI Reviewer
then looks at every changed screen's pictures, not only the ones its checks flag)

## Files in this task
Working copies live in `files/`, at their repository path (files/site/desktop/app.js = site/desktop/app.js).
`base/` keeps main's copy of each file as it was at checkout, so main's later changes can be merged in (refresh).

Owner's go-ahead: "Alright, let's do both. But, I dont want the landing page to be a random AI slop. I want the best motion,
graphics, animations, etc in it yet, have it less than 1mb, so that the landing page is instant and the background loading
happens smoothly and quickly." (project thread, 23 Dec 2026, answering "build both on dev-test")

## Expected result (what the owner should see)
- Opening the site on the plain globe: night over the Earth with city lights, the sun rises over its edge as the site loads,
  "street" in the languages of street signs lights up with the daylight, then the camera pulls back and the picture becomes the
  real globe with no jump. About 0.55 MB on a computer, 0.15 MB on a phone. It leaves when the map is ready; a click or a key
  hurries it. Links to a country or another tab, Reduce motion and Data Saver skip it.
- A pin drop is one continuous flight (no slide, stop, fly). The + and - buttons, the slider, the wheel and flights to a place in
  view share one soft glide; pressing again on the way bends it. Streets are fetched at the click and fade in on arrival.
- The spin from the Americas at the start is gone, and a missing imagery tile is sea blue, not cream.

## Task-specific tests the Tester should add
- test_opening: shows, leaves by itself, lands on the map's own view, under 1 MB, hurries on a key, skipped for links and Reduce motion;
  a pin drop is one unbroken movement; the wheel keeps the place under the pointer.
