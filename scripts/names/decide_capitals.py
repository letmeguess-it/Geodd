#!/usr/bin/env python3
"""Decide fixes for region capitals from two independent sources (Phase 2 follow-up). Changes nothing in the site.

For every region in regions.js, Wikidata's capital (P36, data/names/wikidata_regions.json) and SimpleMaps World Cities Basic's
first-level capital (capital = 'admin', CC BY 4.0, used only as a cross-check) are each matched to one of OUR GeoNames towns
(places.js): the nearest town within 10 km whose name matches, else the nearest within 3 km. A matched town only counts for
a region if places.js links that town to that region, so a capital is never placed outside its own region.

Decisions, written to scripts/names/region_capital_fixes.csv (one row per change, with the evidence):
  fix  we draw a capital more than 25 km from a source town that sits in the region, and either both sources agree on that
       town or our own capital's town is not in the region at all;
  add  we draw none, and the sources' town(s) sit in the region (both agree, or only one source has a capital);
Rows the rules cannot settle (sources disagree, or no town in the region) go to data/names/Region Capital Review.csv
for a person, as before.

Usage:
  python3 scripts/names/decide_capitals.py --simplemaps /path/to/worldcities.csv
"""
import argparse
import csv
import json
import math
import os
import re
import subprocess
import unicodedata

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))


def fold(s):
    s = unicodedata.normalize('NFD', str(s or '').lower())
    s = ''.join(ch for ch in s if unicodedata.category(ch) != 'Mn')
    return re.sub(r'[^\w]', '', re.sub(r'\(.*?\)', ' ', s))


def km(lon1, lat1, lon2, lat2):
    p1, p2 = math.radians(lat1), math.radians(lat2)
    h = math.sin((p2 - p1) / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(math.radians(lon2 - lon1) / 2) ** 2
    return 12742 * math.asin(math.sqrt(min(1, h)))


def similar(a, b):
    a, b = fold(a), fold(b)
    return bool(a and b) and (a == b or (len(a) >= 4 and len(b) >= 4 and (a in b or b in a or a[:5] == b[:5])))


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('--simplemaps', required=True)
    a = ap.parse_args()
    js = ("global.window={};require(%r);require(%r);require(%r);const T=window.TOWNS;process.stdout.write(JSON.stringify({R:window.REGIONS.map(r=>[r.c,r.i,r.n]),"
          "C:window.REGION_CAPITALS,T:{n:T.n,x:T.x,y:T.y,p:T.p,r:T.r,a:T.a,c:T.c,cc:T.cc}}))") % tuple(
        os.path.join(ROOT, p) for p in ('site/shared/geo/regions.js', 'site/shared/geo/places.js', 'site/shared/data/region_capitals.js'))
    d = json.loads(subprocess.run(['node', '-e', js], capture_output=True, text=True, check=True).stdout)
    R, C, T = d['R'], d['C'], d['T']
    iso_idx = {iso: i for i, (c, iso, n) in enumerate(R) if iso}
    # grid of towns for nearest-town lookups
    grid = {}
    for j in range(len(T['n'])):
        grid.setdefault((int(math.floor(T['x'][j])), int(math.floor(T['y'][j]))), []).append(j)

    def town_for(name, lon, lat):
        best, bd = None, 1e9
        for dx in (-1, 0, 1):
            for dy in (-1, 0, 1):
                for j in grid.get((int(math.floor(lon)) + dx, int(math.floor(lat)) + dy), ()):
                    dist = km(lon, lat, T['x'][j], T['y'][j])
                    names = [T['n'][j], *(T['a'].get(str(j), '') or '').split('|')]
                    ok = (dist <= 10 and any(similar(name, n) for n in names)) or dist <= 3
                    if ok and (dist < bd):
                        best, bd = j, dist
        return best

    wd = json.load(open(os.path.join(ROOT, 'data/names/wikidata_regions.json')))['capitals']
    sm = {}  # region index -> (town, SimpleMaps name)
    for row in csv.DictReader(open(a.simplemaps, encoding='utf-8')):
        if row['capital'] != 'admin':
            continue
        j = town_for(row['city'], float(row['lng']), float(row['lat']))
        if j is not None and T['r'][j] >= 0:
            sm.setdefault(T['r'][j], []).append((j, row['city']))
    fixes, review, stats = [], [], {'fix': 0, 'add': 0, 'agree': 0, 'review': 0, 'noSource': 0}
    for i, (c, iso, name) in enumerate(R):
        w = wd.get(iso)
        wt = town_for(w[0], w[1], w[2]) if w and w[1] is not None else None
        if wt is not None and T['r'][wt] != i:
            wt = None  # Wikidata's capital is not one of this region's towns
        st = None
        if len(sm.get(i, [])) == 1:
            st = sm[i][0][0]
        cand = [t for t in (wt, st) if t is not None]
        agree = len(cand) == 2 and (cand[0] == cand[1] or km(T['x'][cand[0]], T['y'][cand[0]], T['x'][cand[1]], T['y'][cand[1]]) <= 10)
        ours = C.get(str(i))
        if not cand:
            stats['noSource'] += 1
            continue
        pick = cand[0] if agree or len(cand) == 1 else None
        if ours:
            ot = town_for(ours[0], ours[1], ours[2])
            ours_in = ot is not None and T['r'][ot] == i
            near = [t for t in cand if km(ours[1], ours[2], T['x'][t], T['y'][t]) <= 25]
            if near:
                stats['agree'] += 1
                continue
            if pick is not None and (agree or not ours_in):
                fixes.append(['fix', c, iso, name, ours[0], T['n'][pick], T['x'][pick], T['y'][pick],
                              'Wikidata and SimpleMaps agree' if agree else ('our capital is not in this region; ' + ('Wikidata' if pick == wt else 'SimpleMaps')),
                              (w[0] if w else ''), '; '.join(n for _, n in sm.get(i, []))])
                stats['fix'] += 1
            else:
                review.append([c, iso, name, ours[0], (w[0] if w else ''), '; '.join(n for _, n in sm.get(i, [])), 'sources disagree or not in the region'])
                stats['review'] += 1
        else:
            if pick is not None:
                fixes.append(['add', c, iso, name, '', T['n'][pick], T['x'][pick], T['y'][pick],
                              'Wikidata and SimpleMaps agree' if agree else ('Wikidata only' if pick == wt else 'SimpleMaps only'),
                              (w[0] if w else ''), '; '.join(n for _, n in sm.get(i, []))])
                stats['add'] += 1
            else:
                review.append([c, iso, name, '', (w[0] if w else ''), '; '.join(n for _, n in sm.get(i, [])), 'sources disagree'])
                stats['review'] += 1
    out = os.path.join(ROOT, 'scripts/names/region_capital_fixes.csv')
    with open(out, 'w', newline='', encoding='utf-8') as f:
        wr = csv.writer(f)
        wr.writerow(['Action', 'Country', 'ISO 3166-2', 'Region', 'Was', 'Capital (GeoNames town)', 'Lon', 'Lat', 'Evidence', 'Wikidata capital', 'SimpleMaps capital(s)'])
        wr.writerows(sorted(fixes, key=lambda r: (r[0], r[1], r[3])))
    rv = os.path.join(ROOT, 'data/names/Region Capital Review.csv')
    with open(rv, 'w', newline='', encoding='utf-8') as f:
        wr = csv.writer(f)
        wr.writerow(['Country', 'ISO 3166-2', 'Region', 'Our capital', 'Wikidata capital', 'SimpleMaps capital(s)', 'Why left for a person', 'Decision'])
        mp = os.path.join(ROOT, 'scripts/names/region_capital_manual.csv')
        manual = {r['ISO 3166-2']: r for r in csv.DictReader(open(mp, encoding='utf-8'))} if os.path.exists(mp) else {}
        dec = lambda iso: (lambda m: (m['Decision'] + (' ' + m['Capital (GeoNames town)'] if m['Capital (GeoNames town)'] else '') + ': ' + m['Why']) if m else '')(manual.get(iso))
        wr.writerows([r + [dec(r[1])] for r in sorted(review)])
    print(json.dumps(stats))


if __name__ == '__main__':
    main()
