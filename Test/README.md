# dev-test branch: the Test folder

Everything about testing lives here, and so does `Good-to-go.txt`, the owner's confirmations that a tested task
may go to `main`.

```
python3 -I Test/run_tests.py               # every task whose STATUS is ready-for-test
python3 -I Test/run_tests.py <task-id>     # one task
python3 -I Test/run_tests.py --baseline    # the project as it is, no task: checks the tests themselves
python3 -I Test/preview.py <task-id>       # open the tested copy in your browser at http://localhost:8000
python3 -I Test/ui_review.py <task-id>     # evidence for the UI Reviewer (after the tests pass): see below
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
| 2/3 | `test_js_syntax` | every hand-written script parses (`node --check`) |
| 3 | `test_page_references` | `index.html` points only at files that exist; a changed file gets a new `?v=` |
| 3 | `test_page_smoke` | the page opens in headless Chromium (desktop and phone) and visits Study, Look-alikes, Practice and Globe without a script error |
| 3 | `test_offline` | the page works with every outside server blocked (desktop and phone, no script error), and calls no outside server missing from its known list |

## Task tests (`Test/tasks/<task>/test_*.py`)
The Tester writes tests for what the task itself should do (for example "Japan's calling code is +81 in data.js").
Each file has `run(stage, changed)` returning a list of problems (empty = passed); `stage` is `Test/staging/<task>`,
`changed` the task's files. It may `raise Skip('reason')`.

## UI review (`Test/ui-reviews/`, workflow.md Rule 7A)
After a task's tests pass, the UI Reviewer agent (`.claude/agents/ui-reviewer.md`, command word `/ui-review`) checks
its look with the Impeccable design skill (`.claude/skills/impeccable/`). `Test/ui_review.py <task-id>`:
1. builds the task copy (`Test/staging/<task>/`) and a copy of `main` (`Test/staging/_main/`);
2. runs Impeccable's detector on `site/` in both and lists what the task adds, fixes, or was already there
   (`detector.md`); usage data is switched off;
3. screenshots both copies (desktop and phone, light and dark; Study, Look-alikes, Practice, Globe) with matching
   names in `task/` and `main/` (`Test/ui_shots.cjs`; screenshots are not committed).
The agent then runs Impeccable's critique and audit on the changed screens, writes
`Test/ui-reviews/<task>_<date & time>.md` (verdict, blocking problems, suggestions, problems already on `main`), and
records the verdict with `python3 -I Dev/devtool.py ui-review <task> pass|fail "<summary>"`. Only problems the task
itself causes fail it. A task that changes nothing under `site/` is recorded as `not-needed`.
This step needs a Claude session, so the automatic Tester on GitHub does not run it.

## Good-to-go.txt
One entry per approved task, newest last: the task, the time, who confirmed, their confirmation message word for word,
the passing report, the `main` commit at the time, and the files going to `main`. Written only by
`python3 -I Dev/devtool.py approve`, which refuses unless the task's tests and UI review passed. Each entry also
names the UI review report. `promote` refuses a task with no entry.
