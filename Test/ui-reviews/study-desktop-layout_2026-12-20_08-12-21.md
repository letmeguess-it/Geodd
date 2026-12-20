# UI review: study-desktop-layout

## Verdict
FAIL. The new layout looks right and matches the owner's brief, but the picked step in the left pane is marked with a coloured bar down its left side. Impeccable flags that bar as a warning, and its design rules refuse it in any colour or state. It is a one-line CSS fix.

## Method
- Delegated read-only run (Impeccable critique Assessment A inline, `DEGRADED: single-context`; audit inline; questions skipped).
- Detector ran on the task copy and on main (`detector.md`): 1 finding added, 0 fixed, 4 already on main.
- Screenshots taken: 16 task and 16 main (desktop and phone, light and dark; Study, Look-alikes, Practice, Globe).
- Screenshots that differ: desktop Study, light and dark (the intended change). Desktop Globe, light and dark, and phone Look-alikes, light, also differ, but only from noise in the run: the globe spun to a different angle, and Plonk It photos and map tiles are blocked in this sandbox. The task does not touch those screens.
- Motion: the task adds no animation or transition.

## Blocking problems
1. **Bar down the left side of the picked step** (detector: "Side-tab accent border", warning).
   - File: `Dev/tasks/study-desktop-layout/files/site/index.html` line 374:
     `.sd3-st.on{...;box-shadow:inset 3px 0 0 var(--s1)}`
   - Screen: desktop Study, left pane ("Driving side and the sun" when nothing is done yet).
   - Why it counts: `.sd3-st` has rounded corners (`border-radius:var(--r-md)`), and Impeccable's craft floor (`reference/craft-floor.md` line 35) refuses "a bar down one side of a rounded box (one-sided border, inset shadow, or pseudo-element), any color or state". So this is not a false positive. The bar is also not needed: the picked step is already shown by its tinted background and bold text.
   - What the Developer should change: delete `;box-shadow:inset 3px 0 0 var(--s1)` from `.sd3-st.on`. If the step needs to stand out more, use a full tint in the stage colour (for example `background:color-mix(in srgb,var(--s1) 12%,transparent)`) or a full 1px border, not a one-sided one.

## Suggestions (P2/P3, not blocking)
- **P2, label above the centre heading.** "Beginner · Step 1" (`.sd3-k`, `app.js` line 1460, CSS line 378) sits as a small grey label above the step title. Impeccable lists that as a pattern to drop, and the owner asked for fewer words. The left pane already shows the stage and the step, so the line can go. If it stays, put it after the title.
- **P2, centre pane gets narrow on smaller desktop screens.** The left and right panes are fixed (260px + 537px, or 220px + 537px below 1180px). On a 1024px-wide screen (tablet held sideways, or a small laptop window) the centre has only about 230px of usable width, and it shrinks toward nothing below that. Nothing overflows, but the text becomes a narrow column. Options: hide the empty right placeholder until a card opens, or narrow the left pane further below about 1100px.
- **P3, empty right pane.** Until a country is clicked, the right pane is a large dashed box with one grey line of text. That is acceptable, since the owner asked for this space, but a softer or borderless placeholder would look calmer.
- **P3, small click targets.** Step buttons in the left pane are about 26px tall. That is fine for a mouse; a tablet in landscape (which uses this layout) would prefer about 36px or more.
- **P3, "done" tick.** `.sd3-st.done::after` adds a ✓ in green after the step name. Screen readers will read it as "check mark". Consider `aria-label` text such as "(done)" or a visually hidden span.

## Audit summary
- Accessibility: steps are real buttons with a visible focus outline, and the picked step has `aria-current="step"`. The left pane is a labelled `<nav>`, and text colours come from the existing tokens (they read clearly in light and dark). No P0 or P1 found.
- Responsive: the phone layout is unchanged (phone screenshots are identical to main). Desktop centre narrowing is covered under Suggestions.
- Dark mode: looks finished. Contrast and borders match light mode.
- Performance: the pane re-renders from a template string on each click, the same way as the existing code. No new requests.
- Geodd rules (Rule 3): no new library, framework, build step, font or outside server. Text from data goes through `esc()` (`c.flag` is used unescaped, as in 8 places on main). `desktop/app.js` has a new `?v=2026-12-20a` stamp.

## Already on main (not blocking)
- Positioned child clipped by overflow container (`site/index.html`:928, `main.stage` clips `div.gfilt-m`), advisory.
- Overused font: Roboto, warning.
- Pulsing status dot: `.maplibregl-user-location-dot` endless pulse, warning (MapLibre's own style).
- Bounce or elastic easing: `site/mobile/mobile.css`:142, advisory.

## Evidence
`Test/ui-reviews/study-desktop-layout_2026-12-20_08-12-21/` (detector.md, task/, main/)
