# recent-searches

Idea: Remember the globe search's recent picks on this device (no sign-in) and show them when the search box is empty
Started: 2026-12-18T14:01:14+00:00
main at start: 69cb339

## Layers (bottom to top: finish each before the next)
- [x] 1. Data / backend: n/a (nothing stored on a server; the list lives in the browser)
- [x] 2. Middle: generated payloads rebuilt from layer 1, engine code (site/shared/engine, search, render)
- [x] 3. Frontend: screens, layout and styles (site/index.html, site/desktop, site/mobile)

Mark a layer "n/a" if the task does not touch it.

## Files in this task
Working copies live in `files/`, at their repository path (files/site/desktop/app.js = site/desktop/app.js).

## Expected result (what the owner should see)
- Pick a place in the globe search (a town, region, country, or a map place such as a bridge). Later, click or tap the
  empty search box: a "Recent" list shows the last picks, newest first (at most 8), with flags.
- Picking a recent entry flies the globe back to that place, as the first time.
- Each entry has a ✕ to remove it (or Delete on the keyboard); the last row "Clear recent searches" empties the list.
- No sign-in: the list is kept in this browser only (localStorage geo.recent.v1), never sent anywhere. In private
  windows where storage is off, it lasts for the visit. About's privacy line says recent searches stay in this browser.
- Same on desktop and phone (both use the one search box).

## Task-specific tests the Tester should add
- recent.js is loaded before app.js, with ?v= stamps; app.js has a new stamp.
- In a browser: picking places saves them; the empty box shows them with a Clear row; ✕ and Delete remove one; Clear
  empties storage; a stored map place replays; no script errors; broken stored data does not crash the page.
