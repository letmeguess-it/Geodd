"""design-polish: the design tokens, link preview, and the small fixes from the 17-tip reel."""
import re
import struct
from pathlib import Path


def _css(html):
    a, b = html.index('<style>'), html.index('</style>')
    return html[a:b]


def run(stage, changed):
    stage = Path(stage)
    problems = []
    html = (stage / 'site/index.html').read_text(encoding='utf-8')
    mcss = (stage / 'site/mobile/mobile.css').read_text(encoding='utf-8')
    css = _css(html)

    # tip 2: link preview
    for tag in ('property="og:title"', 'property="og:description"', 'property="og:image"', 'name="twitter:card"', 'name="description"'):
        if tag not in html:
            problems.append(f'index.html is missing the meta tag {tag}')
    og = stage / 'site/og.png'
    if not og.exists():
        problems.append('site/og.png (the link-preview picture) is missing')
    else:
        head = og.read_bytes()[:24]
        if head[:8] != b'\x89PNG\r\n\x1a\n':
            problems.append('site/og.png is not a PNG')
        elif struct.unpack('>II', head[16:24]) != (1200, 630):
            problems.append(f'site/og.png is {struct.unpack(">II", head[16:24])}, expected 1200x630')

    # tips 4 / 10: the tokens exist
    for tok in ('--fs-xs', '--fs-sm', '--fs-md', '--fs-base', '--fs-lg', '--fs-xl', '--r-sm', '--r-md', '--r-lg', '--r-xl', '--ok', '--bad'):
        if not re.search(re.escape(tok) + r'\s*:', css):
            problems.append(f':root does not define {tok}')
    root_end = css.index('}', css.index(':root{'))
    rest = css[root_end:]
    for raw in ('#1f8a4c', '#c33a32'):
        if raw in rest.lower():
            problems.append(f'{raw} is still typed by hand outside :root (use var(--ok) / var(--bad))')

    # tip 13: no rem font size under .8rem (11.2px)
    for name, text in (('index.html', css), ('mobile.css', mcss)):
        for m in re.finditer(r'font-size:\s*(\d*\.?\d+)rem', text):
            if float(m.group(1)) < .8:
                problems.append(f'{name}: font-size {m.group(1)}rem is under 11.2px')

    # tip 14: practice answers carry a mark, not only a colour
    if '.pl-o.ok::after' not in css or '.pl-o.bad::after' not in css:
        problems.append('practice answers have no check / cross mark')

    # tip 9: the open tab on phones is a solid tile
    if 'svg{background:var(--ic, var(--text-2));color:#fff}' not in mcss:
        problems.append('mobile.css: the open tab is not a solid tile')
    return problems
