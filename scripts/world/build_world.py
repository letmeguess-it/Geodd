#!/usr/bin/env python3
"""World facts for the World & Brain games -> site/shared/data/world_facts.js and site/shared/data/world_shapes.js.

Sources (all open, checked 2026-12-14):
  - Natural Earth 1:50m admin-0 countries (public domain): names, UN region and subregion, continent, outlines, neighbours,
    and the Wikidata id of each country. Population falls back to Natural Earth's estimate.
  - Natural Earth 1:10m rivers and lake centerlines (public domain): which countries each named major river crosses, and its length.
  - World Bank population (World Development Indicators, CC BY 4.0), from the datasets/population mirror on GitHub: the latest
    year of each country. Wikidata's latest dated figure, then Natural Earth's estimate, fill the gaps.
  - Cities of 300,000 people or more from the dashboard's own towns file, site/shared/geo/places.js (GeoNames, CC BY 4.0).
  - Wikidata (CC0), queried by those ids: area, highest point and its height, capital and its position, UN membership.

world_facts.js is small and loaded when the Games tab opens. world_shapes.js holds simplified outlines (for Silhouette and for
finding the country under a click) and is loaded only by the games that need it. Rings: zig-zag deltas at 1/q degree, 5 bits
a character (+63), the same scheme as rivers.js; rings of a country separated by spaces.

Usage:
  python3 scripts/world/build_world.py --stamp 2026-12-14a            # downloads to --cache (default /tmp/world-build)
  python3 scripts/world/build_world.py --stamp 2026-12-14a --offline  # reuse the cached downloads
Needs: shapely and requests (build step only).
"""
import argparse
import csv
import io
import json
import math
import os
import time

import requests
from shapely.geometry import shape, MultiLineString, Polygon, MultiPolygon
from shapely.ops import linemerge
from shapely.strtree import STRtree

NE = 'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/'
WD = 'https://query.wikidata.org/sparql'
WB = 'https://raw.githubusercontent.com/datasets/population/main/data/population.csv'
UA = {'User-Agent': 'WorldMetaExplorer-build/1.0 (https://github.com/letmeguess-it/Geoguessr)'}
Q = 100  # outline points per degree (about 1 km)
KM2 = 'Q712226'; MI2 = 'Q232291'; HA = 'Q35852'; M = 'Q11573'; FT = 'Q3710'
KEEP_TYPES = {'Sovereign country', 'Country', 'Sovereignty', 'Dependency'}
OBSERVERS = {'VA', 'PS'}  # UN observer states, counted as countries here
PARTLY = {'TW', 'XK'}      # widely but not fully recognised, counted as countries here
KINGDOMS = {'NL', 'DK'}    # Wikidata gives UN membership to the Kingdom of the Netherlands / of Denmark, not to the country itself
ALSO = {'IL', 'EH'}
CASPIAN = {'KZ', 'TM', 'AZ'}  # their only shore is the Caspian Sea, a lake: landlocked, as usually counted        # marked Disputed / Indeterminate in Natural Earth: Israel (a UN member) and Western Sahara (a territory here)


# river names as most people know them in English; several Natural Earth names for one river are merged into one entry
RIVER_NAMES = {'Amazonas': 'Amazon', 'Al Furat': 'Euphrates', 'Firat': 'Euphrates', 'Dicle': 'Tigris', 'Huang': 'Yellow River',
               'Yellow': 'Yellow River', 'Ertis': 'Irtysh', 'Godävari': 'Godavari', 'Mahäna Nadï': 'Mahanadi', 'Nu': 'Salween',
               'Tongtian': 'Yangtze', 'Verkhniy Yenisey': 'Yenisey', 'Severnaya Dvina': 'Northern Dvina', 'Zapadnaya Dvina': 'Daugava',
               'Nizhnyaya Tunguska': 'Lower Tunguska', 'Olenëk': 'Olenyok', 'Sénégal': 'Senegal', 'Bénoué': 'Benue', 'Anadyr’': 'Anadyr',
               'Tom’': 'Tom', 'Irrawaddy Delta': 'Irrawaddy', 'Rio Grande': 'Rio Grande'}
RIVER_SKIP = {'Damqogkanbab', 'Grande', 'Braco Menor', 'Damietta Branch', 'Rosetta Branch'}


def zz(v):
    return -2 * v - 1 if v < 0 else 2 * v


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


def fetch(url, path):
    if not os.path.exists(path):
        r = requests.get(url, headers=UA, timeout=180); r.raise_for_status()
        open(path, 'wb').write(r.content)
    return json.load(open(path, encoding='utf-8'))


def sparql(query, ids, path):
    if os.path.exists(path):
        return json.load(open(path, encoding='utf-8'))
    rows = []
    for i in range(0, len(ids), 60):
        vals = ' '.join('wd:' + x for x in ids[i:i + 60])
        r = requests.get(WD, params={'query': query % vals, 'format': 'json'}, headers=UA, timeout=180); r.raise_for_status()
        rows += r.json()['results']['bindings']; time.sleep(1)
    json.dump(rows, open(path, 'w'))
    return rows


FACTS_Q = '''SELECT ?c ?area ?areaUnit ?hp ?hpLabel ?elev ?elevUnit WHERE {
 VALUES ?c { %s }
 OPTIONAL { ?c p:P2046 ?as. ?as psv:P2046 [wikibase:quantityAmount ?area; wikibase:quantityUnit ?areaUnit]. FILTER NOT EXISTS { ?as wikibase:rank wikibase:DeprecatedRank } }
 OPTIONAL { ?c wdt:P610 ?hp. OPTIONAL { ?hp p:P2044/psv:P2044 [wikibase:quantityAmount ?elev; wikibase:quantityUnit ?elevUnit]. } }
 SERVICE wikibase:label { bd:serviceParam wikibase:language "en". }
}'''
POP_Q = '''SELECT ?c ?pop ?t WHERE {
 VALUES ?c { %s }
 ?c p:P1082 ?st. ?st ps:P1082 ?pop. ?st pq:P585 ?t. FILTER NOT EXISTS { ?st wikibase:rank wikibase:DeprecatedRank }
 FILTER(YEAR(?t) >= 2018)
}'''
UN_Q = '''SELECT ?c WHERE {
 VALUES ?c { %s }
 ?c p:P463 ?st. ?st ps:P463 wd:Q1065. FILTER NOT EXISTS { ?st pq:P582 ?end }
}'''
CAP_Q = '''SELECT ?c ?cap ?capLabel ?coord WHERE {
 VALUES ?c { %s }
 ?c p:P36 ?st. ?st ps:P36 ?cap. FILTER NOT EXISTS { ?st pq:P582 ?end } FILTER NOT EXISTS { ?st wikibase:rank wikibase:DeprecatedRank }
 OPTIONAL { ?cap wdt:P625 ?coord. }
 SERVICE wikibase:label { bd:serviceParam wikibase:language "en". }
}'''


def geo_area_km2(geom):  # rough equal-area size, only to choose between Wikidata's area statements
    tot = 0.0
    for p in getattr(geom, 'geoms', [geom]):
        ring = list(p.exterior.coords)
        a = 0.0
        for (x1, y1), (x2, y2) in zip(ring, ring[1:]):
            a += math.radians(x2 - x1) * (2 + math.sin(math.radians(y1)) + math.sin(math.radians(y2)))
        tot += abs(a) * 6371.0 ** 2 / 2
    return tot


def line_km(line):
    c = list(line.coords); d = 0.0
    for (x1, y1), (x2, y2) in zip(c, c[1:]):
        p1, p2 = math.radians(y1), math.radians(y2)
        h = math.sin((p2 - p1) / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(math.radians(x2 - x1) / 2) ** 2
        d += 2 * 6371.0 * math.asin(min(1, math.sqrt(h)))
    return d


def line_len_km(g):
    return sum(line_km(l) for l in getattr(g, 'geoms', [g]) if l.geom_type == 'LineString' and not l.is_empty) if not g.is_empty else 0


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('--stamp', required=True); ap.add_argument('--cache', default='/tmp/world-build')
    ap.add_argument('--out', default='site/shared/data'); ap.add_argument('--offline', action='store_true')
    a = ap.parse_args()
    os.makedirs(a.cache, exist_ok=True)
    adm = fetch(NE + 'ne_50m_admin_0_countries.geojson', os.path.join(a.cache, 'ne_50m_admin_0_countries.geojson'))['features']
    riv = fetch(NE + 'ne_10m_rivers_lake_centerlines.geojson', os.path.join(a.cache, 'ne_10m_rivers.geojson'))['features']

    wbp = os.path.join(a.cache, 'wb_population.csv')
    if not os.path.exists(wbp):
        r = requests.get(WB, headers=UA, timeout=180); r.raise_for_status(); open(wbp, 'wb').write(r.content)
    wb = {}
    for row in csv.DictReader(io.open(wbp, encoding='utf-8')):
        k = row['Country Code']
        if row['Value'] and (k not in wb or int(row['Year']) > wb[k][0]): wb[k] = (int(row['Year']), float(row['Value']))
    feats, others = [], []
    for f in adm:
        p = f['properties']; iso = p.get('ISO_A2_EH') or p.get('ISO_A2')
        if (p['TYPE'] not in KEEP_TYPES and iso not in PARTLY | OBSERVERS | ALSO) or not iso or iso == '-99' or not f.get('geometry'):
            if f.get('geometry'): others.append(shape(f['geometry']).buffer(0.006))  # Somaliland, N. Cyprus...: land, not coast
            continue
        feats.append((iso, p, shape(f['geometry']).buffer(0)))
    # one feature per code: Australia, not its small island territories that share 'AU'
    homes = {iso for iso, p, _ in feats if p.get('HOMEPART') == 1}
    feats = [t for t in feats if t[1].get('HOMEPART') == 1 or t[0] not in homes]
    ids = sorted({p['WIKIDATAID'] for _, p, _ in feats if p.get('WIKIDATAID')})
    facts = sparql(FACTS_Q, ids, os.path.join(a.cache, 'wd_facts.json'))
    caps = sparql(CAP_Q, ids, os.path.join(a.cache, 'wd_capitals.json'))
    members = {r['c']['value'].rsplit('/', 1)[1] for r in sparql(UN_Q, ids, os.path.join(a.cache, 'wd_un.json'))}  # current members only
    W = {}
    for r in facts:
        q = r['c']['value'].rsplit('/', 1)[1]; w = W.setdefault(q, {'area': [], 'pop': [], 'hp': [], 'un': False, 'cap': []})
        if 'area' in r:
            v = float(r['area']['value']); u = r.get('areaUnit', {}).get('value', '').rsplit('/', 1)[-1]
            v = v if u == KM2 else v * 2.589988 if u == MI2 else v / 100 if u == HA else None
            if v and v > 0: w['area'].append(v)
        if 'hp' in r and 'elev' in r:
            v = float(r['elev']['value']); u = r.get('elevUnit', {}).get('value', '').rsplit('/', 1)[-1]
            v = v if u == M else v * 0.3048 if u == FT else None
            if v is not None and 'hpLabel' in r and not r['hpLabel']['value'].startswith('Q'):
                w['hp'].append((v, r['hpLabel']['value']))
    latest = {}  # the most recent dated population of each country (2018 or later)
    for r in sparql(POP_Q, ids, os.path.join(a.cache, 'wd_pop.json')):
        q = r['c']['value'].rsplit('/', 1)[1]; t = r['t']['value'][:10]
        if q not in latest or t > latest[q][0] or (t == latest[q][0] and float(r['pop']['value']) > latest[q][1]):
            latest[q] = (t, float(r['pop']['value']))
    for q, (t, v) in latest.items():
        W.setdefault(q, {'area': [], 'pop': [], 'hp': [], 'un': False, 'cap': []})['pop'] = [v]
    for r in caps:
        q = r['c']['value'].rsplit('/', 1)[1]; w = W.setdefault(q, {'area': [], 'pop': [], 'hp': [], 'un': False, 'cap': []})
        lab = r.get('capLabel', {}).get('value', '')
        if 'coord' in r and lab and not lab.startswith('Q'):
            x, y = r['coord']['value'].replace('Point(', '').replace(')', '').split()
            w['cap'].append((lab, round(float(x), 3), round(float(y), 3)))

    own = {}
    capjs = os.path.join(a.out, 'capitals.js')
    if os.path.exists(capjs):
        txt = open(capjs, encoding='utf-8').read(); txt = txt[txt.index('[', txt.index('window.CAPITALS')):txt.rindex(']') + 1]
        for n, cap, x, y in json.loads(txt): own[n] = [cap, x, y]
    out, geoms = [], {}
    for iso, p, g in sorted(feats, key=lambda t: t[1]['NAME']):
        if iso in geoms:
            continue
        w = W.get(p.get('WIKIDATAID'), {'area': [], 'pop': [], 'hp': [], 'un': False, 'cap': []}); w['un'] = p.get('WIKIDATAID') in members or iso in KINGDOMS
        ga = geo_area_km2(g)
        area = min(w['area'], key=lambda v: abs(math.log(v / ga))) if w['area'] and ga else ga  # the statement nearest the map's own size
        b = wb.get(p.get('ISO_A3_EH')) or wb.get(p.get('ADM0_A3')) or (wb.get('XKX') if iso == 'XK' else None)
        pop, popy = (b[1], b[0]) if b else (max(w['pop']), 0) if w['pop'] else (float(p.get('POP_EST') or 0), 0)
        hp = max(w['hp']) if w['hp'] else None
        cap = sorted(w['cap'], key=lambda c: (c[1] - p['LABEL_X']) ** 2 + (c[2] - p['LABEL_Y']) ** 2) if w['cap'] else []
        mine = own.get(p['NAME']) or own.get(p['ADMIN']) or own.get(p['NAME_LONG'])
        if mine: cap = [tuple(mine)] + [c for c in cap if c[0] != mine[0]]
        simp = lambda t: ''.join(ch for ch in t.lower() if ch.isalnum())
        if mine: cap = [cap[0]] + [c for c in cap[1:] if not simp(c[0]).startswith(simp(mine[0]))]  # 'Washington, D.C.' is our 'Washington'
        seats = sorted({c[0] for c in cap})
        sov = p['TYPE'] != 'Dependency' and iso != 'EH' and (w['un'] or iso in OBSERVERS or iso in PARTLY)
        cont = p['CONTINENT'] if p['CONTINENT'] != 'Seven seas (open ocean)' else {'Africa': 'Africa', 'Asia': 'Asia', 'Oceania': 'Oceania', 'Americas': 'South America'}.get(p['REGION_UN'], p['REGION_UN'])
        geoms[iso] = g
        nm = p['NAME_LONG'] if '.' in p['NAME'] else p['NAME']  # 'Dem. Rep. Congo' -> 'Democratic Republic of the Congo'
        nm = {'eSwatini': 'Eswatini'}.get(nm, nm)
        out.append({'i': iso, 'n': nm, 'nl': p['NAME'] if nm != p['NAME'] else p['NAME_LONG'] if p['NAME_LONG'] != p['NAME'] else '', 'f': p['FORMAL_EN'] or '',
                    'alt': p.get('NAME_ALT') or '', 'sov': 1 if sov else 0, 'un': 1 if w['un'] else 0, 'of': p['SOVEREIGNT'] if p['TYPE'] == 'Dependency' else '',
                    'r': p['REGION_UN'], 'sr': p['SUBREGION'], 'ct': cont, 'pop': int(round(pop)), 'py': popy, 'area': round(area), 'gdp': int(p.get('GDP_MD') or 0),
                    'hp': [hp[1], round(hp[0])] if hp else None, 'cap': list(cap[0]) if cap else None, 'caps': [x for x in seats if not cap or x != cap[0][0]],
                    'x': round(p['LABEL_X'], 2), 'y': round(p['LABEL_Y'], 2), 'wd': p.get('WIKIDATAID') or ''})
    byiso = {c['i']: c for c in out}
    # neighbours: outlines that touch (a 2 km margin closes the gaps of the 1:50m generalisation)
    isos = list(geoms); tree = STRtree([geoms[i] for i in isos]); grown = {i: geoms[i].buffer(0.02) for i in isos}
    for i in isos:
        nb = set()
        for j in tree.query(grown[i]):
            o = isos[j]
            if o != i and grown[i].intersects(geoms[o]): nb.add(o)
        byiso[i]['nb'] = sorted(nb)
        rest = geoms[i].boundary
        for o in nb: rest = rest.difference(geoms[o].buffer(0.006))
        for o in others:
            if o.intersects(rest): rest = rest.difference(o)
        byiso[i]['sea'] = 0 if i in CASPIAN else 1 if not nb or line_len_km(rest) >= 3 else 0  # coastline: the outline not shared with a neighbour
        byiso[i]['land'] = 1 if any(geoms[i].touches(geoms[o]) or geoms[i].intersects(geoms[o]) or grown[i].intersects(geoms[o]) for o in nb) else 0
    # rivers: named major rivers (rank 0-6), the countries they cross in order of length inside each, and their length
    groups = {}
    for f in riv:
        p, geom = f['properties'], f.get('geometry')
        if not geom or (p.get('featurecla') or '').startswith('Lake'): continue
        rank = int(round(p.get('scalerank') or 10)); name = ' '.join((p.get('name_en') or p.get('name') or '').split())
        name = RIVER_NAMES.get(name, name)
        if rank > 6 or not name or name in RIVER_SKIP: continue
        s = shape(geom); groups.setdefault(name, []).extend(list(getattr(s, 'geoms', [s])))
    rivers = []
    for name, parts in sorted(groups.items()):
        ml = linemerge(MultiLineString(parts)) if len(parts) > 1 else parts[0]
        km = sum(line_km(l) for l in getattr(ml, 'geoms', [ml]))
        cs = []
        for j in tree.query(ml):
            o = isos[j]; inside = ml.intersection(geoms[o])
            if not inside.is_empty:
                k = sum(line_km(l) for l in getattr(inside, 'geoms', [inside]) if l.geom_type == 'LineString')
                if k >= 15: cs.append((k, o))
        if cs and km >= 150:
            rivers.append([name, round(km), [o for _, o in sorted(cs, reverse=True)]])
    towns = os.path.join(os.path.dirname(a.out.rstrip('/')), 'geo', 'places.js')
    cities = []
    if os.path.exists(towns):
        txt = open(towns, encoding='utf-8').read(); k = txt.index('window.TOWNS=') + len('window.TOWNS=')
        T, _ = json.JSONDecoder().raw_decode(txt[k:])
        for j, nm in enumerate(T['n']):
            iso = T['cc'][T['c'][j]]; iso = 'GB' if iso == 'UK' else iso
            if T['p'][j] >= 300000 and iso in byiso: cities.append([nm, iso, T['p'][j], T['x'][j], T['y'][j]])
    facts_body = {'build': a.stamp, 'c': out, 'rv': rivers, 'ci': cities}
    with open(os.path.join(a.out, 'world_facts.js'), 'w', encoding='utf-8') as fh:
        fh.write('/* World facts for the World & Brain games. Built by scripts/world/build_world.py; do not edit by hand.\n'
                 '   Natural Earth 1:50m countries and 1:10m rivers (public domain); area, population, highest point, capital and UN\n'
                 '   membership from Wikidata (CC0). c: i ISO code, n name, sov country (1) or territory (0), r/sr UN region and subregion,\n'
                 '   ct continent, caps other seats of government, pop (py: its World Bank year, 0 = Wikidata or Natural Earth), area km², gdp (US$ million, Natural Earth), hp [highest point, m], cap [capital, lon, lat], x/y label\n'
                 '   point, nb neighbours, land 1 if it has a land border, sea 1 if it has a coast. ci: [city, country, people, lon, lat]. rv: [river, km, countries it crosses, longest stretch first]. */\n')
        fh.write('window.WORLD=' + json.dumps(facts_body, ensure_ascii=False, separators=(',', ':')) + ';\n')
    shapes = {}
    for i, g in geoms.items():
        polys = sorted(getattr(g, 'geoms', [g]), key=lambda p: -p.area)
        big = polys[0].area; keep = []
        for p in polys:
            if p.area < big * 0.002 and len(keep) >= 1 and p.area < 0.02: continue  # specks; the largest piece always stays
            s = p.simplify(0.02 if big > 5 else 0.008, preserve_topology=True)
            if s.is_empty: continue
            for q in getattr(s, 'geoms', [s]):
                if isinstance(q, Polygon) and len(q.exterior.coords) >= 4: keep.append(encode(q.exterior.coords))
        shapes[i] = ' '.join(keep)
    with open(os.path.join(a.out, 'world_shapes.js'), 'w', encoding='utf-8') as fh:
        fh.write('/* Country outlines for the World & Brain games (Silhouette, and the country under a click). Natural Earth 1:50m\n'
                 '   admin-0 countries (public domain), simplified. Built by scripts/world/build_world.py; do not edit by hand.\n'
                 '   Rings: zig-zag deltas at 1/q degree, 5 bits a character (+63); rings of a country separated by spaces. */\n')
        fh.write('window.WORLD_SHAPES=' + json.dumps({'build': a.stamp, 'q': Q, 's': shapes}, ensure_ascii=False, separators=(',', ':')) + ';\n')
    print(len(out), 'places,', sum(c['sov'] for c in out), 'countries,', len(rivers), 'rivers,', len(cities), 'cities')


if __name__ == '__main__':
    main()
