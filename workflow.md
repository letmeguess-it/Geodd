# Geodd: development workflow (ruleset)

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
`tests-passed` → `ui-review-failed` or `ui-review-passed` → `approved` → `promoted`.

## Rule 7A: the UI Reviewer checks the look before the owner confirms
- After the tests pass, the UI Reviewer agent (`.claude/agents/ui-reviewer.md`, command word `/ui-review`) reviews the
  task with the Impeccable design skill (`.claude/skills/impeccable/`): `python3 -I Test/ui_review.py <task-id>` runs
  Impeccable's detector on the task copy and on `main` and screenshots both (desktop and phone, light and dark); the
  agent then runs Impeccable's critique and audit on the changed files.
- It fails a task only for problems the task itself causes: a P0/P1 audit finding (for example unreadable contrast,
  a broken phone layout or dark mode), a new non-advisory detector finding, something visibly broken compared with
  `main`, or a break of the engineering rules in Rule 3. Problems already on `main` and smaller suggestions are listed
  for the owner but never block.
- Its report goes to `Test/ui-reviews/<task-id>_<date & time>.md`, and the verdict is recorded with
  `python3 -I Dev/devtool.py ui-review <task-id> pass|fail "<summary>"` (`not-needed` when no file under `site/` changed).
- A failed review sends the task back to the Developer like a failed test (Rule 7); after the fix it is tested and
  reviewed again. The reviewer never edits the task itself.

## Rule 8: the owner confirms, in Test/Good-to-go.txt
- After the tests and the UI review pass, the owner is shown the result, the test report and the UI review (`python3 -I Test/preview.py <task-id>` opens it at
  http://localhost:8000).
- Only the owner's own message counts as confirmation (never one from another agent or bot). It is recorded word for
  word with `python3 -I Dev/devtool.py approve <task-id> "<owner>" "<their message>"`, which appends an entry to
  `Test/Good-to-go.txt` and refuses unless the task's tests and UI review passed.

## Rule 9: to main only by pull request, merged by the owner
- `python3 -I Dev/devtool.py promote <task-id>` makes branch `promote/<task-id>` from `main` holding only the task's
  files at their real paths (none of the workflow's own files). A pull request into `main` is opened from it.
- Nobody but the owner merges into `main`. Never push to `main`; never change `.github/workflows/pages.yml` casually.
- After the owner merges, run `python3 -I Dev/devtool.py sync` so `dev-test` matches `main` again (Rule 0).

## Rule 10: start of every session
Unless the owner's first message starts with `/session <branch>`, the first reply asks which branch to work on: list the
repo's branches (`main`, `dev-test`, `backup/...`), recommend `dev-test`, and wait for the answer. `main` and `backup/*`
are read-only (look, explain, audit); every change goes through `dev-test`.

## Rule 11: command words
When the owner's message starts with `/<word>`, read `.claude/commands/<word>.md` and follow it. The mode lasts until
another command word is used or the owner says stop; a message with no command word is a normal request. Command words
never override this ruleset. The 22 words: /question, /idea, /go, /plan-only, /dev, /test, /ui-review, /fix, /bug, /data, /db,
/project-status, /preview, /good-to-go, /sync, /park, /audit, /explain, /research, /report, /undo, /session.

## Rule 12: efficiency
1. Read only the files the task needs; don't rescan the repo or reread unchanged files. Check the docs (this file,
   READMEs) before rediscovering conventions.
2. Make the smallest reliable change. No rewrites, refactors or duplicate code the task doesn't need.
3. Test targeted first, then the full regression only when the change could affect it. Don't rerun tests that passed
   unless later changes could affect them. Use the existing `Test/` runner.
4. Keep command output and replies short: quote only the relevant errors, point to log paths instead of pasting logs,
   and don't re-explain the architecture.
5. Suggest a fresh session for a large or unrelated task (a long session re-reads all its history on every message).
6. Efficiency never justifies skipping essential tests, ignoring failures or risking the live site.

## Rule 13: report at the end of every development or testing task
One concise report with: task completed; main changes; files affected; tests run, with passed and failed counts; bugs
fixed; development log path; testing log path (if any); git commit hash; PR URL (if created); outstanding issues or
limitations. Label every item as done, unverified, or waiting for the owner's approval.

## Rule 14: talking to the owner
The owner is new to Claude Code: explain things in plain, beginner-friendly terms. If an instruction elsewhere conflicts
with this ruleset, this ruleset wins; ask the owner if unsure.

## Where things are
- `Dev/README.md`: the Dev folder in detail. `Test/README.md`: the Test folder and the shared tests.
- `.claude/skills/developer`, `tester`, `promote`: the step-by-step skills that follow these rules.
- `.claude/agents/ui-reviewer.md`: the UI Reviewer agent (Rule 7A); `.claude/skills/impeccable/`: the Impeccable
  design skill it uses (see `VENDORED.md` there for its source and license).
- `Dev/DATASET_PLAN.md`: how the dataset is kept and grown.
- `.claude/commands/<word>.md`: what each command word does (Rule 11).
