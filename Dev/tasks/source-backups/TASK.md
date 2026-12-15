# source-backups

Idea: Disaster plan 6: back up every raw source dataset our build scripts download (manifest, checksums, licences) as GitHub Release files, run by hand from a workflow
Started: 2026-12-15T16:26:27+00:00
main at start: 8a5f949

## Layers (bottom to top: finish each before the next)
- [x] 1. Data / backend (scripts/backup/, plus the by-hand workflow .github/workflows/backup-sources.yml): source tables (data/csv), meta_extra.json, generator scripts (scripts/)
- [x] 2. n/a. Middle: generated payloads rebuilt from layer 1, engine code (site/shared/engine, search, render)
- [x] 3. n/a. Frontend: screens, layout and styles (site/index.html, site/desktop, site/mobile)

Mark a layer "n/a" if the task does not touch it.

## Files in this task
Working copies live in `files/`, at their repository path (files/site/desktop/app.js = site/desktop/app.js).

## Expected result (what the owner should see)
- After merging: GitHub > Actions > "Back up source data" > Run workflow. A release `sources-<date>` appears with one
  .tar.gz per source (Natural Earth, geoBoundaries, libphonenumber, NASA Blue Marble and Black Marble, NOAA ETOPO1,
  RESOLVE Ecoregions), MANIFEST.json (URL, size, SHA-256, licence, credit per file), SHA256SUMS and SKIPPED.txt.
- Only files whose licence allows re-sharing are included; Oman's districts and geoBoundaries files with a non-standard
  licence (swisstopo, INE) are listed in SKIPPED.txt. Plonk It and Wikidata are not backed up (reasons in sources.json).
- How to restore: scripts/backup/README.md. The site itself does not change.

## Task-specific tests the Tester should add
- test_backup_sources: every URL in a script is either backed up or listed with a reason; the plan (no network) covers
  geoBoundaries with metadata, Belgium ADM3, libphonenumber; Oman excluded; the licence filter keeps open licences and
  skips direct-permission, swisstopo and INE; the workflow runs only by hand, only asks for contents: write, never Pages.

## Owner decision (2026-12-15)
- geoBoundaries files under the swisstopo and INE licences: "Leave them out for now" (they stay in SKIPPED.txt; the build still downloads them live).
