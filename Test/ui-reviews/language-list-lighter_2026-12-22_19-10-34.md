# UI review: language-list-lighter

## Verdict
PASS. The missing country name in the mouse label is fixed, the last language picked now wins, and no visual change caused by this task was found.

## Method
- DEGRADED: single-context (delegated read-only run): Impeccable critique Assessment A and the audit were done inline, no snapshot saved. Questions skipped: delegated run. No heuristic or audit scores were given, because the change is a few lines of loading logic and one label.
- Detector ran on the task copy and on main: 0 added, 0 fixed, 5 already on main.
- Text checks and pixel comparison ran on 16 screens: 0 new problems. Outside map tiles (tiles.openfreemap.org) were blocked in this sandbox, for both copies.
- Flagged: desktop-light-globe, phone-dark-practice, phone-light-practice. I opened the task and main pictures of all three, and the red diff picture of the globe. Unflagged screens were not opened.
- **Not seen in pictures:** no screenshot shows a Key Card with a language picked, or the mouse label. Those are judged from the code and from the task's browser test `test_language_list`, which the test report lists as passed. I read that test but did not run it myself.

## The flagged screens, explained
- desktop-light-globe: the task picture has country names and zoom 2%; main's has no names yet and zoom 12%. This is loading time, not the task: in the previous review's pictures (19-04-54) it was the other way round, with main showing names and the task copy not.
- Practice on the phone (2 screens): a different question came up, so the photo and answers differ. The layout is the same. The two questions simply swap between the copies in light and dark.

## The two fixes
- **Mouse label (P2 in the last review): fixed.** `tipPlace` in `site/shared/engine/map.js` and `site/desktop/globe-view.js` now uses the country's short name when the search index is not there yet, still escaped. The mouse test expects "Region · Switzerland" with no town list fetched. That test covers the main map; the same line in the fallback globe (`globe-view.js`) was checked by reading only.
- **Last pick wins (P3 in the last review): fixed.** Each pick in `site/desktop/keycard.js` gets a number, and an older pick is ignored when the region names arrive. The test covers French then Italian. Regional then nationwide was checked by reading only.

## Blocking problems
None.

## Suggestions (P2/P3, not blocking)
None.

## Audit summary
- Performance: better. Picking a language no longer downloads the town list, and the check every quarter second is gone.
- Accessibility, phone layout, dark mode, motion: no styles, controls or animation changed.
- Style guide and Geodd rules (Rule 3): no new style, library, font, build step or outside server; text from data is escaped.

## Already on main (not blocking)
- Muted grey text and the blue Practice label under 4.5:1 contrast; the 18 x 18 px "Done" tick box in Study (full list in `checks.md`).
- Detector: Roboto font and MapLibre's pulsing location dot (warnings); two bouncy easings and one clipped element (advisory).

## Evidence
`Test/ui-reviews/language-list-lighter_2026-12-22_19-10-34/`
