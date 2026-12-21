#!/usr/bin/env python3
"""Evidence for the UI Reviewer (workflow.md Rule 7A). Run from the repository root, on the dev-test branch:

  python3 -I Test/ui_review.py <task-id>                  evidence for one task whose tests passed
  python3 -I Test/ui_review.py --report <task-id> ...      one report page for a whole batch, for the owner

Text first: the reviewer reads text checks, and opens a picture only when a check flags that screen.
For a task whose tests passed, it:
  1. builds the task's test copy (Test/staging/<task>/) and a copy of main as it is (Test/staging/_main/);
  2. runs Impeccable's design detector (.claude/skills/impeccable/scripts/impeccable detect) on site/ in both
     copies and lists what the task adds (new findings), what it fixes, and what was already there;
  3. takes screenshots of both copies (desktop and phone, light and dark; Study, Look-alikes, Practice, Globe) and runs
     text checks on every screen (script errors, sideways overflow, WCAG AA text contrast, touch targets under 24 px on
     the phone, controls with no name, images with no alt text);
  4. compares each task screenshot with main's pixel by pixel and marks the changed area;
  5. flags a screen when its pixels changed noticeably, or it has a check problem main does not have
     (every changed screen when TASK.md says "Design change: yes").

Everything goes into Test/ui-reviews/<task>_<date & time>/: checks.md (the page the reviewer reads first: one row per
screen, flagged or not, and every new problem in words), detector.md, review.json, and the pictures in task/, main/ and
diff/ (pictures are not committed). The UI Reviewer agent (.claude/agents/ui-reviewer.md) reads checks.md and
detector.md, looks only at the flagged screens' pictures, runs Impeccable's critique and audit on the changed files,
writes its verdict to Test/ui-reviews/<task>_<date & time>.md and records it with:
python3 -I Dev/devtool.py ui-review <task-id> pass|fail "<summary>".

--report builds Test/ui-reviews/batch_<date & time>.html: one self-contained page (pictures inside, works on a phone)
with every task in the batch, its verdict, its test result, and the flagged screens side by side (task, main, changes
in red). It is not committed; it is published as a private page and the owner gets the link.
Impeccable's usage data is switched off for every call this script makes.
"""
import base64, datetime, functools, html, http.server, json, os, re, shutil, socketserver, subprocess, sys, threading

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
TEST = os.path.join(ROOT, 'Test')
REVIEWS = os.path.join(TEST, 'ui-reviews')
LAUNCHER = os.path.join(ROOT, '.claude', 'skills', 'impeccable', 'scripts', 'impeccable')
sys.path.insert(0, os.path.join(ROOT, 'Dev'))
import devtool  # noqa: E402

UI_PREFIX = 'site/'
FLAG_PCT = 0.2  # % of a screen's pixels that must change before the screen counts as changed (below: noise)  # a task with no file under site/ changes nothing a visitor sees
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


def node_env():
    env = dict(os.environ)
    groot = subprocess.run(['npm', 'root', '-g'], capture_output=True, text=True).stdout.strip() if shutil.which('npm') else ''
    env['NODE_PATH'] = os.pathsep.join(x for x in (env.get('NODE_PATH', ''), groot) if x)
    return env


def shots(stage, out):
    """Serve stage/site on a local port, screenshot it and run the text checks with ui_shots.cjs:
    (file names, {shot: [problems]}, errors)."""
    node = shutil.which('node')
    if not node:
        return [], {}, ['node is not installed: no screenshots or checks']

    class Quiet(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a):
            pass
    srv = socketserver.ThreadingTCPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=os.path.join(stage, 'site')))
    srv.daemon_threads = True
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    env = node_env()
    os.makedirs(out, exist_ok=True)
    try:
        r = subprocess.run([node, os.path.join(TEST, 'ui_shots.cjs'), 'http://127.0.0.1:%d/index.html' % srv.server_address[1], out],
                           capture_output=True, text=True, env=env, timeout=600)
    finally:
        srv.shutdown()
    if r.returncode == 3:
        return [], {}, ['Playwright is not installed: no screenshots or checks']
    try:
        res = json.loads(r.stdout.strip().splitlines()[-1])
        json.dump(res.get('maps', {}), open(os.path.join(out, 'maps.json'), 'w'))
        return res['shots'], res.get('checks', {}), res['errors']
    except Exception:
        return [], {}, ['screenshot run gave no result: ' + (r.stdout + r.stderr)[-1500:]]


def pixel_diff(main_dir, task_dir, out):
    """{shot: {pct, mapPct, box, w, h}} from ui_shots.cjs --diff, or ({}, error)."""
    node = shutil.which('node')
    if not node:
        return {}, 'node is not installed: no pixel comparison'
    maps = {}
    for side, d in (('main', main_dir), ('task', task_dir)):
        f = os.path.join(d, 'maps.json')
        maps[side] = json.load(open(f)) if os.path.isfile(f) else {}
    os.makedirs(out, exist_ok=True)
    mf = os.path.join(out, 'maps.json')
    json.dump(maps, open(mf, 'w'))
    r = subprocess.run([node, os.path.join(TEST, 'ui_shots.cjs'), '--diff', main_dir, task_dir, out, mf],
                       capture_output=True, text=True, env=node_env(), timeout=600)
    if r.returncode == 3:
        return {}, 'Playwright is not installed: no pixel comparison'
    try:
        res = json.loads(r.stdout.strip().splitlines()[-1])
    except Exception:
        return {}, 'pixel comparison gave no result: ' + (r.stdout + r.stderr)[-800:]
    return ({}, res['error']) if 'error' in res else (res, None)


def design_change(tid):
    md = open(os.path.join(devtool.task_dir(tid), 'TASK.md'), encoding='utf-8').read()
    m = re.search(r'^Design change:\s*(\w+)', md, re.M | re.I)
    return bool(m and m.group(1).lower() in ('yes', 'y', 'true'))


def screen_rows(names, checks_t, checks_m, diffs, design, map_files):
    """One entry per screen: what changed and whether the reviewer must look at its pictures."""
    rows = []
    for n in names:
        new = [p for p in checks_t.get(n, []) if p not in set(checks_m.get(n, []))]
        fixed = [p for p in checks_m.get(n, []) if p not in set(checks_t.get(n, []))]
        d = diffs.get(n) or {}
        pct = d.get('pct')
        changed = pct is not None and pct >= FLAG_PCT
        why = []
        if changed:
            why.append('%.1f%% of the screen changed' % pct)
        if new:
            why.append('%d new check problem(s)' % len(new))
        mp = d.get('mapPct') or 0
        if mp >= FLAG_PCT and (map_files or design):
            why.append('%.1f%% of the map changed and the task changes map code' % mp if map_files else '%.1f%% of the map changed' % mp)
        if design and (pct or mp) and not why:
            why.append('design change')
        if pct is None:
            why.append('no pixel comparison')
        rows.append({'shot': n, 'pct': pct, 'map_pct': mp, 'box': d.get('box'), 'new': new, 'fixed': fixed,
                     'old': [p for p in checks_t.get(n, []) if p in set(checks_m.get(n, []))],
                     'flagged': bool(why), 'why': why})
    return rows


def checks_md(tid, when, ui_files, rows, design, problems):
    flagged = [r for r in rows if r['flagged']]
    md = ['# Text checks: %s' % tid, '', 'Time: %s' % when, 'Design change (TASK.md): %s' % ('yes' if design else 'no'),
          'Changed files under site/: ' + ', '.join('`%s`' % f for f in ui_files), '',
          '**Look at the pictures of these screens only: %s**' % (', '.join(r['shot'][:-4] for r in flagged) or 'none'),
          '(pictures: `task/<screen>.png`, `main/<screen>.png`, `diff/<screen>-diff.png` with the changed pixels in red)', '',
          'Changes inside the map are counted apart ("Map changed"): map labels and tiles come out a little different on every',
          'run, so they flag a screen only when the task changes map code (site/shared/engine/) or is a design change.', '',
          '| Screen | Pixels changed | Map changed | Changed area (x, y, width, height) | New problems | Flagged |', '|---|---|---|---|---|---|']
    for r in rows:
        md.append('| %s | %s | %s | %s | %d | %s |' % (r['shot'][:-4], '-' if r['pct'] is None else '%.2f%%' % r['pct'],
                  '%.2f%%' % r['map_pct'] if r['map_pct'] else '-',
                  ', '.join(map(str, r['box'])) if r['box'] else '-', len(r['new']), ('**yes**: ' + '; '.join(r['why'])) if r['flagged'] else 'no'))
    md.append('')
    new = [(r['shot'][:-4], p) for r in rows for p in r['new']]
    md += ['## New problems the task copy has and main does not (%d)' % len(new)] + (['- %s: %s' % x for x in new] or ['None.']) + ['']
    fixed = [(r['shot'][:-4], p) for r in rows for p in r['fixed']]
    md += ['## Problems the task fixes (%d)' % len(fixed)] + (['- %s: %s' % x for x in fixed] or ['None.']) + ['']
    old = sorted({p for r in rows for p in r['old']})
    md += ['## Already on main, not blocking (%d, each listed once)' % len(old)] + (['- ' + p for p in old] or ['None.']) + ['']
    if problems:
        md += ['## Could not run'] + ['- ' + p for p in problems] + ['', 'Say so in the verdict and look at the pictures instead.', '']
    return md


def main(a):
    if a and a[0] == '--report':
        if len(a) < 2:
            sys.exit(__doc__)
        return report(a[1:])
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

    print('screenshots and checks: task copy ...')
    s_t, c_t, e_t = shots(stage, os.path.join(out, 'task'))
    print('screenshots and checks: main ...')
    s_m, c_m, e_m = shots(base, os.path.join(out, 'main'))
    print('pixel comparison ...')
    diffs, e_d = pixel_diff(os.path.join(out, 'main'), os.path.join(out, 'task'), os.path.join(out, 'diff'))
    design = design_change(tid)
    problems = e_t + e_m + ([e_d] if e_d else [])
    map_files = any(f.startswith('site/shared/engine/') for f in ui_files)
    rows = screen_rows(sorted(set(s_t) & set(s_m)), c_t, c_m, diffs, design, map_files)
    md += ['## Screenshots', 'Same file names in `task/` and `main/` (size-scheme-view.png); `checks.md` says which to open.',
           '- task copy: %d, main: %d' % (len(s_t), len(s_m))] + ['- problem: ' + e for e in problems] + ['']
    open(os.path.join(out, 'detector.md'), 'w', encoding='utf-8').write('\n'.join(md) + '\n')
    open(os.path.join(out, 'checks.md'), 'w', encoding='utf-8').write('\n'.join(checks_md(tid, when, ui_files, rows, design, problems)) + '\n')
    json.dump({'task': tid, 'time': when, 'design_change': design, 'files': ui_files, 'screens': rows,
               'detector_added': None if (err_t or err_m) else len(added), 'problems': problems},
              open(os.path.join(out, 'review.json'), 'w'), indent=1)
    rel = os.path.relpath(out, ROOT).replace(os.sep, '/')
    print('evidence: %s/ (read checks.md first, then detector.md)' % rel)
    print('flagged screens: %s' % (', '.join(r['shot'][:-4] for r in rows if r['flagged']) or 'none'))
    print('added detector findings: %s' % ('n/a (detector unavailable)' if (err_t or err_m) else len(added)))


# ---------- one report page for a batch ----------

def newest(prefix, suffix='', dirs=False):
    if not os.path.isdir(REVIEWS):
        return None
    xs = sorted(f for f in os.listdir(REVIEWS) if f.startswith(prefix + '_') and f.endswith(suffix)
                and os.path.isdir(os.path.join(REVIEWS, f)) == dirs and re.match(r'\d{4}-', f[len(prefix) + 1:]))
    return xs[-1] if xs else None


def verdict_of(md_path):
    if not md_path:
        return 'not reviewed yet', ''
    t = open(md_path, encoding='utf-8').read()
    m = re.search(r'(?:^|\n)#+\s*Verdict\s*\n+(.+)', t) or re.search(r'Verdict:\s*(.+)', t)
    line = re.sub(r'[*_`]', '', m.group(1)).strip() if m else '(no verdict line)'
    word = 'PASS' if re.match(r'(pass|not needed)', line, re.I) else 'FAIL' if re.match(r'fail', line, re.I) else '?'
    return word, line


def img(path):
    if not path or not os.path.isfile(path):
        return ''
    return '<img loading="lazy" alt="" src="data:image/jpeg;base64,%s">' % base64.b64encode(open(path, 'rb').read()).decode()


def report(tids):
    esc = html.escape
    when = stamp()
    parts = []
    for tid in tids:
        devtool.task_dir(tid)
        st = devtool.get_status(tid)
        md_name = newest(devtool.safe_name(tid), '.md')
        word, line = verdict_of(os.path.join(REVIEWS, md_name) if md_name else None)
        rep = devtool.last_report(tid)
        res = ''
        if rep:
            m = re.search(r'Result: \*\*(.+?)\*\*', open(os.path.join(TEST, 'reports', rep), encoding='utf-8').read())
            res = m.group(1) if m else ''
        task_md = open(os.path.join(devtool.task_dir(tid), 'TASK.md'), encoding='utf-8').read()
        expected = devtool.section(task_md, 'Expected result')
        ev = newest(devtool.safe_name(tid), dirs=True)
        screens = []
        if ev and os.path.isfile(os.path.join(REVIEWS, ev, 'review.json')):
            data = json.load(open(os.path.join(REVIEWS, ev, 'review.json')))
            for r in data['screens']:
                if not r['flagged']:
                    continue
                stem = os.path.join(REVIEWS, ev, 'diff', r['shot'][:-4])
                probs = ''.join('<li>%s</li>' % esc(p) for p in r['new'])
                screens.append('<details open><summary>%s <small>%s</small></summary>%s<div class="trio">'
                               '<figure>%s<figcaption>this task</figcaption></figure><figure>%s<figcaption>main now</figcaption></figure>'
                               '<figure>%s<figcaption>what changed (red)</figcaption></figure></div></details>'
                               % (esc(r['shot'][:-4]), esc('; '.join(r['why'])), ('<ul>%s</ul>' % probs) if probs else '',
                                  img(stem + '-task.jpg') or '<p class="none">no change in pixels</p>', img(stem + '-main.jpg'), img(stem + '-diff.jpg')))
            quiet = sum(1 for r in data['screens'] if not r['flagged'])
            screens.append('<p class="none">%d other screen(s) checked: no visible change and no new problems.</p>' % quiet)
        else:
            screens.append('<p class="none">No screenshots: this task changes nothing a visitor sees, or its evidence is missing.</p>')
        parts.append('<section class="task %s"><h2>%s <span class="badge">%s</span></h2><p class="verdict">%s</p>'
                     '<dl><dt>Status</dt><dd>%s</dd><dt>Tests</dt><dd>%s</dd><dt>UI review</dt><dd>%s</dd></dl>'
                     '<h3>What you should see</h3><div class="exp">%s</div>%s</section>'
                     % (word.lower(), esc(tid), esc(word), esc(line), esc(st), esc(res or 'no report yet'),
                        esc('Test/ui-reviews/' + md_name if md_name else 'none'), esc(expected or '(not filled in)').replace('\n', '<br>'),
                        ''.join(screens)))
    ok = all('<span class="badge">PASS</span>' in p for p in parts)
    page = """<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Geodd batch review %(when)s</title><style>
:root{color-scheme:light dark;--bg:#fcfcfb;--card:#f3f2ee;--text:#0b0b0b;--muted:#52514e;--ok:#1f8a4c;--bad:#c33a32;--line:#dedcd5}
@media (prefers-color-scheme:dark){:root{--bg:#1a1a19;--card:#232322;--text:#f0efec;--muted:#c3c2b7;--line:#383734}}
body{margin:0;background:var(--bg);color:var(--text);font:16px/1.45 ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;padding:16px max(16px,env(safe-area-inset-left))}
main{max-width:1100px;margin:0 auto}h1{font-size:1.4rem;margin:.2em 0}.sum{color:var(--muted)}
.task{background:var(--card);border:1px solid var(--line);border-left:5px solid var(--muted);border-radius:12px;padding:12px 14px;margin:16px 0}
.task.pass{border-left-color:var(--ok)}.task.fail{border-left-color:var(--bad)}
h2{font-size:1.15rem;margin:0 0 4px;word-break:break-word}.badge{font-size:.8rem;padding:2px 8px;border-radius:999px;background:var(--muted);color:var(--bg);vertical-align:middle}
.pass .badge{background:var(--ok);color:#fff}.fail .badge{background:var(--bad);color:#fff}
dl{display:grid;grid-template-columns:auto 1fr;gap:2px 10px;font-size:.9rem;margin:8px 0}dt{color:var(--muted)}dd{margin:0;word-break:break-word}
h3{font-size:.95rem;margin:10px 0 4px}.exp{font-size:.92rem}summary{cursor:pointer;font-weight:600;padding:8px 0;min-height:24px}summary small{font-weight:400;color:var(--muted)}
.trio{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}figure{margin:0}figure img{width:100%%;height:auto;border:1px solid var(--line);border-radius:6px;display:block}
figcaption{font-size:.8rem;color:var(--muted);text-align:center}.none{color:var(--muted);font-size:.9rem}
@media (max-width:700px){.trio{grid-template-columns:1fr}}
</style></head><body><main><h1>Batch review</h1>
<p class="sum">%(n)d task(s), %(when)s. %(all)s To approve, reply with one message that names the batch, for example: "Approve the batch: %(list)s".</p>
%(parts)s</main></body></html>""" % {'when': esc(when), 'n': len(tids), 'parts': ''.join(parts), 'list': esc(', '.join(tids)),
                                      'all': 'Every task passed its tests and UI review.' if ok else '<strong>Not every task passed yet; only passed tasks can be approved.</strong>'}
    os.makedirs(REVIEWS, exist_ok=True)
    out = os.path.join(REVIEWS, 'batch_%s.html' % when)
    open(out, 'w', encoding='utf-8').write(page)
    print('report page: %s (%d KB). Publish it as a private page and send the owner the link.'
          % (os.path.relpath(out, ROOT).replace(os.sep, '/'), os.path.getsize(out) // 1024))


if __name__ == '__main__':
    main(sys.argv[1:])
