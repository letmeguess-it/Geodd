#!/usr/bin/env python3
"""One-off patch: apply scripts/borders/alias_fixes.py to site/shared/geo/regions.js without rebuilding the border pipeline.

Only the `a` (aliases) field of the listed regions changes. Geometry, order, ids and the REGIONS_BUILD stamp stay as they are,
so the version-coupled release set (geo/world/regions/places/clues_world/geo_lite) still agrees. A later full rebuild gives
the same aliases, because step3b_clean_names.py applies the same list.

Usage: python3 scripts/names/fix_region_aliases.py [--dry-run]
"""
import json, os, re, sys
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
sys.path.insert(0, os.path.join(ROOT, 'scripts', 'borders'))
import alias_fixes  # noqa: E402

path = os.path.join(ROOT, 'site', 'shared', 'geo', 'regions.js')
src = open(path, encoding='utf-8').read()
m = re.search(r'window\.REGIONS\s*=\s*', src)
start = m.end()
regs, end = json.JSONDecoder().raw_decode(src, start)
before = [r['a'] for r in regs]
dropped = alias_fixes.apply(regs)
for x in dropped:
    print('drop', x[0], x[1])
print(len(dropped), 'aliases dropped from', len({x[0] for x in dropped}), 'regions')
if '--dry-run' in sys.argv:
    sys.exit(0)
# rewrite only the changed `"a":"…"` strings, so the rest of the file stays byte-for-byte the same
out, pos = [], start
body = src[start:end]
changed = {i for i, r in enumerate(regs) if r['a'] != before[i]}
dec = json.JSONDecoder()
# walk the array element by element to find each region's text span
i, p = 0, 1
spans = []
while i < len(regs):
    while body[p] in ' ,\n\r\t':
        p += 1
    _, q = dec.raw_decode(body, p)
    spans.append((p, q)); p = q; i += 1
new_body, last = [], 0
for i, (p, q) in enumerate(spans):
    if i in changed:
        old = json.dumps(before[i], ensure_ascii=False)
        seg = body[p:q]
        assert seg.count('"a":' + old) == 1, regs[i]['i']
        new_body += [body[last:p], seg.replace('"a":' + old, '"a":' + json.dumps(regs[i]['a'], ensure_ascii=False))]
        last = q
new_body.append(body[last:])
open(path, 'w', encoding='utf-8').write(src[:start] + ''.join(new_body) + src[end:])
print('wrote', path)
