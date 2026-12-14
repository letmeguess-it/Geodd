#!/usr/bin/env python3
"""Major rivers for the map's Rivers layer (Phase 3 of the imagery plan) -> site/shared/data/rivers.js.

Source: Natural Earth 1:10m "rivers and lake centerlines" (public domain), the global file only. Its regional supplements
(Europe, North America, Australia) are left out on purpose, so rivers are drawn to the same depth on every continent.
HydroSHEDS HydroRIVERS was the first choice but its version 1 licence asks for end-user licences, records of end users and
no stand-alone distribution, which a public static site cannot meet (checked 2026-12-13).

Each line keeps Natural Earth's own scale rank (rank 0-10, smaller = bigger river) and its min_zoom, so the map can show the
biggest rivers on the whole globe and the rest as you zoom in, up to zoom 8 where the map's own OpenStreetMap waterways take over.
Lines are simplified by rank (bigger rivers keep more points) and stored as zig-zag deltas at 0.001 degrees (about 110 m),
5 bits a character (+63), the same scheme as the arcs in site/shared/geo/geo.js.

Usage:
  curl -sSL -o ne_rivers.geojson https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_10m_rivers_lake_centerlines.geojson
  python3 scripts/landscape/build_rivers.py ne_rivers.geojson site/shared/data/rivers.js --stamp 2026-12-13a
Needs: shapely (build step only).
"""
import argparse
import json

from shapely.geometry import shape, LineString, MultiLineString
from shapely.ops import linemerge

Q = 1000  # points per degree


def zz(v):
    return -2 * v - 1 if v < 0 else 2 * v  # zig-zag: 0,-1,1,-2 -> 0,1,2,3 (matches the decoders: odd = negative)


def encode(coords):
    out, px, py = [], 0, 0
    for x, y in coords:
        qx, qy = round(x * Q), round(y * Q)
        for d in (qx - px, qy - py):
            v = zz(d)
            while v >= 32:
                out.append(chr((v & 31 | 32) + 63)); v >>= 5
            out.append(chr(v + 63))
        px, py = qx, qy
    return ''.join(out)


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('src'); ap.add_argument('out'); ap.add_argument('--stamp', required=True)
    a = ap.parse_args()
    g = json.load(open(a.src, encoding='utf-8'))
    groups = {}  # (name, rank, min_zoom) -> lines; Natural Earth splits one river into many pieces
    for f in g['features']:
        p, geom = f['properties'], f.get('geometry')
        if not geom:
            continue
        rank = int(round(p.get('scalerank') or 10)); mz = float(p.get('min_zoom') or 7)
        if (p.get('featurecla') or '').startswith('Lake'):
            continue  # lake centerlines: the lakes themselves are already drawn as water
        name = (p.get('name_en') or p.get('name') or '').strip()
        s = shape(geom)
        groups.setdefault((name, rank, mz), []).extend(list(getattr(s, 'geoms', [s])))
    names, ranks, mzs, lines = [], [], [], []
    pts = 0
    for (name, rank, mz), parts in sorted(groups.items(), key=lambda kv: (kv[0][1], kv[0][0])):
        merged = linemerge(MultiLineString(parts)) if len(parts) > 1 else parts[0]
        tol = 0.008 if rank <= 3 else 0.016 if rank <= 6 else 0.025  # degrees (a pixel is about 0.005 at zoom 8, where the layer has faded out)
        merged = merged.simplify(tol, preserve_topology=False)
        segs = [l for l in getattr(merged, 'geoms', [merged]) if isinstance(l, LineString) and len(l.coords) >= 2]
        if not segs:
            continue
        names.append(name); ranks.append(rank); mzs.append(mz)
        lines.append(' '.join(encode(l.coords) for l in segs)); pts += sum(len(l.coords) for l in segs)
    body = {'build': a.stamp, 'q': Q, 'n': names, 'r': ranks, 'z': mzs, 'l': lines}
    with open(a.out, 'w', encoding='utf-8') as f:
        f.write('/* Major rivers for the map\'s Rivers layer. Natural Earth 1:10m rivers and lake centerlines (public domain).\n'
                '   Built by scripts/landscape/build_rivers.py; do not edit by hand. Lines: zig-zag deltas at 1/q degree, 5 bits a\n'
                '   character (+63), pieces of one river separated by spaces. */\n')
        f.write('window.RIVERS=' + json.dumps(body, ensure_ascii=False, separators=(',', ':')) + ';\n')
    print(len(names), 'rivers,', pts, 'points ->', a.out)


if __name__ == '__main__':
    main()
