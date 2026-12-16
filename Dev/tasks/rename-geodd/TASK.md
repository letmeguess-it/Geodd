# rename-geodd

Idea: Rename 'World Meta Explorer' and the repo name 'Geoguessr' to 'Geodd' (the game's own name GeoGuessr stays)
Started: 2026-12-16T12:42:00+00:00
main at start: 4b444bf

## Layers (bottom to top: finish each before the next)
- [x] 1. Data / backend: only text in scripts/ (comments, user-agent strings, package name); no data or generated files change
- [x] 2. n/a. No generated payloads or engine code change
- [x] 3. Frontend: page title, home button and wording in site/index.html, site/desktop/app.js, play.js; new ?v= stamps

Mark a layer "n/a" if the task does not touch it.

## Files in this task
Working copies live in `files/`, at their repository path (files/site/desktop/app.js = site/desktop/app.js).

## Expected result (what the owner should see)
- The browser tab, home button label and "title brings you back" texts say "Geodd" instead of "World Meta Explorer".
- Repo links and the canonical address say Geodd (letmeguess-it/Geodd, letmeguess-it.github.io/Geodd/).
- README and docs say Geodd. The game's own name "GeoGuessr" stays wherever the text means the game (trademark).
- The Cloudflare worker name is now `geodd` (wrangler.jsonc, docs/MIRROR.md): the owner chose this. The mirror gets a new
  address (geodd.<subdomain>.workers.dev) and must be re-connected in Cloudflare after the merge. Also left alone: the clue-sheet wording "Geoguessr learning sheet", third-party links.

## Task-specific tests the Tester should add
- test_rename: no "World Meta Explorer" or `letmeguess-it/Geoguessr` / `github.io/Geoguessr` left in project files; the page <title> is Geodd;
  the canonical link points to https://letmeguess-it.github.io/Geodd/; changed site files have new ?v= stamps.
- The existing mirror-host test hard-codes the old Pages address and must be updated to the new one.
