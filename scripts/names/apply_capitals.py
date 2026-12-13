#!/usr/bin/env python3
"""Apply reviewed capital decisions to site/shared/data/region_capitals.js (the file had no generator; see audit D9/D12).

Inputs, both in scripts/names/ (data/ is not tracked):
  region_capital_fixes.csv   written by decide_capitals.py: 'fix' and 'add' rows where Wikidata and SimpleMaps agree, or where
                             only one source has a capital that sits in the region;
  region_capital_manual.csv  a person's decisions, which win: set (to the named GeoNames town in the region, or with Lon/Lat to a
                             capital our town list lacks), keep, none, review.
Only regions named in those files change. Names and coordinates come from our GeoNames towns (places.js), as before, so a
capital's label matches the town label. Running it twice gives the same file.

Usage: python3 scripts/names/apply_capitals.py [--dry-run]
"""
import csv, json, os, re, subprocess, sys
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
PATH = os.path.join(ROOT, 'site/shared/data/region_capitals.js')
js = ("global.window={};require(%r);require(%r);const T=window.TOWNS;process.stdout.write(JSON.stringify({R:window.REGIONS.map(r=>r.i),"
      "T:{n:T.n,x:T.x,y:T.y,r:T.r}}))") % (os.path.join(ROOT, 'site/shared/geo/regions.js'), os.path.join(ROOT, 'site/shared/geo/places.js'))
d = json.loads(subprocess.run(['node', '-e', js], capture_output=True, text=True, check=True).stdout)
idx = {}
for i, iso in enumerate(d['R']):
    if iso:
        idx.setdefault(iso, []).append(i)
T = d['T']
src = open(PATH, encoding='utf-8').read()
m = re.search(r'window\.REGION_CAPITALS\s*=\s*', src)
caps, end = json.JSONDecoder().raw_decode(src, m.end())


def town(i, name):
    hits = [j for j in range(len(T['n'])) if T['r'][j] == i and T['n'][j] == name]
    if len(hits) != 1:
        sys.exit('no single town %r in region %s (%d found)' % (name, d['R'][i], len(hits)))
    return [T['n'][hits[0]], round(T['x'][hits[0]], 3), round(T['y'][hits[0]], 3)]


def region(iso):
    if len(idx.get(iso, [])) != 1:
        sys.exit('ISO code %s is not one region' % iso)
    return idx[iso][0]


manual = {r['ISO 3166-2']: r for r in csv.DictReader(open(os.path.join(ROOT, 'scripts/names/region_capital_manual.csv'), encoding='utf-8'))}
log = []
for r in csv.DictReader(open(os.path.join(ROOT, 'scripts/names/region_capital_fixes.csv'), encoding='utf-8')):
    if r['ISO 3166-2'] in manual:
        continue
    i = region(r['ISO 3166-2'])
    new = town(i, r['Capital (GeoNames town)'])
    if caps.get(str(i)) != new:
        log.append((r['Action'], r['ISO 3166-2'], (caps.get(str(i)) or [''])[0], new[0]))
        caps[str(i)] = new
for iso, r in manual.items():
    i = region(iso)
    if r['Decision'] == 'set':
        if r.get('Lon'):  # a capital that is not in our town list: its name and the point given (from Wikidata)
            new = [r['Capital (GeoNames town)'], round(float(r['Lon']), 3), round(float(r['Lat']), 3)]
        else:
            new = town(i, r['Capital (GeoNames town)'])
        if caps.get(str(i)) != new:
            log.append(('manual', iso, (caps.get(str(i)) or [''])[0], new[0]))
            caps[str(i)] = new
    elif r['Decision'] == 'none' and str(i) in caps:
        log.append(('remove', iso, caps.pop(str(i))[0], ''))
for x in log:
    print(*x, sep='\t')
print(len(log), 'changes;', len(caps), 'regions have a capital')
if '--dry-run' not in sys.argv:
    body = json.dumps(dict(sorted(caps.items(), key=lambda kv: int(kv[0]))), ensure_ascii=False, separators=(',', ':'))
    head = src[:m.start()]
    note = '// Corrections and additions 2026-12-13: Wikidata (CC0) checked against SimpleMaps World Cities Basic (CC BY 4.0); see scripts/names/apply_capitals.py.\n'
    if note not in head:
        head += note
    open(PATH, 'w', encoding='utf-8').write(head + 'window.REGION_CAPITALS = ' + body + src[end:])
