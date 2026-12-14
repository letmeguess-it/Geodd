#!/usr/bin/env python3
"""Relief and sea-depth overlay for the zoomed-out globe (Phase 1 of the imagery plan).

Reads NOAA ETOPO1 heights and writes one whole-world RGBA image (equirectangular, 5,400 x 2,700):
  - land: hill shading, light from the north-west; shadows in the terrain layer's brown, light slopes in white, flat ground clear;
  - sea:  a dark-blue tint that grows with depth, so shelves stay light and ocean basins darken.
Then cut it into tiles with build_tiles.py. The map draws it only at globe zoom (map.js, layer b-relief0), where the
AWS terrain tiles (from zoom 2.5) do not reach yet.

Source (see CREDITS.md): NOAA ETOPO1 1 Arc-Minute Global Relief Model, ice surface (Amante, C. and B. W. Eakins, 2009,
NOAA Technical Memorandum NESDIS NGDC-24, doi:10.7289/V5C8276M), public domain (US Government), read every 4 arc-minutes from
NOAA's ERDDAP server:
  https://coastwatch.pfeg.noaa.gov/erddap/griddap/etopo180.nc?altitude%5B(-90.0)%3A4%3A(90.0)%5D%5B(-180.0)%3A4%3A(180.0)%5D

Usage:
  python3 scripts/imagery/build_relief.py etopo180_4min.nc /tmp/relief.png
  python3 scripts/imagery/build_tiles.py /tmp/relief.png site/shared/imagery/relief --maxzoom 2 --quality 75 --alpha-quality 50

Needs: netCDF4, numpy, opencv-python (build step only).
"""
import sys

import cv2
import numpy as np
import netCDF4

# look: tuned by eye on the globe at zoom 1-3 against the terrain layer's colours (map.js terrainLayers)
SHADOW = (50, 36, 22)      # the terrain layer's hillshade-shadow-color
SHADOW_MAX, SHADOW_GAIN = 0.55, 1.8
LIGHT_MAX, LIGHT_GAIN = 0.30, 1.2
EXAGGERATE = 12.0          # 7 km cells flatten every slope; this brings ranges out at globe zoom
SEA = (8, 38, 84)          # deep-water tint
SEA_MIN, SEA_MAX, SEA_DEPTH = 0.0, 0.42, 6000.0


def main(src, out):
    d = netCDF4.Dataset(src)
    lat = np.asarray(d.variables['latitude'][:], dtype=np.float64)
    h = np.asarray(d.variables['altitude'][:], dtype=np.float32)
    if lat[0] < lat[-1]:          # ERDDAP gives south first; images are north-up
        h = h[::-1]
        lat = lat[::-1]
    h = h[:-1, :-1]               # 2,701 x 5,401 cell centres incl. both edges -> 2,700 x 5,400
    lat = lat[:-1]
    H, W = h.shape
    cell = 360.0 / W
    # slopes in metres per metre: x spacing shrinks with latitude
    coslat = np.cos(np.radians(lat))[:, None].astype(np.float32)
    dx_m = np.maximum(cell * 111320.0 * coslat, 1000.0)
    dy_m = cell * 110540.0
    land = np.maximum(h, 0) * EXAGGERATE
    gx = (np.roll(land, -1, axis=1) - np.roll(land, 1, axis=1)) / (2 * dx_m)  # rise eastwards (wraps at the date line)
    up = np.vstack([land[:1], land[:-1]])
    dn = np.vstack([land[1:], land[-1:]])
    gy = (up - dn) / (2 * dy_m)   # positive when the ground rises northwards
    # light from the north-west, 45 degrees up
    az, alt = np.radians(315.0), np.radians(45.0)
    lx, ly, lz = np.sin(az) * np.cos(alt), np.cos(az) * np.cos(alt), np.sin(alt)  # x east, y north, z up
    nx, ny, nz = -gx, -gy, np.ones_like(gx)
    norm = np.sqrt(nx * nx + ny * ny + nz * nz)
    shade = (nx * lx + ny * ly + nz * lz) / norm
    flat = lz
    rgba = np.zeros((H, W, 4), np.float32)
    is_land = h > 0
    dark = np.clip((flat - shade) * SHADOW_GAIN, 0, SHADOW_MAX)
    lite = np.clip((shade - flat) * LIGHT_GAIN, 0, LIGHT_MAX)
    use_dark = is_land & (dark > 0)
    use_lite = is_land & (lite > 0)
    rgba[use_dark, 0:3] = SHADOW
    rgba[use_dark, 3] = dark[use_dark]
    rgba[use_lite, 0:3] = 255
    rgba[use_lite, 3] = lite[use_lite]
    depth = np.clip(-h / SEA_DEPTH, 0, 1)
    sea = ~is_land
    rgba[sea, 0:3] = SEA
    rgba[sea, 3] = SEA_MIN + (SEA_MAX - SEA_MIN) * np.power(depth[sea], 0.7)
    rgba[..., 3] *= 255
    img = np.clip(rgba, 0, 255).astype(np.uint8)
    cv2.imwrite(out, cv2.cvtColor(img, cv2.COLOR_RGBA2BGRA))
    print(f'{out}: {W}x{H}, land {is_land.mean():.1%}, heights {h.min():.0f}..{h.max():.0f} m')


if __name__ == '__main__':
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    main(sys.argv[1], sys.argv[2])
