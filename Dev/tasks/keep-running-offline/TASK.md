# keep-running-offline

Idea: Keep the site working when outside services (plonkit.net photos, map tiles, place search) are unreachable; add a test that blocks all outside servers
Started: 2026-12-15T15:52:32+00:00
main at start: 40433d6

## Layers (bottom to top: finish each before the next)
- [x] 1. n/a. Data / backend: source tables (data/csv), meta_extra.json, generator scripts (scripts/)
- [x] 2. n/a. Middle: generated payloads rebuilt from layer 1, engine code (site/shared/engine, search, render)
- [x] 3. Frontend: screens, layout and styles (site/index.html, site/desktop, site/mobile)

Mark a layer "n/a" if the task does not touch it.

## Files in this task
Working copies live in `files/`, at their repository path (files/site/desktop/app.js = site/desktop/app.js).

## Expected result (what the owner should see)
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

## Task-specific tests the Tester should add
- New shared test `Test/tests/test_offline.py`: every outside server blocked, no script error at desktop and phone
  sizes, and no request to an outside server that is not on its known list (catches new hidden dependencies).
- `Test/tasks/keep-running-offline/test_practice_offline.py`: Practice is paused with no answer buttons, the
  site-wide notice shows, and "Check again" while still offline stays paused.
