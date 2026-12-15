#!/usr/bin/env python3
"""Developer tool for the Dev & Testing layer (see Dev/README.md).

Run from the repository root:
  python3 -I Dev/devtool.py new <task-id> "<one-line idea>"      start a task folder
  python3 -I Dev/devtool.py checkout <task-id> <repo/path> ...    copy files from the baseline into the task
  python3 -I Dev/devtool.py log <task-id> <dev-name> "<summary>"  write Dev/logs/<dev-name>_<date & time>.txt
  python3 -I Dev/devtool.py build <task-id> <script> [args]     run a generator on main + the task's files and
                                                                 keep every file it changed in the task
  python3 -I Dev/devtool.py ready <task-id>                       hand the task to the Tester
  python3 -I Dev/devtool.py approve <task-id> "<who/where>"       record the owner's go-ahead (after tests pass)
  python3 -I Dev/devtool.py promote <task-id>                     copy the task's files into a branch cut from main
  python3 -I Dev/devtool.py status                                list every task and its status

Statuses, in order: in-development -> ready-for-test -> tests-failed | tests-passed -> approved -> promoted.
A failed task goes back to in-development when the developer changes it.
"""
import datetime, filecmp, os, re, shutil, subprocess, sys, tempfile

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
DEV = os.path.join(ROOT, 'Dev')
TASKS = os.path.join(DEV, 'tasks')
LOGS = os.path.join(DEV, 'logs')
STATUSES = ['in-development', 'ready-for-test', 'tests-failed', 'tests-passed', 'approved', 'promoted']
# What a staging copy holds from the baseline. data/ outside data/csv is not in git.
STAGE_PATHS = ['site', 'data/csv', 'scripts']
# Workspace folders that never go to main.
LAYER_DIRS = ('Dev/', 'Test/', '.claude/', '.github/workflows/dev-tests.yml', 'CLAUDE.md')


def stamp():
    return datetime.datetime.now().astimezone().strftime('%Y-%m-%d_%H-%M-%S')


def now_iso():
    return datetime.datetime.now().astimezone().isoformat(timespec='seconds')


def safe_name(s):
    s = re.sub(r'[^A-Za-z0-9._-]+', '-', s.strip()).strip('-')
    if not s:
        sys.exit('name is empty after removing unsafe characters')
    return s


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


def baseline_ref():
    """main as the remote knows it, else local main."""
    for ref in ('origin/main', 'main'):
        if subprocess.run(['git', 'rev-parse', '--verify', '-q', ref], cwd=ROOT, capture_output=True).returncode == 0:
            return ref
    sys.exit('cannot find main or origin/main; run: git fetch origin main')


TASK_TEMPLATE = """# {tid}

Idea: {idea}
Started: {when}
Baseline: {base} @ {sha}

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
    tid = safe_name(tid)
    d = task_dir(tid, must_exist=False)
    if os.path.exists(d):
        sys.exit('task already exists: ' + tid)
    os.makedirs(os.path.join(d, 'files'))
    base = baseline_ref()
    sha = subprocess.run(['git', 'rev-parse', '--short', base], cwd=ROOT, capture_output=True, text=True).stdout.strip()
    with open(os.path.join(d, 'TASK.md'), 'w') as f:
        f.write(TASK_TEMPLATE.format(tid=tid, idea=idea, when=now_iso(), base=base, sha=sha))
    with open(os.path.join(d, 'BASELINE'), 'w') as f:
        f.write(sha + '\n')
    set_status(tid, 'in-development')
    print('created Dev/tasks/%s (baseline %s %s)' % (tid, base, sha))


def cmd_checkout(tid, paths):
    d = task_dir(tid)
    base = baseline_ref()
    for p in paths:
        p = p.strip('/').replace('\\', '/')
        if p.startswith(LAYER_DIRS) or '..' in p.split('/'):
            sys.exit('not a project file: ' + p)
        dst = os.path.join(d, 'files', p)
        if os.path.exists(dst):
            print('already in task, kept as is:', p); continue
        os.makedirs(os.path.dirname(dst), exist_ok=True)
        r = subprocess.run(['git', 'show', '%s:%s' % (base, p)], cwd=ROOT, capture_output=True)
        if r.returncode == 0:
            open(dst, 'wb').write(r.stdout)
            print('copied from %s: %s' % (base, p))
        else:
            open(dst, 'wb').close()
            print('new file (not on main): %s' % p)
    if get_status(tid) != 'in-development':
        set_status(tid, 'in-development')


def build_stage(files_dir):
    """Temporary folder: the baseline (main) from git, then the task's files on top. Returns (folder, changed paths)."""
    stage = tempfile.mkdtemp(prefix='wme_stage_')
    arch = subprocess.run(['git', 'archive', baseline_ref()] + STAGE_PATHS, cwd=ROOT, capture_output=True, check=True).stdout
    subprocess.run(['tar', '-x', '-C', stage], input=arch, check=True)
    changed = []
    if files_dir:
        for r, _, fs in os.walk(files_dir):
            for f in fs:
                rel = os.path.relpath(os.path.join(r, f), files_dir).replace(os.sep, '/')
                dst = os.path.join(stage, rel)
                os.makedirs(os.path.dirname(dst), exist_ok=True)
                shutil.copyfile(os.path.join(r, f), dst)
                changed.append(rel)
    return stage, sorted(changed)


def cmd_build(tid, script, args):
    """Run a generator (python or node) inside a staging copy; files it changes are copied into the task."""
    files = os.path.join(task_dir(tid), 'files')
    stage, _ = build_stage(files)
    before = tempfile.mkdtemp(prefix='wme_before_')
    try:
        for p in STAGE_PATHS:
            shutil.copytree(os.path.join(stage, p), os.path.join(before, p))
        script = script.strip('/')
        runner = {'.py': [sys.executable, '-I'], '.js': ['node'], '.cjs': ['node'], '.mjs': ['node']}.get(os.path.splitext(script)[1])
        if not runner:
            sys.exit('unknown script type: ' + script)
        r = subprocess.run(runner + [os.path.join(stage, script)] + list(args), cwd=stage)  # repository root of the copy
        if r.returncode:
            sys.exit('the script failed; nothing was copied into the task')
        kept = []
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
        shutil.rmtree(stage, ignore_errors=True)
        shutil.rmtree(before, ignore_errors=True)
    if kept and get_status(tid) != 'in-development':
        set_status(tid, 'in-development')


def cmd_log(tid, dev, summary):
    d = task_dir(tid)
    os.makedirs(LOGS, exist_ok=True)
    name = '%s_%s.txt' % (safe_name(dev), stamp())
    files = sorted(os.path.relpath(os.path.join(r, f), os.path.join(d, 'files'))
                   for r, _, fs in os.walk(os.path.join(d, 'files')) for f in fs)
    body = ['Developer: ' + dev, 'Task: ' + tid, 'Time: ' + now_iso(), 'Status: ' + get_status(tid), '',
            'Summary:', summary, '', 'Files in the task (%d):' % len(files)] + ['  ' + f for f in files]
    open(os.path.join(LOGS, name), 'w').write('\n'.join(body) + '\n')
    print('wrote Dev/logs/' + name)


def cmd_ready(tid):
    d = task_dir(tid)
    if not any(fs for _, _, fs in os.walk(os.path.join(d, 'files'))):
        sys.exit('the task has no files yet')
    set_status(tid, 'ready-for-test')
    print('%s is ready for the Tester: python3 -I Test/run_tests.py %s' % (tid, tid))


def cmd_approve(tid, who):
    if get_status(tid) != 'tests-passed':
        sys.exit('only a task whose tests passed can be approved (now: %s)' % get_status(tid))
    with open(os.path.join(task_dir(tid), 'APPROVAL.txt'), 'w') as f:
        f.write('Approved by: %s\nTime: %s\n' % (who, now_iso()))
    set_status(tid, 'approved')
    print('approved; next: python3 -I Dev/devtool.py promote %s' % tid)


def git(*a, check=True):
    r = subprocess.run(['git'] + list(a), cwd=ROOT, capture_output=True, text=True)
    if check and r.returncode:
        sys.exit('git %s failed:\n%s' % (' '.join(a), r.stderr))
    return r.stdout.strip()


def cmd_promote(tid):
    """Make branch promote/<task> from main holding only the task's files (no Dev/ or Test/)."""
    if get_status(tid) != 'approved':
        sys.exit('promote needs the owner\'s approval first (status now: %s)' % get_status(tid))
    if git('status', '--porcelain'):
        sys.exit('commit or stash your changes first')
    d = task_dir(tid)
    src = os.path.join(d, 'files')
    files = sorted(os.path.relpath(os.path.join(r, f), src) for r, _, fs in os.walk(src) for f in fs)
    base = baseline_ref()
    here = git('rev-parse', '--abbrev-ref', 'HEAD')
    branch = 'promote/' + safe_name(tid)
    tmp = os.path.join(ROOT, '.promote_tmp')
    shutil.rmtree(tmp, ignore_errors=True)
    shutil.copytree(src, tmp)  # the files must survive the branch switch
    git('checkout', '-B', branch, base)
    try:
        for f in files:
            dst = os.path.join(ROOT, f)
            os.makedirs(os.path.dirname(dst), exist_ok=True)
            shutil.copyfile(os.path.join(tmp, f), dst)
        git('add', '--', *files)
        git('commit', '-m', '%s (promoted from Dev/tasks/%s after tests passed)' % (tid, tid))
    finally:
        shutil.rmtree(tmp, ignore_errors=True)
        git('checkout', here)
    set_status(tid, 'promoted')
    print('branch %s holds %d file(s) on top of %s; push it and open a PR into main' % (branch, len(files), base))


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
    if c == 'new' and len(r) == 2: cmd_new(*r)
    elif c == 'checkout' and len(r) >= 2: cmd_checkout(r[0], r[1:])
    elif c == 'log' and len(r) == 3: cmd_log(*r)
    elif c == 'build' and len(r) >= 2: cmd_build(r[0], r[1], r[2:])
    elif c == 'ready' and len(r) == 1: cmd_ready(*r)
    elif c == 'approve' and len(r) == 2: cmd_approve(*r)
    elif c == 'promote' and len(r) == 1: cmd_promote(*r)
    elif c == 'status' and not r: cmd_status()
    else: sys.exit(__doc__)


if __name__ == '__main__':
    main(sys.argv[1:])
