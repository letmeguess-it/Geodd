"""keep-running-offline: when Plonk It's photos cannot be reached, Practice says so, does not count the question,
and "Try another photo" moves on, at desktop and phone sizes."""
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
        if not p['message']: problems.append(size + ': no "photos can\'t be reached" message in Practice')
        if not p['optionsDisabled']: problems.append(size + ': answer buttons still active with no photo')
        if not p['next']: problems.append(size + ': no "Try another photo" button')
        elif not p.get('afterTryAnother'): problems.append(size + ': "Try another photo" did not show a new question')
    return problems
