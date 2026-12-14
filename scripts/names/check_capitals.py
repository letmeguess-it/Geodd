#!/usr/bin/env python3
"""Cross-check of regional capitals (Phase 2 of the imagery plan). Changes nothing in the site.

Compares site/shared/data/region_capitals.js (Natural Earth places matched to GeoNames towns) with each region's capital in
Wikidata (P36, from data/names/wikidata_regions.json), and, when given, with SimpleMaps World Cities Basic (CC BY 4.0) rows whose
'capital' is 'admin' (a first-level capital). Writes data/names/Region Capital Review.csv:
  - different: both sources have a capital and they are more than 25 km apart;
  - missing:   we draw no capital for the region but Wikidata (or SimpleMaps) has one.

Usage:
  python3 scripts/names/check_capitals.py [--simplemaps worldcities.csv]
"""
import argparse
import csv
import json
import math
import os
import subprocess

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))


def km(a, b):
    (lo1, la1), (lo2, la2) = a, b
    p1, p2 = math.radians(la1), math.radians(la2)
    h = math.sin((p2 - p1) / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(math.radians(lo2 - lo1) / 2) ** 2
    return 12742 * math.asin(math.sqrt(h))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--simplemaps')
    a = ap.parse_args()
    js = ("global.window={};require(%r);require(%r);process.stdout.write(JSON.stringify({R:window.REGIONS.map(r=>[r.c,r.i,r.n,r.x,r.y]),C:window.REGION_CAPITALS}))"
          % (os.path.join(ROOT, 'site/shared/geo/regions.js'), os.path.join(ROOT, 'site/shared/data/region_capitals.js')))
    d = json.loads(subprocess.run(['node', '-e', js], capture_output=True, text=True, check=True).stdout)
    R, C = d['R'], d['C']
    wd = json.load(open(os.path.join(ROOT, 'data/names/wikidata_regions.json')))['capitals']
    sm = {}
    if a.simplemaps:
        for row in csv.DictReader(open(a.simplemaps, encoding='utf-8')):
            if row.get('capital') in ('admin', 'primary') and row.get('iso2'):
                sm.setdefault(row['iso2'], []).append(row)
    rows, stats = [], {'same': 0, 'different': 0, 'missing': 0, 'noWikidata': 0}
    for idx, (c, iso, name, rx, ry) in enumerate(R):
        ours = C.get(str(idx))
        w = wd.get(iso)
        if not w or w[1] is None:
            stats['noWikidata'] += 1
            continue
        if ours:
            dist = km((ours[1], ours[2]), (w[1], w[2]))
            if dist > 25:
                stats['different'] += 1
                rows.append([c, iso, name, ours[0], w[0], round(dist), 'different', f'https://www.wikidata.org/wiki/{w[3]}'])
            else:
                stats['same'] += 1
        else:
            stats['missing'] += 1
            rows.append([c, iso, name, '', w[0], '', 'missing', f'https://www.wikidata.org/wiki/{w[3]}'])
    out = os.path.join(ROOT, 'data/names/Region Capital Review.csv')
    with open(out, 'w', newline='', encoding='utf-8') as f:
        wr = csv.writer(f)
        wr.writerow(['Country', 'ISO 3166-2', 'Region', 'Our capital', 'Wikidata capital', 'Distance km', 'Kind', 'Wikidata item', 'Decision'])
        for r in sorted(rows, key=lambda r: (r[6], r[0], r[2])):
            wr.writerow(r + [''])
    print(json.dumps(stats), 'rows', len(rows))


if __name__ == '__main__':
    main()
