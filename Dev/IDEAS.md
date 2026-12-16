# Ideas

Ideas from the owner, recorded for discussion. A parked idea is not started until the owner says `/go <idea>`.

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

## keep-running-offline: survive outages of outside services (points 1 and 2)
- **Status:** done, live on main (PR #57, 2026-12-15)
- **Owner's words:** "1 & 2. If any licensing violations are found from 1 & 2, ask me questions straight away and wait
  for my confirmation before proceeding any further."
- **Restated:** (1) keep everything the site needs inside the repo, with nothing core loaded live from other sites;
  (2) add a test that blocks every outside server and checks the site still opens and works.
- **Found:** the live calls are OpenFreeMap tiles (has a fallback), Photon search (has a fallback) and the Plonk It
  photos, which are shown straight from plonkit.net by design (`desktop/app.js` PK_IMG, `index.html` preconnect,
  photo pre-fetch). Plonk It captions are already stored in the repo.
- **Licensing issue:** the Plonk It photos are CC BY-NC-SA 4.0, but most are Street View screenshots, © Google
  (CREDITS.md). Copying them into the repo to make point 1 complete would mean re-hosting Google imagery, which
  Google's terms do not allow. Proposed instead: keep hot-linking the photos, and when plonkit.net is unreachable
  show the caption and a "photo unavailable" note.
- **Pros:** the site keeps working in an outage; the test catches any new hidden outside dependency.
- **Cons/risks:** a stricter page-security rule or test may need adjusting whenever a new outside service is added.
- **Owner decision (2026-12-15):** "Keep linking, add fallback": photos stay hot-linked from plonkit.net; when it is
  unreachable the card shows the caption and a "photo unavailable" note. Photos are never copied into the repo.

## odd-engine — parked (2026-12-16)
- **What:** a set of 20 named agents, commands re-mapped to them, and a Coordinator ("Odd Conductor") that picks the
  cheapest model that can do each job.
- **Where it stopped:** written plan only (no code, no task folder). Plan is in the Claude Doc "Odd Engine plan":
  https://claude.ai/artifact/MZssukFYJSBhnoBHbyDn1m
- **Next when resumed:** `/go odd-engine` starts Phase 1 (Conductor, ROUTING.md, 8 core agents, a config test).
- **Open point:** whether this app can switch the main thread's model by itself is unverified; test in Phase 1.
