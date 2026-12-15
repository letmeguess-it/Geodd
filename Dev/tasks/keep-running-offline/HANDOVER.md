# Hand-over to testing: keep-running-offline

Time: 2026-12-15T16:11:40+00:00
main: 40433d6

## Expected result
- With the internet off, or plonkit.net / OpenFreeMap / Photon down, every view (Study, Look-alikes, Practice, Globe)
  still opens with no script error. The globe shows the NASA imagery and our own shapes; Plonk It photos show
  "Photo unavailable" with their captions (already the case before this task).
- New (revised 2026-12-15 at the owner's request): Practice checks each photo before showing a question. If photos
  can't be reached (two in a row fail), Practice is paused: "Practice is paused" with the reason, "Your progress is
  safe", and a "Check again" button; it also re-checks by itself when the browser comes back online. No question or
  answer buttons are shown while paused.
- New: one site-wide notice (bottom of the screen, can be hidden) when Plonk It photos can't be reached: tips are still
  shown as text, Practice is paused. It disappears when a photo loads again. No drawings are used as a fallback.
- Owner decision (2026-12-15): Plonk It photos stay linked from plonkit.net, never copied (Google Street View).

## Tests asked for
- New shared test `Test/tests/test_offline.py`: every outside server blocked, no script error at desktop and phone
  sizes, and no request to an outside server that is not on its known list (catches new hidden dependencies).
- `Test/tasks/keep-running-offline/test_practice_offline.py`: Practice is paused with no answer buttons, the
  site-wide notice shows, and "Check again" while still offline stays paused.

## Files to test (3)
- `site/desktop/app.js`
- `site/desktop/play.js`
- `site/index.html`

## Development logs
- `Dev/logs/developer_2026-12-15_15-54-06.txt`
- `Dev/logs/developer_2026-12-15_16-10-06.txt`
- `Dev/logs/developer_2026-12-15_16-11-40.txt`
