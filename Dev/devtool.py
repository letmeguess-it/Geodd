#!/usr/bin/env python3
"""Developer tool for the dev-test branch (see Dev/README.md).

Run from the repository root, on the dev-test branch:
  python3 -I Dev/devtool.py sync-check                            does dev-test match main 1:1? (every command below checks first)
  python3 -I Dev/devtool.py sync                                  bring main's latest commits into dev-test, then check again
  python3 -I Dev/devtool.py new <task-id> "<one-line idea>"       start a task folder
  python3 -I Dev/devtool.py checkout <task-id> <repo/path> ...    copy project files into the task
  python3 -I Dev/devtool.py build <task-id> <script> [args]       run a generator on the project + the task's files and
                                                                  keep every file it changed in the task
  python3 -I Dev/devtool.py log <task-id> <dev-name> "<summary>"  write Dev/logs/<dev-name>_<date & time>.txt
  python3 -I Dev/devtool.py ready <task-id>                       write the hand-over file and pass the task to the Tester
  python3 -I Dev/devtool.py ui-review <task-id> pass|fail|not-needed "<summary>"
                                                                  record the UI Reviewer's verdict (after the tests pass;
                                                                  not-needed only when no file under site/ changed)
  python3 -I Dev/devtool.py approve <task-id> "<owner>" "<owner's confirmation message>"
                                                                  record the go-ahead in Test/Good-to-go.txt (tests and UI review must have passed)
  python3 -I Dev/devtool.py promote <task-id>                     copy the task's files into branch promote/<task-id> cut from main
  python3 -I Dev/devtool.py status                                list every task and its status

Statuses, in order: in-development -> ready-for-test -> tests-failed | tests-passed
                   -> ui-review-failed | ui-review-passed -> approved -> promoted.
A failed task (tests or UI review) goes back to in-development when the developer changes it.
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


TASK_TEMPLATE = """# {tid}

Idea: {idea}
Started: {when}
main at start: {sha}

## Layers (bottom to top: finish each before the next)
- [ ] 1. Data / backend: source tables (data/csv), meta_extra.json, generator scripts (scripts/)
- [ ] 2. Middle: generated payloads rebuilt from layer 1, engine code (site/shared/engine, search, render)
- [ ] 3. Frontend: screens, layout and styles (site/index.html, site/desktop, site/mobile)

Mark a layer "n/a" if the task does not touch it.

## Files in this task
Working copies live in `files/`, at their repository path (files/site/desktop/app.js = site/desktop/app.js).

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
            print('copied: %s' % p)
        else:
            open(dst, 'wb').close()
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


def cmd_approve(tid, who, message):
    if get_status(tid) != 'ui-review-passed':
        sys.exit('only a task whose tests and UI review passed can be approved (now: %s)' % get_status(tid))
    require_sync('approval')
    entry = ['=' * 72, 'Task: ' + tid, 'Time: ' + now_iso(), 'Confirmed by: ' + who,
             'Confirmation message:', '  ' + message.strip().replace('\n', '\n  '),
             'Passing test report: Test/reports/%s' % last_report(tid),
             'UI review: Test/ui-reviews/%s' % last_ui_review(tid), 'main at approval: ' + git('rev-parse', '--short', MAIN),
             'Files going to main:'] + ['  ' + f for f in task_files(tid)]
    new = not os.path.exists(GOOD_TO_GO)
    with open(GOOD_TO_GO, 'a', encoding='utf-8') as f:
        if new:
            f.write('Good to go: the owner\'s confirmations that a tested task may go to main.\n'
                    'One entry per task, newest last. Written by: python3 -I Dev/devtool.py approve\n')
        f.write('\n'.join(entry) + '\n')
    set_status(tid, 'approved')
    print('recorded in Test/Good-to-go.txt; next: python3 -I Dev/devtool.py promote %s' % tid)


def cmd_promote(tid):
    """Make branch promote/<task> from main holding only the task's files (no Dev/ or Test/)."""
    if get_status(tid) != 'approved':
        sys.exit('promote needs the owner\'s approval first (status now: %s)' % get_status(tid))
    if not os.path.exists(GOOD_TO_GO) or ('Task: %s\n' % tid) not in open(GOOD_TO_GO, encoding='utf-8').read():
        sys.exit('no confirmation for %s in Test/Good-to-go.txt' % tid)
    if git('status', '--porcelain'):
        sys.exit('commit your work first')
    require_sync('promotion')
    files = task_files(tid)
    here = git('rev-parse', '--abbrev-ref', 'HEAD')
    branch = 'promote/' + safe_name(tid)
    tmp = os.path.join(DEV, '.promote')
    shutil.rmtree(tmp, ignore_errors=True)
    shutil.copytree(os.path.join(task_dir(tid), 'files'), tmp)  # the files must survive the branch switch
    git('checkout', '-q', '-B', branch, MAIN)
    try:
        overlay(tmp, ROOT)
        git('add', '--', *files)
        git('commit', '-q', '-m', '%s (promoted from dev-test after tests passed; see Test/Good-to-go.txt there)' % tid)
    finally:
        git('checkout', '-q', here)
        shutil.rmtree(tmp, ignore_errors=True)
    set_status(tid, 'promoted')
    print('branch %s holds %d file(s) on top of main; push it and open a PR into main' % (branch, len(files)))


def cmd_status():
    if not os.path.isdir(TASKS):
        print('no tasks'); return
    for t in sorted(os.listdir(TASKS)):
        if os.path.isdir(os.path.join(TASKS, t)):
            print('%-40s %s' % (t, get_status(t)))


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
    elif c == 'ready' and len(r) == 1: cmd_ready(*r)
    elif c == 'ui-review' and len(r) == 3: cmd_ui_review(*r)
    elif c == 'approve' and len(r) == 3: cmd_approve(*r)
    elif c == 'promote' and len(r) == 1: cmd_promote(*r)
    elif c == 'status' and not r: cmd_status()
    else: sys.exit(__doc__)


if __name__ == '__main__':
    main(sys.argv[1:])
