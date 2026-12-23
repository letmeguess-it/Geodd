#!/usr/bin/env python3
"""Developer tool for the dev-test branch (see Dev/README.md).

Run from the repository root, on the dev-test branch:
  python3 -I Dev/devtool.py sync-check                            does dev-test match main 1:1? (every command below checks first)
  python3 -I Dev/devtool.py sync                                  bring main's latest commits into dev-test, then check again
  python3 -I Dev/devtool.py new <task-id> "<one-line idea>"       start a task folder
  python3 -I Dev/devtool.py checkout <task-id> <repo/path> ...    copy project files into the task (and remember main's copy
                                                                  in base/, so later changes on main can be merged in)
  python3 -I Dev/devtool.py build <task-id> <script> [args]       run a generator on the project + the task's files and
                                                                  keep every file it changed in the task
  python3 -I Dev/devtool.py log <task-id> <dev-name> "<summary>"  write Dev/logs/<dev-name>_<date & time>.txt
  python3 -I Dev/devtool.py refresh <task-id>                     merge main's newer changes into the task's copies (line by line)
  python3 -I Dev/devtool.py ready <task-id>                       refresh, write the hand-over file and pass the task to the Tester
  python3 -I Dev/devtool.py ui-review <task-id> pass|fail|not-needed "<summary>"
                                                                  record the UI Reviewer's verdict (after the tests pass;
                                                                  not-needed only when no file under site/ changed)
  python3 -I Dev/devtool.py approve <task-id> "<owner>" "<owner's confirmation message>"
                                                                  record the go-ahead in Test/Good-to-go.txt (tests and UI review must have passed)
  python3 -I Dev/devtool.py approve-batch "<owner>" "<owner's message>" <task-id> [<task-id> ...]
                                                                  one owner message that confirms a listed batch: one entry per task,
                                                                  all or nothing (every task's tests and UI review must have passed)
  python3 -I Dev/devtool.py promote <task-id> [<task-id> ...]     merge the approved tasks' files onto main, line by line, into branch
                                                                  promote/<task-id> (one task) or promote/batch-<date & time> (several)
  python3 -I Dev/devtool.py overlap <task-id> [<repo/path> ...]   which unfinished tasks hold the same files (the Web Designer
                                                                  goes first on those, workflow.md Rule 15A)
  python3 -I Dev/devtool.py status                                list every task and its status

Statuses, in order: in-development -> ready-for-test -> tests-failed | tests-passed
                   -> ui-review-failed | ui-review-passed -> approved -> promoted.
A failed task (tests or UI review) goes back to in-development when the developer changes it.

Parallel work (workflow.md Rules 9 and 15): every task copies whole files, so two tasks that change the same file
would overwrite each other. checkout keeps main's copy of each file in Dev/tasks/<task>/base/; refresh, ready and
promote compare it with main as it is now and merge main's newer lines into the task's copy (git merge-file), so
both changes survive. Lines changed on both sides are a conflict: refresh marks them for the developer to fix;
promote stops and changes nothing.
"""
import datetime, filecmp, os, re, shutil, subprocess, sys

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
DEV = os.path.join(ROOT, 'Dev')
TASKS = os.path.join(DEV, 'tasks')
LOGS = os.path.join(DEV, 'logs')
TEST = os.path.join(ROOT, 'Test')
STAGING = os.path.join(TEST, 'staging')
GOOD_TO_GO = os.path.join(TEST, 'Good-to-go.txt')
STATUSES = ['in-development', 'ready-for-test', 'tests-failed', 'tests-passed', 'ui-review-failed', 'ui-review-passed',
            'approved', 'promoted']
UI_REVIEWS = os.path.join(TEST, 'ui-reviews')
# What a test copy holds from the project.
STAGE_PATHS = ['site', 'data/csv', 'scripts']
# The workflow's own files: they exist only on dev-test and never go to main. Everything else must match main 1:1.
LAYER_PATHS = ('Dev/', 'Test/', '.claude/', '.github/workflows/dev-tests.yml', 'CLAUDE.md', 'workflow.md')
MAIN = 'origin/main'


def stamp():
    return datetime.datetime.now().astimezone().strftime('%Y-%m-%d_%H-%M-%S')


def now_iso():
    return datetime.datetime.now().astimezone().isoformat(timespec='seconds')


def safe_name(s):
    s = re.sub(r'[^A-Za-z0-9._-]+', '-', s.strip()).strip('-')
    if not s:
        sys.exit('name is empty after removing unsafe characters')
    return s


def git(*a, check=True, binary=False):
    r = subprocess.run(['git'] + list(a), cwd=ROOT, capture_output=True, text=not binary)
    if check and r.returncode:
        sys.exit('git %s failed:\n%s' % (' '.join(a), r.stderr if not binary else r.stderr.decode()))
    return r.stdout if binary else r.stdout.strip()


def is_layer(path):
    return path.startswith(LAYER_PATHS) or path in LAYER_PATHS


# ---------- main <-> dev-test 1:1 check ----------

def fetch_main():
    """Refresh origin/main; offline, the last fetched copy is used (and said so)."""
    r = subprocess.run(['git', 'fetch', '-q', 'origin', 'main:refs/remotes/origin/main'], cwd=ROOT, capture_output=True, text=True)
    if subprocess.run(['git', 'rev-parse', '--verify', '-q', MAIN], cwd=ROOT, capture_output=True).returncode:
        sys.exit('cannot read main: git fetch origin main failed:\n' + r.stderr)
    if r.returncode:
        print('(could not reach GitHub; comparing with the copy of main fetched last time)')
    return r.returncode == 0


def tree(ref):
    out = {}
    for line in git('ls-tree', '-r', '-z', ref, binary=True).split(b'\0'):
        if line:
            meta, path = line.split(b'\t', 1)
            out[path.decode()] = meta.split()[2].decode()
    return out


def sync_problems():
    """Differences between main and dev-test outside the workflow folders, committed or not."""
    fetch_main()
    m, d = tree(MAIN), tree('HEAD')
    probs = []
    for p in sorted(set(m) | set(d)):
        if is_layer(p):
            continue
        if p not in d:
            probs.append('only on main (missing from dev-test): ' + p)
        elif p not in m:
            probs.append('only on dev-test (not on main): ' + p)
        elif m[p] != d[p]:
            probs.append('different from main: ' + p)
    for line in git('status', '--porcelain', '-z', '--untracked-files=all', binary=True).decode().split('\0'):
        p = line[3:]
        if p and not is_layer(p):
            probs.append('changed in the working folder, not committed: ' + p)
    return probs


def require_sync(what):
    probs = sync_problems()
    if probs:
        msg = ['main and dev-test do not match 1:1, so %s cannot start.' % what,
               'Run: python3 -I Dev/devtool.py sync   (brings main\'s latest into dev-test)', ''] + probs[:50]
        if len(probs) > 50:
            msg.append('... and %d more' % (len(probs) - 50))
        sys.exit('\n'.join(msg))


def cmd_sync_check():
    probs = sync_problems()
    if probs:
        print('NOT matching main (%d difference(s)):' % len(probs))
        print('\n'.join('  ' + p for p in probs))
        sys.exit(1)
    print('dev-test matches main 1:1 (main @ %s), apart from the workflow files: %s'
          % (git('rev-parse', '--short', MAIN), ', '.join(LAYER_PATHS)))


def cmd_sync():
    if git('status', '--porcelain'):
        sys.exit('commit your work first')
    fetch_main()
    git('merge', '--no-edit', MAIN)
    cmd_sync_check()


# ---------- tasks ----------

def task_dir(tid, must_exist=True):
    d = os.path.join(TASKS, safe_name(tid))
    if must_exist and not os.path.isdir(d):
        sys.exit('no such task: %s (see: python3 -I Dev/devtool.py status)' % tid)
    return d


def get_status(tid):
    p = os.path.join(task_dir(tid), 'STATUS')
    return open(p).read().strip() if os.path.exists(p) else 'in-development'


def set_status(tid, st):
    assert st in STATUSES, st
    with open(os.path.join(task_dir(tid), 'STATUS'), 'w') as f:
        f.write(st + '\n')
    with open(os.path.join(task_dir(tid), 'HISTORY.txt'), 'a') as f:
        f.write('%s  %s\n' % (now_iso(), st))


def task_files(tid):
    src = os.path.join(task_dir(tid), 'files')
    return sorted(os.path.relpath(os.path.join(r, f), src).replace(os.sep, '/') for r, _, fs in os.walk(src) for f in fs)


def base_dir(tid):
    return os.path.join(task_dir(tid), 'base')


def main_blob(path):
    """main's copy of a project file as bytes, or None when main has no such file."""
    r = subprocess.run(['git', 'show', '%s:%s' % (MAIN, path)], cwd=ROOT, capture_output=True)
    return r.stdout if r.returncode == 0 else None


def read_bytes(p):
    with open(p, 'rb') as f:
        return f.read()


def write_bytes(p, data):
    os.makedirs(os.path.dirname(p), exist_ok=True)
    with open(p, 'wb') as f:
        f.write(data)


def start_sha(tid):
    m = re.search(r'^main at start: (\w+)', open(os.path.join(task_dir(tid), 'TASK.md'), encoding='utf-8').read(), re.M)
    return m.group(1) if m else None


def base_blob(tid, path):
    """The copy of `path` the task started from. Tasks made before base/ existed fall back to main as it was when
    the task started (TASK.md, 'main at start')."""
    b = os.path.join(base_dir(tid), path)
    if os.path.isfile(b):
        return read_bytes(b)
    if os.path.isfile(os.path.join(base_dir(tid), path + '.new')):
        return None  # the task created this file
    sha = start_sha(tid)
    if sha:
        r = subprocess.run(['git', 'show', '%s:%s' % (sha, path)], cwd=ROOT, capture_output=True)
        return r.stdout if r.returncode == 0 else None
    return main_blob(path)


def set_base(tid, path, data):
    b = os.path.join(base_dir(tid), path)
    for old in (b, b + '.new'):
        if os.path.exists(old):
            os.remove(old)
    if data is None:
        write_bytes(b + '.new', b'')  # marker: not on main when it was checked out
    else:
        write_bytes(b, data)


CONFLICT = re.compile(rb'^(<<<<<<< |>>>>>>> )', re.M)


def merge3(mine, base, theirs, labels=('task', 'base', 'main')):
    """Three-way merge of whole files (bytes). Returns (merged bytes, conflict count); conflict count -1 means it
    could not be merged line by line at all (binary file, or the file was created or deleted on one side)."""
    if base == theirs or mine == theirs:
        return mine, 0
    if mine == base:
        return theirs, 0
    if base is None or theirs is None or mine is None or any(b'\0' in x for x in (mine, base, theirs)):
        return mine, -1
    tmp = os.path.join(DEV, '.merge')
    os.makedirs(tmp, exist_ok=True)
    try:
        paths = []
        for n, data in zip(('mine', 'base', 'theirs'), (mine, base, theirs)):
            paths.append(os.path.join(tmp, n))
            write_bytes(paths[-1], data)
        r = subprocess.run(['git', 'merge-file', '-p', '-L', labels[0], '-L', labels[1], '-L', labels[2]] + paths,
                           cwd=ROOT, capture_output=True)
        if r.returncode < 0 or r.returncode > 127:
            return mine, -1
        return r.stdout, r.returncode
    finally:
        shutil.rmtree(tmp, ignore_errors=True)


def refresh(tid, quiet=False):
    """Merge main's newer changes into the task's copies. Returns (changed files, conflict files)."""
    changed, conflicts = [], []
    for p in task_files(tid):
        dst = os.path.join(task_dir(tid), 'files', p)
        base, main, mine = base_blob(tid, p), main_blob(p), read_bytes(dst)
        if base == main:
            continue
        merged, n = merge3(mine, base, main, ('this task', 'main when the task started', 'main now'))
        if n == -1:
            conflicts.append(p + ' (cannot be merged line by line: created, deleted or binary on one side)')
            continue
        if merged != mine:
            write_bytes(dst, merged)
            changed.append(p)
        set_base(tid, p, main)
        if n:
            conflicts.append('%s (%d place(s) marked <<<<<<< ... >>>>>>>)' % (p, n))
    if (changed or conflicts) and get_status(tid) != 'in-development':
        set_status(tid, 'in-development')
    if changed or conflicts:
        with open(os.path.join(task_dir(tid), 'HISTORY.txt'), 'a') as f:
            f.write('%s  refreshed from main %s: merged %s%s\n' % (now_iso(), git('rev-parse', '--short', MAIN),
                    ', '.join(changed) or 'nothing', ('; CONFLICTS: ' + ', '.join(conflicts)) if conflicts else ''))
    if not quiet:
        if not changed and not conflicts:
            print('%s is up to date with main' % tid)
        for p in changed:
            print('merged main\'s newer lines into: %s' % p)
        for c in conflicts:
            print('CONFLICT, fix by hand in Dev/tasks/%s/files/: %s' % (tid, c))
    return changed, conflicts


def marked_conflicts(tid):
    return [p for p in task_files(tid) if CONFLICT.search(read_bytes(os.path.join(task_dir(tid), 'files', p)))]


def cmd_refresh(tid):
    require_sync('a refresh')
    changed, conflicts = refresh(tid)
    if conflicts:
        sys.exit('fix the conflicts above (keep both changes where they make sense), log the fix, then run ready again')
    if changed:
        print('the task changed, so it needs testing again: python3 -I Dev/devtool.py ready %s' % tid)


TASK_TEMPLATE = """# {tid}

Idea: {idea}
Started: {when}
main at start: {sha}

## Layers (bottom to top: finish each before the next)
- [ ] 1. Data / backend: source tables (data/csv), meta_extra.json, generator scripts (scripts/)
- [ ] 2. Middle: generated payloads rebuilt from layer 1, engine code (site/shared/engine, search, render)
- [ ] 3. Frontend: screens, layout and styles (site/index.html, site/desktop, site/mobile)

Mark a layer "n/a" if the task does not touch it.

Design change: no
(write "yes" if the task changes how a screen looks on purpose: a new layout, colours, spacing or motion; the UI Reviewer
then looks at every changed screen's pictures, not only the ones its checks flag)

## Files in this task
Working copies live in `files/`, at their repository path (files/site/desktop/app.js = site/desktop/app.js).
`base/` keeps main's copy of each file as it was at checkout, so main's later changes can be merged in (refresh).

## Expected result (what the owner should see)
-

## Task-specific tests the Tester should add
-
"""


def cmd_new(tid, idea):
    require_sync('a new task')
    tid = safe_name(tid)
    d = task_dir(tid, must_exist=False)
    if os.path.exists(d):
        sys.exit('task already exists: ' + tid)
    os.makedirs(os.path.join(d, 'files'))
    sha = git('rev-parse', '--short', MAIN)
    with open(os.path.join(d, 'TASK.md'), 'w') as f:
        f.write(TASK_TEMPLATE.format(tid=tid, idea=idea, when=now_iso(), sha=sha))
    set_status(tid, 'in-development')
    print('created Dev/tasks/%s (main %s)' % (tid, sha))


def cmd_checkout(tid, paths):
    require_sync('development')
    d = task_dir(tid)
    for p in paths:
        p = p.strip('/').replace('\\', '/')
        if is_layer(p) or '..' in p.split('/'):
            sys.exit('not a project file: ' + p)
        dst = os.path.join(d, 'files', p)
        if os.path.exists(dst):
            print('already in task, kept as is:', p); continue
        os.makedirs(os.path.dirname(dst), exist_ok=True)
        src = os.path.join(ROOT, p)
        if os.path.isfile(src):
            shutil.copyfile(src, dst)
            set_base(tid, p, read_bytes(src))
            print('copied: %s' % p)
        else:
            open(dst, 'wb').close()
            set_base(tid, p, None)
            print('new file (not in the project yet): %s' % p)
    if get_status(tid) != 'in-development':
        set_status(tid, 'in-development')


def copy_project(dst):
    for p in STAGE_PATHS:
        shutil.copytree(os.path.join(ROOT, p), os.path.join(dst, p), ignore=shutil.ignore_patterns('__pycache__', 'node_modules'))


def overlay(files_dir, dst):
    changed = []
    for r, _, fs in os.walk(files_dir):
        for f in fs:
            rel = os.path.relpath(os.path.join(r, f), files_dir).replace(os.sep, '/')
            os.makedirs(os.path.dirname(os.path.join(dst, rel)), exist_ok=True)
            shutil.copyfile(os.path.join(r, f), os.path.join(dst, rel))
            changed.append(rel)
    return sorted(changed)


def build_stage(files_dir, label):
    """Test/staging/<label>/: the project's files on dev-test (identical to main) with the task's files on top.
    Kept after a run so the owner can preview it; ignored by git; replaced by the next run."""
    stage = os.path.join(STAGING, safe_name(label))
    shutil.rmtree(stage, ignore_errors=True)
    os.makedirs(stage)
    copy_project(stage)
    return stage, (overlay(files_dir, stage) if files_dir else [])


def cmd_build(tid, script, args):
    """Run a generator (python or node) in a scratch copy under Dev/.build; files it changes are kept in the task."""
    require_sync('development')
    files = os.path.join(task_dir(tid), 'files')
    work = os.path.join(DEV, '.build')
    shutil.rmtree(work, ignore_errors=True)
    stage, before = os.path.join(work, 'run'), os.path.join(work, 'before')
    os.makedirs(stage)
    kept = []
    try:
        copy_project(stage)
        overlay(files, stage)
        shutil.copytree(stage, before)
        script = script.strip('/')
        runner = {'.py': [sys.executable, '-I'], '.js': ['node'], '.cjs': ['node'], '.mjs': ['node']}.get(os.path.splitext(script)[1])
        if not runner:
            sys.exit('unknown script type: ' + script)
        r = subprocess.run(runner + [os.path.join(stage, script)] + list(args), cwd=stage)  # repository root of the copy
        if r.returncode:
            sys.exit('the script failed; nothing was copied into the task')
        for p in STAGE_PATHS:
            for d, _, fs in os.walk(os.path.join(stage, p)):
                if '__pycache__' in d or 'node_modules' in d:
                    continue
                for f in fs:
                    rel = os.path.relpath(os.path.join(d, f), stage).replace(os.sep, '/')
                    old = os.path.join(before, rel)
                    if not os.path.exists(old) or not filecmp.cmp(old, os.path.join(d, f), shallow=False):
                        dst = os.path.join(files, rel)
                        if not os.path.exists(dst):
                            src = os.path.join(ROOT, rel)
                            set_base(tid, rel, read_bytes(src) if os.path.isfile(src) else None)
                        os.makedirs(os.path.dirname(dst), exist_ok=True)
                        shutil.copyfile(os.path.join(d, f), dst)
                        kept.append(rel)
        print('kept in the task: %s' % (', '.join(kept) or 'nothing changed'))
    finally:
        shutil.rmtree(work, ignore_errors=True)
    if kept and get_status(tid) != 'in-development':
        set_status(tid, 'in-development')


def cmd_log(tid, dev, summary):
    task_dir(tid)
    os.makedirs(LOGS, exist_ok=True)
    name = '%s_%s.txt' % (safe_name(dev), stamp())
    files = task_files(tid)
    body = ['Developer: ' + dev, 'Task: ' + tid, 'Time: ' + now_iso(), 'Status: ' + get_status(tid), '',
            'Summary:', summary, '', 'Files in the task (%d):' % len(files)] + ['  ' + f for f in files]
    open(os.path.join(LOGS, name), 'w').write('\n'.join(body) + '\n')
    print('wrote Dev/logs/' + name)


def dev_logs_for(tid):
    if not os.path.isdir(LOGS):
        return []
    return sorted(f for f in os.listdir(LOGS) if f.endswith('.txt')
                  and ('Task: %s\n' % tid) in open(os.path.join(LOGS, f), encoding='utf-8').read())


def section(md, title):
    m = re.search(r'## %s.*?\n(.*?)(?=\n## |\Z)' % re.escape(title), md, re.S)
    v = m.group(1).strip() if m else ''
    return v if v.strip('- \n') else ''


def cmd_ready(tid):
    require_sync('the hand-over to testing')
    d = task_dir(tid)
    files = task_files(tid)
    if not files:
        sys.exit('the task has no files yet')
    changed, conflicts = refresh(tid)
    if conflicts:
        sys.exit('main changed the same lines as this task: fix the conflicts above, log the fix, then run ready again')
    marked = marked_conflicts(tid)
    if marked:
        sys.exit('conflict markers (<<<<<<< / >>>>>>>) are still in: %s; fix them first' % ', '.join(marked))
    md = open(os.path.join(d, 'TASK.md'), encoding='utf-8').read()
    hand = ['# Hand-over to testing: ' + tid, '', 'Time: ' + now_iso(), 'main: ' + git('rev-parse', '--short', MAIN), '',
            '## Expected result', section(md, 'Expected result') or '(not filled in)', '',
            '## Tests asked for', section(md, 'Task-specific tests') or '(none)', '',
            '## Files to test (%d)' % len(files)] + ['- `%s`' % f for f in files] + \
           ['', '## Development logs'] + (['- `Dev/logs/%s`' % f for f in dev_logs_for(tid)] or ['(none)'])
    open(os.path.join(d, 'HANDOVER.md'), 'w').write('\n'.join(hand) + '\n')
    set_status(tid, 'ready-for-test')
    print('wrote Dev/tasks/%s/HANDOVER.md; ready for the Tester: python3 -I Test/run_tests.py %s' % (tid, tid))


def last_report(tid):
    rep = os.path.join(TEST, 'reports')
    rs = sorted(f for f in os.listdir(rep) if f.startswith(tid + '_')) if os.path.isdir(rep) else []
    return rs[-1] if rs else None


def last_ui_review(tid):
    rs = sorted(f for f in os.listdir(UI_REVIEWS) if f.startswith(safe_name(tid) + '_') and f.endswith('.md')) \
        if os.path.isdir(UI_REVIEWS) else []
    return rs[-1] if rs else None


def cmd_ui_review(tid, verdict, summary):
    """Record the UI Reviewer's verdict (workflow.md Rule 7A). The reviewer's own report must already be in
    Test/ui-reviews/<task>_<time>.md; not-needed writes a short one itself."""
    if get_status(tid) != 'tests-passed':
        sys.exit('the UI review comes after the tests pass (status now: %s)' % get_status(tid))
    if verdict not in ('pass', 'fail', 'not-needed'):
        sys.exit('verdict must be pass, fail or not-needed')
    require_sync('the UI review')
    site_files = [f for f in task_files(tid) if f.startswith('site/')]
    if verdict == 'not-needed':
        if site_files:
            sys.exit('not-needed is only for a task that changes no file under site/ (this one changes %d)' % len(site_files))
        os.makedirs(UI_REVIEWS, exist_ok=True)
        name = '%s_%s.md' % (safe_name(tid), stamp())
        open(os.path.join(UI_REVIEWS, name), 'w', encoding='utf-8').write(
            '# UI review: %s\n\nTime: %s\nVerdict: **not needed** (no file under site/ changed)\nNote: %s\n' % (tid, now_iso(), summary))
    else:
        name = last_ui_review(tid)
        if not name:
            sys.exit('no UI review report yet: the UI Reviewer writes Test/ui-reviews/%s_<date & time>.md first' % tid)
    with open(os.path.join(task_dir(tid), 'HISTORY.txt'), 'a') as f:
        f.write('%s  UI review %s: %s (Test/ui-reviews/%s)\n' % (now_iso(), verdict, summary, name))
    set_status(tid, 'ui-review-failed' if verdict == 'fail' else 'ui-review-passed')
    if verdict == 'fail':
        print('recorded: UI review failed (Test/ui-reviews/%s); back to the Developer' % name)
    else:
        print('recorded: UI review passed (Test/ui-reviews/%s); the owner can now confirm' % name)


def approval_entry(tid, who, message, batch=None):
    return ['=' * 72, 'Task: ' + tid, 'Time: ' + now_iso(), 'Confirmed by: ' + who] + \
        (['Batch approval (one message for %d tasks): %s' % (len(batch), ', '.join(batch))] if batch else []) + \
        ['Confirmation message:', '  ' + message.strip().replace('\n', '\n  '),
         'Passing test report: Test/reports/%s' % last_report(tid),
         'UI review: Test/ui-reviews/%s' % last_ui_review(tid), 'main at approval: ' + git('rev-parse', '--short', MAIN),
         'Files going to main:'] + ['  ' + f for f in task_files(tid)]


def write_approvals(entries):
    new = not os.path.exists(GOOD_TO_GO)
    with open(GOOD_TO_GO, 'a', encoding='utf-8') as f:
        if new:
            f.write('Good to go: the owner\'s confirmations that a tested task may go to main.\n'
                    'One entry per task, newest last. Written by: python3 -I Dev/devtool.py approve (or approve-batch)\n')
        for e in entries:
            f.write('\n'.join(e) + '\n')


def cmd_approve(tid, who, message):
    if get_status(tid) != 'ui-review-passed':
        sys.exit('only a task whose tests and UI review passed can be approved (now: %s)' % get_status(tid))
    require_sync('approval')
    write_approvals([approval_entry(tid, who, message)])
    set_status(tid, 'approved')
    print('recorded in Test/Good-to-go.txt; next: python3 -I Dev/devtool.py promote %s' % tid)


def cmd_approve_batch(who, message, tids):
    """One owner message that confirms every task in a listed batch (workflow.md Rule 8). All or nothing."""
    tids = [safe_name(t) for t in tids]
    if len(set(tids)) != len(tids):
        sys.exit('a task is listed twice')
    not_ready = ['%s (%s)' % (t, get_status(t)) for t in tids if get_status(t) != 'ui-review-passed']
    if not_ready:
        sys.exit('nothing recorded: every task in the batch must have passed its tests and UI review. Not ready: '
                 + ', '.join(not_ready))
    require_sync('approval')
    write_approvals([approval_entry(t, who, message, batch=tids) for t in tids])
    for t in tids:
        set_status(t, 'approved')
    print('recorded %d entries in Test/Good-to-go.txt; next: python3 -I Dev/devtool.py promote %s' % (len(tids), ' '.join(tids)))


def combine(tids):
    """Lay the tasks' files on top of main in order, merging line by line where main or an earlier task in the list
    changed the same file since the task started. Returns ({path: bytes}, merged paths, conflicts)."""
    out, merged, conflicts = {}, [], []
    for t in tids:
        for p in task_files(t):
            mine = read_bytes(os.path.join(task_dir(t), 'files', p))
            base = base_blob(t, p)
            current = out[p] if p in out else main_blob(p)
            if current == base:
                out[p] = mine
                continue
            res, n = merge3(mine, base, current, (t, 'where %s started' % t, 'main + earlier tasks'))
            if n:
                conflicts.append('%s: %s and %s' % (p, t, 'main or an earlier task in the list') + (' (not mergeable line by line)' if n < 0 else ' changed the same lines'))
            else:
                out[p] = res
                if res != mine:
                    merged.append('%s (%s)' % (p, t))
    return out, merged, conflicts


def cmd_promote(tids):
    """Make branch promote/<task> (or promote/batch-<time>) from main holding only the tasks' files (no Dev/ or Test/).
    If main or an earlier task in the list changed one of the same files since a task started, the newer lines are
    merged in (never overwritten) and the shared tests run again on the combined result before the branch is made."""
    tids = [safe_name(t) for t in tids]
    if len(set(tids)) != len(tids):
        sys.exit('a task is listed twice')
    gtg = open(GOOD_TO_GO, encoding='utf-8').read() if os.path.exists(GOOD_TO_GO) else ''
    for t in tids:
        if get_status(t) != 'approved':
            sys.exit('promote needs the owner\'s approval first (%s status now: %s)' % (t, get_status(t)))
        if ('Task: %s\n' % t) not in gtg:
            sys.exit('no confirmation for %s in Test/Good-to-go.txt' % t)
        if marked_conflicts(t):
            sys.exit('%s still has conflict markers in: %s' % (t, ', '.join(marked_conflicts(t))))
    if git('status', '--porcelain'):
        sys.exit('commit your work first')
    require_sync('promotion')
    files, merged, conflicts = combine(tids)
    if conflicts:
        sys.exit('nothing promoted: these files were changed on the same lines by more than one side:\n  '
                 + '\n  '.join(conflicts) + '\nRefresh the later task (python3 -I Dev/devtool.py refresh <task>), fix it, '
                 'and take it through testing, UI review and the owner\'s confirmation again.')
    label = tids[0] if len(tids) == 1 else 'batch-' + stamp()
    tmp = os.path.join(DEV, '.promote')
    shutil.rmtree(tmp, ignore_errors=True)
    for p, data in files.items():  # the files must survive the branch switch
        write_bytes(os.path.join(tmp, p), data)
    if merged:
        print('merged newer lines from main or an earlier task into: ' + ', '.join(merged))
        print('running the shared tests on the combined result ...')
        sys.path.insert(0, TEST)
        import run_tests  # noqa: E402 (Test/run_tests.py imports this file, so only here)
        if not run_tests.run_combined(tmp, label if len(tids) == 1 else 'batch'):
            shutil.rmtree(tmp, ignore_errors=True)
            sys.exit('nothing promoted: a shared test failed on the combined result (see the newest Test/logs/ and '
                     'Test/reports/promote-*.md). Refresh the later task, fix it and test it again.')
    here = git('rev-parse', '--abbrev-ref', 'HEAD')
    branch = 'promote/' + label
    git('checkout', '-q', '-B', branch, MAIN)
    try:
        overlay(tmp, ROOT)
        git('add', '--', *sorted(files))
        git('commit', '-q', '-m', '%s (promoted from dev-test after tests, UI review and the owner\'s confirmation; '
            'see Test/Good-to-go.txt there)' % ', '.join(tids))
    finally:
        git('checkout', '-q', here)
        shutil.rmtree(tmp, ignore_errors=True)
    for t in tids:
        if merged:
            with open(os.path.join(task_dir(t), 'HISTORY.txt'), 'a') as f:
                f.write('%s  promoted in %s with merged lines: %s\n' % (now_iso(), branch, ', '.join(merged)))
        set_status(t, 'promoted')
    print('branch %s holds %d file(s) from %d task(s) on top of main; push it and open a PR into main'
          % (branch, len(files), len(tids)))


def cmd_status():
    if not os.path.isdir(TASKS):
        print('no tasks'); return
    for t in sorted(os.listdir(TASKS)):
        if os.path.isdir(os.path.join(TASKS, t)):
            print('%-40s %s' % (t, get_status(t)))


def cmd_overlap(tid, paths):
    """List the unfinished tasks that hold the same files as this task (or as the given paths), so the lead can set
    the working order (workflow.md Rule 15A)."""
    mine = set(p.replace(os.sep, '/') for p in paths) or set(task_files(tid))
    if not mine:
        sys.exit('%s has no files yet: name the files it will change' % tid)
    shared = busy = 0
    for t in sorted(os.listdir(TASKS)):
        if t == tid or not os.path.isdir(os.path.join(TASKS, t)) or get_status(t) == 'promoted':
            continue
        both = sorted(mine & set(task_files(t)))
        if both:
            shared += 1
            busy += get_status(t) not in ('ui-review-passed', 'approved')
            print('%s (%s): %s' % (t, get_status(t), ', '.join(both)))
    if busy:
        print('%d task(s) still being worked on share files with %s: the Web Designer goes first on those files' % (busy, tid))
    elif shared:
        print('only finished tasks waiting for the owner share files with %s: it can start; their lines are merged later' % tid)
    else:
        print('no shared files: %s can run at the same time as the others' % tid)


def main(a):
    if not a or a[0] in ('-h', '--help'):
        print(__doc__); return
    c, r = a[0], a[1:]
    if c == 'sync-check' and not r: cmd_sync_check()
    elif c == 'sync' and not r: cmd_sync()
    elif c == 'new' and len(r) == 2: cmd_new(*r)
    elif c == 'checkout' and len(r) >= 2: cmd_checkout(r[0], r[1:])
    elif c == 'build' and len(r) >= 2: cmd_build(r[0], r[1], r[2:])
    elif c == 'log' and len(r) == 3: cmd_log(*r)
    elif c == 'refresh' and len(r) == 1: cmd_refresh(*r)
    elif c == 'ready' and len(r) == 1: cmd_ready(*r)
    elif c == 'ui-review' and len(r) == 3: cmd_ui_review(*r)
    elif c == 'approve' and len(r) == 3: cmd_approve(*r)
    elif c == 'approve-batch' and len(r) >= 3: cmd_approve_batch(r[0], r[1], r[2:])
    elif c == 'promote' and len(r) >= 1: cmd_promote(r)
    elif c == 'overlap' and len(r) >= 1: cmd_overlap(r[0], r[1:])
    elif c == 'status' and not r: cmd_status()
    else: sys.exit(__doc__)


if __name__ == '__main__':
    main(sys.argv[1:])
