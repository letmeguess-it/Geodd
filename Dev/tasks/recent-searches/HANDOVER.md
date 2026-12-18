# Hand-over to testing: recent-searches

Time: 2026-12-18T14:05:20+00:00
main: 69cb339

## Expected result
- Pick a place in the globe search (a town, region, country, or a map place such as a bridge). Later, click or tap the
  empty search box: a "Recent" list shows the last picks, newest first (at most 8), with flags.
- Picking a recent entry flies the globe back to that place, as the first time.
- Each entry has a ✕ to remove it (or Delete on the keyboard); the last row "Clear recent searches" empties the list.
- No sign-in: the list is kept in this browser only (localStorage geo.recent.v1), never sent anywhere. In private
  windows where storage is off, it lasts for the visit. About's privacy line says recent searches stay in this browser.
- Same on desktop and phone (both use the one search box).

## Tests asked for
- recent.js is loaded before app.js, with ?v= stamps; app.js has a new stamp.
- In a browser: picking places saves them; the empty box shows them with a Clear row; ✕ and Delete remove one; Clear
  empties storage; a stored map place replays; no script errors; broken stored data does not crash the page.

## Files to test (3)
- `site/desktop/app.js`
- `site/index.html`
- `site/shared/engine/recent.js`

## Development logs
- `Dev/logs/developer_2026-12-18_14-02-14.txt`
- `Dev/logs/developer_2026-12-18_14-04-56.txt`
