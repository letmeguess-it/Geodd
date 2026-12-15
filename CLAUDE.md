# Dev & Testing branch

This branch is Layer 1 of a two-layer workflow. Read `Dev/README.md` before any work here.

- New work starts as a task in `Dev/tasks/` (skill: developer), is tested from `Test/` (skill: tester), and reaches
  `main` only as a pull request made after the owner confirms the tests passed (skill: promote).
- On this branch, edit only files inside `Dev/tasks/<task>/files/`, `Test/`, and the workflow files themselves.
  The real `site/`, `data/` and `scripts/` stay identical to `main`.
- Never push to `main` and never merge a pull request; the owner merges by hand.
- Every finished development step gets `Dev/logs/<dev name>_<date & time>.txt`; every failed test gets
  `Test/logs/<test name>_<date & time>.txt`.
