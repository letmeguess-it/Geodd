"""remove-landing: the start screen is gone; the Globe opens straight away."""
import functools, http.server, json, os, re, shutil, socketserver, subprocess, threading


def run(stage, changed):
    problems = []
    html = open(os.path.join(stage, 'site/index.html'), encoding='utf-8').read()
    html = open(os.path.join(stage, 'site/index.html'), encoding='utf-8').read()
    if not re.search(r'desktop/app\.js\?v=2026-12-17', html):
        problems.append('app.js has no 2026-12-17 ?v= stamp in index.html')
    app = open(os.path.join(stage, 'site/desktop/app.js'), encoding='utf-8').read()
    if 'S.landing = u.landing' in app:
        problems.append('applyURL still turns the start screen on')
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
        r = subprocess.run([node, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'land.cjs'),
                            'http://127.0.0.1:%d/index.html' % srv.server_address[1]], capture_output=True, text=True, env=env, timeout=240)
    finally:
        srv.shutdown()
    if r.returncode == 3:
        raise Skip('Playwright is not installed')  # noqa: F821
    try:
        problems += json.loads(r.stdout.strip().splitlines()[-1])['errors']
    except Exception:
        problems.append('photo run gave no result:\n' + (r.stdout + r.stderr)[-1500:])
    return problems
