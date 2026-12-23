"""The four pole and bollard notes are in data.js, no look-alike pair was added, and Germany's real plate photo shows first
on its Key Card (loaded, linked to Wikimedia Commons, credited), in Compare and in a Practice credit line."""
import functools, http.server, json, os, shutil, socketserver, subprocess, threading

NOTES = {'Guatemala': ('bot', 'two black stripes'), 'Lesotho': ('bot', 'Nyakosoba'), 'Andorra': ('pot', 'snow poles'),
         'North Macedonia': ('pot', 'Greek lamps')}


def run(stage, changed):
    bad = []
    s = open(os.path.join(stage, 'site', 'shared', 'data', 'data.js'), encoding='utf-8').read()
    d = json.loads(s[s.index('{'):s.rindex('}') + 1])
    by = {c['n']: c for c in d['countries']}
    for n, (k, words) in NOTES.items():
        if words not in by[n].get(k, ''):
            bad.append('%s: note missing in data.js (%s)' % (n, k))
    if len(d['twins']) != 99:
        bad.append('look-alike pairs: %d, expected the same 99' % len(d['twins']))
    for code, ps in d['photos'].items():
        for p in ps:
            if not os.path.isfile(os.path.join(stage, 'site', p[1])):
                bad.append('photo file missing: ' + p[1])
    node = shutil.which('node')
    if not node:
        raise Skip('node is not installed')  # noqa: F821

    class Quiet(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a):
            pass
    srv = socketserver.ThreadingTCPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=os.path.join(stage, 'site')))
    srv.daemon_threads = True
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    env = dict(os.environ)
    if shutil.which('npm'):
        groot = subprocess.run(['npm', 'root', '-g'], capture_output=True, text=True).stdout.strip()
        env['NODE_PATH'] = os.pathsep.join(x for x in (env.get('NODE_PATH', ''), groot) if x)
    try:
        r = subprocess.run([node, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'plate.cjs'),
                            'http://127.0.0.1:%d/index.html' % srv.server_address[1]], capture_output=True, text=True, env=env, timeout=180)
    finally:
        srv.shutdown()
    if r.returncode == 3:
        raise Skip('Playwright is not installed')  # noqa: F821
    if r.returncode:
        return bad + ['browser check failed: ' + r.stderr[-2000:]]
    return bad + json.loads(r.stdout.strip().splitlines()[-1])
