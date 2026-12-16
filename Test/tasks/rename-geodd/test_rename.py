"""rename-geodd: the project calls itself Geodd. No 'World Meta Explorer' and no old repo name (letmeguess-it/Geoguessr,
github.io/Geoguessr) is left in project files; the page title and canonical link say Geodd; changed site files get new ?v= stamps.
The game's own name 'GeoGuessr' is allowed to stay."""
import os, re, subprocess

SKIP_DIRS = {'.git', 'Dev', 'Test', '.claude', 'node_modules'}
OLD = re.compile(r'World Meta Explorer|WorldMetaExplorer|letmeguess-it/Geoguessr|github\.io/Geoguessr', re.I)
TEXT = ('.md', '.html', '.js', '.py', '.json', '.jsonc', '.txt', '.yml', '.css', '.mjs', '.cjs')


def run(stage, changed):
    problems = []
    for r, ds, fs in os.walk(stage):
        ds[:] = [d for d in ds if d not in SKIP_DIRS]
        for f in fs:
            if not f.endswith(TEXT): continue
            p = os.path.join(r, f)
            for n, line in enumerate(open(p, encoding='utf-8', errors='replace'), 1):
                m = OLD.search(line)
                if m: problems.append('%s:%d still says %r' % (os.path.relpath(p, stage), n, m.group(0)))
    html = open(os.path.join(stage, 'site', 'index.html'), encoding='utf-8').read()
    if '<title>Geodd</title>' not in html: problems.append('site/index.html <title> is not "Geodd"')
    if 'rel="canonical" href="https://letmeguess-it.github.io/Geodd/"' not in html: problems.append('canonical link is not https://letmeguess-it.github.io/Geodd/')
    for js, old in (('app.js', '2026-12-15w'), ('play.js', '2026-12-15p')):
        if js + '?v=' + old in html: problems.append('%s still has its old ?v= stamp' % js)
    return problems
