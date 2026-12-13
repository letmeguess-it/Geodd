"""Drop aliases that belong to another region: the reviewed, explicit list in alias_fixes.json. Shared by
step3b_clean_names.py and scripts/names/fix_region_aliases.py, so a rebuild and the one-off patch give the same result."""
import json, os, re, unicodedata

HERE = os.path.dirname(os.path.abspath(__file__))


def k(s):
    s = unicodedata.normalize('NFD', str(s or '').lower()); s = ''.join(ch for ch in s if unicodedata.category(ch) != 'Mn')
    return re.sub(r'[^\w]', '', re.sub(r'\(.*?\)', ' ', s))


def apply(regs):
    """regs: list of dicts with a ('|'-joined aliases) and i (ISO 3166-2). Edits a in place; returns the (ISO, alias) dropped."""
    fixes = {a: v for a, v in json.load(open(os.path.join(HERE, 'alias_fixes.json'), encoding='utf-8')).items() if not a.startswith('_')}
    dropped = []
    for r in regs:
        f = fixes.get(r.get('i'))
        if not f:
            continue
        bad = {k(x) for x in f['drop']}
        keep = []
        for x in [x for x in r['a'].split('|') if x]:
            (dropped.append((r['i'], x)) if k(x) in bad else keep.append(x))
        r['a'] = '|'.join(keep)
    return dropped
