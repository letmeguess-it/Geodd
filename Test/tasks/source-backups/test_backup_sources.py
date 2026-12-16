"""source-backups: the backup list covers every download in scripts/, the script plans and filters correctly (no network),
and the workflow only runs by hand and cannot touch the site or Pages."""
import glob, importlib.util, json, os, re

CODE = ('.py', '.sh', '.mjs', '.cjs', '.js')


def load_script(stage):
    spec = importlib.util.spec_from_file_location('backup_sources', os.path.join(stage, 'scripts', 'backup', 'backup_sources.py'))
    m = importlib.util.module_from_spec(spec); spec.loader.exec_module(m)
    return m


def run(stage, changed):
    problems = []
    cfg = json.load(open(os.path.join(stage, 'scripts', 'backup', 'sources.json'), encoding='utf-8'))
    src = cfg['sources']
    ids = [s['id'] for s in src]
    if len(ids) != len(set(ids)): problems.append('source ids are not unique')
    for s in src:
        for k in ('id', 'name', 'licence', 'credit', 'used_by'):
            if not s.get(k): problems.append('%s: missing %s' % (s.get('id'), k))
        for u in s.get('used_by', []):
            if not os.path.exists(os.path.join(stage, u)): problems.append('%s: used_by names a missing file %s' % (s['id'], u))
    # every URL in a script is either backed up or listed (with a reason) as not backed up
    known = [s['base'] for s in src if s.get('base')] + [u for s in src for u in s.get('urls', {}).values()] + list(cfg['not_backed_up'])
    for f in glob.glob(os.path.join(stage, 'scripts', '**', '*'), recursive=True):
        if not f.endswith(CODE) or os.sep + 'backup' + os.sep in f or os.sep + 'node_modules' + os.sep in f: continue
        for url in re.findall(r'https?://[^\s"\'`)<>\]]+', open(f, encoding='utf-8', errors='replace').read()):
            if not any(url.startswith(k) or k.startswith(url.rstrip('/,.')) for k in known):
                problems.append('%s: %s is neither backed up nor in not_backed_up' % (os.path.relpath(f, stage), url))
    m = load_script(stage)
    # the plan (no network): Natural Earth, geoBoundaries with metadata, Oman's districts excluded
    by = {s['id']: s for s in m.load_sources()}
    gb = m.plan(by['geoboundaries'])
    if not gb or not all(meta for _, _, meta, _ in gb): problems.append('geoBoundaries files are planned without their metadata')
    if not any(k == 'BEL/ADM3' for *_, k in gb): problems.append('Belgium ADM3 (districts) is not planned')
    if 'OMN/ADM2' not in by['geoboundaries'].get('exclude', {}): problems.append("Oman's districts are not excluded")
    allow, deny = by['geoboundaries']['licence_allow'], by['geoboundaries'].get('licence_deny', [])
    for lic, want in [('Open Data Commons Open Database License 1.0', True), ('Creative Commons Attribution 4.0 International (CC BY 4.0)', True),
                      ('Public Domain', True), ('Other - Direct Permission', False), ('', False),
                      ('Federal Office of Topography swisstopo License', False), ('National Institute of Statistics (INE) Data License', False),
                      ('Creative Commons Attribution-NonCommercial 4.0', False), ('Creative Commons Attribution-NoDerivatives 4.0', False),
                      ('CC BY-NC-SA 4.0', False), ('Creative Commons Attribution-ShareAlike 3.0 Unported', True)]:
        if m.licence_ok(lic, allow, deny) != want: problems.append('licence filter: "%s" should be %s' % (lic, 'kept' if want else 'skipped'))
    lp = [r for r, *_ in m.plan(by['libphonenumber'])]
    if 'PhoneNumberMetadata.xml' not in lp: problems.append('libphonenumber metadata not planned')
    if 'LICENSE' not in lp: problems.append('libphonenumber (Apache 2.0) must carry its LICENSE file')
    # LICENCES.md names every source in the backup with its credit and licence
    import tempfile
    with tempfile.TemporaryDirectory() as tmp:
        fake = [{'source': s['id'], 'licence': s['licence'], 'path': s['id'] + '/x'} for s in m.load_sources()]
        fake.append({'source': 'geoboundaries', 'licence': 'Open Data Commons Open Database License 1.0', 'path': 'geoboundaries/y'})
        m.write_licences(tmp, fake)
        txt = open(os.path.join(tmp, 'LICENCES.md'), encoding='utf-8').read()
        for s in m.load_sources():
            if s['credit'] not in txt or s['licence'] not in txt: problems.append('LICENCES.md misses the credit or licence of ' + s['id'])
        if 'Share-alike' not in txt: problems.append('LICENCES.md does not explain share-alike for geoBoundaries')
    # the workflow: by hand only, writes only releases, never Pages
    wf = open(os.path.join(stage, '.github', 'workflows', 'backup-sources.yml'), encoding='utf-8').read()
    on = wf.split('\non:', 1)[1].split('\npermissions:', 1)[0]
    if on.strip() != 'workflow_dispatch:': problems.append('the backup workflow must run only by hand (workflow_dispatch)')
    perms = wf.split('\npermissions:', 1)[1].split('\n', 2)[1]
    if 'contents: write' not in perms or re.search(r'pages:|id-token:', wf): problems.append('the backup workflow asks for more than contents: write')
    if 'scripts/backup/backup_sources.py' not in wf or 'gh release create' not in wf: problems.append('the workflow does not run the backup and create a release')
    return problems
