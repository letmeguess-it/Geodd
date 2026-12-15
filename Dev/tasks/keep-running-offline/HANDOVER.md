# Hand-over to testing: keep-running-offline

Time: 2026-12-15T15:54:07+00:00
main: 40433d6

## Expected result
- With the internet off, or plonkit.net / OpenFreeMap / Photon down, every view (Study, Look-alikes, Practice, Globe)
  still opens with no script error. The globe shows the NASA imagery and our own shapes; Plonk It photos show
  "Photo unavailable" with their captions (already the case before this task).
- New: in Practice, when the question's photo can't load, the answer buttons are greyed out, a note says Plonk It's
  photos can't be reached and the question isn't counted, and "Try another photo" moves on. Before, the quiz showed
  an empty box and still let you answer (and lose your streak).
- Owner decision (2026-12-15): Plonk It photos stay linked from plonkit.net, never copied (Google Street View).

## Tests asked for
- New shared test `Test/tests/test_offline.py`: every outside server blocked, no script error at desktop and phone
  sizes, and no request to an outside server that is not on its known list (catches new hidden dependencies).
- `Test/tasks/keep-running-offline/test_practice_offline.py`: Practice shows the note, disables the answers, and
  "Try another photo" brings a new question.

## Files to test (2)
- `site/desktop/play.js`
- `site/index.html`

## Development logs
- `Dev/logs/developer_2026-12-15_15-54-06.txt`
