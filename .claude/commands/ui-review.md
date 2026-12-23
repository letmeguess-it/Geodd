---
description: Run the UI Reviewer (text checks first, Impeccable) on tasks whose tests passed
---
Run the ui-reviewer agent (.claude/agents/ui-reviewer.md) on this task, following workflow.md Rule 7A: text checks
first, pictures only for flagged screens. A `Design change: yes` task needs the Web Designer's design review first (Rule 15A). If no task is named, take every task whose status is tests-passed as one
batch and, when all have a verdict, build the batch report page (python3 -I Test/ui_review.py --report <tasks>) and
publish it as a private page. Report in text only: each verdict, the report paths in Test/ui-reviews/, any blocking
problems, and the report page link.

$ARGUMENTS
