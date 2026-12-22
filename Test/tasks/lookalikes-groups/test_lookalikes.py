"""lookalikes-groups: every paired country is in exactly one group, and the new Look-alikes screen works in a browser."""
import functools, http.server, json, os, shutil, socketserver, subprocess, threading


def run(stage, changed):
    raw = open(os.path.join(stage, 'site', 'shared', 'data', 'data.js'), encoding='utf-8').read()
    d = json.loads(raw[raw.index('{'):raw.rindex('}') + 1])
    inside, paired = [n for g in d['groups'] for n in g[2]], {n for t in d['twins'] for n in t[:2]}
    problems = ['%s is in more than one group' % n for n in sorted({n for n in inside if inside.count(n) > 1})]
    problems += ['%s is in a pair but in no group, or the other way round' % n for n in sorted(set(inside) ^ paired)]
    node = shutil.which('node')
    if not node:
        raise Skip('node is not installed')  # noqa: F821

    class Quiet(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a):
            pass
    srv = socketserver.ThreadingTCPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=os.path.abspath(os.path.join(stage, 'site'))))
    srv.daemon_threads = True
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    env = dict(os.environ)
    groot = subprocess.run(['npm', 'root', '-g'], capture_output=True, text=True).stdout.strip() if shutil.which('npm') else ''
    env['NODE_PATH'] = os.pathsep.join(x for x in (env.get('NODE_PATH', ''), groot) if x)
    try:
        r = subprocess.run([node, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'lookalikes.cjs'),
                            'http://127.0.0.1:%d/index.html' % srv.server_address[1]], capture_output=True, text=True, env=env, timeout=300)
    finally:
        srv.shutdown()
    if r.returncode == 3:
        raise Skip('Playwright is not installed')  # noqa: F821
    try:
        return problems + json.loads(r.stdout.strip().splitlines()[-1])['errors']
    except Exception:
        return problems + ['browser run gave no result:\n' + (r.stdout + r.stderr)[-1500:]]
