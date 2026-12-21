#!/usr/bin/env python3
"""Give every file that index.html loads an automatic ?v= cache stamp, just before the site is published.

  python3 scripts/stamp_versions.py [site folder]      (default: site)

Browsers keep old copies of scripts and styles. The ?v= after each path makes them fetch a file again when it changes.
This used to be a date typed by hand for every changed file, so two changes made side by side always edited the same
lines of index.html. Now the publishing steps (.github/workflows/pages.yml for GitHub Pages, the "build" command in
wrangler.jsonc for the Cloudflare copy) run this script on their own copy of the site: each local file named in a
src= or href= of the site's top-level .html files gets ?v=<first 10 characters of its SHA-256>. The stamp changes
exactly when the file's content changes, so unchanged files stay cached. The repository itself is never changed.

Left alone: outside addresses, files under shared/vendor/ (they carry their library's version, and MapLibre's module
imports itself with that same stamp), paths that do not exist, and stamps written inside .js files.
Skipped when Wrangler runs it for `wrangler dev` (WRANGLER_COMMAND=dev), so a local preview never edits your files.
"""
import hashlib, os, re, sys

REF = re.compile(r'((?:src|href)=")([^"#?:]+)(\?v=[^"#]*)?(#[^"]*)?(")')
SKIP_PREFIXES = ('shared/vendor/',)


def file_stamp(path):
    with open(path, 'rb') as f:
        return hashlib.sha256(f.read()).hexdigest()[:10]


def stamp_html(html, site):
    """Return (new html, number of references stamped)."""
    count = [0]

    def fix(m):
        attr, path, _old, frag, end = m.groups()
        target = os.path.join(site, path)
        if path.startswith(('/', '.')) or path.startswith(SKIP_PREFIXES) or not os.path.isfile(target):
            return m.group(0)
        count[0] += 1
        return '%s%s?v=%s%s%s' % (attr, path, file_stamp(target), frag or '', end)
    return REF.sub(fix, html), count[0]


def main(argv):
    if os.environ.get('WRANGLER_COMMAND') == 'dev':
        print('stamp_versions: skipped for wrangler dev (your files are left as they are)')
        return 0
    site = argv[0] if argv else 'site'
    if not os.path.isdir(site):
        sys.exit('stamp_versions: no such folder: %s' % site)
    total = 0
    for name in sorted(os.listdir(site)):
        if not name.endswith('.html'):
            continue
        p = os.path.join(site, name)
        with open(p, encoding='utf-8') as f:
            html = f.read()
        new, n = stamp_html(html, site)
        if new != html:
            with open(p, 'w', encoding='utf-8') as f:
                f.write(new)
        print('stamp_versions: %s: %d file reference(s) stamped' % (name, n))
        total += n
    if not total:
        sys.exit('stamp_versions: no file references found to stamp; is %s the site folder?' % site)
    return 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
