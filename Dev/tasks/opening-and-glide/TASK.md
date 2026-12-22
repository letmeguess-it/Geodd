# opening-and-glide

Idea: An opening screen (sunrise over the real globe) that hides the first load, and one smooth glide for every zoom and pin drop
Started: 2026-12-22T20:13:13+00:00
main at start: 3232c5c

## Layers (bottom to top: finish each before the next)
- [x] 1. Data / backend: scripts/opening/ (Blender scene, paper map, films) and scripts/imagery/build_opening.py (new)
- [x] 2. Middle: site/shared/opening/ films and pictures generated; map.js: one glide for every zoom and flight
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

Owner's second message (23 Dec 2026): "Geodd (In Unique color) / write "Adventure" and then strike it out visually and write next to
it "Oddventure" and color 'Odd' in different color. / Below that the subject line or a description: "Let's learn the countries based
on their meta, shall we?" / 1. opening shot is, a man & a woman along with their dog & a cat carrying backpacks with a map on their
hand trying to figure out the location. 2. as they point out a location on their map (Which says 'Geodd' by the way), the flate map
should turn into a glbe and then open the Globe tab automatically. / This animation should be light weight, more detailed and smooth.
Use blender to create something beautful."

## Expected result (what the owner should see)
- Opening the site on the plain globe: a man, a woman, a dog and a cat with backpacks puzzle over a big paper map that says "Geodd".
  "Geodd" in gold; "Adventure" gets a pen stroke through it and "Oddventure" appears beside it with "Odd" in coral; the line below.
  When the globe is ready she points, a pin drops, they let go, and the flat map curls into a ball, turns into the satellite Earth
  from the pin outwards and lands as the real globe with no jump. Under 1 MB on a computer, less on a phone. A click or a key hurries it.
  A reload in the same visit starts at the finding. Links to a country or another tab, Reduce motion and Data Saver skip it.
- A pin drop is one continuous flight (no slide, stop, fly). The + and - buttons, the slider, the wheel and flights to a place in
  view share one soft glide; pressing again on the way bends it. Streets are fetched at the click and fade in on arrival.
- The spin from the Americas at the start is gone, and a missing imagery tile is sea blue, not cream.

## Task-specific tests the Tester should add
- test_opening: shows, leaves by itself, lands on the map's own view, under 1 MB, hurries on a key, skipped for links and Reduce motion;
  a pin drop is one unbroken movement; the wheel keeps the place under the pointer.
