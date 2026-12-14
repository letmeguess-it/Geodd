#!/usr/bin/env python3
"""Region names and capitals from Wikidata (CC0), for Phase 2 of the imagery plan.

For every region in site/shared/geo/regions.js (joined by its ISO 3166-2 code, Wikidata property P300) it fetches:
  - the region's label in each official language of its country (Unicode CLDR territoryInfo), and in English;
  - the region's capital (P36): its English label and position (P625).
Then it writes data/names/wikidata_regions.json:
  regions   {ISO: [label, ...]}  labels search does not know yet (same folding as search.js), for names_extra.js
  review    rows for a person to check: a local-script alias we carry that Wikidata does not have for that region
            (a possible error, such as a neighbouring region's name), and regions Wikidata could not find
  capitals  {ISO: [name, lon, lat, qid]}  Wikidata's capital for each region, for the capitals cross-check
Nothing in the site's release set (regions.js and the files built with it) is changed.

Usage (needs network to query.wikidata.org):
  python3 scripts/names/wikidata_regions.py --cldr /path/to/cldr --out data/names/wikidata_regions.json
"""
import argparse
import json
import os
import re
import subprocess
import sys
import time
import unicodedata
import urllib.parse
import urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
UA = 'WorldMetaExplorer-build/1.0 (https://github.com/letmeguess-it/Geoguessr; build script, run by hand)'
PF = {'ł': 'l', 'ø': 'o', 'æ': 'ae', 'œ': 'oe', 'đ': 'd', 'ð': 'd', 'þ': 'th', 'ı': 'i', 'ß': 'ss'}


def key(s):
    s = unicodedata.normalize('NFD', s.lower())
    s = ''.join(ch for ch in s if not ('̀' <= ch <= 'ͯ'))
    s = unicodedata.normalize('NFC', s)
    s = ''.join(PF.get(ch, ch) for ch in s)
    return ' '.join(t for t in re.split(r'[^\w]+', s) if t)


def regions():
    js = "global.window={};require(%r);process.stdout.write(JSON.stringify(window.REGIONS.map(r=>[r.c,r.i,r.n,r.e||'',r.a||''])))" % \
        os.path.join(ROOT, 'site/shared/geo/regions.js')
    return json.loads(subprocess.run(['node', '-e', js], capture_output=True, text=True, check=True).stdout)


def official_langs(cldr):
    ti = json.load(open(os.path.join(cldr, 'cldr-core/package/supplemental/territoryInfo.json')))['supplemental']['territoryInfo']
    out = {}
    for iso, info in ti.items():
        ls = []
        for lang, v in (info.get('languagePopulation') or {}).items():
            if v.get('_officialStatus', '') in ('official', 'de_facto_official'):  # national only: regional minority languages are not what most signs say
                ls.append(lang.split('_')[0])
        out[iso] = sorted(set(ls))
    return out


def sparql(q):
    data = urllib.parse.urlencode({'query': q}).encode()
    req = urllib.request.Request('https://query.wikidata.org/sparql', data=data,
                                 headers={'Accept': 'application/sparql-results+json', 'User-Agent': UA,
                                          'Content-Type': 'application/x-www-form-urlencoded'})
    for attempt in range(4):
        try:
            with urllib.request.urlopen(req, timeout=120) as r:
                return json.load(r)['results']['bindings']
        except Exception as e:  # 429 / 5xx: back off and retry
            if attempt == 3:
                raise
            time.sleep(5 * (attempt + 1))


# administrative words that signs usually leave out: the label is kept, and a short form without them is added
ADMIN = re.compile(r'^(?:จังหวัด|ខេត្ត|ແຂວງ|ນະຄອນຫຼວງ)\s*|\s*(?:རྫོང་ཁག|පළාත|දිස්ත්‍රික්කය|მხარე)$')


def forms(label):
    """The label without anything after a comma (', Sri Lanka'), and a short form without the administrative word."""
    full = label.split(',')[0].strip()
    short = ADMIN.sub('', full).strip()
    return [x for x in dict.fromkeys([full, short]) if x]


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('--cldr', required=True)
    ap.add_argument('--out', required=True)
    a = ap.parse_args()
    R = regions()
    langs = official_langs(a.cldr)
    by_c = {}
    for c, iso, n, e, al in R:
        by_c.setdefault(c, []).append((iso, n, e, al))
    labels, caps, items = {}, {}, {}
    for k, (c, rows) in enumerate(sorted(by_c.items())):
        L = sorted(set(langs.get('GB' if c == 'UK' else c, [])) | {'en'})
        isos = ' '.join('"%s"' % r[0] for r in rows)
        lf = ','.join('"%s"' % l for l in L)
        q = ('SELECT ?iso ?item ?label ?cap ?capLabel ?coord WHERE { VALUES ?iso { %s } ?item wdt:P300 ?iso . '
             'OPTIONAL { ?item rdfs:label ?label . FILTER(LANG(?label) IN (%s)) } '
             'OPTIONAL { ?item wdt:P36 ?cap . ?cap rdfs:label ?capLabel . FILTER(LANG(?capLabel) = "en") OPTIONAL { ?cap wdt:P625 ?coord } } }') % (isos, lf)
        for b in sparql(q):
            iso = b['iso']['value']
            items.setdefault(iso, set()).add(b['item']['value'].rsplit('/', 1)[-1])
            if 'label' in b:
                labels.setdefault(iso, {})[b['label']['xml:lang']] = b['label']['value']
            if 'cap' in b and iso not in caps:
                m = re.match(r'Point\(([-\d.]+) ([-\d.]+)\)', b.get('coord', {}).get('value', ''))
                caps[iso] = [b['capLabel']['value'], float(m[1]) if m else None, float(m[2]) if m else None, b['cap']['value'].rsplit('/', 1)[-1]]
        print(f'{k + 1}/{len(by_c)} {c}: {len(rows)} regions, langs {",".join(L)}', flush=True)
        time.sleep(1)  # be gentle with the public endpoint
    add, review, notfound = {}, [], []
    # every region's names in its country's own languages, short forms included, to spot an alias that names another region
    own = {}
    for c, rows in by_c.items():
        for iso, n, e, al in rows:
            got = labels.get(iso) or {}
            own[iso] = {key(f) for l, v in got.items() if l != 'en' for f in forms(v)}
    for c, rows in sorted(by_c.items()):
        for iso, n, e, al in rows:
            got = labels.get(iso)
            if not got:
                notfound.append([c, iso, n])
                continue
            known = {key(x) for x in [n, e, *al.split('|')] if x}
            new = [f for l, v in sorted(got.items()) if l != 'en' for f in forms(v) if key(f) and key(f) not in known]
            new = list(dict.fromkeys(new))
            if new:
                add[iso] = new
            # an alias we carry that is not this region's name in its country's languages, but is another region's name there
            for x in al.split('|'):
                kxs = {key(f) for f in forms(x)} if x else set()
                if not kxs or kxs & own[iso]:
                    continue
                other = [o for o, _, _, _ in rows if o != iso and (kxs & own.get(o, set()))]
                if other:
                    review.append([c, iso, n, x, ' / '.join(v for l, v in sorted(got.items()) if l != 'en'), 'alias is the name of ' + ', '.join(other)])
    for c, iso, n in notfound:
        review.append([c, iso, n, '', '', 'no Wikidata item with this ISO 3166-2 code'])
    os.makedirs(os.path.dirname(os.path.abspath(a.out)), exist_ok=True)
    json.dump({'source': 'Wikidata (CC0), query.wikidata.org, P300 = ISO 3166-2; labels in CLDR official languages; P36 capital',
               'fetched': time.strftime('%Y-%m-%d'), 'regions': add, 'review': review, 'capitals': caps},
              open(a.out, 'w'), ensure_ascii=False, indent=1)
    print(f'labels for {len(labels)}/{len(R)} regions; new names for {len(add)} regions ({sum(map(len, add.values()))} names); '
          f'review rows {len(review)}; capitals {len(caps)}')


if __name__ == '__main__':
    main()
