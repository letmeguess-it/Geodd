"""Drop aliases that belong to another region (reviewed list in alias_fixes.json). Shared by step3b_clean_names.py and
scripts/names/fix_region_aliases.py, so a rebuild and the one-off patch give the same result."""
import json, os, re, unicodedata

HERE = os.path.dirname(os.path.abspath(__file__))
WIKIDATA = os.path.join(HERE, '..', '..', 'data', 'names', 'wikidata_regions.json')


def k(s):
    s = unicodedata.normalize('NFD', str(s or '').lower()); s = ''.join(ch for ch in s if unicodedata.category(ch) != 'Mn')
    return re.sub(r'[^\w]', '', re.sub(r'\(.*?\)', ' ', s))


def apply(regs):
    """regs: list of dicts with n (name), a ('|'-joined aliases) and i (ISO 3166-2). Edits a in place; returns the drops."""
    pairs = {a: b for a, b in json.load(open(os.path.join(HERE, 'alias_fixes.json'))).items() if not a.startswith('_')}
    wd = json.load(open(WIKIDATA))['regions'] if os.path.exists(WIKIDATA) else {}
    by = {r.get('i'): r for r in regs if r.get('i')}

    def names(r, with_aliases):
        out = [r['n']] + re.findall(r'\((.*?)\)', r['n']) + list(wd.get(r.get('i'), []))
        if with_aliases:
            out += [x for x in r['a'].split('|') if x]
        return {k(x) for x in out if k(x)}
    # read every region's names before changing any, so a pair that points both ways (BY-HM / BY-MI) uses the originals
    theirs = {a: ({k(x) for x in bs['drop']} if isinstance(bs, dict) else set().union(*(names(by[b], True) for b in bs if b in by)))
              for a, bs in pairs.items() if a in by}
    dropped = []
    for a, bad in theirs.items():
        r, own = by[a], names(by[a], False)
        keep = []
        for x in [x for x in r['a'].split('|') if x]:
            if k(x) in bad and (isinstance(pairs[a], dict) or k(x) not in own):
                dropped.append((a, x))
            else:
                keep.append(x)
        r['a'] = '|'.join(keep)
    return dropped
