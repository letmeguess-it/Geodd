"""Split site/desktop/app.js into per-screen files. python3 js.py <app.js> <out dir>"""
import sys, os, re
src, out = sys.argv[1], sys.argv[2]
L = open(src, encoding='utf-8').read().split('\n')
assert L[0] == '(() => {' and L[1] == "'use strict';", L[:2]
while L[-1] == '': L.pop()
assert L[-1] == '})();'
body = L[2:-1]
def at(prefix):
    hits = [i for i, l in enumerate(body) if l.startswith(prefix)]
    assert len(hits) == 1, (prefix, hits); return hits[0]
M = [('core', 0), ('globe-view', at('/* ---------- GLOBE ---------- */')), ('lookalikes', at('/* ---------- LOOK-ALIKES ---------- */')),
     ('keycard', at('/* ---------- KEY CARD ---------- */')), ('search-ui', at('/* ---------- SEARCH LINE')), ('core', at('const BUILD = window.UNIT_TOPO')),
     ('study', at('/* ---------- study path ---------- */')), ('keycard', at('/* ---------- route numbering')), ('compare', at('/* ---------- COMPARE:')),
     ('start', at('/* ---------- START SCREEN')), ('core', at('/* ---------- phones: one row of tabs')), ('boot', at('/* ---------- wiring ---------- */'))]
parts = {}
for k, (name, s) in enumerate(M):
    e = M[k + 1][1] if k + 1 < len(M) else len(body)
    assert all(M[j][1] < M[j+1][1] for j in range(len(M)-1))
    chunk = body[s:e]
    while chunk and chunk[-1] == '': chunk.pop()
    parts.setdefault(name, []).append(chunk)
def take(name, prefix):  # remove one line starting with prefix from a part, return it
    for ch in parts[name]:
        for i, l in enumerate(ch):
            if l.startswith(prefix): return ch.pop(i)
    raise SystemExit('not found: ' + prefix)
def edit(name, old, new):
    for ch in parts[name]:
        txt = '\n'.join(ch)
        if txt.count(old) == 1:
            ch[:] = txt.replace(old, new).split('\n'); return
    raise SystemExit('edit not found once in %s: %s' % (name, old[:60]))

# the look-alike pair labels are used by Compare and Practice too: they move to the core file, next to TW
kl = take('lookalikes', 'const KIND_LABEL = '); kp = take('lookalikes', 'const KIND_PK = ')
edit('core', "const labelName = (n) => LABEL[n] || SHORT(n);", "const labelName = (n) => LABEL[n] || SHORT(n);\n" + kl + "\n" + kp)

# a screen whose script is not loaded yet (Look-alikes, Study): load it, then mount the screen
edit('core', "  VIEW = ({globe: mountGlobe, study: mountStudy, 'look-alikes': mountTwins, practice: window.mountPractice}[S.view])(host);",
     "  VIEW = mountScreen(S.view, host);")
edit('core', "const extraFresh = ", """// Look-alikes and Study load their own script the first time they open. The addresses sit in index.html
// (<template id="screen-scripts">), so the publishing step stamps them with ?v= like every other file.
const SCREEN_P = {};
function loadScreen(name) {
  if (!SCREEN_P[name]) {
    const t = document.getElementById('screen-scripts'), s = t && t.content.querySelector(`script[data-screen="${name}"]`);
    SCREEN_P[name] = s ? addScript(s.getAttribute('src')) : Promise.reject(new Error('no script for ' + name));
    SCREEN_P[name].catch(() => { delete SCREEN_P[name]; }); // a failed fetch (offline): the next visit to the screen tries again
  }
  return SCREEN_P[name];
}
function mountScreen(v, host) {
  const mount = v === 'globe' ? mountGlobe : v === 'practice' ? window.mountPractice
    : v === 'study' ? (typeof mountStudy === 'function' ? mountStudy : null) : (typeof mountTwins === 'function' ? mountTwins : null);
  if (mount) return mount(host);
  const wait = {update() {}}; // until the screen's script has loaded
  loadScreen(v === 'study' ? 'study' : 'lookalikes').then(() => { if (S.view === v && VIEW === wait) mountView(); }).catch(() => {});
  return wait;
}
const extraFresh = """)
# the start screen (parked since 17 Dec) shows the study path's progress, which lives in study.js
edit('start', "  if (on && !landShown) paintLanding();", "  if (on && !landShown) loadScreen('study').then(paintLanding).catch(() => {});")

HEAD = {
 'core': "Geodd: the core of the page, loaded first. The countries and look-alike pairs, the clue lenses, the page state, the\n   sidebar and top bar, Back, the address bar, the tooltip, the data loaders and the phone tab row. Every screen file uses these.\n   The screen files are plain scripts that share one scope: what one file declares at the top, the files after it can use.\n   Load order (index.html): app.js, globe-view.js, search-ui.js, keycard.js, compare.js, start.js, boot.js;\n   lookalikes.js and study.js load the first time their screen opens (loadScreen).",
 'globe-view': "Geodd: the Globe screen (the map view and its controls). Uses app.js.",
 'search-ui': "Geodd: the search line (Decode): type what you read, the globe lights up the countries it could be. Uses app.js.",
 'keycard': "Geodd: the Key Card: the open country's clues, Plonk It photos, routes and biomes, and the press-and-hold photo preview\n   used on every screen. Uses app.js.",
 'compare': "Geodd: Compare: two countries side by side (also the comparison in a wrong Practice answer). Uses app.js and keycard.js.",
 'start': "Geodd: the start screen (parked since 17 Dec). Uses app.js; its study progress comes from study.js, loaded on demand.",
 'boot': "Geodd: starts the page once every screen file above has loaded: wires the buttons and keys, hands Practice (play.js)\n   what it needs (window.APP) and opens the view the address bar names. Loaded last.",
 'lookalikes': "Geodd: the Look-alikes screen. Loaded by app.js (loadScreen) the first time the screen opens.",
 'study': "Geodd: the Study screen (the learning path). Loaded by app.js (loadScreen) the first time the screen opens.",
}
os.makedirs(out, exist_ok=True)
names = {'core': 'app.js'}
for name, chunks in parts.items():
    text = '\n\n'.join('\n'.join(c) for c in chunks if c)
    fn = names.get(name, name + '.js')
    open(os.path.join(out, fn), 'w', encoding='utf-8').write('/* %s */\n\'use strict\';\n%s\n' % (HEAD[name], text))
    print(fn, text.count('\n') + 1)
