"""Frames to films for the opening screen: python build_films.py <frames folder> <map.png> <site/shared/opening>   (needs Pillow and ffmpeg)

The frames folder holds wide/ and tall/ from travellers.py (plate, loop, act). Only the part of the picture where something moves is
rendered per frame; it is laid over the still plate here with a soft edge. Writes the films, their first pictures and the paper
map, and puts the camera (pose.json) and the light on the paper (measured from the last frame with the map) into opening.js."""
import json, os, re, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
from PIL import Image, ImageChops, ImageFilter, ImageStat
SRC, MAP, OUT = sys.argv[1:4]
TMP = os.path.join(SRC, 'full'); os.makedirs(TMP, exist_ok=True)
def soft(im, feather=14):  # where the frame was rendered, fading out at its cut edges but not at the edges of the picture
    a = im.getchannel('A').point(lambda v: 255 if v > 200 else 0); x0, y0, x1, y1 = a.getbbox(); w, h = im.size; f = feather
    big = Image.new('L', (w + 8 * f, h + 8 * f), 0); big.paste(255, ((x0 if x0 else -4 * f) + 4 * f + (f if x0 else 0), (y0 if y0 else -4 * f) + 4 * f + (f if y0 else 0), (x1 if x1 < w else w + 4 * f) + 4 * f - (f if x1 < w else 0), (y1 if y1 < h else h + 4 * f) + 4 * f - (f if y1 < h else 0)))
    return ImageChops.multiply(big.filter(ImageFilter.GaussianBlur(f / 2.5)).crop((4 * f, 4 * f, 4 * f + w, 4 * f + h)), a)
def run(*c): subprocess.run(['ffmpeg', '-v', 'error', '-y', *c], check=True)
shots = {}; gain = None
for kind in ('wide', 'tall'):
    d = os.path.join(SRC, kind); pose = json.load(open(os.path.join(d, 'pose.json'))); fps = pose['fps']
    shots[kind] = {k: pose[k] for k in ('size', 'lens', 'shift', 'map', 'take', 'loop')}; shots[kind]['view'] = [[round(v, 5) for v in r] for r in pose['view'][:3]]; shots[kind]['lens'] = round(pose['lens'], 5); shots[kind]['shift'] = [round(v, 4) for v in pose['shift']]
    plate = Image.open(os.path.join(d, 'plate-0000.png')).convert('RGB'); mask = None
    names = sorted(n for n in os.listdir(d) if re.match(r'(loop|act)-\d+\.png$', n))
    mask = soft(Image.open(os.path.join(d, names[0])).convert('RGBA'))
    def lay(n): im = Image.open(os.path.join(d, n)).convert('RGB'); Image.composite(im, plate, mask).save(os.path.join(TMP, kind + '-' + n), compress_level=1)
    with ThreadPoolExecutor(4) as p: list(p.map(lay, names))
    first = Image.open(os.path.join(TMP, kind + '-loop-0000.png')); first.save(os.path.join(OUT, kind + '.webp'), quality=62, method=6)
    vf = 'scale=in_range=full:out_range=tv:out_color_matrix=bt709,format=yuv420p'; tag = ['-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', '-color_range', 'tv']
    jobs = []
    for part in ('loop', 'act'):
        src = ['-framerate', str(fps), '-i', os.path.join(TMP, kind + '-' + part + '-%04d.png'), '-vf', vf, *tag]; o = os.path.join(OUT, kind + '-' + part)
        jobs += [lambda src=src, o=o, k=kind, q=part: [run(*src, '-c:v', 'libvpx-vp9', '-crf', '41', '-b:v', '0', '-row-mt', '1', '-cpu-used', '1', '-pass', str(n), '-passlogfile', os.path.join(TMP, k + q), '-an', *(['-f', 'null', '/dev/null'] if n == 1 else [o + '.webm'])) for n in (1, 2)],
                 lambda src=src, o=o: run(*src, '-c:v', 'libx264', '-crf', '26', '-preset', 'veryslow', '-profile:v', 'high', '-movflags', '+faststart', '-an', o + '.mp4')]
    with ThreadPoolExecutor(2) as p: [f.result() for f in [p.submit(j) for j in jobs]]
    if gain is None:  # the light on the paper: the same middle part of the map in the frame and in the drawing
        import math
        f = pose['lens'] * pose['size'][0]; v = pose['view']; mw, mh = pose['map']; im = Image.open(os.path.join(TMP, 'wide-act-%04d.png' % (round(pose['take'] * fps) - 1))); m = Image.open(MAP).convert('RGB').resize((512, 256), Image.LANCZOS); a, b = [0] * 3, [0] * 3
        for i in range(60, 200):
            for j in range(110, 235, 2):  # the left half, away from hands and pin
                x, y = (i / 512 - .5) * mw, (.5 - j / 256) * mh; X, Y, Z = (v[r][0] * x + v[r][1] * y + v[r][3] for r in range(3)); px = im.getpixel((round(im.width / 2 + f * X / -Z - pose['shift'][0] * im.width), round(im.height / 2 - f * Y / -Z))); q = m.getpixel((i, j))
                for c in range(3): a[c] += px[c]; b[c] += q[c]
        gain = [round(p / q, 3) for p, q in zip(a, b)]
Image.open(MAP).convert('RGB').resize((2048, 1024), Image.LANCZOS).save(os.path.join(OUT, 'map.webp'), quality=36, method=6)
js = os.path.join(OUT, 'opening.js'); s = open(js, encoding='utf-8').read()
s = re.sub(r'/\*SHOT\*/.*?/\*SHOT\*/', lambda _: '/*SHOT*/' + json.dumps(shots, separators=(',', ':')) + '/*SHOT*/', s, flags=re.S); s = re.sub(r'/\*GAIN\*/.*?/\*GAIN\*/', lambda _: '/*GAIN*/' + json.dumps(gain) + '/*GAIN*/', s)
open(js, 'w', encoding='utf-8').write(s); print('gain', gain); [print(n, os.path.getsize(os.path.join(OUT, n)) // 1024, 'KB') for n in sorted(os.listdir(OUT))]
