# UI review: opening-and-glide (second look, after the colour fix)

## Verdict
**PASS.** "Odd" now reads clearly at every size measured (5.0:1 at worst, needs 3:1), and the words fade out at take-off instead of snapping.

## Method
- Delegated, read-only run of Impeccable's critique and audit, plus the style guide. A design change by the lead, who also updated the style guide (`#ff917c`).
- Only `opening.css` changed in the task's files since the last review, `opening-and-glide_2026-12-22_22-00-39.md`. This review covers that change; everything else is carried over from there.
- The detector, the text checks and the pixel comparison all ran. Flagged: Globe on computer and phone, light and dark. I opened their task and main pictures, not the red difference pictures.
- Those pictures use Reduce motion, which skips the opening. So I measured the opening separately at 12 window sizes: words hidden, each line's colour against the lightest film behind it, at one moment of the repeating film and four of the find-the-place film (0.3, 0.8, 1.2 and 1.55 s). An earlier pass also covered three moments of the repeating film.
- I looked closely at stills of six window sizes.
- For the fade I started the take-off by hand on one wide and one phone window, and stepped through the fade.
- Not verified: smoothness (no graphics chip here), a real phone, and real Georgia lettering.

## The fixes, checked
Lowest contrast over all 12 sizes, both films:

| Words | Lowest | Needed |
|---|---|---|
| "Geodd" | 7.8:1 | 3:1 |
| "Adventure" | 6.5:1 | 3:1 |
| "Odd" | 5.0:1 (844x390 and 932x430; 5.1:1 at 1366x650) | 3:1 |
| "venture" | 8.8:1 | 3:1 |
| The line below | 7.5:1 | 4.5:1 |

Sizes: 1366x650, 1536x730, 1280x640, 1280x720, 1440x780, 1920x950, 1920x1080, 2560x1080, 1024x768, 844x390, 932x430, 390x844.

- The darker sky looks natural: no visible edge, and the hills still show.
- The fade: "Adventure Oddventure" and the line below go from full to gone in 0.3 s on both windows. "Geodd" does the same on the phone; on a computer it stays, on purpose, and travels to the top bar.

## Checks explained
- `checks.md`: 0 new problems. It cannot see the opening.
- Globe: the map is turned or sized differently from main because main was caught in its start-up spin, which this task removes on purpose. Buttons and bars are identical.
- `detector.md`: 5 contrast warnings, all false positives. It compares the words with the light page colour, but they sit on the dark film (measured above).

## Blocking problems
None.

## Suggestions (not blocking, all carried over)
- P2: nothing says a click or key hurries the opening, and a click before the globe is ready shows no reaction. Add a small quiet hint.
- P3, upright tablet (768x1024): a large empty sky between the words and the scene.
- P3, phone, 390x844: "Oddventure" touches the right edge with the wide stand-in lettering.
- P3, very wide windows and a phone on its side: the cat's lower half is cut off.
- P3, wide film at take-off: a white mug on her pack reads as a stray object.
- P3, computer, light mode: the name is briefly hard to read as it changes from gold to dark.

## Already on main
33 text-check items (mostly small grey `--muted` text) and 5 detector items. None come from this task.

## Evidence
`Test/ui-reviews/opening-and-glide_2026-12-22_22-14-01/` (in `task/`, `opening2-*.png` show the repeating film and `opening2-act-*.png` the find; pictures are not committed).
