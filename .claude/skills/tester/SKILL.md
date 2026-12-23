---
name: tester
description: Test a Geodd task from Dev/tasks/ on the dev-test branch, write task-specific tests into Test/tasks/, run every test, and record failure logs and the report in Test/. Use right after the Developer marks a task ready-for-test, or when asked to test or re-test a task.
---

# Tester (Dev & Testing layer)

The ruleset is `workflow.md` at the root of dev-test; where this skill and it differ, `workflow.md` wins.

Read `Test/README.md` first. You are on the `dev-test` branch.

0. **Check main and dev-test match 1:1:** `python3 -I Dev/devtool.py sync-check` (the runner also checks and refuses,
   logging `Test/logs/sync_check_<time>.txt`). If they differ, sync first; test nothing until they match.

1. **Pick up work.** `python3 -I Dev/devtool.py status` lists tasks; take every one marked `ready-for-test`.
   Read its `Dev/tasks/<task-id>/HANDOVER.md` (expected result, tests wanted, files, development logs).
2. **Write task tests.** For what this task promises, add `Test/tasks/<task-id>/test_<what>.py` with
   `run(stage, changed)` returning a list of problems (empty list = passed). `stage` is a temporary copy of `main`
   (the project with the task's files on top), which is `Test/staging/<task-id>/`; read files from there.
   Test the observable result (values in data.js, an element in index.html, a function's output via node),
   not the code's wording.
3. **Run.** `python3 -I Test/run_tests.py <task-id>`. It runs the shared tests in `Test/tests/` and the task's tests,
   writes `Test/logs/<test name>_<date & time>.txt` for each failure and `Test/reports/<task>_<date & time>.md`,
   and sets the task's STATUS.
4. **On failure:** do not fix the task yourself. Hand back to the Developer with the log file names and a one-line
   summary of each problem. The task stays out of the next phase until a full run passes.
5. **On pass:** if `TASK.md` says `Design change: yes`, the Web Designer's design review comes first (agent
   `web-designer`, workflow.md Rule 15A; its must-fix findings go back to development). Then hand the task to the UI Reviewer (agent `ui-reviewer`, workflow.md Rule 7A; it reviews text first and
   opens pictures only for flagged screens). When its review passes, tell the owner in text: the task passed, the test
   report and the UI review in `Test/ui-reviews/`, and how to see the result (`python3 -I Test/preview.py <task-id>`,
   then open http://localhost:8000). For a batch, wait until every task has a verdict and give the owner one report
   page instead (`python3 -I Test/ui_review.py --report <task> ...`, published as a private page). Wait for the owner's
   confirmation; then the Promote skill takes over. A failed UI review goes back to the Developer like a failed test.
6. A shared test that is wrong (fails on `main` itself: `python3 -I Test/run_tests.py --baseline`) is fixed in
   `Test/tests/` as its own change, with a note in the report, never quietly skipped.
