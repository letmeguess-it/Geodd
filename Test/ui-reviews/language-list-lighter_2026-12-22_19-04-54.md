# UI review: language-list-lighter

## Verdict
PASS. Nothing on the pictured screens changed because of this task, and nothing blocks. There is one small side effect in a mouse hover label (P2 below).

## Method
- DEGRADED: single-context (delegated read-only run): Impeccable critique Assessment A and the audit were done inline, no snapshot saved. Questions skipped: delegated run. No heuristic or audit scores were given, because the change is two lines of loading logic.
- Detector ran on the task copy and on main: 0 added, 0 fixed, 5 already on main.
- Text checks and pixel comparison ran on 16 screens. Outside map tiles (tiles.openfreemap.org) were blocked in this sandbox, for both copies.
- Flagged: desktop-dark-practice, desktop-light-practice, phone-light-practice, desktop-light-look-alikes, phone-dark-look-alikes, phone-light-look-alikes. I opened the task and main picture of all six, not the red diff pictures. Unflagged screens were not opened.
- **Not seen in pictures:** no screenshot shows a Key Card with a language picked. That part is judged from the code and from the task's own browser test, `test_language_list`, which the test report lists as passed (phone size, Switzerland: Italian, then French).

## The flagged screens, explained
- Practice (3 screens): each run shows a random question, so the photo, answers and label differ. The layout is the same.
- Look-alikes (3 screens): a photo from plonkit.net had not loaded in one of the two copies. In desktop light, main lacks the UK road photo and the task lacks the Gibraltar one; in both phone pairs main lacks one. The task does not touch this screen.
- The 3 "new" contrast problems are false positives: all are the blue label above the Practice question ("Guardrails · new card"). The check sees a new problem because the words differ. The same label has the same contrast (3.9:1 light, 4.3:1 dark) on main, and the check lists it under "fixed" too.

## Blocking problems
None.

## Suggestions (P2/P3, not blocking)
- **P2, hover label loses the country name (caused by this task).** With a mouse, hovering over a lit region showed "Region · Switzerland". It now shows "Region · " with nothing after the dot until something else loads the town list (for example, moving the mouse to the search box). The label gets the country from the search index, which is built only after the town list arrives. Found by reading the code, not seen live. Fix: in `tipPlace`, use the country it already has when the index is missing, for example `i ? i.sub : c ? c.short : ''`, in `site/shared/engine/map.js` line 824 and `site/desktop/globe-view.js` line 210.

## Audit summary
- Lighting up and zooming: both map engines draw and frame regions without the town list when no towns are selected, so the visible result should be the same.
- Performance: better. Picking a language no longer starts the town list download, and the check every quarter second is gone.
- Accessibility, phone layout, dark mode, motion: no markup, styles or animation changed.
- Style guide and Geodd rules (Rule 3): no new style, library, font, build step or outside server; no new text is put on the page.

## Already on main (not blocking)
- Muted grey text and the blue Practice label under 4.5:1 contrast; the 18 x 18 px "Done" tick box in Study (full list in `checks.md`).
- Detector: Roboto font and MapLibre's pulsing location dot (warnings); two bouncy easings and one clipped element (advisory).
- P3, from the code: picking a regional language and then a nationwide one before the region names arrive can still light up the first one. Main waits in the same way.

## Evidence
`Test/ui-reviews/language-list-lighter_2026-12-22_19-04-54/`
