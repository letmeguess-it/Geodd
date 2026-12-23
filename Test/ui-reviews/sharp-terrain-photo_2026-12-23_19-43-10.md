# UI review: sharp-terrain-photo

## Verdict
**PASS.** The ground is clearly sharper when zoomed in, the credits no longer cover any button, and the checks found no new problem.

## Method
- Delegated read-only run (Impeccable critique and audit). The detector, the text checks and the pixel comparison all ran.
- Flagged screens: desktop-light-globe and desktop-dark-globe. Study, Look-alikes, Practice and the phone screens did not change.
- Pictures opened: the light globe's changes picture and the dark globe's task picture. The only light differences are map names, which shift a little every run.
- The review's own screenshots use reduced motion, which turns map imagery off, so they cannot show the new photo. For that I used:
  - earlier pictures with the real photo service, main against task: Europe, the Caribbean, southern Italy, Manali; plus the phone and a wide desktop view of Switzerland. The desktop "task" ones predate the credits fix and were not used to judge the credits.
  - my own pictures and measurements with the real service: desktop dark (1366x768), phone dark (390x844), small phone (320x640), phone on its side (780x390), all with the Key Card open and the credits opened; and Day and night on.

## Blocking problems
None.

The Web Designer's must-fix is fixed (`site/mobile/mobile.css`). Opened credits now stop 8 px left of the round buttons, above the Key Card:

| Screen, Key Card open | Credits' right edge | Buttons' left edge |
|---|---|---|
| 390x844, dark | 334 | 342 |
| 320x640 | 264 | 272 |
| 780x390, on its side | 346 | 354 |

On desktop the credits start at 402 px, after the undo button, and end 106 px below the Key Card. No sideways scrolling at any size, no script error.

## What was checked and is fine
- Sharpness: coasts, snow, forest and fields are crisp where main is blurred. Roads, names and pale town areas stay on top.
- Sea: keeps the lighter blues, with no visible seams between tiles.
- Day and night: the sharp photo and its credit both go away.
- Credits text: about 7:1 or better even over black ground (worked out from the colours).
- Key Card text over the new photo: about the same contrast as on main (details below).
- Motion (read in the code): a plain fade, no bounce or endless motion. Style guide: no new colours, sizes or controls.
- Text safety: the new credit is fixed text, not data.

## Suggestions
- **P2, the lead to confirm: a new outside server and its licence.** The photo comes from `tiles.maps.eox.at`. Geodd's rule is no new outside server; I did not count it as a break because TASK.md records the owner choosing this photo, and the map falls back to today's photo. It is free for non-commercial use only.
- **P3, long credits.** Two lines on desktop, five to seven on a small phone when opened. Dropping the printed web address would help, if EOX's terms allow it.
- **P3, shallow tropical sea.** The turquoise around the Bahamas becomes plain blue. Show the owner this place.
- **P3, desert colour.** The Sahara is more orange than on main at zoom 4. This is the photo's own colour.
- **P3, speed.** Up to tile zoom 8, sea recolouring runs in the page itself, tile by tile. Not timed here; worth a look on a slow phone.

## Already on main
- Light-mode Key Card small text is weak over the satellite map, because the card is see-through. Typical contrast, worked out from the card's background colours over Switzerland: secondary text 4.2:1 on main and 4.1:1 now; the photo credit line 2.3:1 and 2.2:1 (4.5:1 is the target). Worth its own task.
- The 33 text-contrast and touch-target items in `checks.md`, and 7 detector items in `detector.md`.
- The credits box stays white in dark mode, and touches the left edge on phones when opened.

## Not checked
Real phones, slow connections, and the look when the photo service is down (the Tester's test_sharp_photo covers the last one).

## Evidence
`Test/ui-reviews/sharp-terrain-photo_2026-12-23_19-43-10/`
