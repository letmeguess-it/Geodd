"""The page fetches one country's map files at a time, and never the big ones.

Opens the staged site as desktop, phone, without WebGL (the drawn globe) and with the country files unreachable: nothing
per-country is fetched at the start; a click picks the state from that country's file alone; a town found by name gets its
position; a state from the map search is selected; when a file fails, the card still opens and a later try works.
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
    cjs = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'split_page.cjs')
    bad = []
    try:
        for pair in (('desktop', 'nogl'), ('phone', 'broken')):  # two browsers at a time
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
