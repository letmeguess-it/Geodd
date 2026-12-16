# Hand-over to testing: source-backups

Time: 2026-12-16T03:58:54+00:00
main: 8a5f949

## Expected result
- After merging: GitHub > Actions > "Back up source data" > Run workflow. A release `sources-<date>` appears with one
  .tar.gz per source (Natural Earth, geoBoundaries, libphonenumber, NASA Blue Marble and Black Marble, NOAA ETOPO1,
  RESOLVE Ecoregions), MANIFEST.json (URL, size, SHA-256, licence, credit per file), SHA256SUMS and SKIPPED.txt.
- Only files whose licence allows re-sharing are included; Oman's districts and geoBoundaries files with a non-standard
  licence (swisstopo, INE) are listed in SKIPPED.txt. Plonk It and Wikidata are not backed up (reasons in sources.json).
- How to restore: scripts/backup/README.md. The site itself does not change.

## Tests asked for
- test_backup_sources: every URL in a script is either backed up or listed with a reason; the plan (no network) covers
  geoBoundaries with metadata, Belgium ADM3, libphonenumber; Oman excluded; the licence filter keeps open licences and
  skips direct-permission, swisstopo and INE; the workflow runs only by hand, only asks for contents: write, never Pages.

## Files to test (4)
- `.github/workflows/backup-sources.yml`
- `scripts/backup/README.md`
- `scripts/backup/backup_sources.py`
- `scripts/backup/sources.json`

## Development logs
- `Dev/logs/developer_2026-12-15_16-29-52.txt`
- `Dev/logs/developer_2026-12-16_03-58-53.txt`
