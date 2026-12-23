"""The landing page (the number plate home page) shows and stays, leads to the right tabs, and the map moves in one glide.

Opens the staged site in headless Chromium: the landing page on a computer (words, photos, two changes by itself and then rest,
arrow keys, the row of domains, a drag, the flight into the Globe tab, the title and Back leading to it again, the pictures below) and
on a phone (sizes, taps, a browser without WebGL), links that skip it, Reduce motion, then a pin drop, the + button pressed twice and the
mouse wheel.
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
    url = 'http://127.0.0.1:%d/index.html' % srv.server_address[1]
    cjs = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'opening.cjs')
    bad = []
    try:
        for pair in (('landing', 'phone'), ('skip', 'glide')):  # two browsers at a time
            runs = [(m, subprocess.Popen([node, cjs, url, m], stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True, env=env)) for m in pair]
            for m, p in runs:
                out, err = p.communicate(timeout=200)
                if p.returncode == 3:
                    raise Skip('Playwright is not installed')  # noqa: F821
                try:
                    bad += ['%s: %s' % (m, e) for e in json.loads(out.strip().splitlines()[-1])['errors']]
                except Exception:
                    bad.append('%s: no result:\n%s' % (m, (out + err)[-1500:]))
    finally:
        srv.shutdown()
    return bad
