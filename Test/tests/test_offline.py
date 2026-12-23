"""Layer 3: the page still works when every outside server is unreachable (offline, or the services are down).

Serves the staged site/ on a local port and opens it in Chromium with every request to another server blocked,
at desktop and phone sizes, visiting Study, Look-alikes, Practice and Globe. Fails on any script error, and on any
request to an outside server that is not on the known list below: a new outside dependency must be added here on
purpose, with a fallback for when it is down. Uses Node's Playwright (offline_smoke.cjs); skipped if missing.
"""
import functools, http.server, json, os, shutil, socketserver, subprocess, threading

# Outside servers the site may call, each with a fallback when it cannot be reached:
KNOWN = {
    'tiles.openfreemap.org',  # street map tiles: our own shapes and the NASA imagery are drawn instead
    'tiles.maps.eox.at',      # sharp satellite photo when zoomed in: the NASA imagery under it stays
    'www.plonkit.net',        # Plonk It photos: "Photo unavailable", captions stay
    'photon.komoot.io',       # extra place search: our own country and town search keeps working
}


def offline_run(stage, extra=()):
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
        r = subprocess.run([node, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'offline_smoke.cjs'),
                            'http://127.0.0.1:%d/index.html' % srv.server_address[1], *extra],
                           capture_output=True, text=True, env=env, timeout=300)
    finally:
        srv.shutdown()
    if r.returncode == 3:
        raise Skip('Playwright is not installed')  # noqa: F821
    try:
        return json.loads(r.stdout.strip().splitlines()[-1])
    except Exception:
        return {'errors': ['offline run gave no result:\n' + (r.stdout + r.stderr)[-2000:]], 'hosts': {}, 'practice': {}}


def run(stage, changed):
    res = offline_run(stage)
    problems = ['script error while offline: ' + e for e in res['errors']]
    for h, n in sorted(res['hosts'].items()):
        if h not in KNOWN:
            problems.append('unknown outside server %s (%d requests): add a fallback and list it in KNOWN' % (h, n))
    return problems
