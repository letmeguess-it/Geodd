"""Layer 2: the map files that ship together carry one build stamp.

geo.js, geo_lite.js, regions.js, places.js, clues_world.js and every districts/*.js must have the same
stamp, and index.html must load geo_lite.js and clues_world.js with ?v=<that stamp>.
"""
import glob, os, re

PATTERNS = {
    'geo.js': r'window\.UNIT_TOPO\.build="([^"]+)"',
    'geo_lite.js': r'"build":"([^"]+)"',
    'regions.js': r'window\.REGIONS_BUILD="([^"]+)"',
    'places.js': r'BUILD="([^"]+)"',
    'clues_world.js': r'window\.WORLD_EXTRA\.build="([^"]+)"',
}


def tail(p, n=400000):
    with open(p, 'rb') as f:
        f.seek(0, 2); size = f.tell()
        head = f.seek(0) or f.read(min(size, n))
        f.seek(max(0, size - n)); end = f.read()
    return head.decode('utf-8', 'replace') + end.decode('utf-8', 'replace')


def run(stage, changed):
    geo = os.path.join(stage, 'site', 'shared', 'geo')
    stamps, bad = {}, []
    for f, pat in PATTERNS.items():
        m = re.search(pat, tail(os.path.join(geo, f)))
        if not m:
            bad.append('no build stamp found in site/shared/geo/' + f)
        else:
            stamps[f] = m.group(1)
    for p in sorted(glob.glob(os.path.join(geo, 'districts', '*.js'))):
        m = re.search(r'"build":"([^"]+)"', open(p, encoding='utf-8').read(300))
        stamps['districts/' + os.path.basename(p)] = m.group(1) if m else None
    want = stamps.get('geo.js')
    for f, s in stamps.items():
        if s != want:
            bad.append('site/shared/geo/%s has stamp %s, geo.js has %s' % (f, s, want))
    html = open(os.path.join(stage, 'site', 'index.html'), encoding='utf-8').read()
    for f in ('geo_lite.js', 'clues_world.js'):
        m = re.search(r'shared/geo/%s\?v=([^"\']+)' % re.escape(f), html)
        if not m or m.group(1) != want:
            bad.append('index.html loads %s with ?v=%s, expected %s' % (f, m.group(1) if m else '(none)', want))
    return bad
