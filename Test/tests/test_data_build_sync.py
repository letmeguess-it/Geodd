"""Layer 1 -> 2: site/shared/data/data.js is exactly what scripts/meta/build_data.py makes from data/csv.

A change to the tables or meta_extra.json must come with the rebuilt data.js (and a hand edit to
data.js without the tables is caught here too).
"""
import os, subprocess, sys


def run(stage, changed):
    out = os.path.join(stage, 'site', 'shared', 'data', 'data.js')
    before = open(out, 'rb').read()
    r = subprocess.run([sys.executable, '-I', os.path.join(stage, 'scripts', 'meta', 'build_data.py')],
                       cwd=stage, capture_output=True, text=True)
    if r.returncode:
        return ['build_data.py failed:\n' + r.stderr[-3000:]]
    after = open(out, 'rb').read()
    if before != after:
        return ['site/shared/data/data.js is out of step with data/csv and scripts/meta/meta_extra.json: '
                'run python3 -I scripts/meta/build_data.py inside the task (on its copies) and add the result '
                '(%d bytes now, %d bytes when rebuilt)' % (len(before), len(after))]
    return []
