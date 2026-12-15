#!/usr/bin/env python3
"""Tester for the Dev & Testing layer (see Test/README.md).

Run from the repository root:
  python3 -I Test/run_tests.py                 test every task whose status is ready-for-test
  python3 -I Test/run_tests.py <task-id> ...   test these tasks (any status before approved)
  python3 -I Test/run_tests.py --baseline      test main as it is (no task), to check the tests themselves

For each task the Tester:
  1. builds a staging copy: the baseline (main) with the task's Dev/tasks/<id>/files laid on top;
  2. runs every shared test in Test/tests/ and the task's own tests in Test/tasks/<id>/;
  3. writes Test/logs/<test name>_<date & time>.txt for every failed test,
     and Test/reports/<task>_<date & time>.md for the whole run;
  4. sets the task's status to tests-passed or tests-failed.
Exit code 1 if any task failed.
"""
import datetime, importlib.util, os, shutil, subprocess, sys, tempfile, traceback

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
TEST = os.path.join(ROOT, 'Test')
LOGS = os.path.join(TEST, 'logs')
REPORTS = os.path.join(TEST, 'reports')
sys.path.insert(0, os.path.join(ROOT, 'Dev'))
import devtool  # noqa: E402

# What the staging copy needs from the baseline. data/ outside data/csv is not in git.
STAGE_PATHS = ['site', 'data/csv', 'scripts']


class Skip(Exception):
    """A test raises Skip('why') when it cannot run here (for example no browser)."""


def stamp():
    return datetime.datetime.now().astimezone().strftime('%Y-%m-%d_%H-%M-%S')


def build_stage(files_dir):
    """Baseline tree from git (main), then the task's files on top. Returns (stage dir, changed paths)."""
    base = devtool.baseline_ref()
    stage = tempfile.mkdtemp(prefix='wme_stage_')
    arch = subprocess.run(['git', 'archive', base] + STAGE_PATHS, cwd=ROOT, capture_output=True, check=True).stdout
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


def load_tests(task_id):
    dirs = [os.path.join(TEST, 'tests')]
    if task_id:
        dirs.append(os.path.join(TEST, 'tasks', task_id))
    out = []
    for d in dirs:
        if not os.path.isdir(d):
            continue
        for f in sorted(os.listdir(d)):
            if f.startswith('test_') and f.endswith('.py'):
                spec = importlib.util.spec_from_file_location('t_' + f[:-3] + '_' + str(len(out)), os.path.join(d, f))
                m = importlib.util.module_from_spec(spec)
                m.Skip, m.ROOT, m.BASELINE_REF = Skip, ROOT, devtool.baseline_ref()
                spec.loader.exec_module(m)
                out.append((f[:-3], os.path.relpath(os.path.join(d, f), ROOT), m))
    return out


def write_fail_log(test, task, src, problems, when):
    os.makedirs(LOGS, exist_ok=True)
    name = '%s_%s.txt' % (test, when)
    body = ['Test: ' + test, 'Test file: ' + src, 'Task: ' + task, 'Time: ' + when, 'Result: FAILED', '',
            'Problems (%d):' % len(problems)] + ['- ' + p for p in problems]
    open(os.path.join(LOGS, name), 'w').write('\n'.join(body) + '\n')
    return 'Test/logs/' + name


def run_task(task_id):
    label = task_id or 'baseline'
    files_dir = os.path.join(devtool.task_dir(task_id), 'files') if task_id else None
    when = stamp()
    stage, changed = build_stage(files_dir)
    results = []
    try:
        for name, src, m in load_tests(task_id):
            t0 = datetime.datetime.now()
            try:
                problems = list(m.run(stage, changed) or [])
                res = 'FAILED' if problems else 'passed'
            except Skip as e:
                problems, res = [], 'skipped: %s' % e
            except Exception:
                problems, res = ['the test itself crashed:\n' + traceback.format_exc()], 'FAILED'
            secs = (datetime.datetime.now() - t0).total_seconds()
            log = write_fail_log(name, label, src, problems, when) if problems else ''
            results.append((name, res, secs, len(problems), log))
            print('  %-28s %-10s %5.1fs %s' % (name, res, secs, log))
    finally:
        shutil.rmtree(stage, ignore_errors=True)
    failed = [r for r in results if r[1] == 'FAILED']
    os.makedirs(REPORTS, exist_ok=True)
    rep = ['# Test run: %s' % label, '', 'Time: %s' % when, 'Baseline: %s' % devtool.baseline_ref(),
           'Result: **%s**' % ('FAILED (%d of %d tests)' % (len(failed), len(results)) if failed else 'all passed'), '',
           'Changed files tested (%d):' % len(changed)] + ['- `%s`' % c for c in changed] + \
          ['', '| Test | Result | Problems | Seconds | Log |', '|---|---|---|---|---|'] + \
          ['| %s | %s | %d | %.1f | %s |' % (n, r, p, s, ('`%s`' % l) if l else '') for n, r, s, p, l in results]
    rp = os.path.join(REPORTS, '%s_%s.md' % (label, when))
    open(rp, 'w').write('\n'.join(rep) + '\n')
    print('  report: Test/reports/%s' % os.path.basename(rp))
    if task_id:
        devtool.set_status(task_id, 'tests-failed' if failed else 'tests-passed')
    return not failed


def main(a):
    if a and a[0] in ('-h', '--help'):
        print(__doc__); return 0
    if a == ['--baseline']:
        todo = [None]
    elif a:
        todo = a
        for t in todo:
            if devtool.get_status(t) in ('approved', 'promoted'):
                sys.exit('%s is already %s; start a new task for further changes' % (t, devtool.get_status(t)))
    else:
        todo = [t for t in sorted(os.listdir(devtool.TASKS)) if os.path.isdir(os.path.join(devtool.TASKS, t))
                and devtool.get_status(t) == 'ready-for-test'] if os.path.isdir(devtool.TASKS) else []
        if not todo:
            print('no task is ready-for-test'); return 0
    ok = True
    for t in todo:
        print('Testing %s' % (t or 'baseline (main)'))
        ok = run_task(t) and ok
    return 0 if ok else 1


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
