# cloudflare-previews

Idea: Fix the failing Cloudflare preview build on pull requests: add the empty previews block wrangler preview needs
Started: 2026-12-20T06:57:29+00:00
main at start: 729419e

## Layers (bottom to top: finish each before the next)
- [x] 1. Data / backend: n/a
- [x] 2. Middle (n/a): generated payloads rebuilt from layer 1, engine code (site/shared/engine, search, render)
- [x] 3. Frontend (n/a; the change is the mirror config wrangler.jsonc at the repo root): screens, layout and styles (site/index.html, site/desktop, site/mobile)

Mark a layer "n/a" if the task does not touch it.

## Files in this task
Working copies live in `files/`, at their repository path (files/site/desktop/app.js = site/desktop/app.js).

## Expected result (what the owner should see)
- The "Workers Builds: geodd" check on pull requests stops failing with "Your Wrangler configuration is missing a
  `previews` block" (log of build eab38f02, 18 Dec). wrangler.jsonc gains an empty `"previews": {}`.
- The live mirror build from main and the site itself are unchanged (same name, date, assets directory).

## Task-specific tests the Tester should add
- wrangler.jsonc parses (comments stripped), has a `previews` object, and keeps name geodd, compatibility_date and
  assets.directory ./site unchanged.
