#!/usr/bin/env python3
"""Open a task's result in your browser before it goes anywhere near main.

  python3 -I Test/preview.py <task-id> [port]     then open http://localhost:8000

Builds the same staging copy the Tester uses (current main + the task's files) and serves its site/.
Stop with Ctrl+C; the copy is deleted.
"""
import functools, http.server, os, shutil, socketserver, sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import run_tests  # noqa: E402

if len(sys.argv) < 2 or sys.argv[1] in ('-h', '--help'):
    sys.exit(__doc__)
port = int(sys.argv[2]) if len(sys.argv) > 2 else 8000
stage, changed = run_tests.build_stage(os.path.join(run_tests.devtool.task_dir(sys.argv[1]), 'files'))
print('task %s: %d changed file(s) on top of %s' % (sys.argv[1], len(changed), run_tests.devtool.baseline_ref()))
print('open http://localhost:%d  (Ctrl+C to stop)' % port)
try:
    handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=os.path.join(stage, 'site'))
    with socketserver.ThreadingTCPServer(('127.0.0.1', port), handler) as srv:
        srv.serve_forever()
except KeyboardInterrupt:
    pass
finally:
    shutil.rmtree(stage, ignore_errors=True)
