# Ideas

Ideas from the owner, recorded for discussion. A parked idea is not started until the owner says `/go <idea>`.
Once an idea is developed, tested and live on `main`, it is removed from this file.

## faster-first-load: split the site's files into smaller chunks
- **Status:** parked (2026-12-15)
- **Owner's words:** "To have a better performance at loading, break down the files into chunks if you have to."
- **Restated:** make the first visit faster by loading only what the first screen needs, and fetching the rest
  (big map files, MapLibre, data for other tabs) later or when a tab is opened.
- **Measured on main @ 40433d6:** the page loads 29 files, about 3.6 MB raw / 1.3 MB gzipped. The big ones:
  `maplibre-gl.mjs` 1.1 MB (295 KB gz, modulepreloaded at once), `geo/geo_lite.js` 963 KB (464 KB gz),
  `d3.min.js` 274 KB, `geo/world.js` 237 KB, `desktop/app.js` 184 KB, `data/data.js` 160 KB,
  `geo/clues_world.js` 130 KB. All scripts are `defer` (none block the first paint), but all download up front.
- **Pros:** faster first screen, less data on phones, Globe/MapLibre users pay only when they open that view.
- **Cons:** more moving parts (load-on-demand code, loading states); the project rule is "no build step", so
  chunks must be hand-split files, not a bundler.
- **Risks:** a tab opened before its chunk arrives (needs a waiting state); offline behaviour; every split file
  needs its own `?v=` stamp; `test_geo_release_set` ties the geo files to one build stamp, so geo splitting must
  go through the generator, not by hand.
- **Open questions:** Which view should be instant (Study? Globe)? Is "lazy-load whole files" (simplest, likely
  most of the gain) enough, or also split `geo_lite.js` per region? Add a page-weight budget test?

## phone-layout: a new, less cramped layout for phones (portrait and landscape)
- **Status:** started (2026-12-16), in 6 steps; step 1 (5 tabs and landscape) is live; step 2 (Key Card) is live; step 3 (Compare, slim Key Card facts row) is live; step 4 (Globe) is live; step 5 (Study, Look-alikes, Practice, Key Card facts) is task `phone-layout-5`
- **Owner's words:** "Current layout on a mobile screen looks very clumsy and too cramped. Can you suggest an entirely new layout
  for the mobile screen..." and, on mock-up v2, "I like the overall direction. If a mobile is turned into landscape mode, the
  layout should be designed for that scenario as well", "Bring 'Study' into its own tab", "Hopefully, you'll add animated UX".
- **Plan:** mock-ups in `/mnt/project-files/phone-layout/` (v2). Build order: 1 foundation (5 tabs, landscape rail and
  side panel), 2 Key Card (peek, full, side panel, animations), 3 Compare redesign, 4 Globe (floating search and
  controls), 5 Study, Look-alikes and Practice. Animations are built with each screen and respect "reduce motion".
