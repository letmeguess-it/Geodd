# UI review: lookalikes-groups (second review)

## Verdict
**FAIL.** Both blocking problems from the first review are fixed. One is left: when a Key Card is open beside a comparison of four
countries, the percentages in the "Biomes" row run over the next column and the last one is cut off. It is a two-rule CSS fix.

## Method
- Delegated read-only run (one reviewer, no sub-agents), against Impeccable critique and audit, the style guide and workflow.md Rule 3.
- The detector, the text checks and the pixel comparison all ran. The detector found nothing added by this task.
- Flagged: Look-alikes (desktop and phone, light and dark), Practice (desktop dark, phone light), Globe (desktop light).
  Opened: the task pictures of Look-alikes and Practice, and the changes picture of Globe. Main's pictures were not opened again.
- Only `site/desktop/lookalikes.css` and `lookalikes.js` changed since the first review, so checks of other code were not repeated
  (photo tooltips, Esc, old links, motion).
- Also checked: 4 and 2 countries, All rows with Notes, keyboard focus, a pinned pair, the Key Card open beside a comparison
  (light and dark), and every continent at 1440, 1200 and 1024 px wide.
- `checks.md` "new problems" (2, both Practice, "Plates - new card"): not from this task. Practice shows a random question and main has
  the same label at the same contrast. The Globe difference is map labels and the zoom reading (a small run-to-run difference).
- Unverified: real phones (emulated only), screen readers, browsers other than Chromium.

## Fixes confirmed
- **Keyboard focus:** a separate 2 px ring in `--focus`, outside the blue tick ring, shows on ticked, pinned and plain flags, light and
  dark. Picture: `task/extra-focus-montage.png`.
- **Sizes:** the tick box, tick mark and flag names now use `--r-sm` and `--fs-xs`. No name overlaps another name or flag, or leaves its box,
  on any continent at the three widths.
- **Narrow panel headings:** long names are shortened with "..." and no longer touch.
- **Order:** "Compare several" gives ticks and columns in the same order.
- **Notes** start with a capital letter.

## Blocking problems
1. **Biomes row overlaps when the panel is narrow.**
   - Where: `site/desktop/lookalikes.css` (`.tw-c`), Look-alikes on desktop, comparing Germany, Austria, Luxembourg and Switzerland, All rows,
     then a click on a country's name to open its Key Card. Light and dark.
   - What: at 1440 px the panel is 425 px wide; "99%", "58%" and "100%" run up to 23 px past their column onto the next one, "57%" is
     cut off at the panel edge, and the panel scrolls 9 px sideways. At 1024 px it is 9 px without a Key Card and 32 px with one.
     Picture: `task/extra-keycard-bio.png`.
   - Why: the first version let words break anywhere; this fix round changed that to `break-word`, so the biome lines no longer shrink.
     Going back is not the answer: it stacks the digits one per line ("9 / 9 / %").
   - Change: keep `break-word` and add `.tw-c .bio-t>span{display:block}` and `.tw-c .bio-t>span>i{margin-right:4px}`. Tried in the
     browser at 1440 and 1024 px: no overlap, no sideways scroll, and the text reads normally.

## Suggestions
- **P3: "Luxembourgish" still breaks in mid-word** ("Luxembourgis / h") in the same narrow panel; automatic hyphens do not act on it.
- **P3: a link can still give a different order.** `?vs=de,at,ch,lu` shows columns in the link's order and ticks in the group's order.
- **P3: on a phone the second ticked country can be off screen.** With Germany and Switzerland, the row shows Germany, Austria and part of
  Luxembourg; Switzerland's tick needs a sideways slide. Ticked countries could come first.
- **P3: group boxes react to a click but not to the keyboard** (from the first review; the list and flags still work).
- Dotted lines staying hover-only outside Europe is a deliberate choice, so it is not listed as a finding.

## Already on main
- Grey (`--muted`) text under 4.5:1: continent counts (3.9:1), photo credit (4.3:1), Practice labels, Key Card clue tabs.
- Detector: two bouncy easings, the Roboto font, a pulsing dot in the map library, one clipped element.
- The 18 px "Done" box in Study.

## Evidence
`Test/ui-reviews/lookalikes-groups_2026-12-22_17-56-36/` (`checks.md`, `detector.md`; pictures are not committed, extra ones are `task/extra-*.png`).
