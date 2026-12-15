# Test layer

The Tester takes a finished task from `Dev/tasks/<task>/`, builds a staging copy (current `main` with the
task's files laid on top, in a temporary folder), runs the tests, and records the result. Nothing in the
real `site/`, `data/` or `scripts/` is touched.

```
python3 -I Test/run_tests.py               # every task whose STATUS is ready-for-test
python3 -I Test/run_tests.py <task-id>     # one task
python3 -I Test/run_tests.py --baseline    # main as it is: checks the tests themselves
```
It also runs by itself on every push of a task to the Dev & Testing branch (`.github/workflows/dev-tests.yml`).

## Shared tests (`Test/tests/`), bottom to top
| Layer | Test | What it checks |
|---|---|---|
| 1 data | `test_dataset_csv` | tables are rectangular; the 5 country tables list the same 143 countries once each; driving side, calling code and domain look right; other tables only name real countries |
| 1→2 | `test_data_build_sync` | `site/shared/data/data.js` is exactly what `build_data.py` makes from the tables |
| 2 | `test_geo_release_set` | the map files that ship together share one build stamp, and `index.html` loads them with it |
| 2/3 | `test_js_syntax` | every hand-written script parses (`node --check`) |
| 3 | `test_page_references` | `index.html` points only at files that exist; a changed file gets a new `?v=` |
| 3 | `test_page_smoke` | the page opens in headless Chromium (desktop and phone) and visits Study, Look-alikes, Practice and Globe without a script error |

## Task tests (`Test/tasks/<task>/test_*.py`)
The Tester writes tests for what the task itself should do (for example "Japan's calling code is +81 in data.js").
Each test file has `run(stage, changed)` returning a list of problems (empty = passed); `stage` is the staging
copy's folder and `changed` the task's files. It may `raise Skip('reason')`.

## Results
- `Test/logs/<test name>_<date & time>.txt`: one file per failed test, with every problem found.
- `Test/reports/<task>_<date & time>.md`: one file per run, with every test's result, time and log.
- The task's `STATUS` becomes `tests-passed` or `tests-failed`.

A task with any failed test goes back to development. Only a task whose last run passed can be approved.
