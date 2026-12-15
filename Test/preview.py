#!/usr/bin/env python3
"""See a task's result in your browser before it goes anywhere near main.

  python3 -I Test/preview.py <task-id> [port]     then open http://localhost:8000

Serves Test/staging/<task-id>/site, the copy the Tester last tested (it is built first if missing).
Stop with Ctrl+C.
"""
import functools, http.server, os, socketserver, sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'Dev'))
import devtool  # noqa: E402

if len(sys.argv) < 2 or sys.argv[1] in ('-h', '--help'):
    sys.exit(__doc__)
tid = sys.argv[1]
port = int(sys.argv[2]) if len(sys.argv) > 2 else 8000
stage = os.path.join(devtool.STAGING, devtool.safe_name(tid))
if not os.path.isdir(stage):
    stage, _ = devtool.build_stage(os.path.join(devtool.task_dir(tid), 'files'), tid)
print('task %s (%s): open http://localhost:%d  (Ctrl+C to stop)' % (tid, devtool.get_status(tid), port))
handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=os.path.join(stage, 'site'))
try:
    with socketserver.ThreadingTCPServer(('127.0.0.1', port), handler) as srv:
        srv.serve_forever()
except KeyboardInterrupt:
    pass
