# dev-test branch

**First step of every new session:** unless the owner's first message starts with `/session <branch>`, ask which branch
to work on (run /session: list the branches, recommend `dev-test`) before doing anything else.

This branch is Layer 1 of a two-layer workflow. **`workflow.md` is the ruleset: read it and follow every rule, every time.**
`Dev/README.md` and `Test/README.md` give the details.

- Before any Dev or Test work, run `python3 -I Dev/devtool.py sync-check`: `main` and `dev-test` must match 1:1
  (apart from `Dev/`, `Test/`, `.claude/`, `CLAUDE.md`, `workflow.md`, `.github/workflows/dev-tests.yml`). If not, `sync` first.
- New work starts as a task in `Dev/tasks/` (skill: developer), is tested in `Test/` (skill: tester), has its look
  checked by the UI Reviewer (agent: ui-reviewer, using the Impeccable skill; workflow.md Rule 7A), and reaches
  `main` only as a pull request after the owner's confirmation (one task or a whole batch) is recorded in
  `Test/Good-to-go.txt` (skill: promote).
- Anything people see follows the style-guide skill (`.claude/skills/style-guide/`); `?v=` stamps are added when the
  site is published, not by hand (workflow.md Rule 3). Parallel helpers follow Rule 15.
- Web design and design reviews go to the Web Designer (agent: web-designer, using the web-design skill; workflow.md
  Rule 15A). On files it shares with another helper it goes first; otherwise they work at the same time.
- On this branch, edit only files inside `Dev/` and `Test/` and the workflow files. The project files stay identical to `main`.
- Never push to `main` and never merge a pull request; the owner merges by hand.
- Every finished development step gets `Dev/logs/<dev name>_<date & time>.txt`; every failed test gets
  `Test/logs/<test name>_<date & time>.txt`.

## Efficiency
Read only the files the task needs; reuse what you already know; smallest reliable change; targeted tests first, full
run only when a change could affect it; short output; point to log paths instead of pasting logs. Never skip essential tests.

## Report (end of every dev or test task)
Task, main changes, files, tests run (passed/failed), bugs fixed, Dev/logs and Test/logs paths, commit hash, PR URL,
open issues; mark each item done, unverified or waiting for approval.

## Command words
`.claude/commands/` holds /question, /idea, /go, /plan-only, /design, /dev, /test, /ui-review, /fix, /bug, /data, /db, /project-status,
/preview, /good-to-go, /sync, /park, /audit, /explain, /research, /report, /undo, /session.
