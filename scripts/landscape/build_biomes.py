#!/usr/bin/env python3
"""Biomes for the map's Biomes layer and the Key Card's biome line (Phase 3 of the imagery plan).

Source: RESOLVE Ecoregions 2017 (Dinerstein et al. 2017), CC BY 4.0, https://ecoregions.appspot.com/
  https://storage.googleapis.com/teow2016/Ecoregions2017.zip (about 150 MB). The 846 ecoregions belong to 14 biomes; the one
  "Rock and Ice" area (biome N/A, mostly Antarctica) is kept as a 15th class.

Steps:
  1. Merge the ecoregions into biomes and simplify them with shared borders kept (mapshaper, build step only, MPL-2.0):
       npx mapshaper@0.6 -i Ecoregions2017.shp encoding=latin1 -each 'b = BIOME_NAME=="N/A" ? 15 : BIOME_NUM' -dissolve2 b \\
         -simplify interval=5000 keep-shapes -filter-islands min-area=250km2 remove-empty -clean \\
         -o format=geojson precision=0.01 biomes.geojson
     (about 5 km detail; islands under 250 km2 dropped; mangroves keep about 90% of their area)
  2. The page's own region shapes: node scripts/borders/districts_1_regions.cjs  (writes work/districts/regions.geojson)
  3. python3 scripts/landscape/build_biomes.py biomes.geojson work/districts/regions.geojson --stamp 2026-12-13a
Writes:
  site/shared/data/biomes.js        the biome shapes for the map layer (loaded when Biomes is switched on)
  site/shared/data/biome_shares.js  each country's and region's top three biomes by share of its area (loaded with the Key Card)
Region shares are keyed by ISO 3166-2 code (by "code|name" where several regions share one code), so they survive rebuilds
of regions.js. Shares are of the land the biomes cover (lakes and glaciers outside the map count as nothing), rounded, 5% and up.
Needs: shapely (build step only).
"""
import argparse
import collections
import json
import math
import os

from shapely.geometry import shape
from shapely.strtree import STRtree
from shapely import make_valid

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
Q = 100  # points per degree in the map file (0.01 degree, about 1 km)

# short names for the page, and the colours RESOLVE's own biome map uses (COLOR_BIO), so the layer matches their map
BIOMES = {
    1: ('Tropical moist forest', '#38A700'), 2: ('Tropical dry forest', '#CCCD65'), 3: ('Tropical conifer forest', '#88CE66'),
    4: ('Temperate broadleaf and mixed forest', '#00734C'), 5: ('Temperate conifer forest', '#458970'), 6: ('Boreal forest (taiga)', '#7AB6F5'),
    7: ('Tropical grassland and savanna', '#FEAA01'), 8: ('Temperate grassland and steppe', '#FEFF73'), 9: ('Flooded grassland', '#BEE7FF'),
    10: ('Montane grassland and shrubland', '#D6C39D'), 11: ('Tundra', '#9ED7C2'), 12: ('Mediterranean woodland and scrub', '#FE0000'),
    13: ('Desert and dry shrubland', '#CC6767'), 14: ('Mangroves', '#FE01C4'), 15: ('Rock and ice', '#D9DEE3'),
}


def zz(v):
    return -2 * v - 1 if v < 0 else 2 * v


def enc(coords):
    out, px, py, first = [], 0, 0, True
    for x, y in coords:
        qx, qy = round(x * Q), round(y * Q)
        if not first and (qx, qy) == (px, py):
            continue
        first = False
        for d in (qx - px, qy - py):
            v = zz(d)
            while v >= 32:
                out.append(chr((v & 31 | 32) + 63)); v >>= 5
            out.append(chr(v + 63))
        px, py = qx, qy
    return ''.join(out)


def polys(g):  # every polygon in g, also inside collections (make_valid can return a mix of polygons and lines)
    if g.geom_type == 'Polygon':
        return [g]
    return [p for x in getattr(g, 'geoms', []) for p in polys(x)]


def area(g):  # roughly equal-area: square degrees scaled by the cosine of each piece's latitude
    return sum(p.area * math.cos(math.radians(p.centroid.y)) for p in polys(g))


def top(counter):
    tot = sum(counter.values())
    if not tot:
        return ''
    rows = sorted(((b, 100 * a / tot) for b, a in counter.items()), key=lambda r: -r[1])
    return ','.join('%d:%d' % (b, round(p)) for b, p in rows[:3] if round(p) >= 5)


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('biomes'); ap.add_argument('regions'); ap.add_argument('--stamp', required=True)
    a = ap.parse_args()
    feats = json.load(open(a.biomes, encoding='utf-8'))['features']
    bio = {int(f['properties']['b']): make_valid(shape(f['geometry'])) for f in feats}
    # 1. the map file: per biome, its polygons (rings split by spaces, polygons by ';')
    shapes = {str(b): ';'.join(' '.join(enc(r.coords) for r in [p.exterior, *p.interiors]) for p in polys(g)) for b, g in sorted(bio.items())}
    head = ('/* Biomes for the map\'s Biomes layer: RESOLVE Ecoregions 2017 (Dinerstein et al. 2017, CC BY 4.0), merged into biomes and\n'
            '   simplified (about 5 km). Built by scripts/landscape/build_biomes.py; do not edit by hand. Rings: zig-zag deltas at 1/q degree,\n'
            '   5 bits a character (+63); rings of a polygon split by spaces, polygons by ";". */\n')
    meta = {str(b): {'n': n, 'c': c} for b, (n, c) in BIOMES.items()}
    with open(os.path.join(ROOT, 'site/shared/data/biomes.js'), 'w', encoding='utf-8') as f:
        f.write(head + 'window.BIOMES=' + json.dumps({'build': a.stamp, 'q': Q, 'b': meta, 's': shapes}, ensure_ascii=False, separators=(',', ':')) + ';\n')
    # 2. shares per region and country
    pieces = [(b, p) for b, g in bio.items() for p in polys(g)]
    tree = STRtree([p for _, p in pieces])
    regs = json.load(open(a.regions, encoding='utf-8'))['features']
    count = collections.Counter(f['properties']['iso'] for f in regs)
    rshare, cshare = {}, collections.defaultdict(collections.Counter)
    for f in regs:
        pr = f['properties']; g = make_valid(shape(f['geometry']))
        c = collections.Counter()
        for i in tree.query(g):
            b, p = pieces[i]
            x = p.intersection(g)
            if not x.is_empty:
                c[b] += area(x)
        key = pr['iso'] if count[pr['iso']] == 1 else pr['iso'] + '|' + pr['n']
        s = top(c)
        if s:
            rshare[key] = s
        cshare[pr['cc']].update(c)
    body = {'build': a.stamp, 'c': {cc: top(c) for cc, c in sorted(cshare.items()) if top(c)}, 'r': rshare}
    with open(os.path.join(ROOT, 'site/shared/data/biome_shares.js'), 'w', encoding='utf-8') as f:
        f.write('/* Each country\'s and region\'s top three biomes, "biome:percent", from RESOLVE Ecoregions 2017 (CC BY 4.0) and our own\n'
                '   region shapes. Built by scripts/landscape/build_biomes.py; do not edit by hand. Biome names and colours: window.BIOME_INFO. */\n')
        f.write('window.BIOME_INFO=' + json.dumps({str(b): [n, c] for b, (n, c) in BIOMES.items()}, separators=(',', ':')) + ';\n')
        f.write('window.BIOME_SHARES=' + json.dumps(body, ensure_ascii=False, separators=(',', ':')) + ';\n')
    print(len(bio), 'biomes;', len(rshare), 'regions and', len(body['c']), 'countries with shares')


if __name__ == '__main__':
    main()
