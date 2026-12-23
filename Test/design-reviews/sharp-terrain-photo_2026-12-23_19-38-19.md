# Design review: sharp-terrain-photo

**Verdict: needs changes** (one small fix on phones; the photo itself is ready).

## What works
- The ground is clearly sharper at zoom 4, 5, 6, 7.6 and town level. Roads, names and pale town areas stay on top and readable.
- The sea keeps lighter blues around coasts.
- Desktop credits (with the wrap fix) no longer cover the zoom slider or the undo button: a 16 px gap at 768, 1024 and 1366 px, 187 px at 1920 px.
- Key Card open on desktop: the card ends at y 606. The credits start at 712 (1366x768), 692 (1024x768), 784 (768x900) and 1044 (1920x1080), so they never touch.
- Phone, upright, credits opened: 4 lines at 390 px, 5 at 360 px. They clear every button, with and without the Key Card.
- Folded on the phone, the credits are the same 24 px (i) as before.

## Must fix
1. **Opened credits cover the Map layers button on small phones while a Key Card is open.**
   - Place: Globe, Key Card open, credits (i) opened; phone on its side at 780x390, and upright at 320x640.
   - What a visitor notices: the Layers button is greyed over, and a tap on its middle hits the credits instead. It lasts until the credits are folded.
   - Term: overlap / blocked tap target.
   - Measured: credits end at y 178; the button is at y 156 to 194 (780x390) and 105 to 143 (320x640). With the old, shorter credits they ended at 118 and the button's middle could be tapped in both. 844x390 is clear (ends at 138).
   - Change: in `site/mobile/mobile.css`, after the last `.maplibregl-ctrl-bottom-right` rules (not in the task yet, so check it out first):
     ```css
     html[data-ui="mobile"] .app:has(.card.open) .maplibregl-ctrl-bottom-right:has(.maplibregl-compact-show){right:56px} /* opened credits stop left of the round buttons */
     html[data-ui="mobile"][data-orient="landscape"] .app:has(.card.open) .maplibregl-ctrl-bottom-right:has(.maplibregl-compact-show){right:calc(360px + 74px)}
     ```
     Tried in the browser at 780x390, 780x360, 320x640 and 360x740: the credits end 8 px left of the buttons and above the card.

## Suggestions
1. **Shorter credit.** The web address is printed although the name is already a link; "EOxCloudless" alone would save most of a line. Only if EOX's credit terms allow it; the lead should check first.
2. **Narrow desktop window (768 px).** The credits are a 5-line block, 354 x 104 px. It covers nothing, and folds with its (i).
3. **Shallow tropical sea.** At zoom 5 the bright turquoise around the Bahamas becomes plain mid blue. The owner asked for the lighter blues to stay, so show the owner this one place; a softer recolour of shallow water would bring it back.
4. **Desert at zoom 4.** The Sahara turns from pale sand to stronger orange. This is the photo's own colour and was in the approved look; no change needed.

## Already on main (not counted)
- 10 px credits text, white credits box in dark mode, and opened phone credits touching the left screen edge.

## Checked how
- Measured in a browser: 320, 360, 390, 768, 1024, 1366, 1920 px, phone on its side (780 and 844 px). Dark at 360 and 1366 px, light at the rest.
- Before/after pictures at zoom 4, 5, 6 and town level (the "after" set predates the credits wrap; the wrap was checked separately).
- Motion, from the code: the photo fades in over zoom 3 to 4.5, each tile over 0.25 s, the same as the old photo. No new moving controls.

## Not checked
- Real phones, slow connections, the look when the photo service is down, and Day and night switched on and off (the Tester has these).
- The fade was read in the code, not watched live. "Main" credits were measured by removing the new credit from the task's page, not on main itself.
