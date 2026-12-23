# dev-test branch: the Test folder

Everything about testing lives here, and so does `Good-to-go.txt`, the owner's confirmations that a tested task
may go to `main`.

```
python3 -I Test/run_tests.py               # every task whose STATUS is ready-for-test
python3 -I Test/run_tests.py <task-id>     # one task
python3 -I Test/run_tests.py --baseline    # the project as it is, no task: checks the tests themselves
python3 -I Test/preview.py <task-id>       # open the tested copy in your browser at http://localhost:8000
python3 -I Test/ui_review.py <task-id>     # evidence for the UI Reviewer (after the tests pass): see below
python3 -I Test/ui_review.py --report <task-id> ...   # one report page for the owner, for a whole batch
```
It also runs by itself on every push to `dev-test` that touches `Dev/tasks/` or `Test/` (`.github/workflows/dev-tests.yml`).

## What a run does
1. Checks that `main` and `dev-test` match 1:1. If not, nothing is tested and `Test/logs/sync_check_<date & time>.txt`
   lists what differs.
2. Reads the task's `Dev/tasks/<task>/HANDOVER.md` and builds the test copy in `Test/staging/<task>/`: the project's
   files on `dev-test` with the task's files laid on top. The copy stays there for `preview.py` until the next run
   (it is not committed: `Test/.gitignore`).
3. Runs every shared test in `Test/tests/` and the task's own tests in `Test/tasks/<task>/`.
4. Writes `Test/logs/<test name>_<date & time>.txt` for each failed test, `Test/reports/<task>_<date & time>.md` for the
   run, and sets the task's status to `tests-passed` or `tests-failed`.

## Shared tests (`Test/tests/`), bottom to top
| Layer | Test | What it checks |
|---|---|---|
| 1 data | `test_dataset_csv` | tables are rectangular; the 5 country tables list the same 143 countries once each; driving side, calling code and domain look right; other tables only name real countries |
| 1→2 | `test_data_build_sync` | `site/shared/data/data.js` is exactly what `build_data.py` makes from the tables |
| 2 | `test_geo_release_set` | the map files that ship together share one build stamp, and `index.html` loads them with it |
| 2 | `test_country_split` | the per-country map files (`borders/`, `towns/`, `places_lite.js`) are exactly what `split_countries.cjs` makes from `geo.js` and `places.js` |
| 2/3 | `test_js_syntax` | every hand-written script parses (`node --check`) |
| 3 | `test_page_references` | `index.html` points only at files that exist; every file it loads gets the right automatic `?v=` stamp from `scripts/stamp_versions.py` (before that script is on `main`: a changed file has a new hand-typed `?v=`) |
| 3 | `test_page_smoke` | the page opens in headless Chromium (desktop and phone) and visits Study, Look-alikes, Practice and Globe without a script error |
| 3 | `test_offline` | the page works with every outside server blocked (desktop and phone, no script error), and calls no outside server missing from its known list |

## Task tests (`Test/tasks/<task>/test_*.py`)
The Tester writes tests for what the task itself should do (for example "Japan's calling code is +81 in data.js").
Each file has `run(stage, changed)` returning a list of problems (empty = passed); `stage` is `Test/staging/<task>`,
`changed` the task's files. It may `raise Skip('reason')`.

## Design review (`Test/design-reviews/`, workflow.md Rule 15A)
For a task with `Design change: yes`, or any page the owner names, the Web Designer agent (`.claude/agents/web-designer.md`,
command word `/design`) goes through the review checklist of the web-design skill and writes
`Test/design-reviews/<task or page>_<date & time>.md`: exact findings, each marked **must fix** or **suggestion**. Must-fix
findings go back to development before the UI review below. It records no status: pass or fail stays with the UI Reviewer.

## UI review (`Test/ui-reviews/`, workflow.md Rule 7A), text first
After a task's tests pass, the UI Reviewer agent (`.claude/agents/ui-reviewer.md`, command word `/ui-review`) checks
its look with the Impeccable design skill (`.claude/skills/impeccable/`) and the style-guide skill. `Test/ui_review.py <task-id>`:
1. builds the task copy (`Test/staging/<task>/`) and a copy of `main` (`Test/staging/_main/`);
2. runs Impeccable's detector on `site/` in both and lists what the task adds, fixes, or was already there
   (`detector.md`); usage data is switched off;
3. screenshots both copies (desktop and phone, light and dark; Study, Look-alikes, Practice, Globe) with matching
   names in `task/` and `main/`, with a fixed random seed and reduced motion so the pictures repeat, and runs text checks
   on every screen: script errors, sideways overflow, WCAG AA text contrast, phone touch targets under 24 px, controls
   with no name, images with no alt text (`Test/ui_shots.cjs`);
4. compares each pair pixel by pixel (`diff/`, changed pixels in red; changes inside the map are counted apart, because
   map labels vary between runs) and writes `checks.md`: one row per screen, with **flagged** screens (visibly changed,
   or a new problem; every changed screen for `Design change: yes` in `TASK.md`).
Pictures are not committed. The agent reads `checks.md` and `detector.md` first, opens only the flagged screens'
pictures, runs Impeccable's critique and audit on the changed files, writes
`Test/ui-reviews/<task>_<date & time>.md` (verdict, blocking problems, suggestions, problems already on `main`), and
records the verdict with `python3 -I Dev/devtool.py ui-review <task> pass|fail "<summary>"`. Only problems the task
itself causes fail it. A task that changes nothing under `site/` is recorded as `not-needed`.
This step needs a Claude session, so the automatic Tester on GitHub does not run it.

For a batch, `python3 -I Test/ui_review.py --report <task> ...` writes `Test/ui-reviews/batch_<date & time>.html`: one
self-contained page that works on a phone, with every task's verdict, test result, expected result and its flagged
screens side by side (task, main, changes). It is not committed; it is published as a private page for the owner, who
approves the batch with one message (`devtool.py approve-batch`).

## Good-to-go.txt
One entry per approved task, newest last (a batch approval writes one entry per task, each naming the batch): the task, the time, who confirmed, their confirmation message word for word,
the passing report, the `main` commit at the time, and the files going to `main`. Written only by
`python3 -I Dev/devtool.py approve`, which refuses unless the task's tests and UI review passed. Each entry also
names the UI review report. `promote` refuses a task with no entry.
