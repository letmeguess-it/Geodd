---
description: Choose which branch this session works on
---
Branch choice for this session.
1. List the branches: `git fetch -q origin && git branch -r` (one line each, skip HEAD).
2. If a branch is named below, use it; otherwise ask the owner which one, recommending `dev-test`, and wait.
3. Switch to it (`git checkout <branch>`) and confirm in one line. On `dev-test`, also run `python3 -I Dev/devtool.py sync-check`.
Rules: `dev-test` is for all work and idea discussion. `main` and `backup/*` are read-only (look, explain, audit);
any change still goes through dev-test per workflow.md.

$ARGUMENTS
