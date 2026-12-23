# Design review: opening-and-glide, built page against the approved draft

**Verdict: ready.** No must-fix faults; two small suggestions.

Contact sheet: `opening-and-glide_2026-12-23_07-05-22.jpg` (d_ = draft, b_ = built, l_ = lower section, g_ = after "Open the Globe").

## What works
- France, draft beside built at 1366 x 768: same plate, flag, photos, captions, words, button and row of domains. The style sheets hold the same values.
- Seen settled: Netherlands, France, Thailand, South Africa, Brazil and Japan. No text overlaps, nothing scrolls sideways at 1366, 1920, 390 or 844 px.
- White text on the toned flags: 7.0:1 or more on the bands sampled (Netherlands, France, Thailand, South Africa, Brazil, Japan dark). Limit 4.5:1.
- Main button 60 px high (54 on the phone, 43 on a phone on its side, as in the draft); top links 44 px or more.
- Lower section: the four tabs in the draft's order and layout, light and dark. The Practice photo sits where the draft has it.
- "Open the Globe" at 1366 and 390: the page leaves, address `#globe`, whole Earth in view, Globe tab open. No script errors.

## Findings
1. **Suggestion.** Dark mode, below the first screen: the page is a shade lighter than the draft (`#232322`, draft and sheet's page colour
   `#1a1a19`), so the pictures stand out a little differently. Term: surface colour. Change, in `site/shared/opening/opening.css`: add
   `--op-bg:var(--surface-2)` to the `#opening` rule, use it for `.op-in`, `footer` and `#opening`, and set `--op-bg:var(--surface)` in the two dark-mode places.
2. **Suggestion** (already in the approved draft). Phone on its side, France: the first caption takes three lines and touches the name "Geodd"
   (caption starts at about 32 px, name's line ends at 35 px). Term: proximity. Change, in `opening.js`, `size()`, the `side` scene: first caption's width
   `176 * s` to `200 * s`, then check that it stays clear of the second caption (starts at 296 px).

## Not checked
- Smoothness: this machine draws without a graphics card, so the press line and the flight were read in the code and seen as end states, not timed.
- 360 and 768 px, a real phone, keyboard focus, and pictures of the flight half way (outside this short review).
- Photos were fetched from plonkit.net by the script and handed to the page.
