"""split-screens: index.html's styles and app.js now live in one file per screen, with nothing lost, doubled or changed.

Main's copy is the project's own site/ on dev-test (identical to main, Rule 0); the task's copy is the staging folder.
The task also carries two tasks folded into it (study-desktop-layout, remove-country-outline): the reference is main's
index.html and app.js with study-desktop-layout's changes (its whole-file copies in Dev/tasks/), split must keep exactly those.
"""
import os, re
from collections import Counter

CSS = ['shared', 'topbar', 'globe', 'keycard', 'compare', 'lookalikes', 'study', 'practice', 'start']
JS = ['app', 'globe-view', 'search-ui', 'keycard', 'compare', 'start', 'boot', 'lookalikes', 'study']
EAGER = ['app', 'globe-view', 'search-ui', 'keycard', 'compare', 'start', 'boot']
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..')
ROOT_SITE = os.path.join(ROOT, 'site')
FOLDED = os.path.join(ROOT, 'Dev', 'tasks', 'study-desktop-layout', 'files', 'site')  # folded into this task (owner, 21 Dec)


def read(*p):
    return open(os.path.join(*p), encoding='utf-8').read()


def css_rules(css):
    """Every rule as one normalised line (comments dropped, whitespace squeezed), with the at-rule it sits in."""
    css = re.sub(r'/\*.*?\*/', '', css, flags=re.S)
    out, stack, buf = [], [], ''
    for ch in css:
        if ch == '{':
            stack.append(' '.join(buf.split())); buf = ''
        elif ch == '}':
            if buf.strip() or (stack and not stack[-1].startswith('@')):
                out.append('|'.join(s for s in stack if s.startswith('@')) + '|' + stack[-1] + '{' + ' '.join(buf.split()).rstrip(';') + '}')
            stack.pop(); buf = ''
        else:
            buf += ch
    return out


def run(stage, changed):
    bad = []
    site = os.path.join(stage, 'site')
    html = read(site, 'index.html')
    main_html = read(ROOT_SITE, 'index.html')
    ref_html = read(FOLDED, 'index.html') if os.path.isfile(os.path.join(FOLDED, 'index.html')) else main_html
    if '<style' in html:
        bad.append('index.html still has an inline <style> block')
    if not re.search(r'<style>', main_html):
        raise Skip("main's index.html has no inline style block any more: this task is already on main")  # noqa: F821
    m = re.search(r'<style>(.*?)</style>', ref_html, re.S)
    if not m:
        raise Skip("main's index.html has no inline style block any more: this task is already on main")  # noqa: F821
    want = Counter(css_rules(m.group(1)))
    got = Counter()
    pos = []
    for f in CSS:
        p = os.path.join(site, 'desktop', f + '.css')
        if not os.path.isfile(p):
            bad.append('site/desktop/%s.css is missing' % f); continue
        got.update(css_rules(read(p)))
        i = html.find('href="desktop/%s.css' % f)
        pos.append(i)
        if i < 0:
            bad.append('index.html does not load desktop/%s.css' % f)
    if all(i >= 0 for i in pos) and pos != sorted(pos):
        bad.append('index.html loads the stylesheets out of order (shared first, then %s)' % ', '.join(CSS[1:]))
    # the one intended change to a moved rule (UI review, 21 Dec): the desktop Study's counters at AA contrast
    fixes_lost = Counter(['|.sd3-prog{display:flex;align-items:center;gap:10px;padding:0 16px 12px;font-size:var(--fs-sm);color:var(--muted);font-variant-numeric:tabular-nums;border-bottom:1px solid var(--line)}'])
    fixes_extra = Counter(['|.sd3-prog{display:flex;align-items:center;gap:10px;padding:0 16px 12px;font-size:var(--fs-sm);color:var(--text-2);font-variant-numeric:tabular-nums;border-bottom:1px solid var(--line)}',
                           '|.sd3-lv .sd-sc{color:var(--text-2)}'])
    if (want - got) == fixes_lost and (got - want) == fixes_extra:
        got = want
    if got != want:
        lost, extra = want - got, got - want
        bad.append('the stylesheets do not hold exactly main\'s rules: %d lost, %d extra; first lost: %s; first extra: %s'
                   % (sum(lost.values()), sum(extra.values()), list(lost)[:3], list(extra)[:3]))
    # scripts: every line of main's app.js body is in exactly one of the new files (apart from the documented edits)
    ref_js = os.path.join(FOLDED, 'desktop', 'app.js')
    main_js = read(ref_js if os.path.isfile(ref_js) else os.path.join(ROOT_SITE, 'desktop', 'app.js')).split('\n')
    if 'globe-view.js' in main_html:
        raise Skip('the split is already on main')  # noqa: F821
    body = Counter(l for l in main_js[2:] if l.strip() and l != '})();')
    new = Counter()
    for f in JS:
        p = os.path.join(site, 'desktop', f + '.js')
        if not os.path.isfile(p):
            bad.append('site/desktop/%s.js is missing' % f); continue
        new.update(l for l in read(p).split('\n') if l.strip())
    edited = ["  VIEW = ({globe: mountGlobe, study: mountStudy, 'look-alikes': mountTwins, practice: window.mountPractice}[S.view])(host);",
              "  if (on && !landShown) paintLanding();"]
    lost = [l for l in (body - new) if l not in edited]
    if lost:
        bad.append('%d line(s) of main\'s app.js are in none of the new files, e.g. %s' % (len(lost), lost[:2]))
    order = [html.find('src="desktop/%s.js' % f) for f in EAGER]
    if any(i < 0 for i in order):
        bad.append('index.html does not load every screen script: %s' % [f for f, i in zip(EAGER, order) if i < 0])
    elif order != sorted(order):
        bad.append('index.html loads the screen scripts out of order (app.js first, boot.js last)')
    t = re.search(r'<template id="screen-scripts">(.*?)</template>', html, re.S)
    for f in ('lookalikes', 'study'):
        if not t or 'src="desktop/%s.js' % f not in t.group(1):
            bad.append('desktop/%s.js is not listed in <template id="screen-scripts"> (loaded when its screen opens)' % f)
        if re.search(r'<script[^>]+src="desktop/%s\.js[^>]*defer' % f, html) or re.search(r'<script defer src="desktop/%s\.js' % f, html):
            bad.append('desktop/%s.js loads with the page; it should wait until its screen opens' % f)
    return bad
