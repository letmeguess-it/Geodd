"""Layer 1 (data): the source tables in data/csv are well formed and agree with each other.

Checks: every row has as many cells as the header; the five country tables have one row per country,
the same 143 countries, and sane values (driving side, calling code, domain); the other tables only
name countries that exist; district keys are unique.
"""
import csv, os, re

COUNTRY_TABLES = ['All Countries', '2D Visual Clues', 'Language Clues', 'Visual Clue Sources', 'Visual Clues']
SUBSET_TABLES = ['Countries_Fact', 'Route Numbering', 'Districts']
# Rows that are groups, not countries, and are meant to be there.
GROUP_ROWS = {'All Europe (E-roads)'}


def read(stage, name):
    p = os.path.join(stage, 'data', 'csv', name + '.csv')
    return list(csv.reader(open(p, encoding='utf-8-sig', newline='')))


def run(stage, changed):
    bad = []
    folder = os.path.join(stage, 'data', 'csv')
    tables = {f[:-4]: read(stage, f[:-4]) for f in sorted(os.listdir(folder)) if f.endswith('.csv')}
    for n in COUNTRY_TABLES + SUBSET_TABLES + ['District Borders']:
        if n not in tables:
            bad.append('missing table data/csv/%s.csv' % n)
    if bad:
        return bad
    for n, rows in tables.items():
        w = len(rows[0])
        for i, r in enumerate(rows[1:], start=2):
            if r and len(r) != w:
                bad.append('%s.csv line %d has %d cells, header has %d' % (n, i, len(r), w))
    countries = None
    for n in COUNTRY_TABLES:
        keys = [r[0].strip() for r in tables[n][1:] if r]
        seen = set()
        for k in keys:
            if not k:
                bad.append('%s.csv has a row with no country name' % n)
            elif k in seen:
                bad.append('%s.csv lists %s twice' % (n, k))
            seen.add(k)
        if countries is None:
            countries = seen
        elif seen != countries:
            bad.append('%s.csv countries differ from All Countries: missing %s, extra %s'
                       % (n, sorted(countries - seen)[:10], sorted(seen - countries)[:10]))
    head = tables['All Countries'][0]
    for r in tables['All Countries'][1:]:
        row = dict(zip(head, r))
        c = row.get('Country', '?')
        if not re.match(r'^(Right|Left) hand driving$', row.get('Driving', '')):
            bad.append('All Countries: %s has driving side %r (expected "Right hand driving" or "Left hand driving")' % (c, row.get('Driving')))
        if not re.match(r'^\+\d', row.get('Calling Code', '')):
            bad.append('All Countries: %s calling code %r does not start with +digits' % (c, row.get('Calling Code')))
        if not re.match(r'^\.[a-z]{2}', row.get('Domain', '')):
            bad.append('All Countries: %s domain %r does not look like .xx' % (c, row.get('Domain')))
    for n in SUBSET_TABLES:
        unknown = sorted({r[0].strip() for r in tables[n][1:] if r and r[0].strip()} - countries - GROUP_ROWS)
        if unknown:
            bad.append('%s.csv names countries not in All Countries: %s' % (n, unknown[:10]))
    keys = [r[0] for r in tables['District Borders'][1:] if r]
    if len(keys) != len(set(keys)):
        bad.append('District Borders.csv has %d repeated district keys' % (len(keys) - len(set(keys))))
    return bad
