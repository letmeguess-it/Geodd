# Districts, step 2: each geoBoundaries ADM2 district is placed in the state (region) it lies in and cut to that state's outline as drawn
# on the page (work/districts/regions.geojson, from step 1).
# - A district goes to the state holding most of it. Real districts sit inside one state; most overlap with a second state comes from our
#   state outlines being coarser than the district data. A second piece is kept only when it holds at least 40% of the district (a real
#   regrouping, such as Botswana's town districts or Kazakhstan's 2022 regions).
# - Gaps left inside a state (the two sources draw borders a little differently) go to the district they touch most, when the gap is
#   under 2% of the state. A bigger gap is filled from the source: the districts that cover it get a piece in this state too (marked split);
#   whatever no district covers stays empty.
# - A state left with one district gets none: the district would only repeat the state.
# Where step 0 fetched an ADM3 file (ADM2 is the regions' own level) that file is used instead.
# Writes work/districts/pieces/<CC>.geojson. Run from scripts/borders: python3 districts_2_assign.py [CC ...]
import json, os, sys, math, collections
from shapely.geometry import shape, mapping, Polygon, MultiPolygon
from shapely.ops import unary_union, polylabel
from shapely.strtree import STRtree
from shapely import make_valid

HERE = os.path.dirname(os.path.abspath(__file__))
WORK = os.path.join(os.environ.get('BORDERS_WORK', os.path.join(HERE, 'work')), 'districts')
ISO3 = dict(l.split() for l in open(os.path.join(HERE, 'iso3.txt')) if l.strip())
MIN_SHARE, SPLIT_SHARE, GAP_MAX, PART_MIN = 0.10, 0.40, 0.02, 0.005


def polys(g):
    """Polygon parts only (intersections can leave lines and points)."""
    if g.is_empty: return []
    if isinstance(g, Polygon): return [g]
    if isinstance(g, MultiPolygon): return list(g.geoms)
    return [p for x in getattr(g, 'geoms', []) for p in polys(x)]


def mp(parts):
    parts = [p for p in parts if not p.is_empty and p.area > 0]
    return MultiPolygon(parts) if parts else MultiPolygon()


def load_gb(path):
    out = []
    for f in json.load(open(path))['features']:
        if not f.get('geometry'): continue
        p = f['properties']; nm = (p.get('shapeName') or '').strip()
        if 'Ã' in nm or 'Â' in nm:  # UTF-8 read as Latin-1 in some geoBoundaries files
            try: nm = nm.encode('latin-1').decode('utf-8')
            except (UnicodeEncodeError, UnicodeDecodeError): pass
        nm = nm.rstrip('*').strip()  # geoBoundaries marks names cut short with a trailing *
        g = make_valid(shape(f['geometry']))
        if g.area > 0: out.append({'id': p.get('shapeID') or '', 'name': nm, 'geom': g})
    return out


def km2(g):
    c = g.centroid; return g.area * 111.32 * 111.32 * math.cos(math.radians(c.y))


def label(g):
    big = max(polys(g), key=lambda p: p.area)
    try: return polylabel(big, tolerance=max(1e-4, math.sqrt(big.area) / 200))
    except Exception: return big.representative_point()


regions = collections.defaultdict(list)
fc = json.load(open(os.path.join(WORK, 'regions.geojson')))
for f in fc['features']:
    regions[f['properties']['cc']].append((f['properties']['r'], make_valid(shape(f['geometry']))))
os.makedirs(os.path.join(WORK, 'pieces'), exist_ok=True)
RP = os.path.join(WORK, 'report_assign.json')
report = json.load(open(RP)) if sys.argv[1:] and os.path.exists(RP) else {}  # a partial run updates the full report
# Countries whose geoBoundaries ADM2 file can't be used. Namibia (NAM ADM2, 2007 constituencies): the names sit on the wrong shapes
# ("Otjiwarongo" lies in Oshikoto, "Luderitz" is given to seven shapes, two of them in Kavango), so every label would teach a wrong place.
# Checked 2026-12-13: of 109 shapes, 1 holds a town of its own name. No districts until a correct source is found.
BROKEN = {'NA': 'geoBoundaries NAM ADM2 names are attached to the wrong shapes'}
for cc in sys.argv[1:] or sorted(regions):
    if cc in BROKEN:
        report[cc] = {'adm2': False, 'skipped': BROKEN[cc]}
        stale = os.path.join(WORK, 'pieces', cc + '.geojson')
        if os.path.exists(stale): os.remove(stale)
        continue
    a3 = ISO3.get(cc); src = os.path.join(WORK, 'gb', f'{a3}.geojson') if a3 else ''
    if a3 and os.path.exists(os.path.join(WORK, 'gb', f'{a3}_ADM3.geojson')): src = os.path.join(WORK, 'gb', f'{a3}_ADM3.geojson')  # ADM2 = the sheet's regions
    regs = regions[cc]
    if len(regs) < 1 or not src or not os.path.exists(src):
        report[cc] = {'adm2': False}; continue
    dist = load_gb(src)
    rid = [r for r, _ in regs]; rgeo = [g for _, g in regs]; tree = STRtree(rgeo); dtree = STRtree([d['geom'] for d in dist])
    per = collections.defaultdict(list)  # region -> [piece dicts]
    dropped = 0
    for d in dist:
        A = d['geom'].area; parts = []
        for k in tree.query(d['geom']):
            inter = rgeo[k].intersection(d['geom'])
            ps = [p for p in polys(inter) if p.area >= PART_MIN * A]
            if ps and sum(p.area for p in ps) >= MIN_SHARE * A: parts.append((rid[k], ps, sum(p.area for p in ps) / A))
        if not parts: dropped += 1; continue
        parts.sort(key=lambda x: -x[2]); parts = parts[:1] + [x for x in parts[1:] if x[2] >= SPLIT_SHARE]
        for r, ps, share in parts:
            per[r].append({'id': d['id'], 'name': d['name'], 'parts': ps, 'share': round(share, 3), 'split': len(parts) > 1})
    out = []; gaps_filled = gaps_left = 0; single = 0
    for r, g in regs:
        pcs = per.get(r, [])
        if len(pcs) < 2: single += bool(pcs); continue
        u = unary_union([p for pc in pcs for p in pc['parts']])
        for gap in polys(g.difference(u)):
            if gap.area < GAP_MAX * g.area:
                touch = gap.buffer(1e-4)
                best = max(range(len(pcs)), key=lambda i: sum(touch.intersection(p).area for p in pcs[i]['parts']))
                pcs[best]['parts'].append(gap); gaps_filled += 1
            else:  # a real piece of a district that mostly lies in the next state
                got = False
                for j in dtree.query(gap):
                    ps = [p for p in polys(gap.intersection(dist[j]['geom'])) if p.area >= 0.1 * gap.area]
                    if not ps: continue
                    have = next((pc for pc in pcs if pc['id'] == dist[j]['id']), None)
                    if have: have['parts'].extend(ps)
                    else: pcs.append({'id': dist[j]['id'], 'name': dist[j]['name'], 'parts': ps, 'share': round(sum(p.area for p in ps) / dist[j]['geom'].area, 3), 'split': True})
                    got = True
                if got: gaps_filled += 1
                else: gaps_left += 1
        for k, pc in enumerate(pcs):
            geom = make_valid(unary_union(pc['parts']))
            geom = mp([p for p in polys(geom)])
            if geom.is_empty: continue
            lp = label(geom)
            out.append({'type': 'Feature', 'properties': {'key': f'{cc}-{r}-{k + 1}', 'cc': cc, 'r': r, 'id': pc['id'], 'name': pc['name'], 'lvl': 'ADM3' if src.endswith('_ADM3.geojson') else 'ADM2',
                        'share': pc['share'], 'split': pc['split'], 'x': round(lp.x, 5), 'y': round(lp.y, 5), 'km2': round(km2(geom), 1)},
                        'geometry': mapping(geom)})
    json.dump({'type': 'FeatureCollection', 'features': out}, open(os.path.join(WORK, 'pieces', f'{cc}.geojson'), 'w'))
    report[cc] = {'adm2': True, 'districts_in': len(dist), 'pieces': len(out), 'dropped_outside': dropped, 'gaps_filled': gaps_filled,
                  'gaps_left': gaps_left, 'states_with_districts': len({f['properties']['r'] for f in out}), 'states': len(regs), 'single_skipped': single}
    print(cc, report[cc], flush=True)
json.dump(report, open(RP, 'w'), indent=1)
