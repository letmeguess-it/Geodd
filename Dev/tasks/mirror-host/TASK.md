# mirror-host

Idea: Disaster plan 4: a second copy of the site on Cloudflare (Workers static assets, free) that updates from main; guide for the owner and a canonical address tag
Started: 2026-12-15T16:30:25+00:00
main at start: 8a5f949

## Layers (bottom to top: finish each before the next)
- [x] 1. Data / backend: wrangler.jsonc (hosting config, no build step): source tables (data/csv), meta_extra.json, generator scripts (scripts/)
- [x] 2. n/a. Middle: generated payloads rebuilt from layer 1, engine code (site/shared/engine, search, render)
- [x] 3. Frontend: canonical link in site/index.html; docs/MIRROR.md: screens, layout and styles (site/index.html, site/desktop, site/mobile)

Mark a layer "n/a" if the task does not touch it.

## Files in this task
Working copies live in `files/`, at their repository path (files/site/desktop/app.js = site/desktop/app.js).

## Expected result (what the owner should see)
- The live site looks and works the same. After the owner follows docs/MIRROR.md (Cloudflare account, about 15
  minutes), a second copy runs on a workers.dev address and updates on every merge into main. Search engines are told
  the GitHub Pages address is the main one.

## Task-specific tests the Tester should add
- test_mirror: wrangler.jsonc publishes ./site with no server code or build; site fits Cloudflare's free limits (20,000
  files, 25 MiB each); no root-absolute paths; exactly one canonical link to the GitHub Pages address; the guide exists.
