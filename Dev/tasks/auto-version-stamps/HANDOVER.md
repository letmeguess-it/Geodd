# Hand-over to testing: auto-version-stamps

Time: 2026-12-21T13:28:39+00:00
main: 4049592

## Expected result
- Nothing changes on the site itself. After the merge, the live page's source (GitHub Pages and the Cloudflare copy)
  loads each script and style with `?v=` followed by 10 letters and digits (for example `app.js?v=3f9c0a1b2d`)
  instead of a date.
- From then on a task never edits `?v=` in index.html: a changed file gets a new stamp by itself when published, and
  two tasks made side by side no longer clash on those lines.
- `shared/vendor/` files keep their library version (`?v=6.21.0`).

## Tests asked for
- The script stamps every local file index.html loads with the start of its SHA-256 and leaves vendor files and
  outside addresses alone; running it twice gives the same result; it changes nothing under `WRANGLER_COMMAND=dev`.
- pages.yml runs the script on `site` before the upload step; wrangler.jsonc's build command runs it.

## Files to test (4)
- `.github/workflows/pages.yml`
- `docs/MIRROR.md`
- `scripts/stamp_versions.py`
- `wrangler.jsonc`

## Development logs
- `Dev/logs/claude_2026-12-21_13-28-37.txt`
