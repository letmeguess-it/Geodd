#!/usr/bin/env python3
"""Backs up every raw dataset the build scripts download (scripts/backup/sources.json), so the site can still be rebuilt if a
source website disappears.

  python3 scripts/backup/backup_sources.py OUT              # download everything into OUT/<source id>/...
  python3 scripts/backup/backup_sources.py OUT --only natural-earth --only noaa-etopo1
  python3 scripts/backup/backup_sources.py OUT --pack       # also pack OUT/packed/<id>.tar.gz (split below 1.9 GB)
  python3 scripts/backup/backup_sources.py OUT --plan       # list what would be downloaded, download nothing

Writes OUT/MANIFEST.json (every file: source, url, size, sha256, licence), OUT/LICENCES.md (licence and credit per source),
OUT/SHA256SUMS and OUT/SKIPPED.txt (files left out, with the reason: a geoBoundaries file whose licence is not open, or a download that failed). Run by hand or by the
"Back up source data" workflow (.github/workflows/backup-sources.yml), which attaches the packed files to a GitHub Release.
Standard library only; runs from any directory. Restoring: scripts/backup/README.md.
"""
import argparse, hashlib, io, json, os, re, shutil, subprocess, sys, tarfile, tempfile, time, urllib.request, zipfile

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.normpath(os.path.join(HERE, '..', '..'))
PART = 1900 * 1024 * 1024  # GitHub Release files must be under 2 GiB
UA = {'User-Agent': 'world-meta-explorer-source-backup'}


def load_sources():
    with open(os.path.join(HERE, 'sources.json'), encoding='utf-8') as f:
        return json.load(f)['sources']


def iso3_list():
    with open(os.path.join(ROOT, 'scripts', 'borders', 'iso3.txt')) as f:
        return sorted(l.split()[1] for l in f if l.strip())


def calling_codes():
    d = open(os.path.join(ROOT, 'site', 'shared', 'data', 'data.js'), encoding='utf-8').read()
    D = json.loads(d[d.index('=') + 1:].rstrip().rstrip(';'))
    return sorted({re.sub(r'\D', '', x['call'].split()[0]) for x in D['countries'] if x.get('call')})


def licence_ok(text, allow, deny=()):
    """Re-share a file only if its licence is a known open one, and never a non-commercial, no-derivatives or by-permission one."""
    t = (text or '').lower()
    return bool(t) and any(a in t for a in allow) and not any(d in t for d in deny)


def fetch(url, tries=4):
    for i in range(tries):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=300) as r:
                return r.read()
        except urllib.error.HTTPError as e:
            if e.code == 404:
                return None  # no such file (small territories have no ADM2, for example)
            err = e
        except Exception as e:  # network trouble: try again with a pause
            err = e
        time.sleep(2 ** i)
    raise RuntimeError('%s: %s' % (url, err))


def plan(src):
    """(relative path, url) pairs for one source; geoBoundaries and libphonenumber also need their metadata first."""
    kind = src.get('kind')
    if kind == 'geoboundaries':
        out = []
        for a in iso3_list():
            levels = list(src['levels_all']) + (['ADM3'] if a in src['adm3'] else [])
            for l in levels:
                stem = '%s%s/%s/geoBoundaries-%s-%s' % (src['base'], a, l, a, l)
                out.append(('%s/%s/geoBoundaries-%s-%s_simplified.geojson' % (a, l, a, l), stem + '_simplified.geojson', stem + '-metaData.json', '%s/%s' % (a, l)))
        return out
    if kind == 'libphonenumber':
        out = [('PhoneNumberMetadata.xml', src['base'] + 'PhoneNumberMetadata.xml', None, None)]
        out += [('geocoding/en/%s.txt' % c, '%sgeocoding/en/%s.txt' % (src['base'], c), None, None) for c in calling_codes()]
        return out + [(name, url, None, None) for name, url in src.get('extra', {}).items()]  # Apache 2.0: its licence text travels with the files
    if kind == 'pypi':
        return [(src['files'][0], 'pypi:' + src['package'], None, None)]
    if 'urls' in src:
        return [(name, url, None, None) for name, url in src['urls'].items()]
    return [(name, src['base'] + name, None, None) for name in src['files']]


def pypi_member(package, member):
    with tempfile.TemporaryDirectory() as tmp:
        subprocess.run([sys.executable, '-m', 'pip', 'download', '--no-deps', '-d', tmp, package],
                       check=True, capture_output=True)
        whl = [f for f in os.listdir(tmp) if f.endswith('.whl')]
        if not whl:
            raise RuntimeError('pip gave no wheel for ' + package)
        with zipfile.ZipFile(os.path.join(tmp, whl[0])) as z:
            return z.read(member)


def run(out, only, dry):
    manifest, skipped = [], []
    for src in load_sources():
        if only and src['id'] not in only:
            continue
        items = plan(src)
        print('%-20s %d file(s)' % (src['id'], len(items)), flush=True)
        if dry:
            for rel, url, meta_url, _ in items[:3]:
                print('   ', rel, '<-', url)
            continue
        for rel, url, meta_url, key in items:
            lic = src['licence']
            if key and key in src.get('exclude', {}):
                skipped.append('%s %s: %s' % (src['id'], key, src['exclude'][key])); continue
            if meta_url:  # geoBoundaries: each file carries its own licence
                raw = fetch(meta_url)
                if raw is None:
                    continue  # no file at this level
                meta = json.loads(raw)
                lic = (meta.get('boundaryLicense') or '').strip()
                if not licence_ok(lic, src['licence_allow'], src.get('licence_deny', ())):
                    skipped.append('%s %s: licence "%s" is not on the open list; check it before adding' % (src['id'], key, lic)); continue
                path = os.path.join(out, src['id'], rel.replace('_simplified.geojson', '-metaData.json'))
                os.makedirs(os.path.dirname(path), exist_ok=True)
                open(path, 'wb').write(raw)
                manifest.append(entry(out, path, src, meta_url, lic))
            try:
                data = pypi_member(src['package'], src['member']) if url.startswith('pypi:') else fetch(url)
            except Exception as e:
                skipped.append('%s %s: download failed (%s)' % (src['id'], rel, e)); continue
            if data is None:  # a missing district level or calling-code file is normal; anything else is reported
                if not meta_url and not rel.startswith('geocoding/'):
                    skipped.append('%s %s: not found at %s' % (src['id'], rel, url))
                continue
            path = os.path.join(out, src['id'], rel)
            os.makedirs(os.path.dirname(path), exist_ok=True)
            open(path, 'wb').write(data)
            manifest.append(entry(out, path, src, url, lic))
    if dry:
        return 0
    with open(os.path.join(out, 'MANIFEST.json'), 'w', encoding='utf-8') as f:
        json.dump({'made': time.strftime('%Y-%m-%dT%H:%M:%SZ', time.gmtime()), 'files': manifest}, f, indent=1, ensure_ascii=False)
    with open(os.path.join(out, 'SHA256SUMS'), 'w') as f:
        f.writelines('%s  %s\n' % (m['sha256'], m['path']) for m in manifest)
    write_licences(out, manifest)
    with open(os.path.join(out, 'SKIPPED.txt'), 'w', encoding='utf-8') as f:
        f.write('\n'.join(skipped) + ('\n' if skipped else ''))
    print('%d files, %.1f MB; %d skipped (SKIPPED.txt)' % (len(manifest), sum(m['size'] for m in manifest) / 1e6, len(skipped)))
    return len(manifest)


def write_licences(out, manifest):
    """LICENCES.md: every source's licence and credit, and each licence with its file count. Files are re-shared unchanged."""
    by = {s['id']: s for s in load_sources()}
    lines = ['# Licences and credits', '', 'These files are copies of the original datasets, unchanged. Each keeps its own licence;',
             'MANIFEST.json gives the licence, credit and original URL of every single file. They are not covered by the',
             "World Meta Explorer repository's own licences.", '']
    for sid in sorted({m['source'] for m in manifest}):
        s, files = by[sid], [m for m in manifest if m['source'] == sid]
        lines += ['## %s (`%s/`)' % (s['name'], sid), '', '- Credit: ' + s['credit'], '- Licence: ' + s['licence']]
        counts = {}
        for m in files:
            counts[m['licence']] = counts.get(m['licence'], 0) + 1
        if len(counts) > 1:
            lines += ['  - %s: %d file(s)' % (k, n) for k, n in sorted(counts.items())]
        if sid == 'geoboundaries':
            lines.append('- Each country file sits next to its own geoBoundaries metadata (`*-metaData.json`), which names its licence and original source. Share-alike files (CC BY-SA, ODbL) must stay under the same licence when shared further.')
        if sid == 'libphonenumber':
            lines.append('- The Apache License 2.0 text is included as `libphonenumber/LICENSE`.')
        lines.append('')
    with open(os.path.join(out, 'LICENCES.md'), 'w', encoding='utf-8') as f:
        f.write('\n'.join(lines))


def entry(out, path, src, url, lic):
    data = open(path, 'rb').read()
    return {'path': os.path.relpath(path, out).replace(os.sep, '/'), 'source': src['id'], 'url': url, 'size': len(data),
            'sha256': hashlib.sha256(data).hexdigest(), 'licence': lic, 'credit': src['credit']}


def pack(out):
    """One .tar.gz per source (plus the manifest files), split into parts below 1.9 GB for GitHub Releases."""
    dst = os.path.join(out, 'packed'); os.makedirs(dst, exist_ok=True)
    names = sorted(d for d in os.listdir(out) if os.path.isdir(os.path.join(out, d)) and d != 'packed')
    for n in names:
        buf = os.path.join(dst, n + '.tar.gz')
        with tarfile.open(buf, 'w:gz') as t:
            t.add(os.path.join(out, n), arcname=n)
        if os.path.getsize(buf) > PART:
            with open(buf, 'rb') as f:
                i = 0
                while True:
                    chunk = f.read(PART)
                    if not chunk:
                        break
                    open('%s.part%02d' % (buf, i), 'wb').write(chunk); i += 1
            os.remove(buf)
    for f in ('MANIFEST.json', 'SHA256SUMS', 'SKIPPED.txt', 'LICENCES.md'):
        shutil.copyfile(os.path.join(out, f), os.path.join(dst, f))
    print('packed:', ', '.join(sorted(os.listdir(dst))))


def main():
    ap = argparse.ArgumentParser(description=__doc__.split('\n')[0])
    ap.add_argument('out')
    ap.add_argument('--only', action='append', default=[], help='a source id from sources.json (repeatable)')
    ap.add_argument('--pack', action='store_true')
    ap.add_argument('--plan', action='store_true', help='list what would be downloaded and stop')
    a = ap.parse_args()
    ids = {s['id'] for s in load_sources()}
    bad = [o for o in a.only if o not in ids]
    if bad:
        sys.exit('unknown source id(s): %s (known: %s)' % (', '.join(bad), ', '.join(sorted(ids))))
    os.makedirs(a.out, exist_ok=True)
    n = run(a.out, set(a.only), a.plan)
    if a.plan:
        return
    if not n:
        sys.exit('nothing was downloaded')
    if a.pack:
        pack(a.out)


if __name__ == '__main__':
    main()
