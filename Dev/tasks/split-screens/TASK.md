# split-screens

Idea: Split index.html's styles and app.js into one file per screen (Step 0 of the parallel plan); Look-alikes and Study load when first opened; the site looks and works exactly the same
Started: 2026-12-21T13:51:23+00:00
main at start: ca172aa

Owner's go-ahead: the owner approved Step 0 of the parallel agent plan (Claude Doc "Geodd: overview and parallel agent plan")
in the project chat on 21 Dec 2026 ("go ahead with the plan ... proceed with step 0 ... that splits the file"); workflow.md
Rule 12 allows the split as its own approved task, alone, before parallel work.

## Folded in (owner, 21 Dec 2026)
The owner asked to bring two reviewed-but-unconfirmed tasks into this one and ship them as one pull request into
dev-test, then to main ("bring both of those into the current thread ... push them as one pull request into dev test"):
- `study-desktop-layout`: the desktop Study tab in three panes. Its styles land in `study.css`, its code in `study.js`.
- `remove-country-outline`: no black outline or white glow around the selected or hovered country (`shared/engine/map.js`).
Their changes were taken from their whole-file copies, then the split was made again on top of them, so their lines sit in
the new files. Their own tests moved here (`test_folded_study.py`, `test_folded_outline.py`), without the old hand-typed
?v= checks. Both old tasks are parked with a pointer here.

## Layers (bottom to top: finish each before the next)
- [x] 1. Data / backend: n/a
- [x] 2. Middle: shared/engine/map.js from remove-country-outline (the three outline layers hidden)
- [x] 3. Frontend: index.html's styles moved into 9 stylesheets; app.js split into a core (app.js) and 8 screen files

Mark a layer "n/a" if the task does not touch it.

Design change: yes (only from the folded study-desktop-layout task: the desktop Study tab; the split itself changes nothing)
(write "yes" if the task changes how a screen looks on purpose: a new layout, colours, spacing or motion; the UI Reviewer
then looks at every changed screen's pictures, not only the ones its checks flag)

## Files in this task
Working copies live in `files/`, at their repository path (files/site/desktop/app.js = site/desktop/app.js).
`base/` keeps main's copy of each file as it was at checkout, so main's later changes can be merged in (refresh).

## Expected result (what the owner should see)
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

## How it was made
The split is generated, not typed by hand, so it can be made again on a newer main: `tools/css.cjs` (styles, rule by
rule, each rule to its screen's file, order kept inside each file), `tools/js.py` (app.js, cut at its section headers,
plus four small edits: the look-alike labels move to the core, `mountScreen`/`loadScreen`, and the parked start screen
loads study.js before it paints), `tools/htmlcss.py` (index.html). `tools/styles.cjs` opens main and the task side by side
and compares the computed style of every element on 20 screens in 6 setups.

## Task-specific tests the Tester should add
- The 9 stylesheets together hold exactly the rules of main's inline style block (same rules, nothing lost or doubled),
  and index.html has no inline style block left.
- The 9 screen scripts together hold every line of main's app.js body apart from the documented edits; each parses.
- In Chromium, desktop and phone: every element's computed style matches main on Globe, a Key Card (each tab),
  Compare, Study, Look-alikes, Practice, search suggestions, About; no script error; Look-alikes and Study scripts are
  not fetched until their tab opens, and a direct link (#study, #look-alikes) still opens them.
