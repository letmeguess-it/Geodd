# Impeccable, as kept in this project

- Source: https://github.com/pbakaus/impeccable (folder `plugin/skills/impeccable`, plus `plugin/agents/` copied to
  `.claude/agents/impeccable-*.md`), commit `ba1ff6f68a9f5ac8b0ef3275214765a0ec41a83f`, skill version 4.13.16.
- License: Apache-2.0 (`LICENSE` and `NOTICE.md` in this folder). Author: Paul Bakaus.
- Used on dev-test only (it lives in `.claude/`, which never goes to main). Geodd uses it in the UI Reviewer step
  (workflow.md Rule 7A, `.claude/agents/ui-reviewer.md`, `Test/ui_review.py`) and when the owner asks for design work.
- Not installed: Impeccable's editor hooks (they would run the detector on every edit) and its `.impeccable/`
  project settings. Usage data stays off (`IMPECCABLE_NO_TELEMETRY=1`).
- The detector engine is a small program the launcher (`scripts/impeccable`, or `scripts/impeccable.cmd` on Windows)
  downloads once from Impeccable's GitHub releases and checks against `scripts/engine-checksums.txt`.
- To update: copy a newer `plugin/skills/impeccable` over this folder (keep this file), copy `plugin/agents/*.md`
  to `.claude/agents/`, update the commit and version above, and do it as its own reviewed change on dev-test.
