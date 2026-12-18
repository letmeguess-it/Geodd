"""recent-searches: the globe search remembers picked places in this browser and shows them when the box is empty."""
import functools, http.server, json, os, re, shutil, socketserver, subprocess, threading


def run(stage, changed):
    problems = []
    html = open(os.path.join(stage, 'site/index.html'), encoding='utf-8').read()
    i_rec = html.find('shared/engine/recent.js?v=2026-12-18'); i_app = html.find('desktop/app.js?v=2026-12-18')
    if i_rec < 0:
        problems.append('index.html does not load shared/engine/recent.js with a 2026-12-18 ?v= stamp')
    if i_app < 0:
        problems.append('app.js has no 2026-12-18 ?v= stamp in index.html')
    if i_rec >= 0 and i_app >= 0 and i_rec > i_app:
        problems.append('recent.js must load before app.js')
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
        r = subprocess.run([node, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'recent.cjs'),
                            'http://127.0.0.1:%d/index.html' % srv.server_address[1]], capture_output=True, text=True, env=env, timeout=240)
    finally:
        srv.shutdown()
    if r.returncode == 3:
        raise Skip('Playwright is not installed')  # noqa: F821
    try:
        problems += json.loads(r.stdout.strip().splitlines()[-1])['errors']
    except Exception:
        problems.append('browser run gave no result:\n' + (r.stdout + r.stderr)[-1500:])
    return problems
