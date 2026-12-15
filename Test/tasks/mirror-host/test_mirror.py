"""mirror-host: Cloudflare can publish site/ as it is (wrangler.jsonc), the site fits Cloudflare's free limits and works
from any address (no root-absolute paths), and the page names the GitHub Pages address as the main one."""
import json, os, re

LIMIT_FILES, LIMIT_BYTES = 20000, 25 * 1024 * 1024  # Cloudflare static assets, free plan
MAIN = 'https://letmeguess-it.github.io/Geoguessr/'


def run(stage, changed):
    problems = []
    raw = open(os.path.join(stage, 'wrangler.jsonc'), encoding='utf-8').read()
    cfg = json.loads(re.sub(r'^\s*//.*$', '', raw, flags=re.M))
    if not cfg.get('name'): problems.append('wrangler.jsonc has no name')
    if not re.fullmatch(r'\d{4}-\d{2}-\d{2}', cfg.get('compatibility_date', '')): problems.append('wrangler.jsonc needs a compatibility_date')
    d = (cfg.get('assets') or {}).get('directory', '')
    if os.path.normpath(d) != 'site': problems.append('wrangler.jsonc must publish ./site, not %r' % d)
    if 'main' in cfg or 'build' in cfg: problems.append('wrangler.jsonc must not add server code or a build step')
    site = os.path.join(stage, 'site')
    files = [os.path.join(r, f) for r, _, fs in os.walk(site) for f in fs]
    if len(files) > LIMIT_FILES: problems.append('site has %d files, over Cloudflare\'s %d' % (len(files), LIMIT_FILES))
    for f in files:
        if os.path.getsize(f) > LIMIT_BYTES: problems.append('%s is over 25 MiB' % os.path.relpath(f, stage))
        if f.endswith(('.html', '.js', '.css', '.mjs')):
            for m in re.findall(r'(?:src|href)="/(?!/)[^"]*"|url\(\s*[\'"]?/(?!/)[^)]*\)', open(f, encoding='utf-8', errors='replace').read()):
                problems.append('%s: root-absolute path %s breaks under /Geoguessr/ or the mirror' % (os.path.relpath(f, stage), m))
    html = open(os.path.join(site, 'index.html'), encoding='utf-8').read()
    canon = re.findall(r'<link rel="canonical" href="([^"]+)"', html)
    if canon != [MAIN]: problems.append('index.html needs exactly one canonical link to %s, found %s' % (MAIN, canon))
    if not os.path.exists(os.path.join(stage, 'docs', 'MIRROR.md')): problems.append('docs/MIRROR.md is missing')
    return problems
