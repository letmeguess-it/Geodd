# auto-version-stamps

Idea: Add the ?v= cache stamps automatically when the site is published (GitHub Pages and the Cloudflare copy), so no task edits those lines of index.html by hand
Started: 2026-12-21T13:40:00+00:00
main at start: 4049592
Owner's go-ahead: approved in the parallel agent plan (Claude Doc "Geodd: overview and parallel agent plan", sections
"Fit with workflow.md" and "Order of work"); the owner's message of 21 Dec 2026 approves the pages.yml change.

Design change: no
(write "yes" if the task changes how a screen looks on purpose: a new layout, colours, spacing or motion; the UI Reviewer
then looks at every changed screen's pictures, not only the ones its checks flag)

## Layers (bottom to top: finish each before the next)
- [x] 1. Data / backend: a new publishing script, scripts/stamp_versions.py
- [x] 2. Middle: the two publishing steps run it (.github/workflows/pages.yml, wrangler.jsonc build command); docs/MIRROR.md
- [x] 3. Frontend: n/a (site/ is not changed; only the published copy of index.html gets new stamps)

## Files in this task
Working copies live in `files/`, at their repository path (files/site/desktop/app.js = site/desktop/app.js).
`base/` keeps main's copy of each file as it was at checkout, so main's later changes can be merged in (refresh).

## Expected result (what the owner should see)
- Nothing changes on the site itself. After the merge, the live page's source (GitHub Pages and the Cloudflare copy)
  loads each script and style with `?v=` followed by 10 letters and digits (for example `app.js?v=3f9c0a1b2d`)
  instead of a date.
- From then on a task never edits `?v=` in index.html: a changed file gets a new stamp by itself when published, and
  two tasks made side by side no longer clash on those lines.
- `shared/vendor/` files keep their library version (`?v=6.21.0`).

## Task-specific tests the Tester should add
- The script stamps every local file index.html loads with the start of its SHA-256 and leaves vendor files and
  outside addresses alone; running it twice gives the same result; it changes nothing under `WRANGLER_COMMAND=dev`.
- pages.yml runs the script on `site` before the upload step; wrangler.jsonc's build command runs it.
