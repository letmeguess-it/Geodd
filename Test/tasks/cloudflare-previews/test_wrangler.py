"""cloudflare-previews: wrangler.jsonc has the previews block `npx wrangler preview` needs, and the mirror settings are unchanged."""
import json, os, re


def run(stage, changed):
    problems = []
    raw = open(os.path.join(stage, 'wrangler.jsonc'), encoding='utf-8').read()
    try:
        cfg = json.loads(re.sub(r'^\s*//.*$', '', raw, flags=re.M))
    except ValueError as e:
        return ['wrangler.jsonc does not parse: %s' % e]
    if not isinstance(cfg.get('previews'), dict):
        problems.append('wrangler.jsonc has no "previews" object (wrangler preview refuses to run without it)')
    if cfg.get('name') != 'geodd':
        problems.append('the Worker name changed: %r' % cfg.get('name'))
    if cfg.get('compatibility_date') != '2026-12-01':
        problems.append('compatibility_date changed: %r' % cfg.get('compatibility_date'))
    if (cfg.get('assets') or {}).get('directory') != './site':
        problems.append('assets.directory is no longer ./site')
    return problems
