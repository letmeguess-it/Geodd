"""split-screens: the split page loads Look-alikes and Study on demand and looks exactly like the unsplit page (computed
styles). The unsplit page is main plus the two tasks folded into this one (study-desktop-layout, remove-country-outline),
taken from their whole-file copies in Dev/tasks/."""
import functools, http.server, json, os, shutil, socketserver, subprocess, threading


FOLD = [('study-desktop-layout', 'index.html'), ('study-desktop-layout', 'desktop/app.js'), ('remove-country-outline', 'shared/engine/map.js')]


def reference_site(root):
    """main's site/ (dev-test's own copy, Rule 0) with the folded tasks' files on top: symlinks, real folders where needed."""
    import tempfile
    site = os.path.join(os.path.abspath(root), 'site')
    out = os.path.join(tempfile.mkdtemp(prefix='split-ref-'), 'site')
    over = {p: os.path.join(root, 'Dev', 'tasks', t, 'files', 'site', p) for t, p in FOLD}
    over = {p: f for p, f in over.items() if os.path.isfile(f)}
    dirs = set()
    for p in over:
        d = os.path.dirname(p)
        while d:
            dirs.add(d); d = os.path.dirname(d)
    def build(rel):
        os.makedirs(os.path.join(out, rel), exist_ok=True)
        for n in os.listdir(os.path.join(site, rel)):
            r = os.path.join(rel, n) if rel else n
            if r in dirs:
                build(r)
            elif r in over:
                shutil.copyfile(over[r], os.path.join(out, r))
            else:
                os.symlink(os.path.join(site, r), os.path.join(out, r))
    build('')
    return out


def run(stage, changed):
    problems = []
    node = shutil.which('node')
    if not node:
        raise Skip('node is not installed')  # noqa: F821
    class Quiet(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a):
            pass
    root = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..')
    ref = reference_site(root)
    srvs = []
    for d in (ref, os.path.join(stage, 'site')):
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
        shutil.rmtree(os.path.dirname(ref), ignore_errors=True)
    if r.returncode == 3:
        raise Skip('Playwright is not installed')  # noqa: F821
    try:
        problems += json.loads(r.stdout.strip().splitlines()[-1])['errors']
    except Exception:
        problems.append('browser run gave no result:\n' + (r.stdout + r.stderr)[-1500:])
    return problems
