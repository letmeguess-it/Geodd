# Dev & Testing layer (Layer 1)

This branch is where every new or parked idea is built and tested before anything reaches `main`.
`main` (Layer 2) only ever receives a pull request that the owner asked for after the tests passed,
and the owner merges it by hand.

```
idea ──► Dev/tasks/<task>/  ──► Tester (Test/)  ──► passed? ──► owner says OK ──► PR into main ──► owner merges
             ▲                        │
             └──── fix ◄── failed ◄───┘   (nothing moves on until every test passes)
```

## The rules
1. **Every idea is a task.** Start it with `python3 -I Dev/devtool.py new <task-id> "<idea>"`. That makes
   `Dev/tasks/<task-id>/` with `TASK.md` (the idea, the layers, the expected result) and `STATUS`.
2. **Bottom to top.** Work through the layers in order and tick them off in `TASK.md`:
   1. data / backend: `data/csv`, `scripts/meta/meta_extra.json`, the generator scripts in `scripts/`;
   2. middle: the generated payloads rebuilt from layer 1, engine code in `site/shared/engine`;
   3. frontend: `site/index.html`, `site/desktop`, `site/mobile`.
3. **Develop only inside Dev/.** Copy each file you need with
   `python3 -I Dev/devtool.py checkout <task-id> <repo path>`. It lands in `Dev/tasks/<task-id>/files/<repo path>`,
   copied from `main`. Edit those copies only; never the real `site/`, `data/` or `scripts/` on this branch.
   Generated files are never hand-edited: run the generator with
   `python3 -I Dev/devtool.py build <task-id> scripts/meta/build_data.py`. It runs on `main` + the task's copies in a
   temporary folder and keeps every file the script changed in the task.
4. **Log every finished piece of development:** `python3 -I Dev/devtool.py log <task-id> <dev-name> "<what was done>"`
   writes `Dev/logs/<dev-name>_<date & time>.txt` (who, task, time, summary, files).
5. **Hand over to the Tester:** `python3 -I Dev/devtool.py ready <task-id>`. On push, the Tester picks it up
   automatically (`.github/workflows/dev-tests.yml`), or run it at once with `python3 -I Test/run_tests.py`.
6. **Failures go back to development.** Each failed test writes `Test/logs/<test name>_<date & time>.txt`.
   Fix the copies in the task, log the fix, mark it `ready` again. Repeat until everything passes.
7. **Only after tests pass and the owner confirms the result:** `python3 -I Dev/devtool.py approve <task-id> "<who>"`,
   then `python3 -I Dev/devtool.py promote <task-id>`. That makes branch `promote/<task-id>` from `main` holding
   only the task's files at their real paths (no `Dev/` or `Test/`), and a pull request is opened from it.
   The owner merges it; nobody else merges into `main`.

## Task statuses
`in-development` → `ready-for-test` → `tests-failed` (back to development) or `tests-passed` → `approved` → `promoted`.
See them all with `python3 -I Dev/devtool.py status`. `Dev/tasks/<task>/HISTORY.txt` keeps every change with its time.

## Folders
- `Dev/tasks/<task>/`: `TASK.md`, `STATUS`, `HISTORY.txt`, `BASELINE` (the `main` commit it started from),
  `files/` (the working copies), `APPROVAL.txt` once approved.
- `Dev/logs/`: one file per completed development step.
- `Dev/devtool.py`: the commands above.
- `Dev/DATASET_PLAN.md`: how the dataset is kept and grown.
- `Test/preview.py <task>`: see a task's result in the browser (http://localhost:8000) before approving it.
- `Test/`: the Tester, its shared tests, task-specific tests, failure logs and run reports (see `Test/README.md`).
- `.claude/skills/`: the Developer, Tester and Promote skills that Claude follows on this branch.

## Keeping in step with main
Each task records the `main` commit it started from. If `main` moves on while a task is open, the Tester still
lays the task's files over the **current** `main`, so a clash shows up as a failed test. If a file in the task was
also changed on `main`, re-check it out into a new task or merge the change into the copy by hand.
