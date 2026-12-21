"""Layer 3: index.html only points at files that exist, and every changed file reaches visitors' browsers.

Browsers keep old copies of site files; the ?v= after each script/style path makes them fetch the new one.

Since the automatic stamps (scripts/stamp_versions.py, run by the publishing steps), nobody types ?v= by hand:
this test runs the stamp script on a scratch copy of the task's site and checks that every local file index.html
loads (apart from shared/vendor/, which keeps its library version) gets ?v=<the start of its SHA-256>, so a changed
file always gets a new stamp. Until that script is on main, the old hand-typed rule applies: a changed file must
have a new ?v= in index.html.
"""
import hashlib, os, re, shutil, subprocess, sys, tempfile

REF = re.compile(r'(?:src|href)="([^"#:]+?)(?:\?v=([^"]*))?"')
STAMPER = os.path.join('scripts', 'stamp_versions.py')


def refs_of(html):
    return [(p, v) for p, v in REF.findall(html) if p.strip() and not p.startswith(('//', 'mailto'))]


def run(stage, changed):
    html = open(os.path.join(stage, 'site', 'index.html'), encoding='utf-8').read()
    bad = []
    for path, _ in refs_of(html):
        if not os.path.exists(os.path.join(stage, 'site', path)):
            bad.append('index.html points at site/%s, which does not exist' % path)
    if os.path.isfile(os.path.join(stage, STAMPER)):
        return bad + check_auto_stamps(stage)
    return bad + check_hand_stamps(stage, changed, html)


def check_auto_stamps(stage):
    bad = []
    tmp = tempfile.mkdtemp(prefix='stamp-check-')
    try:
        # the script only rewrites the top-level .html files: copy those, link everything else (no 100 MB copy)
        site = os.path.join(tmp, 'site')
        os.makedirs(site)
        src_site = os.path.abspath(os.path.join(stage, 'site'))
        for name in os.listdir(src_site):
            src = os.path.join(src_site, name)
            if name.endswith('.html'):
                shutil.copyfile(src, os.path.join(site, name))
            else:
                os.symlink(src, os.path.join(site, name))
        env = {k: v for k, v in os.environ.items() if k != 'WRANGLER_COMMAND'}
        r = subprocess.run([sys.executable, '-I', os.path.join(stage, STAMPER), site], capture_output=True, text=True, env=env)
        if r.returncode:
            return ['scripts/stamp_versions.py failed: %s' % (r.stdout + r.stderr)[-800:]]
        out = open(os.path.join(site, 'index.html'), encoding='utf-8').read()
        for path, v in refs_of(out):
            f = os.path.join(site, path)
            if path.startswith('shared/vendor/') or not os.path.isfile(f):
                continue
            want = hashlib.sha256(open(f, 'rb').read()).hexdigest()[:10]
            if v != want:
                bad.append('after scripts/stamp_versions.py, index.html loads %s with ?v=%s instead of its content stamp %s'
                           % (path, v or '(none)', want))
    finally:
        shutil.rmtree(tmp, ignore_errors=True)
    return bad


def check_hand_stamps(stage, changed, html):
    bad = []
    refs = dict(refs_of(html))
    base = subprocess.run(['git', 'show', '%s:site/index.html' % BASELINE_REF], cwd=ROOT,  # noqa: F821
                          capture_output=True, text=True).stdout
    old = dict(refs_of(base))
    for c in changed:
        if not c.startswith('site/'):
            continue
        p = c[len('site/'):]
        if p in refs and refs[p] and refs[p] == old.get(p):
            bad.append('%s changed but index.html still loads it with the old ?v=%s; give it a new stamp '
                       '(today\'s date plus a letter, like the others). This rule ends once scripts/stamp_versions.py '
                       'is on main.' % (c, refs[p]))
    return bad
