# UI review: lookalikes-groups (third review)

## Verdict
**FAIL.** The biome fix works. But the pictures taken to confirm it showed a second problem, which the first two reviews missed: on a
narrow desktop window (under about 1160 px) with a Key Card open, names on the network overlap, and at 1024 px the flags do too.
It is a small fix, tried in the browser.

## Method
- Delegated read-only run (one reviewer, no sub-agents), against Impeccable critique and audit, the style guide and workflow.md Rule 3.
- The detector, the text checks and the pixel comparison all ran. The detector found nothing added by this task.
- Flagged: Look-alikes (desktop and phone, light and dark), Globe (desktop light), Practice (desktop light, phone light).
  Opened: the task pictures of Look-alikes and Practice. Globe was not opened: only map drawing differed (0.03% outside the map).
- Extra pictures and measurements: comparing Germany, Austria, Switzerland and Luxembourg, All rows, at 1440 and 1024 px, with and
  without a Key Card, light and dark; "Compare several" for the groups of three or more at 1024 px with a Key Card (the printed list was
  cut at 50 lines, but every continent tab was covered); the network with a Key Card at 1024 to 1440 px, here and on main.
- Only two CSS rules changed since the second review, so checks of other code were not repeated.
- `checks.md` "new problem" (1, phone Practice, "Road lines - new card"): not from this task. Practice shows a random question, and main
  has the same kind of label at the same contrast.
- Unverified: real phones (emulated only), screen readers, browsers other than Chromium.

## Fix confirmed
- **Biomes row:** in all 8 combinations no text runs past its column and nothing scrolls sideways (panel 679, 425, 482 and 389 px wide).
  The percentages read normally. Pictures: `task/extra-bio-montage-1440.png`, `task/extra-bio-montage-1024.png`.

## Blocking problems
1. **The network overlaps when the window is narrow and a Key Card is open.**
   - Where: `site/desktop/lookalikes.js` (`drawNet`), Look-alikes on desktop, any continent, light and dark. To see it: a 1024 px wide
     window, then `#look-alikes/lu`.
   - What: the network gets 97 px at 1024 px. In Europe 38 pairs of names and 25 pairs of flags overlap, and box titles are cut off. At 1100 px
     14 pairs of names overlap; at 1140 px, 2. From 1160 px up there is none. Without a Key Card it is fine at 1024 px.
     Picture: `task/extra-net-main-vs-task.png` (main, task at 1024 px; main, task at 1100 px).
   - Why it counts: the task promises that boxes and flags never overlap. Main gives the network the same 97 px, but shrinks the whole
     drawing, so nothing overlaps (at 1024 px its names are too small to read). The new drawing keeps full size and squeezes instead.
   - Change: draw for at least 260 px and scale down below that. In `drawNet`, replace `const W = netW = graph.clientWidth,` with
     `netW = graph.clientWidth; const W = netW && Math.max(netW, 260),` and keep `H` as it is; then set the height with
     `svgEl.style.height = svgH * netW / W + 'px'`. Tried in the browser: no overlaps on any continent from 1024 to 1200 px, no script errors.
   - At 1024 px the drawing is then about a third of its size, as on main: tidy but tiny. Hiding the network when it is that narrow, and
     giving its space to the panel, would also be fine.
   - Test: the task test checks the network at 1024 px only without a Key Card; add 1024 and 1100 px with one.

## Suggestions
- **P3: "Mediterranean" runs 4 px past its column** in the Biomes row at 1024 px with a Key Card (for example Spain and Portugal). It stays in
  the gap between columns and touches no other text.
- **P3, from the second review, not checked again:** "Luxembourgish" breaks in mid-word; a link can give a different column order; on a phone
  the second ticked country can be off screen; group boxes react to a click but not to the keyboard.

## Already on main
- Grey (`--muted`) text under 4.5:1: continent counts, photo credit, Practice and Study labels.
- Detector: two bouncy easings, the Roboto font, a pulsing dot in the map library, one clipped element.
- The 18 px "Done" box in Study.

## Evidence
`Test/ui-reviews/lookalikes-groups_2026-12-22_18-04-01/` (`checks.md`, `detector.md`; pictures are not committed, extra ones are `task/extra-*.png`).
