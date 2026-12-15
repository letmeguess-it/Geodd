"""keep-running-offline: when Plonk It's photos cannot be reached, Practice is paused (no question, no answer buttons,
a "Check again" button that re-checks and stays paused while offline), and a site-wide notice says the photos are
unreachable, at desktop and phone sizes."""
import importlib.util, os

_here = os.path.dirname(os.path.abspath(__file__))
_spec = importlib.util.spec_from_file_location('test_offline', os.path.join(_here, '..', '..', 'tests', 'test_offline.py'))


def run(stage, changed):
    mod = importlib.util.module_from_spec(_spec)
    mod.Skip = Skip  # noqa: F821
    _spec.loader.exec_module(mod)
    res = mod.offline_run(stage, ['practice'])
    problems = list(res['errors'])
    for size in ('desktop', 'phone'):
        p = res['practice'].get(size)
        if not p:
            problems.append(size + ': Practice was not checked'); continue
        if not p['paused']: problems.append(size + ': Practice is not paused')
        if not p['noAnswers']: problems.append(size + ': answer buttons shown with no photo')
        if not p['notice']: problems.append(size + ': no site-wide "Plonk It photos can\'t be reached" notice')
        if not p['retry']: problems.append(size + ': no "Check again" button')
        elif not p.get('stillPausedAfterRetry'): problems.append(size + ': "Check again" while offline did not stay paused')
    return problems
