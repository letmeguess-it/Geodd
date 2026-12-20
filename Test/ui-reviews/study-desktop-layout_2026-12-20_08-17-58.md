# UI review: study-desktop-layout (re-review)

## Verdict
PASS. The only blocking problem from the last review (the bar down the left side of the picked step) is gone, and nothing new blocks.

## Method
- Delegated read-only run (Impeccable critique Assessment A inline, `DEGRADED: single-context`; audit inline; questions skipped).
- Detector ran on the task copy and on main (`detector.md`): 0 findings added, 0 fixed, 4 already on main.
- Screenshots taken: 16 task and 16 main (desktop and phone, light and dark; Study, Look-alikes, Practice, Globe).
- Screenshots that differ: desktop Study, light and dark (the intended change), and desktop Globe, light and dark. The Globe pair differs only because the globe spins to a different angle between runs; the task does not touch it. Plonk It photos and map tiles are blocked in this sandbox, which is expected. Phone screenshots match main.
- Motion: the task adds no animation or transition.

## What changed since the last review
1. `.sd3-st.on` in `Dev/tasks/study-desktop-layout/files/site/index.html` line 374 is now `background:var(--surface-2);color:var(--text);font-weight:600`, with no inset shadow. The picked step still stands out through its tint and bold text. The detector no longer reports "Side-tab accent border".
2. The "Beginner · Step N" label (`.sd3-k`) is gone from both `app.js` and the CSS. The centre now opens straight on the step title, so there are fewer words, as the owner asked.
3. Done steps: `::after` uses `content:" \2713" / ""`, so screen readers skip the tick, and a visually hidden `<span class="vh"> (done)</span>` is read instead. This fixes the earlier P3 note.

## Blocking problems
None.

## Suggestions (P2/P3, not blocking)
- **P2, centre pane on narrower desktop screens.** The left and right panes have fixed widths (260px + 537px, or 220px + 537px below 1180px), so at about 1024px wide the centre text becomes a narrow column. Nothing overflows. (Carried over.)
- **P3, empty right pane.** Until a country is clicked, the right pane is a large dashed box. A softer placeholder would look calmer. (Carried over.)
- **P3, small click targets.** Step buttons are about 26px tall. That is fine with a mouse; a landscape tablet would prefer 36px or more. (Carried over.)
- **P3, `.vh` helper.** `.sd3-st .vh` is `position:absolute` inside a button that has no `position:relative`. It is 1px and clipped, so nothing shows, but adding `position:relative` to `.sd3-st`, or reusing a site-wide visually-hidden class, would make it sturdier.

## Audit summary
- Accessibility: steps are real buttons with a visible focus outline and `aria-current="step"`. The left pane is a labelled `<nav>`, and screen readers now hear "(done)" instead of "check mark". Contrast comes from the existing tokens and reads clearly in light and dark. No P0 or P1.
- Responsive: the phone layout is unchanged.
- Dark mode: looks finished.
- Performance: no new requests. The pane re-renders the same way as before.
- Geodd rules (Rule 3): no new library, framework, build step, font or outside server. Text from data goes through `esc()` (`c.flag` is used unescaped, the same as on main). `desktop/app.js` is stamped `?v=2026-12-20a`.

## Already on main (not blocking)
- Positioned child clipped by overflow container (`site/index.html`:928), advisory.
- Overused font: Roboto, warning.
- Pulsing status dot: `.maplibregl-user-location-dot` (MapLibre's own style), warning.
- Bounce or elastic easing: `site/mobile/mobile.css`:142, advisory.

## Evidence
`Test/ui-reviews/study-desktop-layout_2026-12-20_08-17-58/` (detector.md, task/, main/)
