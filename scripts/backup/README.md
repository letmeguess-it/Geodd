# Source data backups (disaster plan 6)

The build scripts download their raw data from other websites (Natural Earth, geoBoundaries, NASA, NOAA, RESOLVE,
libphonenumber). If one of those sites disappears, these backups let us rebuild the site anyway.

## Making a backup
On GitHub: **Actions** tab > **Back up source data** > **Run workflow** (on `main`). After about 10 to 30 minutes a new
release named `sources-<date>` appears under **Releases**, holding:

| File | What it is |
|---|---|
| `<source>.tar.gz` (or `.tar.gz.part00`, `.part01`… when over 1.9 GB) | the raw files of one source, as downloaded |
| `MANIFEST.json` | every file: source, original URL, size, SHA-256, licence and credit |
| `SHA256SUMS` | checksums, to prove a file is unchanged |
| `LICENCES.md` | every source's licence and credit, in plain words (the files are unchanged copies) |
| `SKIPPED.txt` | files left out and why (a geoBoundaries file whose licence is not open, or a failed download) |

Making one every few months, or before a big data rebuild, is enough. Old releases can be deleted to save clutter.

Locally: `python3 scripts/backup/backup_sources.py <folder> [--only <source id>] [--pack]`; `--plan` lists what would
be downloaded.

## What is backed up, and what is not
The list is `sources.json`. Every file keeps its own licence: we only re-share files whose licence allows it.
- **geoBoundaries:** each file's own licence (from its metadata) must be on the open list in `sources.json`
  (`licence_allow`) and must not be non-commercial, no-derivatives or by permission (`licence_deny`); others go to
  `SKIPPED.txt`. Share-alike files (CC BY-SA, ODbL) keep their licence, named per file in `MANIFEST.json`.
- **libphonenumber** (Apache 2.0): its licence text is included, as that licence requires. Oman's districts are always left out (direct permission, not an open licence).
- **Not backed up:** Plonk It (the text we use is already in `site/shared/data/plonkit/`; the photos are never copied
  because they contain Google Street View imagery) and Wikidata answers (already in our tables).

## Restoring
1. Download the release's files; join split parts first: `cat geoboundaries.tar.gz.part* > geoboundaries.tar.gz`.
2. Check them: `sha256sum -c SHA256SUMS` after unpacking (`tar xzf <source>.tar.gz` for each).
3. Point the build scripts at the copies instead of the internet:
   - Borders: copy `natural-earth/*.geojson` to `scripts/borders/work/ne/`, each
     `geoboundaries/<ISO3>/ADM1/geoBoundaries-<ISO3>-ADM1_simplified.geojson` to `scripts/borders/work/gb/<ISO3>.geojson`,
     each `ADM2` file to `scripts/borders/work/districts/gb/<ISO3>.geojson` (ADM3 for BEL, DEU, GRC, ITA as `<ISO3>_ADM3.geojson`),
     the recipe districts as `work/gb/gbOpen_<ISO3>_<ADM>.geojson`, and `libphonenumber/` into `work/districts/phone/`
     (`geocoding/en/<code>.txt` as `en_<code>.txt`). The fetch scripts skip files that already exist.
   - Rivers: `scripts/landscape/build_rivers.py` takes the Natural Earth rivers file as its input.
   - Imagery: `nasa-blue-marble/bmng.jpg`, `nasa-black-marble/BlackMarble_2016_3km.jpg` and `noaa-etopo1/etopo180_4min.nc`
     are the inputs named at the top of `scripts/imagery/build_tiles.py` and `build_relief.py`.
   - Biomes: `resolve-ecoregions/Ecoregions2017.zip` is the input of `scripts/landscape/build_biomes.py`.

## Keeping it up to date
When a build script starts downloading something new, add it to `sources.json` (or to `not_backed_up`, with the reason).
The dev-test checks fail if a download URL in `scripts/` is in neither.
