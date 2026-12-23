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

## start-screen: bring back the welcome / "what to do next" screen (fixed)
- **Status:** parked (2026-12-17); removed from the live site (task `remove-landing`) because it has bugs
- **23 Dec 2026:** the task `opening-and-glide` adds a new landing page (`site/shared/opening/`) in this place; this older one stays parked.
- **Owner's words:** "Remove the landing tab that welcomes and suggests activities to do and park that as an idea in the repo.
  It has bugs and we will fix and push it later."
- **What it was:** the first screen on a fresh visit (`#land`, built by `paintLanding()` in `desktop/app.js`): "Learn to tell
  every country apart", counts of countries, look-alike pairs and Plonk It guides, and four ways in: Decode a sign (search),
  Follow the study path, Practise with real photos, Explore the globe (plus Random country, Random look-alike pair, All look-alikes).
- **Where the code is:** still in `desktop/app.js` (`paintLanding`, `leaveLanding`, the `#land` click handler) and its CSS in
  `index.html` (`.land*`). It is switched off by two lines that set `S.landing = false` (in `applyURL()` and in the Home-link
  handler); setting them back to the old values (`u.landing && !u.sel && !u.cmp && !u.q` and `true`) turns it on again.
- **Known problem:** the owner reports bugs; none are listed yet. To do: collect them, then fix before turning it back on.
- **Phone notes:** the new phone Globe (floating search circle, filter button) was built with the start screen switched off.
  When it returns, check that it does not hide the search circle, and that its "Start typing" button opens the search.

## round-review: show which clues a player missed in a GeoGuessr game
- **Status:** parked (2026-12-22) by the owner, after a feasibility check and mock-ups
- **Owner's words:** "How about after a round on geoguessr, the player can take their stats from that round and verify it against
  our dashboard? If they paste that link on a tab in our dashboard, our dashboard should show what all they missed from the
  metas that they saw in that round?"
- **Restated:** after a GeoGuessr game, Geodd shows, round by round, the clues that would have given the country away, and
  sends the missed ones to Practice.
- **Checked on 2026-12-22 (test requests without a login, made-up game ids):**
  - The game, results and duel addresses answer "401, log in first", with no header letting other websites read them. So a
    pasted result link alone can't work on a static site, and Geodd must never ask for a player's GeoGuessr login.
  - Published scripts that run on geoguessr.com read each round's real and guessed coordinates, so a bookmark button could
    probably do the same (not tried). GeoGuessr's terms (updated 1 December 2026, section 7) restrict automatic programs and
    scripts, so ask GeoGuessr before building one.
- **Suggested design:** "Review a game" inside Practice. Per round the player picks the real and the guessed country; Geodd shows
  the clues that tell the two apart (existing look-alike notes and Plonk It photos); the player marks each one "I missed it",
  "I noticed it" or "Not in my round"; missed ones go to Practice. An optional Google Maps link adds region clues and a way
  back to the spot. Mock-ups: `/mnt/project-files/round-review/`.
- **Pros:** works on phones and computers, needs no backend, login or permission, reuses today's data.
- **Cons:** the player types in up to five rounds; some won't bother.
- **Risks:** Geodd can't see the photo, so it can only suggest likely clues; the player has to confirm them.
- **Open questions:** Would GeoGuessr allow a one-click import? What does the Maps link from its results screen look like (check
  with a real game)? What to show when the country was right but the region was wrong?
