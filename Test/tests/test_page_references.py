"""Layer 3: index.html only points at files that exist, and changed files get a new ?v= cache stamp.

Browsers keep old copies of site files; the ?v= after each script/style path makes them fetch the new one.
A task that changes such a file but keeps its old ?v= would ship the change to nobody, so that fails here.
"""
import os, re, subprocess

REF = re.compile(r'(?:src|href)="([^"#:]+?)(?:\?v=([^"]*))?"')


def run(stage, changed):
    html = open(os.path.join(stage, 'site', 'index.html'), encoding='utf-8').read()
    bad = []
    refs = {}
    for path, v in REF.findall(html):
        if path.startswith(('//', 'mailto')) or not path.strip():
            continue
        refs[path] = v
        if not os.path.exists(os.path.join(stage, 'site', path)):
            bad.append('index.html points at site/%s, which does not exist' % path)
    base = subprocess.run(['git', 'show', '%s:site/index.html' % BASELINE_REF], cwd=ROOT,  # noqa: F821
                          capture_output=True, text=True).stdout
    old = {p: v for p, v in REF.findall(base)}
    for c in changed:
        if not c.startswith('site/'):
            continue
        p = c[len('site/'):]
        if p in refs and refs[p] and refs[p] == old.get(p):
            bad.append('%s changed but index.html still loads it with the old ?v=%s; give it a new stamp '
                       '(today\'s date plus a letter, like the others)' % (c, refs[p]))
    return bad
