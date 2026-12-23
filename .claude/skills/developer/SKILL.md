---
name: developer
description: Build a new or parked Geodd idea on the dev-test branch, inside Dev/tasks/, bottom to top (data, then middle, then frontend), log the work, and hand it to the Tester. Use for any new feature, data change or fix before it goes near main.
---

# Developer (Dev & Testing layer)

The ruleset is `workflow.md` at the root of dev-test; where this skill and it differ, `workflow.md` wins.

Read `Dev/README.md` first. You are on the `dev-test` branch, never on `main`.

0. **Check main and dev-test match 1:1:** `python3 -I Dev/devtool.py sync-check`. If it lists differences, run
   `python3 -I Dev/devtool.py sync`, commit, and check again. Do not start until it passes.

1. **Start the task.** `python3 -I Dev/devtool.py new <task-id> "<the idea in one line>"`. Use a short kebab-case id
   (`japan-plate-fix`). Fill in `TASK.md`: the expected result the owner should see, which layers it touches, and
   `Design change: yes` if the task changes how a screen looks on purpose (then the UI Reviewer looks at every changed
   screen's pictures). Working as a parallel helper (workflow.md Rule 15): stay inside your own area's files, in your
   own worktree and branch made from `dev-test`; ask the lead for any change to another area or to the shared look.
   Web design is the Web Designer's job (Rule 15A). Run `python3 -I Dev/devtool.py overlap <task-id>`: if it is working on
   one of your files, it goes first; stop on that file and continue on top of its work once the lead has merged it.
2. **Work bottom to top.** Finish and tick each layer in `TASK.md` before the next:
   1. data / backend: `data/csv/*.csv`, `scripts/meta/meta_extra.json`, generator scripts;
   2. middle: rebuild generated payloads from layer 1 (never hand-edit them), engine code;
   3. frontend: `site/index.html`, `site/desktop`, `site/mobile`.
3. **Touch only files inside the task.** Bring each file in with
   `python3 -I Dev/devtool.py checkout <task-id> <repo path>` and edit `Dev/tasks/<task-id>/files/<repo path>`.
   To run a generator: `python3 -I Dev/devtool.py build <task-id> <script path> [args]` (for example
   `scripts/meta/build_data.py`). It runs from the repository root of a temporary copy (main + the task's files)
   and keeps every file the script changed in the task.
   Do not edit the project's own `site/`, `data/` or `scripts/` on this branch: they must stay identical to `main`.
   If `main` changed while you worked, `python3 -I Dev/devtool.py refresh <task-id>` merges its newer lines into your
   copies (`ready` does this too). A conflict is marked `<<<<<<<` ... `>>>>>>>` in the copy: keep both changes where they
   make sense, remove the markers, log the fix.
4. **Follow the project rules** (CLAUDE.md / project instructions): smallest change, no new frameworks or build
   steps, escape data put into HTML, keep keyboard, ARIA, mobile, dark mode and offline behaviour, and never rebuild
   the geo release set unless the task is about it. For anything people see, read the style-guide skill
   (`.claude/skills/style-guide/SKILL.md`) and use only what it lists; a new colour, size, button or animation is the
   lead's job. Do not edit `?v=` stamps in `index.html`: they are added when the site is published (until the
   `auto-version-stamps` task is on main, `test_page_references` still asks for a new hand-typed stamp; follow it).
5. **Log each finished step.** `python3 -I Dev/devtool.py log <task-id> developer "<what was done and why>"`.
   One log per completed step (per layer is a good size).
6. **Hand over.** `python3 -I Dev/devtool.py ready <task-id>` (writes `Dev/tasks/<task-id>/HANDOVER.md`), then run the Tester skill (or
   `python3 -I Test/run_tests.py <task-id>`). Commit and push the branch; the Tester workflow also runs on push.
7. **If tests fail,** read the newest `Test/logs/<test>_<time>.txt`, fix the copies, log the fix, mark ready again.
   **If the UI review fails** (status `ui-review-failed`), read the newest `Test/ui-reviews/<task>_<time>.md` and do the
   same.
   Repeat until the report says all passed. Never weaken or delete a shared test to make a task pass.
8. **Report to the owner** what the task does, how to see it, and the passing report. Do not approve, promote or
   open a pull request until the owner confirms the result.
