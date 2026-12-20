#!/usr/bin/env python3
"""Evidence for the UI Reviewer (workflow.md Rule 7A). Run from the repository root, on the dev-test branch:

  python3 -I Test/ui_review.py <task-id>

For a task whose tests passed, it:
  1. builds the task's test copy (Test/staging/<task>/) and a copy of main as it is (Test/staging/_main/);
  2. runs Impeccable's design detector (.claude/skills/impeccable/scripts/impeccable detect) on site/ in both
     copies and lists what the task adds (new findings), what it fixes, and what was already there;
  3. takes screenshots of both copies (desktop and phone, light and dark; Study, Look-alikes, Practice, Globe).

Everything goes into Test/ui-reviews/<task>_<date & time>/ (detector.md, detector.json, task/*.png, main/*.png;
screenshots are not committed). The UI Reviewer agent (.claude/agents/ui-reviewer.md) reads this evidence, runs
Impeccable's critique and audit on the changed files, writes its verdict to Test/ui-reviews/<task>_<date & time>.md
and records it with: python3 -I Dev/devtool.py ui-review <task-id> pass|fail "<summary>".
Impeccable's usage data is switched off for every call this script makes.
"""
import datetime, functools, http.server, json, os, shutil, socketserver, subprocess, sys, threading

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
TEST = os.path.join(ROOT, 'Test')
REVIEWS = os.path.join(TEST, 'ui-reviews')
LAUNCHER = os.path.join(ROOT, '.claude', 'skills', 'impeccable', 'scripts', 'impeccable')
sys.path.insert(0, os.path.join(ROOT, 'Dev'))
import devtool  # noqa: E402

UI_PREFIX = 'site/'  # a task with no file under site/ changes nothing a visitor sees
ENV = dict(os.environ, IMPECCABLE_NO_TELEMETRY='1', DO_NOT_TRACK='1')


def stamp():
    return datetime.datetime.now().astimezone().strftime('%Y-%m-%d_%H-%M-%S')


def detect(site_dir):
    """Impeccable's detector on one site/ folder: (findings, error)."""
    if os.name == 'nt':
        cmd = [LAUNCHER + '.cmd', 'detect', '--json', site_dir]
    else:
        cmd = ['sh', LAUNCHER, 'detect', '--json', site_dir]
    try:
        r = subprocess.run(cmd, capture_output=True, text=True, env=ENV, timeout=600)
    except Exception as e:
        return None, 'detector did not run: %s' % e
    try:
        out = json.loads(r.stdout or '[]')
    except ValueError:
        return None, 'detector gave no result (exit %d): %s' % (r.returncode, (r.stdout + r.stderr)[-1500:])
    for f in out:
        f['file'] = os.path.relpath(f.get('file', ''), os.path.dirname(site_dir)).replace(os.sep, '/')
    return out, None


def key(f):
    # line numbers move when a file is edited, so a finding is matched by its rule, file and snippet
    return (f.get('antipattern'), f.get('file'), (f.get('snippet') or '').strip())


def row(f):
    return '| %s | %s | `%s`%s | %s |' % (f.get('severity', '?'), f.get('name', f.get('antipattern')), f.get('file'),
                                          (':%s' % f['line']) if f.get('line') else '', (f.get('snippet') or '').replace('|', '\\|')[:160])


def table(title, items):
    head = ['## %s (%d)' % (title, len(items))]
    if not items:
        return head + ['None.', '']
    return head + ['| Severity | Rule | Where | What |', '|---|---|---|---|'] + [row(f) for f in items] + ['']


def shots(stage, out):
    """Serve stage/site on a local port and screenshot it with ui_shots.cjs: (file names, errors)."""
    node = shutil.which('node')
    if not node:
        return [], ['node is not installed: no screenshots']

    class Quiet(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a):
            pass
    srv = socketserver.ThreadingTCPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=os.path.join(stage, 'site')))
    srv.daemon_threads = True
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    env = dict(os.environ)
    groot = subprocess.run(['npm', 'root', '-g'], capture_output=True, text=True).stdout.strip() if shutil.which('npm') else ''
    env['NODE_PATH'] = os.pathsep.join(x for x in (env.get('NODE_PATH', ''), groot) if x)
    os.makedirs(out, exist_ok=True)
    try:
        r = subprocess.run([node, os.path.join(TEST, 'ui_shots.cjs'), 'http://127.0.0.1:%d/index.html' % srv.server_address[1], out],
                           capture_output=True, text=True, env=env, timeout=600)
    finally:
        srv.shutdown()
    if r.returncode == 3:
        return [], ['Playwright is not installed: no screenshots']
    try:
        res = json.loads(r.stdout.strip().splitlines()[-1])
        return res['shots'], res['errors']
    except Exception:
        return [], ['screenshot run gave no result: ' + (r.stdout + r.stderr)[-1500:]]


def main(a):
    if len(a) != 1 or a[0].startswith('-'):
        sys.exit(__doc__)
    tid = a[0]
    st = devtool.get_status(tid)
    if st != 'tests-passed':
        sys.exit('the UI review comes after the tests pass (status now: %s)' % st)
    devtool.require_sync('the UI review')
    files_dir = os.path.join(devtool.task_dir(tid), 'files')
    ui_files = [f for f in devtool.task_files(tid) if f.startswith(UI_PREFIX)]
    if not ui_files:
        print('no file under site/ changed: nothing a visitor sees. Record it with:\n'
              '  python3 -I Dev/devtool.py ui-review %s not-needed "no site files changed"' % tid)
        return
    when = stamp()
    out = os.path.join(REVIEWS, '%s_%s' % (devtool.safe_name(tid), when))
    os.makedirs(out)
    stage, _ = devtool.build_stage(files_dir, tid)
    base, _ = devtool.build_stage(None, '_main')

    print('detector: task copy ...')
    new_f, err_t = detect(os.path.join(stage, 'site'))
    print('detector: main ...')
    old_f, err_m = detect(os.path.join(base, 'site'))
    md = ['# Impeccable detector: %s' % tid, '', 'Time: %s' % when, 'main: %s' % devtool.git('rev-parse', '--short', devtool.MAIN),
          'Task files under site/ (%d):' % len(ui_files)] + ['- `%s`' % f for f in ui_files] + ['']
    if err_t or err_m:
        md += ['**Detector unavailable:** %s' % (err_t or err_m), '', 'Review from screenshots and source only, and say so in the verdict.', '']
        added = []
    else:
        ok, nk = {key(f) for f in old_f}, {key(f) for f in new_f}
        added = [f for f in new_f if key(f) not in ok]
        md += table('Added by this task', added) + table('Fixed by this task', [f for f in old_f if key(f) not in nk]) + \
            table('Already on main (not blocking)', [f for f in new_f if key(f) in ok])
        json.dump({'task': new_f, 'main': old_f, 'added': added}, open(os.path.join(out, 'detector.json'), 'w'), indent=1)

    print('screenshots: task copy ...')
    s_t, e_t = shots(stage, os.path.join(out, 'task'))
    print('screenshots: main ...')
    s_m, e_m = shots(base, os.path.join(out, 'main'))
    md += ['## Screenshots', 'Same file names in `task/` and `main/` (size-scheme-view.png), so each pair compares directly.',
           '- task copy: %d, main: %d' % (len(s_t), len(s_m))] + ['- problem: ' + e for e in e_t + e_m] + ['']
    open(os.path.join(out, 'detector.md'), 'w', encoding='utf-8').write('\n'.join(md) + '\n')
    rel = os.path.relpath(out, ROOT).replace(os.sep, '/')
    print('evidence: %s/ (detector.md, task/, main/)' % rel)
    print('added detector findings: %s' % ('n/a (detector unavailable)' if (err_t or err_m) else len(added)))


if __name__ == '__main__':
    main(sys.argv[1:])
