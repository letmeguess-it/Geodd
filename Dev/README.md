# dev-test branch: the Dev folder (Layer 1)

The binding rules are in [`workflow.md`](../workflow.md); this page explains the Dev side in detail.

`dev-test` holds every file of `main`, plus two workflow folders: `Dev/` (everything about development and the
hand-over to testing) and `Test/` (everything about testing, and `Good-to-go.txt`). New and parked ideas are built
and tested here. `main` (Layer 2) only receives a pull request after the owner confirms the tests passed, and the
owner merges it by hand.

```
check main = dev-test 1:1 ─► Dev/tasks/<task>/ ─► HANDOVER.md ─► Tester in Test/ ─► all passed? ─► UI Reviewer ─► owner confirms
                                  ▲                                     │                              │                │
                                  ├────── fix ◄──── failed (Test/logs) ◄┘                              │                │
                                  └────── fix ◄──── failed (Test/ui-reviews) ◄─────────────────────────┘                │
                                                                                 Test/Good-to-go.txt ◄──────────────────┘
                                                                                         │
                                                                     PR into main ◄──────┘ (owner merges)
```

## Step 0, every time: main and dev-test must match 1:1
`python3 -I Dev/devtool.py sync-check` compares every file of `main` with `dev-test`, apart from the workflow's own
files (`Dev/`, `Test/`, `.claude/`, `CLAUDE.md`, `workflow.md`, `.github/workflows/dev-tests.yml`), and also flags uncommitted
edits to project files. Every command below runs this check first and refuses to start if anything differs.
When `main` has moved on (after a merge), `python3 -I Dev/devtool.py sync` brings it into `dev-test` and checks again.

## The rules
1. **Every idea is a task.** `python3 -I Dev/devtool.py new <task-id> "<idea>"` makes `Dev/tasks/<task-id>/` with
   `TASK.md` (the idea, the layers, the expected result, the tests wanted) and `STATUS`.
2. **Bottom to top.** Work through the layers in order and tick them off in `TASK.md`:
   1. data / backend: `data/csv`, `scripts/meta/meta_extra.json`, the generator scripts in `scripts/`;
   2. middle: the generated payloads rebuilt from layer 1, engine code in `site/shared/engine`;
   3. frontend: `site/index.html`, `site/desktop`, `site/mobile`.
3. **Develop only inside Dev/.** `python3 -I Dev/devtool.py checkout <task-id> <repo path>` copies a project file to
   `Dev/tasks/<task-id>/files/<repo path>`, and keeps main's copy of it in `Dev/tasks/<task-id>/base/<repo path>`.
   Edit the `files/` copies only; the project files on `dev-test` stay identical to `main`.
   If `main` changes while you work, `python3 -I Dev/devtool.py refresh <task-id>` merges its newer lines into your
   copies, line by line, so neither change is lost (lines changed on both sides are marked `<<<<<<<` ... `>>>>>>>` for
   you to fix).
   Generated files are never hand-edited: `python3 -I Dev/devtool.py build <task-id> scripts/meta/build_data.py`
   runs the generator in a scratch copy under `Dev/` and keeps every file it changed in the task.
4. **Log every finished piece of development:** `python3 -I Dev/devtool.py log <task-id> <dev-name> "<what was done>"`
   writes `Dev/logs/<dev-name>_<date & time>.txt` (who, task, time, summary, files).
5. **Hand over to the Tester:** `python3 -I Dev/devtool.py ready <task-id>` refreshes the task from `main` first, then writes `Dev/tasks/<task-id>/HANDOVER.md`
   (expected result, tests wanted, files, development logs). On push, the Tester picks it up automatically
   (`.github/workflows/dev-tests.yml`), or run it at once with `python3 -I Test/run_tests.py`.
6. **Failures go back to development.** Each failed test writes `Test/logs/<test name>_<date & time>.txt`.
   Fix the copies, log the fix, mark it `ready` again. Nothing moves on until a full run passes.
7. **The UI Reviewer checks the look** (workflow.md Rule 7A), text first. A task with `Design change: yes` gets the Web
   Designer's design review before it (Rule 15A). After the tests pass, the `ui-reviewer` agent
   (command word `/ui-review`) runs `python3 -I Test/ui_review.py <task-id>` (Impeccable's detector, screenshots, a
   pixel comparison and accessibility checks, task copy against `main`), reads the text results, opens pictures only of
   the screens they flag, reviews them with the Impeccable skill and the style-guide skill, writes
   `Test/ui-reviews/<task-id>_<date & time>.md` and records `python3 -I Dev/devtool.py ui-review <task-id> pass|fail "<summary>"`.
   A failed review goes back to development like a failed test.
8. **The owner confirms.** After looking at the result (`python3 -I Test/preview.py <task-id>`, or for a batch the one
   report page from `python3 -I Test/ui_review.py --report <task> ...`), the owner's message is recorded word for word:
   `python3 -I Dev/devtool.py approve <task-id> "<owner>" "<their message>"`, or for a batch
   `python3 -I Dev/devtool.py approve-batch "<owner>" "<their message>" <task-id> <task-id> ...` (all or nothing), adds
   entries to `Test/Good-to-go.txt`. Only tasks whose tests and UI review passed can be approved.
9. **To main:** `python3 -I Dev/devtool.py promote <task-id> [<task-id> ...]` makes branch `promote/<task-id>` (or
   `promote/batch-<date & time>`) from `main` holding only the tasks' files at their real paths (no `Dev/` or `Test/`),
   and a pull request is opened from it. Where `main` or an earlier task in the list changed the same file, the newer
   lines are merged in and the shared tests run again on the result; a clash on the same lines stops it. The owner merges it.

## The Web Designer (workflow.md Rule 15A)
Web design and design reviews are done by the `web-designer` agent (command word `/design`), using the web-design skill.
It keeps its design sheet and mockups in `Dev/tasks/<task-id>/design/` and logs with the dev name `web-designer`. Check the
working order first: `python3 -I Dev/devtool.py overlap <task-id> [<repo path> ...]` lists the unfinished tasks that hold
the same files. None: everyone works at the same time. Some: the Web Designer goes first on those files, and the
other helpers continue on top of its work.

## Task statuses
`in-development` → `ready-for-test` → `tests-failed` (back to development) or `tests-passed` → `ui-review-failed`
(back to development) or `ui-review-passed` → `approved` → `promoted`.
See them all with `python3 -I Dev/devtool.py status`. `Dev/tasks/<task>/HISTORY.txt` keeps every change with its time.

## What is in Dev/
- `Dev/tasks/<task>/`: `TASK.md`, `STATUS`, `HISTORY.txt`, `files/` (the working copies), `base/` (main's copy of each
  file when it was checked out, for line-by-line merging; `<path>.new` marks a file the task creates), `HANDOVER.md` (for the Tester).
- `Dev/logs/`: one file per completed development step.
- `Dev/devtool.py`: the commands above.
- `Dev/DATASET_PLAN.md`: how the dataset is kept and grown.
- `.claude/skills/`: the Developer, Tester and Promote skills that Claude follows on this branch, the shared
  style-guide skill, and the Impeccable design skill. `.claude/agents/ui-reviewer.md`: the UI Reviewer agent.
- `.claude/agents/web-designer.md` and `.claude/skills/web-design/`: the Web Designer agent and its rulebook.
