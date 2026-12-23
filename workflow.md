# Geodd: development workflow (ruleset)

These rules apply to every piece of work on this project: features, fixes, data changes, design changes and
parked ideas. They are not optional, and nothing below may be skipped because a change looks small.

## Layers
| Layer | Branch | Purpose | Who writes to it |
|---|---|---|---|
| 1 | `dev-test` | all development and testing | Claude / developer and tester agents |
| 2 | `main` | the live site (published to GitHub Pages) | only the owner, by merging a pull request |

`dev-test` holds every file of `main` plus the workflow's own files, which never go to `main`:
`Dev/`, `Test/`, `.claude/`, `CLAUDE.md`, `workflow.md`, `.github/workflows/dev-tests.yml`.

## Rule 0: main and dev-test must match 1:1 before any work
- Before starting any Dev or Test work: `python3 -I Dev/devtool.py sync-check`.
- It compares every project file of `main` with `dev-test` and flags uncommitted edits. If anything differs, stop,
  run `python3 -I Dev/devtool.py sync`, and start only when the check passes.
- Every `devtool.py` command and the Tester run this check themselves and refuse to start on a mismatch
  (the Tester logs it as `Test/logs/sync_check_<date & time>.txt`).

## Rule 1: every idea is a task in Dev/
- `python3 -I Dev/devtool.py new <task-id> "<idea>"` creates `Dev/tasks/<task-id>/` with `TASK.md` and `STATUS`.
- Fill in `TASK.md`: the expected result the owner should see, and the tests the Tester should add.

## Rule 2: develop bottom to top
Finish and tick each layer in `TASK.md` before starting the next:
1. **Data / backend:** `data/csv/*.csv`, `scripts/meta/meta_extra.json`, generator scripts in `scripts/`.
2. **Middle:** generated payloads rebuilt from layer 1 (never hand-edited), engine code in `site/shared/engine/`.
3. **Frontend:** `site/index.html`, `site/desktop/`, `site/mobile/`.
Mark a layer "n/a" when the task does not touch it.

## Rule 3: development touches only files inside Dev/
- Copy each project file in with `python3 -I Dev/devtool.py checkout <task-id> <repo path>`; edit only
  `Dev/tasks/<task-id>/files/<repo path>`. Checkout also keeps main's copy in `Dev/tasks/<task-id>/base/`, so changes
  that reach `main` later can be merged into the task line by line (`python3 -I Dev/devtool.py refresh <task-id>`).
- Run generators with `python3 -I Dev/devtool.py build <task-id> <script>`; it keeps the outputs in the task.
- The project's own files on `dev-test` (`site/`, `data/`, `scripts/`, everything else) are never edited directly;
  they stay identical to `main`.
- Follow the project's engineering rules (smallest change, no new frameworks or build steps, escape data put into
  HTML, keep accessibility, mobile, dark mode and offline behaviour, do not rebuild the geo release set unless the
  task is about it).
- Use the shared look in the style-guide skill (`.claude/skills/style-guide/`): its colours, sizes, spacing, buttons and
  motion. Only the lead adds a new one, to the shared styles and the skill together (Rule 15).
- `?v=` cache stamps in `index.html` are added automatically when the site is published (`scripts/stamp_versions.py`,
  run by `pages.yml` and the Cloudflare build): never edit them by hand. Until that script is on `main` (task
  `auto-version-stamps`), the old rule still applies: a changed site file needs a new hand-typed stamp, and
  `Test/tests/test_page_references.py` checks whichever rule is in force.

## Rule 4: log every completed development step
`python3 -I Dev/devtool.py log <task-id> <dev-name> "<what was done>"` writes
`Dev/logs/<dev-name>_<date & time>.txt`.

## Rule 5: hand over to testing
`python3 -I Dev/devtool.py ready <task-id>` first merges any newer changes from `main` into the task's copies (refresh;
it stops on a conflict, which the Developer fixes and logs), then writes `Dev/tasks/<task-id>/HANDOVER.md` (expected
result, tests wanted, files, development logs) and sets the status to `ready-for-test`. The Tester picks it up automatically on push to
`dev-test`, or at once with `python3 -I Test/run_tests.py`.

## Rule 6: testing happens only in Test/
- The Tester reads `HANDOVER.md`, builds the test copy in `Test/staging/<task-id>/`, writes task tests in
  `Test/tasks/<task-id>/`, and runs them with the shared tests in `Test/tests/`.
- Every failed test writes `Test/logs/<test name>_<date & time>.txt`. Every run writes
  `Test/reports/<task-id>_<date & time>.md`.
- Shared tests are never weakened, skipped or deleted to make a task pass.

## Rule 7: nothing moves on until every test passes
A failed task goes back to the Developer (Rule 3), is fixed, logged (Rule 4) and handed over again (Rule 5).
This repeats until a full run passes. Statuses: `in-development` → `ready-for-test` → `tests-failed` or
`tests-passed` → `ui-review-failed` or `ui-review-passed` → `approved` → `promoted`.

## Rule 7A: the UI Reviewer checks the look before the owner confirms, text first
- After the tests pass, the UI Reviewer agent (`.claude/agents/ui-reviewer.md`, command word `/ui-review`) reviews the
  task. `python3 -I Test/ui_review.py <task-id>` builds the task copy and a copy of `main`, runs Impeccable's detector
  (`.claude/skills/impeccable/`) on both, screenshots both (desktop and phone, light and dark), compares each pair pixel
  by pixel, and runs text checks on every screen (script errors, sideways overflow, WCAG AA text contrast, phone touch
  targets, controls with no name, images with no alt text). It writes `checks.md`, which flags each screen that
  visibly changed or gained a problem.
- The reviewer reads the text first and opens pictures only for flagged screens (all changed screens when `TASK.md`
  says `Design change: yes`). Screenshots stay in the evidence folder; they are never pasted into replies. It then
  runs Impeccable's critique and audit on the changed files and checks them against the style-guide skill.
- It fails a task only for problems the task itself causes: a real new problem in `checks.md`, a P0/P1 audit finding,
  a new non-advisory detector finding, something visibly broken compared with `main`, a style the style guide does not
  list (unless the lead's task adds it there), or a break of the engineering rules in Rule 3. Problems already on
  `main` and smaller suggestions are listed for the owner but never block.
- Its report goes to `Test/ui-reviews/<task-id>_<date & time>.md`, and the verdict is recorded with
  `python3 -I Dev/devtool.py ui-review <task-id> pass|fail "<summary>"` (`not-needed` when no file under `site/` changed).
- A task with `Design change: yes` also gets the Web Designer's design review first (Rule 15A): its **must fix** findings
  are fixed before the UI review. The UI Reviewer still decides pass or fail on its own.
- A failed review sends the task back to the Developer like a failed test (Rule 7); after the fix it is tested and
  reviewed again. The reviewer never edits the task itself.
- For a batch, `python3 -I Test/ui_review.py --report <task> ...` makes one page for the owner
  (`Test/ui-reviews/batch_<date & time>.html`, not committed): every task with its verdict, test result, expected result
  and its flagged screens side by side. It works on a phone; it is published as a private page and the owner gets the link.

## Rule 8: the owner confirms, in Test/Good-to-go.txt, one task or a whole batch
- After the tests and the UI review pass, the owner is shown the result: for one task the test report and the UI review
  (`python3 -I Test/preview.py <task-id>` opens it at http://localhost:8000); for a batch, the one report page (Rule 7A).
- Only the owner's own message counts as confirmation (never one from another agent or bot). It is recorded word for
  word, and refuses unless every named task's tests and UI review passed:
  - one task: `python3 -I Dev/devtool.py approve <task-id> "<owner>" "<their message>"`;
  - a batch: `python3 -I Dev/devtool.py approve-batch "<owner>" "<their message>" <task-id> <task-id> ...`. One message
    covers only the tasks it names or the batch page it answers, all or nothing: if one task is not ready, nothing is
    recorded. Each task still gets its own entry, marked as part of the batch.

## Rule 9: to main only by pull request, merged by the owner, refreshed from main first
- `python3 -I Dev/devtool.py promote <task-id> [<task-id> ...]` makes a branch from `main` (`promote/<task-id>`, or
  `promote/batch-<date & time>` for several) holding only the tasks' files at their real paths (none of the workflow's
  own files). A pull request into `main` is opened from it.
- Tasks copy whole files, so a task must never overwrite a change that reached `main` after it started, or another task
  in the same batch. Before the branch is made, promote compares each file with the copy the task started from
  (`base/`) and merges the newer lines from `main` and from earlier tasks in the list, line by line. If anything was
  merged, the shared tests run again on the combined result and promote stops if one fails. If two sides changed the
  same lines, nothing is promoted: the later task is refreshed (`devtool.py refresh`), fixed, and goes through testing,
  the UI review and the owner's confirmation again.
- Nobody but the owner merges into `main`. Never push to `main`; never change `.github/workflows/pages.yml` casually
  (only as an approved task).
- After the owner merges, run `python3 -I Dev/devtool.py sync` so `dev-test` matches `main` again (Rule 0).

## Rule 10: start of every session
Unless the owner's first message starts with `/session <branch>`, the first reply asks which branch to work on: list the
repo's branches (`main`, `dev-test`, `backup/...`), recommend `dev-test`, and wait for the answer. `main` and `backup/*`
are read-only (look, explain, audit); every change goes through `dev-test`.

## Rule 11: command words
When the owner's message starts with `/<word>`, read `.claude/commands/<word>.md` and follow it. The mode lasts until
another command word is used or the owner says stop; a message with no command word is a normal request. Command words
never override this ruleset. The 23 words: /question, /idea, /go, /plan-only, /design, /dev, /test, /ui-review, /fix, /bug,
/data, /db, /project-status, /preview, /good-to-go, /sync, /park, /audit, /explain, /research, /report, /undo, /session.

## Rule 12: efficiency
1. Read only the files the task needs; don't rescan the repo or reread unchanged files. Check the docs (this file,
   READMEs) before rediscovering conventions.
2. Make the smallest reliable change. No rewrites, refactors or duplicate code the task doesn't need. A bigger
   restructuring (such as splitting `site/index.html` and `app.js` into one file per screen) runs only as its own task
   that the owner approved, alone, before parallel work starts on the files it moves.
3. Test targeted first, then the full regression only when the change could affect it. Don't rerun tests that passed
   unless later changes could affect them. Use the existing `Test/` runner.
4. Keep command output and replies short: quote only the relevant errors, point to log paths instead of pasting logs,
   and don't re-explain the architecture.
5. Suggest a fresh session for a large or unrelated task (a long session re-reads all its history on every message).
6. Efficiency never justifies skipping essential tests, ignoring failures or risking the live site.

## Rule 13: report at the end of every development or testing task
One concise report with: task completed; main changes; files affected; tests run, with passed and failed counts; bugs
fixed; development log path; testing log path (if any); git commit hash; PR URL (if created); outstanding issues or
limitations. Label every item as done, unverified, or waiting for the owner's approval.

## Rule 14: talking to the owner
The owner is new to Claude Code: explain things in plain, beginner-friendly terms. If an instruction elsewhere conflicts
with this ruleset, this ruleset wins; ask the owner if unsure.

## Rule 15: parallel helpers (lead, helpers, reviewer)
- The lead hands out tasks, merges finished helper branches back into `dev-test` one at a time, and owns the shared look
  (shared styles, `index.html`, the style-guide skill) and anything that touches every screen (such as sign-in).
- Each helper owns an area and its files (Data: `data/csv/`, `scripts/`, `site/shared/data/`; Map: `site/shared/engine/`;
  and one helper per screen or pair of screens). A task goes to the helper that owns the files it changes. Helpers may
  read other areas' files but change them only through the lead.
- Each helper works in its own git worktree on its own branch made from `dev-test`, as a normal task (Rules 1 to 7A).
  Two helpers may change the same file only on different lines (with the Web Designer, never at the same time: Rule 15A): `ready` and `promote` merge line by line (Rules 5 and 9),
  and stop on a real clash.
- The reviewer (tester and UI Reviewer) checks each branch, then the owner gets one report page and approves the batch
  (Rules 7A and 8). The Web Designer makes mockups for the owner to pick from; nothing is built before the owner
  picks.

## Rule 15A: the Web Designer (web design and design review only)
- The Web Designer agent (`.claude/agents/web-designer.md`, command word `/design`) does all web design work, and nothing
  else: a short design sheet, one design (several only when the owner asks), building it after the owner's yes, and design reviews. It follows the web-design
  skill (`.claude/skills/web-design/`), the owner's two-page chart; the long guide it came from is kept but not read by default. When rules differ:
  the owner's words, then this ruleset, then the style guide, then the chart.
- **Working order.** Before it starts, and before another helper starts while it is working, the lead runs
  `python3 -I Dev/devtool.py overlap <task-id> [<repo path> ...]`, which lists the unfinished tasks that hold the same
  files (it sees only the tasks on the current branch; the lead also counts tasks on helpers' own branches):
  - no file in common: the helpers work at the same time, each in its own worktree;
  - a file in common: the Web Designer goes first on that file and the others are ordered around it. A helper already
    halfway finishes its current step, logs it, commits and stops on that file. When the lead has merged the designer's
    work into `dev-test`, the waiting helper merges `dev-test` into its branch, puts its change on top of the new design
    (also in its task's copies), and carries on. Work on its other files does not wait;
  - a finished task that only waits for the owner's confirmation or merge (`ui-review-passed`, `approved`) does not hold
    the designer up: nobody is editing it. `ready` and `promote` merge the lines later, and a clash sends the later task
    back through testing. If both change the same part of a page, the lead asks the owner whether to merge the finished one first;
  - inside one task, Rule 2 still holds: data and engine layers first, then the Web Designer on the pages people see.
- Its design reviews go to `Test/design-reviews/<task-id or page>_<date & time>.md`. It reviews but never records the
  UI review's pass or fail, so nobody passes their own work.
  When it built the page itself, its own-work review is the design review Rule 7A asks for; no second one is needed. What is
  already on `main`, or already listed in the style guide, is a suggestion, never a must fix.
- In its task's copy of `index.html` it edits the page parts it designs; the shared `:root` values stay with the lead.
- A session started before this agent was added does not list it: run a general-purpose agent told to follow
  `.claude/agents/web-designer.md`.
- It owns no data, engine, test or style-guide file. New style values it needs are added by the lead (Rule 15).

## Where things are
- `Dev/README.md`: the Dev folder in detail. `Test/README.md`: the Test folder and the shared tests.
- `.claude/skills/developer`, `tester`, `promote`: the step-by-step skills that follow these rules.
- `.claude/agents/ui-reviewer.md`: the UI Reviewer agent (Rule 7A); `.claude/skills/impeccable/`: the Impeccable
  design skill it uses (see `VENDORED.md` there for its source and license).
- `.claude/agents/web-designer.md`: the Web Designer agent (Rule 15A); `.claude/skills/web-design/`: its rulebook, the
  owner's two-page chart (`chart.md`), half a page of additions, and the long guide for lookups (`reference/`).
- `.claude/skills/style-guide/`: the shared look (colours, sizes, spacing, buttons, motion, contrast), one copy read by
  every helper and the reviewer.
- `Dev/DATASET_PLAN.md`: how the dataset is kept and grown.
- `.claude/commands/<word>.md`: what each command word does (Rule 11).
