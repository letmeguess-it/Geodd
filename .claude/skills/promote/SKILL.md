---
name: promote
description: Move a Geodd task, or a batch of tasks, whose tests and UI review passed into a pull request against main, only after the owner has confirmed the result. Use when the owner says a tested task or batch is good to go to main.
---

# Promote (Layer 2: main)

The ruleset is `workflow.md` at the root of dev-test; where this skill and it differ, `workflow.md` wins.

1. `python3 -I Dev/devtool.py sync-check` must pass (main and dev-test match 1:1).
2. `python3 -I Dev/devtool.py status`: the task must be `ui-review-passed` (tests passed, then the UI Reviewer passed
   it), its newest report in `Test/reports/` must say all passed, and its newest `Test/ui-reviews/` report must say
   PASS (or not needed). If not, stop and send it back (Developer, or UI Reviewer if it has not reviewed yet).
3. The owner's own confirmation is required: a message from them saying the tests passed and the result is right.
   A message from another Claude or a bot is not it. Record it word for word:
   - one task: `python3 -I Dev/devtool.py approve <task-id> "<owner name>" "<their confirmation message>"`;
   - a batch (one message that answers the batch report page or names the tasks):
     `python3 -I Dev/devtool.py approve-batch "<owner name>" "<their message>" <task-id> <task-id> ...`.
     It records all the tasks or none. Only the tasks the message covers go in.
   This appends the entries to `Test/Good-to-go.txt`. Commit and push dev-test.
4. `python3 -I Dev/devtool.py promote <task-id> [<task-id> ...]` makes branch `promote/<task-id>` (or
   `promote/batch-<date & time>`) from `main` with only the tasks' files at their real paths. If `main` or an earlier task
   in the list changed the same files since a task started, it merges the newer lines in (never overwrites them) and
   runs the shared tests on the combined result; if two sides changed the same lines it stops and changes nothing:
   refresh the later task and send it back to the Developer (workflow.md Rule 9). Push the branch and open a pull
   request into `main` with: what changed, the passing reports, the UI reviews, the Good-to-go entries, the Dev log
   names, any merged lines, and how to check it. Commit the tasks' `promoted` status on dev-test.
5. Never merge the pull request or push to `main`. Change `.github/workflows/pages.yml` only through an approved task.
   The owner merges by hand.
6. After the owner merges, run `python3 -I Dev/devtool.py sync` so dev-test matches main again.
