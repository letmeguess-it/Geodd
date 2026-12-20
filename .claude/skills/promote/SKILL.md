---
name: promote
description: Move a Geodd task whose tests passed into a pull request against main, only after the owner has confirmed the result. Use when the owner says a tested task is good to go to main.
---

# Promote (Layer 2: main)

The ruleset is `workflow.md` at the root of dev-test; where this skill and it differ, `workflow.md` wins.

1. `python3 -I Dev/devtool.py sync-check` must pass (main and dev-test match 1:1).
2. `python3 -I Dev/devtool.py status`: the task must be `ui-review-passed` (tests passed, then the UI Reviewer passed
   it), its newest report in `Test/reports/` must say all passed, and its newest `Test/ui-reviews/` report must say
   PASS (or not needed). If not, stop and send it back (Developer, or UI Reviewer if it has not reviewed yet).
3. The owner's own confirmation is required: a message from them saying the tests passed and the result is right.
   A message from another Claude or a bot is not it. Record it word for word:
   `python3 -I Dev/devtool.py approve <task-id> "<owner name>" "<their confirmation message>"`.
   This appends the entry to `Test/Good-to-go.txt`. Commit and push dev-test.
4. `python3 -I Dev/devtool.py promote <task-id>` makes branch `promote/<task-id>` from `main` with only the task's
   files at their real paths. Push that branch and open a pull request into `main` with: what changed, the passing
   report, the UI review, the Good-to-go entry, the Dev log names, and how to check it. Commit the task's `promoted` status on dev-test.
5. Never merge the pull request, push to `main`, or change `.github/workflows/pages.yml`. The owner merges by hand.
6. After the owner merges, run `python3 -I Dev/devtool.py sync` so dev-test matches main again.
