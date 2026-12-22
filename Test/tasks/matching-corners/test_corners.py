"""matching-corners: one shared set of corners, one edge line per layout, and top-bar tabs that expand to show their names."""
import functools, http.server, json, os, re, shutil, socketserver, subprocess, threading


def run(stage, changed):
    problems = []
    ok = re.compile(r'^(0|50%|999px|inherit|var\(--r-(xs|sm|md|lg|xl)\))$')
    for d in ('desktop', 'mobile'):
        for f in sorted(os.listdir(os.path.join(stage, 'site', d))):
            if not f.endswith('.css'):
                continue
            css = re.sub(r'/\*.*?\*/', '', open(os.path.join(stage, 'site', d, f), encoding='utf-8').read(), flags=re.S)
            for v in re.findall(r'border-radius:([^;}]+)', css):
                parts = v.replace('!important', '').split()
                marker = '3px' in parts and '0' in parts  # the thin line that marks the open phone tab
                if not marker and not all(ok.match(x) for x in parts):
                    problems.append('%s/%s: corner outside the shared set: %s' % (d, f, v))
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
    groot = subprocess.run(['npm', 'root', '-g'], capture_output=True, text=True).stdout.strip() if shutil.which('npm') else ''
    env['NODE_PATH'] = os.pathsep.join(x for x in (env.get('NODE_PATH', ''), groot) if x)
    try:
        r = subprocess.run([node, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'corners.cjs'),
                            'http://127.0.0.1:%d/index.html' % srv.server_address[1]], capture_output=True, text=True, env=env, timeout=240)
    finally:
        srv.shutdown()
    if r.returncode == 3:
        raise Skip('Playwright is not installed')  # noqa: F821
    try:
        problems += json.loads(r.stdout.strip().splitlines()[-1])['errors']
    except Exception:
        problems.append('corners run gave no result:\n' + (r.stdout + r.stderr)[-1500:])
    return problems
