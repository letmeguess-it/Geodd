"""split-screens, folded in from remove-country-outline: the selected and hovered country's black outline (and its
white glow) is never drawn. The ?v= check is gone: stamps are automatic now."""
import os, re


def run(stage, changed):
    problems = []
    js = open(os.path.join(stage, 'site/shared/engine/map.js'), encoding='utf-8').read()
    for lid in ('o-hover-line', 'o-sel-halo', 'o-sel-line'):
        m = re.search(r"\{id: '%s'[^\n]*" % lid, js)
        if not m:
            problems.append('%s layer is missing (its filters are still set by the hover and selection code)' % lid)
        elif "visibility: 'none'" not in m.group(0):
            problems.append('%s is still visible' % lid)
    for lid in ('o-hover-fill', 'o-dist-fill', 'b-country', 'b-state'):
        m = re.search(r"\{id: '%s'[^\n]*" % lid, js)
        if not m or "visibility: 'none'" in m.group(0):
            problems.append('%s should be untouched and visible' % lid)
    return problems
