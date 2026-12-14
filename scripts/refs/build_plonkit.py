#!/usr/bin/env python3
"""Build site/shared/data/plonkit/<CODE>.js from a Plonk It tips dump (see scripts/refs/README.md, "Plonk It photos").

Input: JSON {CODE: {slug, upd, rows: [[tipId, imagePaths 'a|b', text, section, tags 'a,b']]}} read from each guide's
<script id="__PRELOADED_DATA__"> in a browser. Output: one small script per country, loaded when its Key Card opens.
Photos are not copied: the site shows them from plonkit.net (CC BY-NC-SA 4.0, credited on every card).
"""
import json, re, sys, pathlib

# Plonk It's own tags first, then the image file name, then the text
CATS = [  # id, label, tags, file-name words, text words
    ('plate', 'Plates', {'license plates'}, ('plate', 'licen'), ('licence plate', 'license plate', 'number plate')),
    ('bollard', 'Bollards', {'bollard'}, ('bollard',), ('bollard',)),
    ('pole', 'Poles', {'pole'}, ('pole',), (' pole',)),
    ('road', 'Road lines', {'roadline'}, ('line', 'road_mark', 'marking'), ('road line', 'centre line', 'center line', 'edge line', 'lane line')),
    ('sign', 'Signs', {'chevron/sign'}, ('sign', 'chevron'), ('chevron', ' sign')),
    ('rail', 'Guardrails', {'guardrail'}, ('guardrail', 'barrier'), ('guardrail', 'crash barrier')),
    ('lang', 'Language', {'language'}, ('language',), ('language', 'alphabet', 'script ')),
    ('car', 'Car & camera', {'coverage'}, ('car', 'gen', 'cam', 'blur', 'trekker'), ('google car', 'generation', 'camera', 'coverage', 'trekker')),
    ('house', 'Houses', {'architecture'}, ('house', 'roof', 'architecture', 'building'), ('house', 'roof', 'building')),
    ('land', 'Landscape', {'landscape', 'vegetation'}, ('landscape', 'soil', 'tree', 'vegetation'), ('landscape', 'soil', 'tree', 'vegetation', 'mountain')),
]
ORDER = [c[0] for c in CATS] + ['region', 'other']  # region: Plonk It's regional and spotlight sections

def classify(tags, paths, text):
    t = {x.strip() for x in tags.split(',') if x.strip()}
    for cid, _, tg, _, _ in CATS:
        if t & tg: return cid
    f = paths.lower()
    for cid, _, _, fw, _ in CATS:
        if any(w in f for w in fw): return cid
    s = ' ' + text.lower()
    for cid, _, _, _, tw in CATS:
        if any(w in s for w in tw): return cid
    return 'other'

def plain(md):  # Plonk It text is light markdown: keep the words, drop **bold** marks and [link](url) targets
    md = re.sub(r'\[([^\]]+)\]\([^)]*\)', r'\1', md)
    md = md.replace('**', '').replace('__', '')
    md = re.sub(r'[ \t]+', ' ', md)
    return re.sub(r'\s*\n\s*', '\n', md).strip()

def main(src, out_dir):
    dump = json.load(open(src, encoding='utf-8'))
    out = pathlib.Path(out_dir); out.mkdir(parents=True, exist_ok=True)
    total = 0
    for code, g in sorted(dump.items()):
        seen, rows = set(), []
        for tid, paths, text, section, tags in g['rows']:
            if tid in seen: continue
            seen.add(tid)
            imgs = [p for p in paths.split('|') if p.startswith('/images/')]
            if not imgs: continue
            cat = classify(tags, paths, text)
            if cat == 'other' and re.match(r'(regional|region-specific|spotlight|pinpointable)', section.strip().lower()): cat = 'region'
            key = 1 if 'important' in tags.split(',') else 0
            rows.append([tid, cat, '|'.join(p[len('/images/'):] for p in imgs), plain(text), plain(section), key])
        rows.sort(key=lambda r: ORDER.index(r[1]))  # stable: guide order kept inside each clue
        total += len(rows)
        body = json.dumps({'slug': g['slug'], 'upd': (g.get('upd') or '')[:10], 'tips': rows}, ensure_ascii=False, separators=(',', ':'))
        (out / f'{code}.js').write_text(
            f'// Plonk It tips for {code}: photo paths on plonkit.net, captions and guide sections. Content (c) Plonk It contributors, CC BY-NC-SA 4.0\n'
            f'// (https://www.plonkit.net/{g["slug"]}). Not covered by this repository\'s CC BY 4.0 data licence. Built by scripts/refs/build_plonkit.py.\n'
            f'// Row: [tip id, clue, image path(s) under /images/ joined by |, caption, guide section, 1 = marked important]\n'
            f'(window.PLONKIT = window.PLONKIT || {{}})[{json.dumps(code)}] = {body};\n', encoding='utf-8')
    write_index(out)
    print(len(dump), 'countries,', total, 'tips')

def write_index(out):
    """index.js from the per-country files: code -> [guide slug, number of tips, {clue: number of tips}].
    The clue counts (15 Dec) let Practice and the games pick fair questions without loading every country's file."""
    out = pathlib.Path(out); index = {}
    for f in sorted(out.glob('*.js')):
        if f.name == 'index.js': continue
        text = f.read_text(encoding='utf-8')
        m = re.search(r'\)\[("[A-Z]{2}")\] = (\{.*\});\s*$', text, re.S)
        if not m: raise SystemExit(f'{f}: unexpected format')
        code, g = json.loads(m.group(1)), json.loads(m.group(2))
        cats = {}
        for r in g['tips']: cats[r[1]] = cats.get(r[1], 0) + 1
        index[code] = [g['slug'], len(g['tips']), {k: cats[k] for k in ORDER if k in cats}]
    (out / 'index.js').write_text(
        '// Which countries have a Plonk It guide: code -> [guide slug, number of tips, {clue: number of tips}]. Built by scripts/refs/build_plonkit.py.\n'
        '// The tips themselves load per country (plonkit/<CODE>.js) when its Key Card, a comparison, a look-alike pair or a game needs them.\n'
        'window.PLONKIT_INDEX = ' + json.dumps(index, separators=(',', ':')) + ';\n', encoding='utf-8')
    return index

if __name__ == '__main__':
    if sys.argv[1] == '--index-only':  # rebuild index.js from the per-country files already in the folder
        print(len(write_index(sys.argv[2] if len(sys.argv) > 2 else 'site/shared/data/plonkit')), 'countries indexed')
    else:
        main(sys.argv[1], sys.argv[2] if len(sys.argv) > 2 else 'site/shared/data/plonkit')
