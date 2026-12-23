# UI review: opening-and-glide (new opening screen)

## Verdict
**FAIL.** One small, quick fix: the coral "Odd" is too faint against the lit hill behind it on common laptop windows (2.7:1, needs 3:1). Everything else about the opening holds up well.

## Method
- Delegated, read-only run of Impeccable's critique and audit, plus the style guide. A design change by the lead, who also updated the style guide.
- The detector, the text checks and the pixel comparison all ran. Flagged: Globe (computer and phone), Look-alikes (computer and phone) and Practice (computer), light and dark. I opened their task and main pictures, not the red difference pictures.
- Those pictures use Reduce motion, which skips the opening. For the opening I used the ready-made stills and contact sheets, and took my own at 14 window sizes with the words on and off, to measure each line against the film behind it (first part of the film).
- Findings for the map glide are carried over from `opening-and-glide_2026-12-22_20-34-44.md`, because that code did not change.
- Not verified: smoothness (no graphics chip here), and the look on a real phone or with real Georgia lettering.

## What works
- The scene is what the owner asked for: man, woman, dog and cat with backpacks, a map that says "Geodd", the gold name, the struck-out "Adventure", "Oddventure" and the exact line below.
- The map leaves their hands, curls, and turns into the satellite Earth from the pin outwards. In the frames the hand-over to the real globe looks matched, in light and dark.
- No words overlap a character on any size tried, from 360x560 to 2560x1080.
- Weight, counted from the file sizes: about 0.87 MB on a computer and 0.67 MB on a phone.
- It is skipped with Reduce motion; any click or key hurries it; it always ends after 15 seconds at most. No new library, outside server or font.

## Checks explained
- `checks.md`: 0 new problems. It cannot see the opening.
- The Look-alikes and Practice differences are photos from plonkit.net that had or had not loaded yet; the task does not touch those views. The three "fixed" problems are listed only because the Practice card had not loaded in the task copy, so they are not real fixes.
- The Globe looks larger in the task pictures: main was caught partway through its start-up spin, which this task removes on purpose.
- `detector.md`: 5 contrast warnings. It compares the words with the light page colour, but they sit on the film. Lowest contrast measured against the film, over all 14 sizes: "Geodd" 5.6:1 or more, "Adventure" 3.7:1 (large text, needs 3:1), "venture" 6.1:1, the line below 5.7:1. Those four are false positives. The coral `#ff8068` one is real: see below.

## Blocking problems
1. **P1, `site/shared/opening/opening.css`, `.op-n b`: "Odd" is under the 3:1 minimum for large text.** At wide, low windows the word lands on the brightest hill, about `#226663`.

   | Window | Contrast |
   |---|---|
   | 1366x650, 1536x730, 1440x780, 1280x640 | 2.7:1 |
   | 1280x720 | 2.8:1 |
   | 1920x950 | 2.9:1 at the brightest spot, 3.6:1 typical |
   | 844x390 and 932x430 (phone on its side) | 2.7:1 |
   | 1920x1080, 1440x900, 1024x768, 390x844 | passes, 3.6 to 5.1:1 |

   These are ordinary laptop window sizes, and it is the word the owner asked to stand out.
   Change either one: use a lighter coral such as `#ff9a86` (3.25:1 by calculation) and update the style guide to match; or keep the coral and darken the film softly behind the words by about 15% (3.4:1 by calculation). Then measure again at 1366x650, also while they find the place.

## Suggestions (not blocking)
- P2, all screens: at take-off some words snap off instead of fading. The line below disappears at once on every screen, and the gold "Geodd" does too on phones, while "Adventure Oddventure" fades properly. Likely cause: `op-in` uses `both`, so the finished animation still holds the opacity and the browser skips the fade. Try `backwards` instead of `both` on `.op-t` and `.op-l`.
- P2, all screens (carried over): nothing says a click or key hurries the opening, and a click before the globe is ready shows no reaction. Add a small quiet hint.
- P3, upright tablet (768x1024): the words sit at the top and the scene at the bottom, with about 330 px of empty sky between. Bring the words down or use the tall film.
- P3, phone, 390x844: with the wide stand-in lettering "Oddventure" touches the right edge. It fits with ordinary lettering; a slightly smaller size would leave a margin for phones without Georgia.
- P3, 2560x1080 and phone on its side: the cat's lower half is cut off by the bottom edge.
- P3, wide film at take-off: a white mug on her pack shows half-hidden beside her raised hand and reads as a stray object.
- P3, computer, light mode (carried over): the name is briefly hard to read as it changes from gold to dark while the page turns pale.

## Already on main
31 text-check items (mostly small grey `--muted` text at 3.9 to 4.3:1) and 5 detector items. None come from this task.

## Evidence
`Test/ui-reviews/opening-and-glide_2026-12-22_22-00-39/` (in `task/`, the `opening-*.png` files are the opening stills; `opening-1366x650.png` shows the blocking problem; pictures are not committed).
