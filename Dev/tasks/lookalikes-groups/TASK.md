# lookalikes-groups

Idea: Look-alikes: tidy groups, a wider side panel that compares up to 4 countries, a tooltip on every photo
Started: 2026-12-22T17:36:31+00:00
main at start: 4d4ec45

## Layers (bottom to top: finish each before the next)
- [x] 1. Data / backend: source tables (data/csv), meta_extra.json, generator scripts (scripts/)
- [x] 2. Middle: generated payloads rebuilt from layer 1, engine code (site/shared/engine, search, render)
- [x] 3. Frontend: screens, layout and styles (site/index.html, site/desktop, site/mobile)

Mark a layer "n/a" if the task does not touch it.

Design change: yes
(write "yes" if the task changes how a screen looks on purpose: a new layout, colours, spacing or motion; the UI Reviewer
then looks at every changed screen's pictures, not only the ones its checks flag)

## Files in this task
Working copies live in `files/`, at their repository path (files/site/desktop/app.js = site/desktop/app.js).
`base/` keeps main's copy of each file as it was at checkout, so main's later changes can be merged in (refresh).

## Expected result (what the owner should see)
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

## Task-specific tests the Tester should add
- Every paired country in exactly one group; boxes and flags never overlap, on every continent.
- Tick limits (4 desktop, 2 phone), who stands out, tooltips on photos, Esc and Pairs go back, old links.
