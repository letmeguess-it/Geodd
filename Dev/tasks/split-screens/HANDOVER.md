# Hand-over to testing: split-screens

Time: 2026-12-21T15:03:54+00:00
main: ca172aa

## Expected result
- From the folded tasks: the desktop Study tab has three panes (stages on the left, the picked step in the centre, the
  Key Card on the right; less text; phone unchanged), and the map draws no outline around the selected or hovered country.
- Apart from that, nothing changes on the site: every screen looks and works exactly as before, on desktop and phone, light and dark.
- `index.html` no longer holds ~850 lines of styles. They live in `site/desktop/`: `shared.css` (colours, fonts, buttons,
  tooltip), `topbar.css` (sidebar / top bar, search box), `globe.css`, `keycard.css`, `compare.css`, `lookalikes.css`,
  `study.css`, `practice.css`, `start.css`. Same 804 rules, word for word.
- `app.js` (2,169 lines) is split: `app.js` stays as the core (data, state, top bar, address bar, tooltip, loaders),
  plus `globe-view.js`, `search-ui.js`, `keycard.js`, `compare.js`, `start.js`, `boot.js` (starts the page, last), and
  `lookalikes.js` and `study.js`, which load the first time their screen opens.
- The core keeps the name app.js because the workflow tools cannot delete a file from main, and the docs point at it.
- Key Card, Compare, search and start screen load with the page: Practice and the globe call into them at once.

## Tests asked for
- The 9 stylesheets together hold exactly the rules of main's inline style block (same rules, nothing lost or doubled),
  and index.html has no inline style block left.
- The 9 screen scripts together hold every line of main's app.js body apart from the documented edits; each parses.
- In Chromium, desktop and phone: every element's computed style matches main on Globe, a Key Card (each tab),
  Compare, Study, Look-alikes, Practice, search suggestions, About; no script error; Look-alikes and Study scripts are
  not fetched until their tab opens, and a direct link (#study, #look-alikes) still opens them.

## Files to test (25)
- `README.md`
- `scripts/borders/step4_topo.mjs`
- `scripts/refs/README.md`
- `scripts/routes/README.md`
- `scripts/routes/routes_view.js`
- `site/desktop/app.js`
- `site/desktop/boot.js`
- `site/desktop/compare.css`
- `site/desktop/compare.js`
- `site/desktop/globe-view.js`
- `site/desktop/globe.css`
- `site/desktop/keycard.css`
- `site/desktop/keycard.js`
- `site/desktop/lookalikes.css`
- `site/desktop/lookalikes.js`
- `site/desktop/practice.css`
- `site/desktop/search-ui.js`
- `site/desktop/shared.css`
- `site/desktop/start.css`
- `site/desktop/start.js`
- `site/desktop/study.css`
- `site/desktop/study.js`
- `site/desktop/topbar.css`
- `site/index.html`
- `site/shared/engine/map.js`

## Development logs
- `Dev/logs/developer_2026-12-21_14-19-02.txt`
- `Dev/logs/developer_2026-12-21_14-19-11.txt`
- `Dev/logs/developer_2026-12-21_14-44-28.txt`
- `Dev/logs/developer_2026-12-21_14-57-04.txt`
- `Dev/logs/developer_2026-12-21_15-03-52.txt`
