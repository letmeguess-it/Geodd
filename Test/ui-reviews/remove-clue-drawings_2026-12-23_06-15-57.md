# UI review: remove-clue-drawings

## Verdict
**PASS**: only unused drawing code and one help sentence are gone; the settled Globe looks exactly the same as on main.

## Method
- Delegated read-only run. The detector, text checks and pixel comparison had already run; `ui_review.py` was not run again.
- Flagged: desktop-light-globe and desktop-dark-globe. Opened the task, main and diff pictures of both. No other pictures opened.
- Read the changes in `site/desktop/app.js` and `site/shared/engine/render.js`.
- Extra check, because the flagged pictures differ: opened each copy 3 times in light and dark (12 runs), with
  screenshots at the usual moment, then 3 and 15 seconds later. These pictures were kept outside the project.

## Blocking problems
None.

The flagged pictures do differ: in the task's, the country names are missing and the zoom reads 12% instead of 2%.
This is the moment the picture was taken, not the task. In the extra check, main's own copy gave the same nameless
picture once (dark), and so did the task's (dark). Three seconds later every run of both copies was identical, file for file.

## Suggestions (P2/P3)
- P3, test tool, not this task: `Test/ui_shots.cjs` waits a fixed 1.2 seconds before the Globe picture, so it can catch
  the globe before it settles. Waiting for the map to finish would avoid this false alarm.

## Already on main
- The 33 text-check problems in `checks.md` (mostly pale `--muted` text) and 5 detector findings. The task adds none.
- The Globe can briefly show no country names and 12% zoom just after opening.

## Evidence
`Test/ui-reviews/remove-clue-drawings_2026-12-23_06-15-57/`
