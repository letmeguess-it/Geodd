# Hand-over to testing: rename-geodd

Time: 2026-12-16T12:43:18+00:00
main: 4b444bf

## Expected result
- The browser tab, home button label and "title brings you back" texts say "Geodd" instead of "World Meta Explorer".
- Repo links and the canonical address say Geodd (letmeguess-it/Geodd, letmeguess-it.github.io/Geodd/).
- README and docs say Geodd. The game's own name "GeoGuessr" stays wherever the text means the game (trademark).
- The Cloudflare worker name is now `geodd` (wrangler.jsonc, docs/MIRROR.md): the owner chose this. The mirror gets a new
  address (geodd.<subdomain>.workers.dev) and must be re-connected in Cloudflare after the merge. Also left alone: the clue-sheet wording "Geoguessr learning sheet", third-party links.

## Tests asked for
- test_rename: no "World Meta Explorer" or `letmeguess-it/Geoguessr` / `github.io/Geoguessr` left in project files; the page <title> is Geodd;
  the canonical link points to https://letmeguess-it.github.io/Geodd/; changed site files have new ?v= stamps.
- The existing mirror-host test hard-codes the old Pages address and must be updated to the new one.

## Files to test (12)
- `README.md`
- `docs/MIRROR.md`
- `docs/notes.md`
- `scripts/backup/backup_sources.py`
- `scripts/backup/sources.json`
- `scripts/borders/package.json`
- `scripts/names/wikidata_regions.py`
- `scripts/routes/build_routes.py`
- `site/desktop/app.js`
- `site/desktop/play.js`
- `site/index.html`
- `wrangler.jsonc`

## Development logs
- `Dev/logs/developer_2026-12-16_12-42-20.txt`
- `Dev/logs/developer_2026-12-16_12-43-17.txt`
