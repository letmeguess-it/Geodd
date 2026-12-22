# UI review: lookalikes-groups (fourth review)

## Verdict
**PASS.** The network no longer overlaps at any window size tested, with or without a Key Card, and nothing else found blocks the task.

## Method
- Delegated read-only run (one reviewer, no sub-agents), against Impeccable critique and audit, the style guide and workflow.md Rule 3.
- The detector, the text checks and the pixel comparison all ran. The detector found nothing added by this task.
- Flagged: Look-alikes (desktop and phone, light and dark), Globe and Practice (desktop, light and dark). Opened: the task pictures of
  Look-alikes (all four), Practice and Globe (desktop light). Main and red-pixel pictures were not opened: Look-alikes was already compared
  with main in earlier reviews. Practice dark and Globe dark were not opened; on Globe only 0.03% outside the map differed.
- Extra measurements: Look-alikes at 1024, 1100, 1160, 1200, 1280 and 1440 px in light, and 1024, 1200 and 1440 px in dark, each plain, with
  a Key Card, comparing four countries, and both together; every continent with a Key Card (light); the phone comparing Germany and
  Switzerland, light and dark.
- Checks of code that did not change since the third review were not repeated.
- `checks.md` "new problems" (2, Practice, "Guardrails / Poles - new card"): not from this task. Practice shows a random question, and main
  has the same label at the same contrast.
- Unverified: real phones (emulated only), screen readers, browsers other than Chromium. Map tiles were blocked here, so the globe
  pictures show no map tiles, for the task and main alike.

## Fixes confirmed
- **Network in small windows:** no overlapping names, flags or boxes, no cut-off box titles, no sideways scrolling and no script errors in
  any combination above. With a Key Card open the network is hidden at 1024, 1100 and 1160 px and the panel fills its place (486 to
  622 px wide). It shows again from about 1190 px, and comes back correctly drawn, with the right ticks, when the card closes.
- **Headings without small flags:** works at 1200 and 1280 px; "British and Irish" fits on one line. See the first suggestion for 1440 px.
- **Phone:** both ticked countries are fully in sight at the start of the row, light and dark.

## Blocking problems
None.

## Suggestions
- **P3: the small flags come back too early.** At 1440 px with a Key Card the screen area is 903 px, just over the 900 px limit, so 6 of the
  Europe headings wrap onto two lines ("British and / Irish"); at 1500 px, 3 do. Readable, but untidy at a common size. Raising the 900 px
  limit in `site/desktop/lookalikes.css` to about 1050 px should help (not tried).
- **P2: keyboard focus is lost when the network hides.** At 1024 px, opening a Key Card with Enter on a flag hides that flag, and closing the
  card does not return focus to it. Keyboard users start again from the top of the page. Moving focus to the card, then back, would fix it.
- **P3: four-country column names are cut short** in the 389 px panel with a Key Card ("Germ...", "Switz...", "Luxe..."). The flags and
  the full names in the tick row above still identify them.
- **P3: on phones the Tab order differs from what is seen**, because the ticked countries are moved to the front only visually.
- **P3, from earlier reviews:** "Luxembourgish" breaks in mid-word in narrow columns (seen again); "Mediterranean" runs 4 px past its column
  at 1024 px with a Key Card, a link can give a different column order, and group boxes do not react to the keyboard (not checked again).

## Already on main
- Grey (`--muted`) text under 4.5:1: continent counts, photo credit, Practice and Study labels.
- Detector: two bouncy easings, the Roboto font, a pulsing dot in the map library, one clipped element.
- The 18 px "Done" box in Study.

## Evidence
`Test/ui-reviews/lookalikes-groups_2026-12-22_18-17-53/` (`checks.md`, `detector.md`; pictures are not committed, extra ones are
`task/extra-r4-*.png`, with overviews in `task/extra-r4-montage-*.png`).
