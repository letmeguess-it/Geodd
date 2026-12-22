# UI review: lookalikes-groups

## Verdict
**FAIL.** The new layout matches the approved mockups and looks finished, but a keyboard user cannot see where they are on
a ticked or pinned flag, and three small sizes are not on the style guide's scale. Both are short CSS fixes.

## Method
- Delegated read-only run (one reviewer, no sub-agents). Rules used: Impeccable critique and audit, the style guide, workflow.md Rule 3.
- The detector, the text checks and the pixel comparison all ran. The detector found nothing added by this task.
- Flagged: Look-alikes (desktop and phone, light and dark) and Practice (desktop, dark). All five were opened (task, main, changes).
- Also looked at, because the standard pictures only show the start state: comparisons of 4 and 2 countries at 1440x900 and
  390x844 in light and dark, All rows, Notes, photo tooltips (hover on desktop, press and hold on phone), every continent,
  1200 and 1024 px wide windows, the Key Card open beside a comparison, keyboard focus and Esc.
- The one new problem in `checks.md` (Practice, "Guardrails - new card", 4.3:1) is not from this task: Practice shows a
  random question, and main has the same label at the same contrast ("Plates - new card").
- Unverified: real phones (emulated only), screen readers, browsers other than Chromium.

## Blocking problems
1. **P1: no visible keyboard focus on a ticked or pinned flag** (WCAG 2.4.7, level AA; style guide "Controls").
   - Where: `site/desktop/lookalikes.css`, Look-alikes network on desktop, light and dark.
   - What: `.nodeg:focus{outline:none}` removes the browser's outline that main shows. Its replacement,
     `.nodeg:focus-visible .ring`, is overridden by `.nodeg.tick .ring` and `.nodeg.pair .ring`, which come later with equal
     weight. Pictures of Germany (ticked) with and without focus are identical, byte for byte. Unticked flags are fine.
   - Change: put the focus rule after the tick and pair rules, and make it differ from a tick by more than colour, for
     example a separate outer ring in `var(--focus)` with a gap.
2. **Small: sizes not in the style guide** (blocks only because the guide allows its listed steps and nothing else).
   - Where: `site/desktop/lookalikes.css`: `.tw-tk .bx` has `border-radius:4px` and `font-size:12px`; `.nodeg text` has
     `font-size:11px` (main had 10.5px, also off the scale, so this one is an older habit the task touched).
   - Change: `var(--r-sm)` for the corner and `var(--fs-xs)` for the tick mark. For the flag names, a listed step if the
     names still fit; otherwise the lead adds 11px map labels to the style guide.

## Suggestions
- **P2: tight with the Key Card open.** At 1440 px, comparing four countries and opening a Key Card narrows the panel to about
  425 px: "Luxembourg" in the heading touches "Switzerland" and passes the column edge, and "Luxembourgish" breaks in
  mid-word. Let the heading names shrink with "..." (`.tw-hc`), or stack the flag over the name when narrow.
- **P2: lone flags with no explanation outside Europe.** Africa shows Australia alone in "Australia and New Zealand"; Oceania
  shows South Africa alone in "Southern Africa". The dotted line that explains them appears only on hover or focus, outside
  Europe and also in Europe when the network has two columns (1200 and 1024 px windows, or the Key Card open). The
  expected result says dotted lines join pairs across groups. Show them always when there are only a few.
- **P3: group boxes react to a click but not to the keyboard.** Keyboard users can still scroll the list or use the flags.
- **P3: ticks and columns are in different orders.** The ticks read Luxembourg, Germany, Switzerland, Austria; the columns
  read Germany, Austria, Switzerland, Luxembourg.
- **P3: notes start with a small letter** ("overhead lines are uncommon") because the country name is cut off the front.
- **P3: empty space** under the boxes on Africa, Americas and Oceania; the boxes could grow a little there.

## Already on main
- Grey (`--muted`) text under 4.5:1 in light mode: the continent counts (3.9:1) and the photo credit line (4.3:1).
- Detector: two bouncy easings, the Roboto font, a pulsing dot in the map library, one clipped element.
- Practice: small grey labels, and the 18 px "Done" box in Study.
- The task fixes main's low-contrast clue labels ("Road lines", "Script & words").

## Evidence
`Test/ui-reviews/lookalikes-groups_2026-12-22_17-47-05/` (`checks.md`, `detector.md`; pictures are not committed). The extra
comparison pictures are `task/extra-*.png`; `extra-foc-Germany.png` and `extra-rest-Germany.png` show blocking problem 1.
