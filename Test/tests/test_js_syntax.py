"""Layer 2/3: every hand-written script parses (node --check).

Always checks site/desktop, site/mobile and site/shared/engine; also any other changed .js/.mjs/.cjs file
(vendored libraries in site/shared/vendor are left alone unless changed).
"""
import glob, os, shutil, subprocess


def run(stage, changed):
    node = shutil.which('node')
    if not node:
        raise Skip('node is not installed')  # noqa: F821 (Skip is given by run_tests.py)
    files = set()
    for d in ('site/desktop', 'site/mobile', 'site/shared/engine', 'scripts'):
        for ext in ('js', 'mjs', 'cjs'):
            files.update(os.path.relpath(p, stage) for p in glob.glob(os.path.join(stage, d, '**', '*.' + ext), recursive=True))
    files.update(c for c in changed if c.endswith(('.js', '.mjs', '.cjs')))
    bad = []
    for f in sorted(files):
        r = subprocess.run([node, '--check', os.path.join(stage, f)], capture_output=True, text=True)
        if r.returncode:
            bad.append('%s does not parse:\n%s' % (f, r.stderr.replace(stage + os.sep, '').strip()[-1500:]))
    return bad
