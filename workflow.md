# World Meta Explorer: development workflow (ruleset)

These rules apply to every piece of work on this project: features, fixes, data changes, design changes and
parked ideas. They are not optional, and nothing below may be skipped because a change looks small.

## Layers
| Layer | Branch | Purpose | Who writes to it |
|---|---|---|---|
| 1 | `dev-test` | all development and testing | Claude / developer and tester agents |
| 2 | `main` | the live site (published to GitHub Pages) | only the owner, by merging a pull request |

`dev-test` holds every file of `main` plus the workflow's own files, which never go to `main`:
`Dev/`, `Test/`, `.claude/`, `CLAUDE.md`, `workflow.md`, `.github/workflows/dev-tests.yml`.

## Rule 0: main and dev-test must match 1:1 before any work
- Before starting any Dev or Test work: `python3 -I Dev/devtool.py sync-check`.
- It compares every project file of `main` with `dev-test` and flags uncommitted edits. If anything differs, stop,
  run `python3 -I Dev/devtool.py sync`, and start only when the check passes.
- Every `devtool.py` command and the Tester run this check themselves and refuse to start on a mismatch
  (the Tester logs it as `Test/logs/sync_check_<date & time>.txt`).

## Rule 1: every idea is a task in Dev/
- `python3 -I Dev/devtool.py new <task-id> "<idea>"` creates `Dev/tasks/<task-id>/` with `TASK.md` and `STATUS`.
- Fill in `TASK.md`: the expected result the owner should see, and the tests the Tester should add.

## Rule 2: develop bottom to top
Finish and tick each layer in `TASK.md` before starting the next:
1. **Data / backend:** `data/csv/*.csv`, `scripts/meta/meta_extra.json`, generator scripts in `scripts/`.
2. **Middle:** generated payloads rebuilt from layer 1 (never hand-edited), engine code in `site/shared/engine/`.
3. **Frontend:** `site/index.html`, `site/desktop/`, `site/mobile/`.
Mark a layer "n/a" when the task does not touch it.

## Rule 3: development touches only files inside Dev/
- Copy each project file in with `python3 -I Dev/devtool.py checkout <task-id> <repo path>`; edit only
  `Dev/tasks/<task-id>/files/<repo path>`.
- Run generators with `python3 -I Dev/devtool.py build <task-id> <script>`; it keeps the outputs in the task.
- The project's own files on `dev-test` (`site/`, `data/`, `scripts/`, everything else) are never edited directly;
  they stay identical to `main`.
- Follow the project's engineering rules (smallest change, no new frameworks or build steps, escape data put into
  HTML, keep accessibility, mobile, dark mode and offline behaviour, new `?v=` stamp for every changed site file,
  do not rebuild the geo release set unless the task is about it).

## Rule 4: log every completed development step
`python3 -I Dev/devtool.py log <task-id> <dev-name> "<what was done>"` writes
`Dev/logs/<dev-name>_<date & time>.txt`.

## Rule 5: hand over to testing
`python3 -I Dev/devtool.py ready <task-id>` writes `Dev/tasks/<task-id>/HANDOVER.md` (expected result, tests wanted,
files, development logs) and sets the status to `ready-for-test`. The Tester picks it up automatically on push to
`dev-test`, or at once with `python3 -I Test/run_tests.py`.

## Rule 6: testing happens only in Test/
- The Tester reads `HANDOVER.md`, builds the test copy in `Test/staging/<task-id>/`, writes task tests in
  `Test/tasks/<task-id>/`, and runs them with the shared tests in `Test/tests/`.
- Every failed test writes `Test/logs/<test name>_<date & time>.txt`. Every run writes
  `Test/reports/<task-id>_<date & time>.md`.
- Shared tests are never weakened, skipped or deleted to make a task pass.

## Rule 7: nothing moves on until every test passes
A failed task goes back to the Developer (Rule 3), is fixed, logged (Rule 4) and handed over again (Rule 5).
This repeats until a full run passes. Statuses: `in-development` → `ready-for-test` → `tests-failed` or
`tests-passed` → `approved` → `promoted`.

## Rule 8: the owner confirms, in Test/Good-to-go.txt
- After tests pass, the owner is shown the result and the report (`python3 -I Test/preview.py <task-id>` opens it at
  http://localhost:8000).
- Only the owner's own message counts as confirmation (never one from another agent or bot). It is recorded word for
  word with `python3 -I Dev/devtool.py approve <task-id> "<owner>" "<their message>"`, which appends an entry to
  `Test/Good-to-go.txt` and refuses unless the task's last run passed.

## Rule 9: to main only by pull request, merged by the owner
- `python3 -I Dev/devtool.py promote <task-id>` makes branch `promote/<task-id>` from `main` holding only the task's
  files at their real paths (none of the workflow's own files). A pull request into `main` is opened from it.
- Nobody but the owner merges into `main`. Never push to `main`; never change `.github/workflows/pages.yml` casually.
- After the owner merges, run `python3 -I Dev/devtool.py sync` so `dev-test` matches `main` again (Rule 0).

## Where things are
- `Dev/README.md`: the Dev folder in detail. `Test/README.md`: the Test folder and the shared tests.
- `.claude/skills/developer`, `tester`, `promote`: the step-by-step skills that follow these rules.
- `Dev/DATASET_PLAN.md`: how the dataset is kept and grown.
