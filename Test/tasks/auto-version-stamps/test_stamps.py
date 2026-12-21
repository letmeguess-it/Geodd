"""auto-version-stamps: scripts/stamp_versions.py and the two publishing steps that run it."""
import hashlib, os, re, shutil, subprocess, sys, tempfile


def stamper(stage, site, env_extra=None):
    env = {k: v for k, v in os.environ.items() if k != 'WRANGLER_COMMAND'}
    env.update(env_extra or {})
    return subprocess.run([sys.executable, '-I', os.path.join(stage, 'scripts', 'stamp_versions.py'), site],
                          capture_output=True, text=True, env=env)


def run(stage, changed):
    bad = []
    tmp = tempfile.mkdtemp(prefix='stamps-')
    try:
        site = os.path.join(tmp, 'site')
        os.makedirs(os.path.join(site, 'shared', 'vendor'))
        os.makedirs(os.path.join(site, 'desktop'))
        open(os.path.join(site, 'desktop', 'app.js'), 'w').write('console.log(1)\n')
        open(os.path.join(site, 'shared', 'vendor', 'lib.js'), 'w').write('lib\n')
        html = ('<script src="desktop/app.js?v=2026-01-01a"></script>\n<script src="desktop/app.js"></script>\n'
                '<script src="shared/vendor/lib.js?v=6.21.0"></script>\n<link href="https://example.org/x.css">\n'
                '<script src="missing.js?v=1"></script>\n<a href="#top">top</a>\n')
        open(os.path.join(site, 'index.html'), 'w').write(html)
        want = hashlib.sha256(b'console.log(1)\n').hexdigest()[:10]

        r = stamper(stage, site, {'WRANGLER_COMMAND': 'dev'})
        if r.returncode or open(os.path.join(site, 'index.html')).read() != html:
            bad.append('under WRANGLER_COMMAND=dev the script must leave index.html alone')
        r = stamper(stage, site)
        out = open(os.path.join(site, 'index.html')).read()
        if r.returncode:
            bad.append('script failed: ' + r.stdout + r.stderr)
        if out.count('desktop/app.js?v=%s"' % want) != 2:
            bad.append('desktop/app.js should be stamped ?v=%s twice (with and without an old stamp): %s' % (want, out))
        for keep in ('shared/vendor/lib.js?v=6.21.0', 'https://example.org/x.css', 'missing.js?v=1', 'href="#top"'):
            if keep not in out:
                bad.append('should be left alone: ' + keep)
        stamper(stage, site)
        if open(os.path.join(site, 'index.html')).read() != out:
            bad.append('running the script twice should give the same result')
    finally:
        shutil.rmtree(tmp, ignore_errors=True)

    pages = open(os.path.join(stage, '.github', 'workflows', 'pages.yml')).read()
    i, j = pages.find('stamp_versions.py site'), pages.find('upload-pages-artifact')
    if i < 0 or j < 0 or i > j:
        bad.append('pages.yml must run "python3 scripts/stamp_versions.py site" before the upload step')
    if "'scripts/stamp_versions.py'" not in pages:
        bad.append('pages.yml should also run when the stamp script changes')
    wr = open(os.path.join(stage, 'wrangler.jsonc')).read()
    if not re.search(r'"build"\s*:\s*\{\s*"command"\s*:\s*"python3 scripts/stamp_versions.py site"', wr):
        bad.append('wrangler.jsonc needs "build": {"command": "python3 scripts/stamp_versions.py site"}')
    return bad
