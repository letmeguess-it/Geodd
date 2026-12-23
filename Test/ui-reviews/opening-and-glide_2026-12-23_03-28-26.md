# UI review: opening-and-glide (interactive landing page)

## Verdict
**FAIL.** On a phone, the five buttons of the bottom bar stay reachable behind the landing page, unseen, by keyboard and in the screen reader's list. The fix is small. The rest of the page looks finished.

## Method
- Delegated, read-only run of Impeccable's critique and audit, plus the style guide. Design change: yes.
- The detector, text checks and pixel comparison all ran. Flagged: Globe on computer and phone, light and dark. I opened their task and main pictures, not the red difference pictures. The other 12 screens show 0.00% change, so I did not open them.
- The standard tool does not photograph the landing page, so I did that separately: 1366x768 (light), 390x780 (dark), 844x390 (light), and ten smaller or odd sizes (pictures opened for five of them).
- Contrast of the words: measured with the words hidden, against what is behind them.
- Not verified: smoothness (no graphics chip here), a real phone or real screen reader, the plain version for old browsers, the flight on a phone, and the feel of the wheel and pin-drop glide.

## Blocking problems
1. **P1, phone, upright and sideways: hidden buttons behind the page.** File: `site/shared/opening/opening.js`, `lock()`.
   - Seen: at 390x780 and 390x640, Tab goes through the four links, then to Globe, Study, Look-alikes, Practice and More in the bottom bar. All five are fully covered, so the focus outline vanishes. Enter on the second one opened Study. The browser's accessibility list also contains all five, so a screen reader would find them. The same leak shows at 844x390.
   - Why it fails: WCAG 2.2 AA 2.4.11 (the focused item must not be fully hidden).
   - Cause: `lock()` makes only `.app` inert. The phone's bar (`.mnav`) and its More list (`.mnav-more`) sit outside `.app`, directly in the page body. `site/mobile/nav.js` adds them.
   - Change: make those two inert as well while the landing page is open, and undo it on leaving. They are added late, so check that the lock also applies when they arrive after `lock(true)` has run. A computer has no leak.

## Suggestions (not blocking)
- **P2, short sideways phones:** the text column does not shrink enough. At 568x320 it runs from -14 to 334 px in a 320 px window: the top of "Geodd" and Practice's second line are cut off, and nothing scrolls. At 667x331 it runs from -5 to 336. At 844x300, from -7 to 307. It fits at 844x340 and 812x331. Hide the small second lines, or use two columns, under about 340 px of height.
- **P2, words on the Earth over pale land:** contrast against the dark halo round the letters, middle value: the Arabic word by Jordan 3.6:1 and "Mongolia" 4.5:1 (need 4.5:1); the "?" on Mexico 2.9:1 (needs 3:1). Others measured 5.0 to 7.5:1. My method is approximate, and these words are extras that can be dragged elsewhere, so I do not block on it. A stronger halo in `makeWords()` in `draw.js` would settle it; worth doing in the same fix.
- **P3, phone wording:** the main link says "Click any country" while the line above it says "Tap one".
- **P3, words on the Earth cannot be reached by keyboard.** Search on the Globe opens the same countries, so there is another way.
- **P3, returning by the "Geodd" title** leaves keyboard focus nowhere in particular; it could go to the first link.

## What works
- One clear main link and three quieter ones; the Earth is the picture that stays in mind.
- Text contrast on the dark background is good at rest and while pointing at each link: lowest 5.0:1 on the computer ("Adventure", needs 3:1). On the phone pictures only single star pixels dip lower (3.3 to 3.9:1). They are dots, not the background.
- Links are 44 px tall or more at the three main sizes. Focus outline: 2 px white, 2 px away, clearly visible.
- No sideways overflow at 390 px and no script errors.
- Reduce motion: two pictures 2.5 s apart are identical, the way in is a plain swap, and focus lands on the Globe tab.
- The flight on the computer: "Geodd" travels to the top bar and the sky turns to the page colour, with nothing broken in the stills.
- Colours, big type sizes and motion are those the style guide lists for this page. No outside server, library or font.
- Page files come to about 0.59 MB in all, under the 1 MB asked for.

## Checks explained
- `checks.md`: 0 new problems.
- Globe pictures: the map is turned or sized differently because main is caught in the start-up spin this task removes on purpose. Bars and buttons match.
- `detector.md`, 5 contrast warnings: false positives. It compares the words with the light page colour, but they sit on `#060b18` (measured above).
- `detector.md`, "radial-gradient halo": false positive. It is the simple drawn Earth for browsers that cannot draw the real one, not a decorative glow.

## Already on main
- Low contrast of small `--muted` text, and the 18x18 px "Done" tick box in Study (full list in `checks.md`).
- Two bouncing easings, the pulsing location dot, and the other older detector notes.

## Evidence
`Test/ui-reviews/opening-and-glide_2026-12-23_03-28-26/`. The extra landing page pictures are temporary, in `/tmp/uir/`.
