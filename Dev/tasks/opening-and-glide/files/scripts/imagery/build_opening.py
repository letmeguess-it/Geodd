#!/usr/bin/env python3
"""Make the opening screen's pictures of the Earth (site/shared/opening/) from the globe's own imagery tiles.

The opening screen (site/shared/opening/) draws the same Earth as the map, so one melts into the other. It needs the whole
world as one picture, longitude and latitude evenly spaced, by day and by night. Both are unrolled from the zoom 4 tiles in
site/shared/imagery/ (NASA Blue Marble and Black Marble, public domain; see CREDITS.md and build_tiles.py).
  day.webp, night.webp      4,096 x 2,048, computers
  day-s.webp, night-s.webp  2,048 x 1,024, phones

  python3 scripts/imagery/build_opening.py        (from the repository root)

Needs: numpy, Pillow (build step only).
"""
import math
import os

import numpy as np
from PIL import Image

SRC, OUT, N = 'site/shared/imagery', 'site/shared/opening', 4096
QUALITY = {'day': 60, 'night': 62}


def unroll(kind):
    world = Image.new('RGB', (N, N))
    for x in range(16):
        for y in range(16):
            with Image.open(os.path.join(SRC, kind, '4', str(x), '%d.webp' % y)) as t:
                world.paste(t.convert('RGB'), (x * 256, y * 256))
    a, h = np.asarray(world), N // 2
    lat = np.clip((0.5 - (np.arange(h) + 0.5) / h) * math.pi, -1.4844, 1.4844)  # the tiles stop at 85 degrees
    row = (0.5 - np.log(np.tan(math.pi / 4 + lat / 2)) / (2 * math.pi)) * N - 0.5
    top = np.clip(np.floor(row).astype(int), 0, N - 2)
    f = np.clip(row - top, 0, 1)
    out = np.empty((h, N, 3), np.uint8)
    for i in range(h):
        out[i] = a[top[i]] * (1 - f[i]) + a[top[i] + 1] * f[i] + 0.5
    return Image.fromarray(out)


if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    for kind, q in QUALITY.items():
        im = unroll(kind)
        im.save(os.path.join(OUT, kind + '.webp'), quality=q, method=6)
        im.resize((N // 2, N // 4), Image.LANCZOS).save(os.path.join(OUT, kind + '-s.webp'), quality=q, method=6)
