---
name: promote
description: Move a World Meta Explorer task whose tests passed into a pull request against main, only after the owner has confirmed the result. Use when the owner says a tested task is good to go to main.
---

# Promote (Layer 2: main)

1. Check `python3 -I Dev/devtool.py status`: the task must be `tests-passed`, and the newest report in
   `Test/reports/` for it must say all passed. If not, stop and send it back to the Developer.
2. The owner's own confirmation is required (a message from them saying the tests passed and the result is right).
   Record it: `python3 -I Dev/devtool.py approve <task-id> "<owner name>, <where they said it>"`. Commit.
3. `python3 -I Dev/devtool.py promote <task-id>` makes branch `promote/<task-id>` from `main` with only the task's
   files at their real paths. Push that branch and open a pull request into `main` with: what changed, the passing
   report's name, the Dev log names, and how to check it. Commit the task's new `promoted` status on the Dev branch.
4. Never merge the pull request, push to `main`, or change `.github/workflows/pages.yml`. The owner merges by hand.
