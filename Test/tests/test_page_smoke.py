"""Layer 3: the page opens in a headless browser without a script error.

Serves the staged site/ on a local port, opens it in Chromium at desktop and phone sizes, visits Study,
Look-alikes, Practice and Globe, and fails on any uncaught script error. Map tiles and photos need the
internet; their network failures are not counted, only errors thrown by our scripts.
Uses Node's Playwright (page_smoke.cjs); skipped if node or Playwright is missing.
"""
import functools, http.server, json, os, shutil, socketserver, subprocess, threading


def run(stage, changed):
    node = shutil.which('node')
    if not node:
        raise Skip('node is not installed')  # noqa: F821
    class Quiet(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a):
            pass
    handler = functools.partial(Quiet, directory=os.path.join(stage, 'site'))
    srv = socketserver.ThreadingTCPServer(('127.0.0.1', 0), handler)
    srv.daemon_threads = True
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    env = dict(os.environ)
    groot = subprocess.run(['npm', 'root', '-g'], capture_output=True, text=True).stdout.strip() if shutil.which('npm') else ''
    env['NODE_PATH'] = os.pathsep.join(x for x in (env.get('NODE_PATH', ''), groot) if x)
    try:
        r = subprocess.run([node, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'page_smoke.cjs'),
                            'http://127.0.0.1:%d/index.html' % srv.server_address[1]],
                           capture_output=True, text=True, env=env, timeout=300)
    finally:
        srv.shutdown()
    if r.returncode == 3:
        raise Skip('Playwright is not installed')  # noqa: F821
    try:
        return json.loads(r.stdout.strip().splitlines()[-1])['errors']
    except Exception:
        return ['smoke run gave no result:\n' + (r.stdout + r.stderr)[-2000:]]
