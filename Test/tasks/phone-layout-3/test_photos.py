"""phone-layout-3: photos on phones (no link menu on a long press; tap opens the page), Practice photos are not links and carry a credit line, Key Card text sizes."""
import functools, http.server, json, os, re, shutil, socketserver, subprocess, threading


def run(stage, changed):
    problems = []
    play = open(os.path.join(stage, 'site/desktop/play.js'), encoding='utf-8').read()
    if re.search(r'<a class="pl-ph', play):
        problems.append('Practice still builds photo links (a.pl-ph)')
    if play.count('pl-phcr') < 2:
        problems.append('Practice answer photos have no credit line')
    if 'cmpRows(c, cmpWith, false)' not in play:
        problems.append("Practice's look-alike photos are not told to drop their links")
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
        r = subprocess.run([node, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'photos.cjs'),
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
