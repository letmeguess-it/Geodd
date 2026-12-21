"""split-screens: the split page loads Look-alikes and Study on demand and looks exactly like main (computed styles)."""
import functools, http.server, json, os, shutil, socketserver, subprocess, threading


def run(stage, changed):
    problems = []
    node = shutil.which('node')
    if not node:
        raise Skip('node is not installed')  # noqa: F821
    class Quiet(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a):
            pass
    main_site = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', 'site')  # dev-test's own site/ = main (Rule 0)
    srvs = []
    for d in (main_site, os.path.join(stage, 'site')):
        srv = socketserver.ThreadingTCPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=os.path.abspath(d)))
        srv.daemon_threads = True
        threading.Thread(target=srv.serve_forever, daemon=True).start()
        srvs.append(srv)
    env = dict(os.environ)
    groot = subprocess.run(['npm', 'root', '-g'], capture_output=True, text=True).stdout.strip() if shutil.which('npm') else ''
    env['NODE_PATH'] = os.pathsep.join(x for x in (env.get('NODE_PATH', ''), groot) if x)
    try:
        r = subprocess.run([node, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'split_page.cjs')] +
                           ['http://127.0.0.1:%d/index.html' % s.server_address[1] for s in srvs], capture_output=True, text=True, env=env, timeout=900)
    finally:
        for s in srvs:
            s.shutdown()
    if r.returncode == 3:
        raise Skip('Playwright is not installed')  # noqa: F821
    try:
        problems += json.loads(r.stdout.strip().splitlines()[-1])['errors']
    except Exception:
        problems.append('browser run gave no result:\n' + (r.stdout + r.stderr)[-1500:])
    return problems
