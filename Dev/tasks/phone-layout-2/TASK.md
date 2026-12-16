# phone-layout-2

Idea: Phone layout step 2: the keycard. Peek sheet with flag, name and 3 key facts; swipe up for the full page; flag and sheet animations; works in landscape
Started: 2026-12-16T16:17:29+00:00
main at start: b19e466

## Layers (bottom to top: finish each before the next)
- [x] n/a 1. Data / backend: source tables (data/csv), meta_extra.json, generator scripts (scripts/)
- [x] n/a 2. Middle: generated payloads rebuilt from layer 1, engine code (site/shared/engine, search, render)
- [x] 3. Frontend: screens, layout and styles (site/index.html, site/desktop, site/mobile)

Mark a layer "n/a" if the task does not touch it.

## Files in this task
Working copies live in `files/`, at their repository path (files/site/desktop/app.js = site/desktop/app.js).

## Expected result (what the owner should see)
Step 2 of the phone layout plan (mock-up v2, screens 2 and 3 and the landscape panel):
- Phone upright: tapping a country opens a short PEEK sheet (about 262px): flag, name, three fact tiles (Drives, Call,
  Language) and the clue chips; the map stays visible. The Clues / Routes / Compare tabs show once the card is full.
- A bar on top of the sheet; tap it, or swipe the header up, to open the FULL card (everything scrolls inside it); swipe down to
  go back to peek; pull a peeking card down to close it. Swiping the header sideways still goes to the next or previous country.
- Motion: the sheet springs up with a small overshoot; a new country's flag pops in and the fact tiles slide up one by one;
  the height change is smooth. All of it is off for people who set "reduce motion".
- Phone sideways: the side panel from step 1, with the same fact tiles; vertical swipes do nothing.
- Desktop and tablets unchanged.

## Task-specific tests the Tester should add
- 3 fact tiles of equal height with captions Drives, Call, Language (Japan and India, upright and sideways).
- Upright: peek height <= 41% of the screen, bar present, section tabs hidden at peek; swipe up gives the full card (tabs shown),
  swipe down gives peek, a second swipe down closes it.
- Sideways: the side panel fills the height; a vertical swipe does not resize it.
- mobile.css has the animation and reduced-motion rules; changed files have 2026-12-16 stamps.
