# Hand-over to testing: lookalikes-groups

Time: 2026-12-22T18:16:20+00:00
main: 4d4ec45

## Expected result
Owner's pick (22 Dec 2026): "Columns in the side panel", with a tooltip on every photo, a tidier network in less space and a
wider panel. Approved mockups: project files, `look-alikes-mockups/round-2/`.
- Look-alikes on desktop: each group of look-alikes in its own named box; dotted lines join pairs across groups. The panel
  is about 680 px wide on a 1440 px screen (390 px before).
- The panel lists the pairs by group; every pair has Compare, every group of three or more has Compare several.
- Compare opens in the panel: up to 4 countries ticked (2 on phones), "X stands out" / "All 4 match" per row, our own notes
  behind Notes. Ticks can also be made on the network.
- Every photo shows large with its Plonk It note on hover (press and hold on a phone).
- An old link to a look-alike pair (`#globe/jp?vs=jp,kr`) opens it in Look-alikes. Other pairs open as before.
- Not in this task: the Key Card's Compare tab stays until the Key Card task removes it.

## Tests asked for
- Every paired country in exactly one group; boxes and flags never overlap, on every continent.
- Tick limits (4 desktop, 2 phone), who stands out, tooltips on photos, Esc and Pairs go back, old links.

## Files to test (9)
- `scripts/meta/README.md`
- `scripts/meta/build_data.py`
- `scripts/meta/meta_extra.json`
- `site/desktop/app.js`
- `site/desktop/compare.js`
- `site/desktop/lookalikes.css`
- `site/desktop/lookalikes.js`
- `site/mobile/mobile.css`
- `site/shared/data/data.js`

## Development logs
- `Dev/logs/developer_2026-12-22_17-40-13.txt`
- `Dev/logs/developer_2026-12-22_17-41-09.txt`
- `Dev/logs/developer_2026-12-22_17-45-56.txt`
- `Dev/logs/developer_2026-12-22_17-55-23.txt`
- `Dev/logs/developer_2026-12-22_18-02-50.txt`
- `Dev/logs/developer_2026-12-22_18-14-35.txt`
- `Dev/logs/developer_2026-12-22_18-16-19.txt`
