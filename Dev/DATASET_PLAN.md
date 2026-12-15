# How the dataset is kept and grown

## Where it stands (December 2026)
- **Source of truth:** the tables in `data/csv/` (about 33 MB: 143 countries in five clue tables, 42,859 districts,
  2,135 area-code rows, route numbering, licences) plus `scripts/meta/meta_extra.json`.
- **Generators** in `scripts/` turn them into the JavaScript files under `site/shared/` that the page loads.
- **Big raw downloads** (border files, GeoNames, imagery sources) are fetched by scripts into `data/` and are not
  kept in git (`.gitignore`), only what they produce.
- The site is static (GitHub Pages): there is no server, so the "database" has to ship as files the browser loads.

## Recommendation: keep versioned tables as the database, and add rules around them
A hosted database (Postgres, Firebase and so on) would need a server or a paid service, sign-in, and a build step,
and would put the live site at the mercy of that service. For a learning site whose data changes by curated
releases, versioned tables in git are the better fit: every change is reviewable line by line, can be undone,
and goes through the same Dev → Test → main path as code. Grow it in four steps, each one a Dev task:

1. **Write the schema down** (`data/schema/<table>.json`: columns, type, required or not, allowed values,
   which column is the key). `test_dataset_csv` then checks every table against its schema, not just the five
   country tables it checks today.
2. **Key rows by stable codes, not names.** Tables join on the country name today (`Japan`), so a renamed country
   breaks joins silently. Add an `ISO2` column to every country table and make it the key the tests check.
3. **Record where each fact came from.** A `Source` and `Checked on` column per clue row (the Route Numbering table
   already flags unchecked tips) so stale or AI-drafted rows can be found and re-verified.
4. **Split what the browser loads, not what we edit.** Keep one table per topic for editing; have the generators write
   per-country files that load on demand (as `districts/` and `plonkit/` already do), so the page stays fast as the
   data grows.

## Size limits to plan around
- GitHub refuses any single file over 100 MB and warns above 50 MB; keep each CSV well under that (split by
  continent if one grows past ~25 MB).
- A GitHub Pages site should stay under 1 GB. Large raw inputs stay outside git and are fetched by scripts with the
  source address and date written in the script header.
- Git LFS files are not served by GitHub Pages, so anything the site loads must be a normal file.

## When a local query tool helps
For checking the data (for example "which countries have no bollard drawing?"), a script can load the CSVs into a
throwaway SQLite file and run SQL against it. That file is a working copy only and is never committed or shipped;
the CSVs stay the source of truth.

## Every data change, step by step
1. `devtool.py new` a task, `checkout` the tables it touches.
2. Edit the copies (layer 1), run the generator with `devtool.py build` (layer 2), bump `?v=` in `index.html` (layer 3).
3. The Tester runs: tables well formed and consistent, `data.js` matches the tables, page opens without errors,
   plus a task test for the facts changed.
4. Owner checks the preview, confirms, and the task becomes a pull request into `main`.
