#!/usr/bin/env python3
"""Cut a whole-world equirectangular image into web-map tiles for the globe (Phase 1 of the imagery plan).

Each tile pixel is turned into its longitude and latitude (web mercator, the same maths as site/shared/engine/layers.js),
then read from the source image with bilinear sampling. For each zoom the source is first shrunk to that zoom's world width
(area averaging), so the far-out tiles are smooth rather than aliased.

Usage:
  python3 scripts/imagery/build_tiles.py SOURCE.jpg site/shared/imagery/day --maxzoom 4 --quality 80

Sources (see CREDITS.md):
  day  NASA Blue Marble: Next Generation, December 2004, topography and bathymetry, 5,400 x 2,700
       (world.topo.bathy.200412.3x5400x2700.jpg; public domain, NASA). Taken from the basemap-data package
       (`pip download --no-deps basemap-data`, file mpl_toolkits/basemap_data/bmng.jpg), which ships this NASA image.
  night NASA Black Marble 2016, colour, 3 km (13,500 x 6,750; BlackMarble_2016_3km.jpg; public domain, NASA), from
       https://assets.science.nasa.gov/content/dam/science/esd/eo/images/imagerecords/144000/144898/BlackMarble_2016_3km.jpg
       built with --gamma 0.85 (dark tones lifted a little so small towns show).

Needs: opencv-python, numpy, Pillow (build step only; nothing is added to the site's runtime).
"""
import argparse
import json
import math
import os
import sys

import cv2
import numpy as np
from PIL import Image

TILE = 256


def tile_lonlat(z, x, y):
    """Longitude (per column) and latitude (per row) of the pixel centres of tile z/x/y, in degrees."""
    n = 2 ** z
    i = np.arange(TILE, dtype=np.float64) + 0.5
    lon = (x + i / TILE) / n * 360.0 - 180.0
    lat = np.degrees(np.arctan(np.sinh(np.pi * (1 - 2 * (y + i / TILE) / n))))
    return lon, lat


def build(src_path, out_dir, maxzoom, quality, minzoom=0, gamma=1.0, alpha_quality=100):
    src = cv2.imread(src_path, cv2.IMREAD_UNCHANGED)  # keeps an alpha channel when there is one
    if src is None:
        sys.exit(f'cannot read {src_path}')
    if gamma != 1.0:  # < 1 lifts dark tones (applied to the colour channels only)
        lut = np.clip(((np.arange(256) / 255.0) ** gamma) * 255 + 0.5, 0, 255).astype(np.uint8)
        src[..., :3] = cv2.LUT(src[..., :3], lut)
    H, W = src.shape[:2]
    if W != 2 * H:
        sys.exit(f'{src_path}: expected a 2:1 equirectangular image, got {W}x{H}')
    total, count = 0, 0
    for z in range(minzoom, maxzoom + 1):
        world = TILE * 2 ** z  # the world's width in pixels at this zoom
        if world < W:  # shrink first so far-out tiles average many source pixels instead of skipping them
            sw = max(world, 64)
            s = cv2.resize(src, (sw, sw // 2), interpolation=cv2.INTER_AREA)
        else:
            s = src
        sh, sw = s.shape[:2]
        n = 2 ** z
        for x in range(n):
            for y in range(n):
                lon, lat = tile_lonlat(z, x, y)
                mx = ((lon + 180.0) / 360.0 * sw - 0.5).astype(np.float32)
                my = ((90.0 - lat) / 180.0 * sh - 0.5).astype(np.float32)
                map_x = np.repeat(mx[None, :], TILE, axis=0)
                map_y = np.repeat(my[:, None], TILE, axis=1)
                tile = cv2.remap(s, map_x, map_y, interpolation=cv2.INTER_LINEAR, borderMode=cv2.BORDER_WRAP)
                d = os.path.join(out_dir, str(z), str(x))
                os.makedirs(d, exist_ok=True)
                p = os.path.join(d, f'{y}.webp')
                rgb = cv2.cvtColor(tile, cv2.COLOR_BGRA2RGBA if tile.ndim == 3 and tile.shape[2] == 4 else cv2.COLOR_BGR2RGB)
                Image.fromarray(rgb).save(p, 'WEBP', quality=quality, method=6, alpha_quality=alpha_quality)
                total += os.path.getsize(p)
                count += 1
        print(f'z{z}: {n * n} tiles from a {sw}x{sh} source', flush=True)
    info = {'source': os.path.basename(src_path), 'sourceSize': [W, H], 'minzoom': minzoom, 'maxzoom': maxzoom,
            'tileSize': TILE, 'format': 'webp', 'quality': quality, 'gamma': gamma, 'alphaQuality': alpha_quality, 'tiles': count, 'bytes': total}
    with open(os.path.join(out_dir, 'tiles.json'), 'w') as f:
        json.dump(info, f, indent=1)
    print(json.dumps(info))


if __name__ == '__main__':
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('source')
    ap.add_argument('out')
    ap.add_argument('--maxzoom', type=int, default=4)
    ap.add_argument('--minzoom', type=int, default=0)
    ap.add_argument('--quality', type=int, default=80)
    ap.add_argument('--gamma', type=float, default=1.0)
    ap.add_argument('--alpha-quality', type=int, default=100, help='lossy alpha for overlays (100 = lossless)')
    a = ap.parse_args()
    build(a.source, a.out, a.maxzoom, a.quality, a.minzoom, a.gamma, a.alpha_quality)
