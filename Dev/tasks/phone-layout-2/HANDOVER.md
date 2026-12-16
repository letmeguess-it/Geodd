# Hand-over to testing: phone-layout-2

Time: 2026-12-16T16:20:31+00:00
main: b19e466

## Expected result
Step 2 of the phone layout plan (mock-up v2, screens 2 and 3 and the landscape panel):
- Phone upright: tapping a country opens a short PEEK sheet (about 262px): flag, name, three fact tiles (Drives, Call,
  Language) and the clue chips; the map stays visible. The Clues / Routes / Compare tabs show once the card is full.
- A bar on top of the sheet; tap it, or swipe the header up, to open the FULL card (everything scrolls inside it); swipe down to
  go back to peek; pull a peeking card down to close it. Swiping the header sideways still goes to the next or previous country.
- Motion: the sheet springs up with a small overshoot; a new country's flag pops in and the fact tiles slide up one by one;
  the height change is smooth. All of it is off for people who set "reduce motion".
- Phone sideways: the side panel from step 1, with the same fact tiles; vertical swipes do nothing.
- Desktop and tablets unchanged.

## Tests asked for
- 3 fact tiles of equal height with captions Drives, Call, Language (Japan and India, upright and sideways).
- Upright: peek height <= 41% of the screen, bar present, section tabs hidden at peek; swipe up gives the full card (tabs shown),
  swipe down gives peek, a second swipe down closes it.
- Sideways: the side panel fills the height; a vertical swipe does not resize it.
- mobile.css has the animation and reduced-motion rules; changed files have 2026-12-16 stamps.

## Files to test (3)
- `site/index.html`
- `site/mobile/keycard.js`
- `site/mobile/mobile.css`

## Development logs
- `Dev/logs/developer_2026-12-16_16-20-30.txt`
