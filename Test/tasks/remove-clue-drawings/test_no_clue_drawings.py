"""No code is left that draws clues, and the coded clue columns still read exactly as before."""
import glob, json, os, subprocess

JS = r'''
const fs = require('fs'), vm = require('vm'), [now, old, data] = process.argv.slice(1);
const load = (f) => { const w = {}; vm.runInNewContext(fs.readFileSync(f, 'utf8'), {window: w}); return w; };
const a = load(now), b = load(old), d = load(data).GEO_DATA.countries, bad = [];
for (const c of d) {
  for (const k of ['ps', 'po', 'bo', 'ro']) if (JSON.stringify(a.clueParts(c[k])) !== JSON.stringify(b.geo2d.parse(c[k]))) bad.push(c.n + ' ' + k + ' reads differently');
  if (a.geoFlag(c.n) !== b.geoFlag(c.n)) bad.push(c.n + ' flag differs');
}
console.log(JSON.stringify({n: d.length, bad, geo2d: !!a.geo2d}));
'''


def run(stage, changed):
    bad = []
    for f in glob.glob(os.path.join(stage, 'site', '**', '*.js'), recursive=True) + [os.path.join(stage, 'site', 'index.html')]:
        if 'geo2d' in open(f, encoding='utf-8').read():
            bad.append(os.path.relpath(f, stage) + ' still uses the drawing code (geo2d)')
    if 'Hover a drawing' in open(os.path.join(stage, 'site/desktop/app.js'), encoding='utf-8').read():
        bad.append('the help text still mentions drawings')
    old = os.path.join(os.path.dirname(__file__), '..', '..', '..', 'Dev/tasks/remove-clue-drawings/base/site/shared/engine/render.js')
    r = subprocess.run(['node', '-e', JS, os.path.join(stage, 'site/shared/engine/render.js'), old, os.path.join(stage, 'site/shared/data/data.js')],
                       capture_output=True, text=True, timeout=60)
    if r.returncode:
        return bad + ['the comparison did not run: ' + r.stderr[-400:]]
    o = json.loads(r.stdout)
    if o['n'] < 100:
        bad.append('only %d countries were compared' % o['n'])
    return bad + o['bad'][:20]
