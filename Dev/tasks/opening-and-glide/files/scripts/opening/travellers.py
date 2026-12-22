"""The opening screen's travellers: a man, a woman, a dog and a cat with backpacks, puzzling over a Geodd map. Blender (bpy).

  python travellers.py <map.png> <out folder> <wide|tall> <plate|loop|act> [first frame] [last frame] [--half]

"loop" is the puzzling (it repeats while the site loads), "act" is the pointing; from TAKE on the paper map is left out,
because the browser draws it from there (draw.js) and curls it into the globe. pose.json tells the browser where it is.
Everything is modelled here from simple shapes, so there is no .blend file to keep. Pieces are posed frame by frame.
Install Blender as a Python module with `pip install bpy` (Python 3.13). The films are made from the frames by build_films.sh.
"""
import warnings; warnings.filterwarnings('ignore', category=DeprecationWarning)
import bpy, bmesh, json, math, os, random, sys, time
from mathutils import Matrix, Vector, Quaternion, Euler

A = [a for a in sys.argv[1:] if not a.startswith('--')]
MAP, OUT, SHAPE, PART = A[0], A[1], A[2], A[3]
HALF = '--half' in sys.argv
FPS, LOOP, ACT, TAKE = 25, 2.4, 2.6, 1.64          # seconds
V = Vector
bpy.ops.wm.read_factory_settings(use_empty=True)
S = bpy.context.scene
random.seed(5)

# ---------- materials ----------
def rgb(h):
    h = h.lstrip('#'); c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(x / 12.92 if x < .04045 else ((x + .055) / 1.055) ** 2.4 for x in c) + (1,)
def mat(name, col, rough=.6, sss=0, bump=0, scale=60, coat=0, stretch=None, vary=0):
    m = bpy.data.materials.new(name); m.use_nodes = True
    n, l = m.node_tree.nodes, m.node_tree.links; p = n['Principled BSDF']
    p.inputs['Base Color'].default_value = rgb(col); p.inputs['Roughness'].default_value = rough
    if coat: p.inputs['Coat Weight'].default_value = coat
    if sss:
        p.inputs['Subsurface Weight'].default_value = sss; p.inputs['Subsurface Radius'].default_value = (.06, .025, .015)
    if bump or vary:
        tc, mp, no = n.new('ShaderNodeTexCoord'), n.new('ShaderNodeMapping'), n.new('ShaderNodeTexNoise')
        no.inputs['Scale'].default_value = scale; no.inputs['Detail'].default_value = 3
        if stretch: mp.inputs['Scale'].default_value = stretch
        l.new(tc.outputs['Object'], mp.inputs[0]); l.new(mp.outputs[0], no.inputs['Vector'])
        if bump:
            b = n.new('ShaderNodeBump'); b.inputs['Strength'].default_value = bump; b.inputs['Distance'].default_value = .01
            l.new(no.outputs[0], b.inputs['Height']); l.new(b.outputs[0], p.inputs['Normal'])
        if vary:
            mx = n.new('ShaderNodeMix'); mx.data_type = 'RGBA'; c = rgb(col)
            mx.inputs[6].default_value = tuple(x * (1 - vary) for x in c[:3]) + (1,); mx.inputs[7].default_value = tuple(min(1, x * (1 + vary)) for x in c[:3]) + (1,)
            l.new(no.outputs[0], mx.inputs[0]); l.new(mx.outputs[2], p.inputs['Base Color'])
    return m
M = {
    'teal': mat('ground', '#0f5a60', .95), 'hill': mat('hill', '#12636a', 1), 'hill2': mat('hill2', '#0f565d', 1),
    'skinM': mat('skinM', '#b06d45', .5, .12), 'skinW': mat('skinW', '#eab08c', .5, .12), 'lipM': mat('lipM', '#7d3f2c', .5), 'lipW': mat('lipW', '#b8473f', .45),
    'ink': mat('ink', '#1a1412', .18, coat=.6), 'white': mat('white', '#fff8ea', .4), 'hairM': mat('hairM', '#2a1a14', .55, bump=.5, scale=40), 'hairW': mat('hairW', '#7c2f17', .45, bump=.6, scale=30, stretch=(3, 3, .5)),
    'jacket': mat('jacket', '#f0a52a', .7, bump=.25, scale=90, vary=.06), 'jacket2': mat('jacket2', '#c97a14', .7), 'shirt': mat('shirt', '#f6ead2', .85, bump=.3, scale=140),
    'knit': mat('knit', '#f4e3c4', .9, bump=.9, scale=70, stretch=(1, 1, .35), vary=.05), 'scarf': mat('scarf', '#d8452b', .9, bump=.7, scale=90),
    'jean': mat('jean', '#28465f', .85, bump=.3, scale=120, vary=.1), 'olive': mat('olive', '#7b7f3c', .85, bump=.3, scale=120, vary=.08), 'boot': mat('boot', '#8a4a22', .5, bump=.15, vary=.1), 'boot2': mat('boot2', '#5c2f1b', .5, vary=.1), 'sole': mat('sole', '#231a17', .8), 'lace': mat('lace', '#f6d9a0', .8),
    'packM': mat('packM', '#d9482d', .75, bump=.3, scale=130, vary=.06), 'packW': mat('packW', '#2f8f88', .75, bump=.3, scale=130, vary=.06), 'strap': mat('strap', '#5b3218', .6, vary=.1), 'metal': mat('metal', '#f3d48a', .3), 'roll': mat('roll', '#f2c257', .85, bump=.3), 'roll2': mat('roll2', '#ef8d74', .85, bump=.3),
    'dog': mat('dog', '#c9782f', .85, bump=.8, scale=45, vary=.12), 'dogw': mat('dogw', '#fdf0d8', .85, bump=.8, scale=45), 'dogd': mat('dogd', '#6e3a18', .85, bump=.8, scale=45),
    'cat': mat('cat', '#aeb4b8', .85, bump=.8, scale=50, vary=.12), 'catd': mat('catd', '#666f77', .85, bump=.8, scale=50), 'catw': mat('catw', '#fbf5ea', .85, bump=.8, scale=50), 'pink': mat('pink', '#ef9a90', .5), 'eye': mat('eye', '#b9cf4a', .2, coat=.8), 'tongue': mat('tongue', '#e8705f', .4),
    'red': mat('red', '#d8321f', .4), 'post': mat('post', '#d9b483', .8, bump=.4, scale=25, stretch=(6, 6, .6), vary=.12), 'rock': mat('rock', '#3a7b7d', .95, bump=.6, scale=14), 'leaf': mat('leaf', '#2f8a6d', .8), 'leaf2': mat('leaf2', '#7fae55', .8),
}
def paper():
    m = bpy.data.materials.new('paper'); m.use_nodes = True; n, l = m.node_tree.nodes, m.node_tree.links; p = n['Principled BSDF']
    t = n.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(os.path.abspath(MAP)); l.new(t.outputs[0], p.inputs['Base Color']); p.inputs['Roughness'].default_value = .9; p.inputs['Specular IOR Level'].default_value = .1
    g = n.new('ShaderNodeNewGeometry'); mx = n.new('ShaderNodeMix'); mx.data_type = 'RGBA'; l.new(g.outputs['Backfacing'], mx.inputs[0]); dim = n.new('ShaderNodeVectorMath'); dim.operation = 'SCALE'; dim.inputs['Scale'].default_value = .8; l.new(t.outputs[0], dim.inputs[0]); l.new(dim.outputs[0], mx.inputs[6]); mx.inputs[7].default_value = rgb('#efe0bf'); l.new(mx.outputs[2], p.inputs['Base Color'])
    return m
M['paper'] = paper()

# ---------- shapes ----------
def put(me, m, parent=None, name='o'):
    o = bpy.data.objects.new(name, me); S.collection.objects.link(o)
    if m: me.materials.append(M[m])
    for f in me.polygons: f.use_smooth = True
    if parent: o.parent = parent
    return o
def empty(loc=(0, 0, 0), parent=None):
    o = bpy.data.objects.new('e', None); o.location = loc; o.rotation_mode = 'XYZ'; S.collection.objects.link(o)
    if parent: o.parent = parent
    return o
def trs(loc, scale, rot=(0, 0, 0)):
    s = scale if hasattr(scale, '__len__') else (scale,) * 3
    return Matrix.Translation(loc) @ Euler(rot).to_matrix().to_4x4() @ Matrix.Diagonal((*s, 1))
def ball(loc, scale, m, parent=None, rot=(0, 0, 0), seg=32):
    b = bmesh.new(); bmesh.ops.create_uvsphere(b, u_segments=seg, v_segments=seg // 2, radius=1); me = bpy.data.meshes.new('b'); b.to_mesh(me); b.free()
    o = put(me, m, parent); o.matrix_local = trs(loc, scale, rot); return o
def bake(o):  # the modifiers become the mesh
    dg = bpy.context.evaluated_depsgraph_get(); dg.update(); me = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); o.modifiers.clear(); o.data = me
    for f in me.polygons: f.use_smooth = True
    return o
def blob(parts, m, parent=None, vox=.012, smooth=6):  # balls and tubes melted into one clay shape
    b = bmesh.new()
    for p in parts:
        if p[0] == 'tube':
            v, f = sweep(p[1], p[2], 14); vs = [b.verts.new(x) for x in v]
            for q in f: b.faces.new([vs[i] for i in q])
        else: bmesh.ops.create_uvsphere(b, u_segments=24, v_segments=12, radius=1, matrix=trs(*p))
    me = bpy.data.meshes.new('blob'); b.to_mesh(me); b.free(); o = put(me, m, parent)
    r = o.modifiers.new('r', 'REMESH'); r.mode = 'VOXEL'; r.voxel_size = vox; k = o.modifiers.new('s', 'SMOOTH'); k.factor = .5; k.iterations = smooth
    return bake(o)
def box(loc, size, m, parent=None, rot=(0, 0, 0), bevel=.03):
    b = bmesh.new(); bmesh.ops.create_cube(b, size=1, matrix=Matrix.Diagonal((*size, 1))); me = bpy.data.meshes.new('box'); b.to_mesh(me); b.free()
    o = put(me, m, parent); k = o.modifiers.new('b', 'BEVEL'); k.width = min(bevel, min(size) * .49); k.segments = 5; bake(o); o.matrix_local = trs(loc, 1, rot); return o
def cyl(loc, r, h, m, parent=None, rot=(0, 0, 0), r2=None, bevel=.01):
    b = bmesh.new(); bmesh.ops.create_cone(b, cap_ends=True, segments=40, radius1=r, radius2=r if r2 is None else r2, depth=h); me = bpy.data.meshes.new('cyl'); b.to_mesh(me); b.free()
    o = put(me, m, parent); k = o.modifiers.new('b', 'BEVEL'); k.width = bevel; k.segments = 3; k.limit_method = 'ANGLE'; bake(o); o.matrix_local = trs(loc, 1, rot); return o
def curve(pts, n):  # a smooth line through the points (Catmull-Rom)
    P = [V(p) for p in pts]; P = [P[0] * 2 - P[1]] + P + [P[-1] * 2 - P[-2]]; out = []
    for i in range(1, len(P) - 2):
        a, b, c, d = P[i - 1:i + 3]
        for j in range(n):
            t = j / n; out.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    return out + [P[-2]]
def sweep(pts, radii, seg=16, n=8):  # a tube with round ends through the points
    line = curve(pts, n) if len(pts) > 2 else [V(pts[0]).lerp(V(pts[1]), i / n) for i in range(n + 1)]
    R = [radii] * len(pts) if not hasattr(radii, '__len__') else radii; k = len(line) - 1
    def rad(i): x = i / k * (len(R) - 1); j = min(int(x), len(R) - 2); f = x - j; f = f * f * (3 - 2 * f); return R[j] * (1 - f) + R[j + 1] * f
    tang = [(line[min(i + 1, k)] - line[max(i - 1, 0)]).normalized() for i in range(k + 1)]
    u = tang[0].orthogonal().normalized(); rings = []
    d0, dk, r0, rk = tang[0], tang[-1], rad(0), rad(k)
    for j in range(4, 0, -1): a = j * math.pi / 2 / 4.3; rings.append((line[0] - d0 * r0 * math.sin(a), d0, r0 * math.cos(a)))
    rings += [(line[i], tang[i], rad(i)) for i in range(k + 1)]
    for j in range(1, 5): a = j * math.pi / 2 / 4.3; rings.append((line[-1] + dk * rk * math.sin(a), dk, rk * math.cos(a)))
    v, f = [], []
    for c, t, r in rings:
        u = (u - t * u.dot(t)).normalized(); w = t.cross(u)
        v += [c + (u * math.cos(2 * math.pi * s / seg) + w * math.sin(2 * math.pi * s / seg)) * r for s in range(seg)]
    for i in range(len(rings) - 1): f += [(i * seg + s, i * seg + (s + 1) % seg, (i + 1) * seg + (s + 1) % seg, (i + 1) * seg + s) for s in range(seg)]
    f += [tuple(range(seg - 1, -1, -1)), tuple(range((len(rings) - 1) * seg, len(rings) * seg))]
    return v, f
def tube(pts, radii, m, parent=None, seg=16):
    v, f = sweep(pts, radii, seg); me = bpy.data.meshes.new('t'); me.from_pydata(v, [], f); return put(me, m, parent)
def reshape(o, pts, radii, seg=16):  # the same tube along a new line (arms and tails, every frame)
    v, _ = sweep(pts, radii, seg); o.data.vertices.foreach_set('co', [c for p in v for c in p]); o.data.update()

# ---------- the people ----------
def head(parent, skin, lip, who):
    """a head whose centre is the origin, looking along -y"""
    h = empty((0, 0, 0), parent)
    blob([((0, 0, .02), (.2, .195, .205)), ((0, -.03, -.09), (.155, .15, .12)), ((-.09, -.105, -.055), .07), ((.09, -.105, -.055), .07), ((0, -.19, -.03), (.036, .04, .032)), ((-.2, .0, -.01), (.03, .045, .055)), ((.2, .0, -.01), (.03, .045, .055)), ('tube', [(0, .02, -.12), (0, .03, -.27)], .072)], skin, h, .009, 8)
    e = {}
    for s, k in ((-1, 'L'), (1, 'R')):
        g = empty((s * .075, -.178, .028), h); g.rotation_euler = (-.06, 0, s * .36)
        ball((0, 0, 0), (.0235, .014, .032), 'ink', g); ball((-.007, -.0125, .012), .0062, 'white', g); e['eye' + k] = g
        e['brow' + k] = empty((s * .078, -.187, .095), h)
        tube([(-.036, .006, -.004), (0, -.004, .008), (.036, .012 if s > 0 else .006, -.002)], [.006, .0115, .006] if who == 'M' else [.004, .0085, .004], 'hairM' if who == 'M' else 'hairW', e['brow' + k])
        ball((s * .118, -.142, -.052), (.036, .014, .026), 'pink', h, (0, 0, s * .6)) if who == 'W' else None
    e['flat'] = tube([(-.035, -.178, -.098), (0, -.186, -.092), (.03, -.18, -.1)], [.005, .0075, .005], lip, h)
    e['oh'] = ball((0, -.176, -.108), (.022, .012, .026), 'ink', h)
    e['smile'] = empty((0, -.168, -.092), h); blob([('tube', [(-.05, .006, .008), (0, -.004, -.012), (.05, .006, .008)], [.008, .021, .008])], 'ink', e['smile'], .005, 3); ball((0, -.012, -.022), (.024, .009, .01), 'tongue', e['smile']); tube([(-.036, -.006, .009), (0, -.0145, .0), (.036, -.006, .009)], .0055, 'white', e['smile'])
    if who == 'M': e['smile'].location = (0, -.186, -.112); e['smile'].scale = (.95, 1, 1.05); e['flat'].location = (0, -.012, -.012)
    return h, e
def hand(kind, skin, side):
    """origin at the wrist, fingers along -y, palm down (-z); side: +1 thumb towards +x"""
    o = empty(); s = side; p = [((0, -.045, 0), (.042, .052, .024))]
    if kind == 'grip':
        for i in range(4): x = (-.032 + i * .021); p.append(('tube', [(x, -.075, 0), (x, -.12, -.012), (x * .95, -.112, -.045), (x * .95, -.075, -.05)], [.0135, .0135, .0125, .011]))
        p.append(('tube', [(s * .034, -.03, 0), (s * .062, -.065, .014), (s * .05, -.112, .022)], [.016, .015, .012]))
    elif kind == 'point':
        for i in range(4):
            x = s * (.032 - i * .021)
            p.append(('tube', [(x, -.08, 0), (x, -.12, .002), (x, -.165, -.004)], [.0145, .0135, .0115]) if i == 0 else ('tube', [(x, -.08, 0), (x, -.11, -.008), (x, -.1, -.04), (x, -.068, -.042)], [.014, .0135, .0125, .011]))
        p.append(('tube', [(s * .034, -.03, -.005), (s * .046, -.065, -.026), (s * .02, -.09, -.04)], [.016, .014, .012]))
    else:
        for i in range(4): x = (-.036 + i * .024); p.append(('tube', [(x, -.08, 0), (x * 1.25, -.125, .004), (x * 1.45, -.165, -.004)], [.0145, .0135, .0115]))
        p.append(('tube', [(s * .034, -.03, 0), (s * .07, -.055, 0), (s * .092, -.09, -.004)], [.017, .015, .012]))
    blob(p, skin, o, .0055, 4); return o
def bag(parent, m, rollm, k=1.0):
    """a rucksack behind the back: origin between the shoulder blades, the bag towards +y"""
    g = empty((0, 0, 0), parent); g.scale = (k,) * 3
    box((0, .17, -.06), (.4, .23, .5), m, g, bevel=.09); box((0, .165, .17), (.41, .25, .12), m, g, bevel=.055); box((0, .3, -.15), (.29, .09, .24), m, g, bevel=.04)
    for s in (-1, 1): box((s * .22, .17, -.16), (.09, .16, .24), m, g, bevel=.04); box((s * .1, .3, .06), (.03, .02, .26), 'strap', g, bevel=.006); box((s * .1, .312, .0), (.045, .014, .035), 'metal', g, bevel=.005)
    cyl((0, .16, .295), .082, .52, rollm, g, (0, math.pi / 2, 0), bevel=.02)
    for s in (-1, 1): cyl((s * .15, .16, .295), .087, .03, 'strap', g, (0, math.pi / 2, 0)); cyl((s * .262, .16, .295), .05, .006, 'white', g, (0, math.pi / 2, 0)); 
    return g
class Person:
    def __init__(s, x, y, who):
        s.who, W = who, who == 'W'; s.skin = 'skinW' if W else 'skinM'; s.root = empty((x, y, 0)); s.H = 1.5 if W else 1.6     # height of the head's centre
        s.body = empty((0, 0, 0), s.root); z = s.H - 1.55; top, cuff = ('knit', 'knit') if W else ('jacket', 'jacket2')
        s.top = top
        if W:
            blob([((0, 0, 1.0 + z), (.17, .125, .2)), ((0, 0, .88 + z), (.185, .135, .15)), ((0, 0, .82 + z), (.178, .132, .07)), ((-.12, 0, 1.15 + z), (.08, .085, .08)), ((.12, 0, 1.15 + z), (.08, .085, .08)), ((0, 0, 1.18 + z), (.1, .09, .07))], top, s.body, .012, 8)
            tube([(.168 * math.cos(a), .124 * math.sin(a), .775 + z) for a in [i * math.pi / 8 for i in range(17)]], .024, top, s.body)
            blob([('tube', [(.105 * math.cos(a), .1 * math.sin(a) - .005, 1.262 + z + .012 * math.sin(3 * a)) for a in [i * math.pi / 5 for i in range(11)]], .042), ('tube', [(.05, -.1, 1.24 + z), (.075, -.15, 1.15 + z), (.07, -.155, 1.02 + z)], [.035, .042, .036])], 'scarf', s.body, .009, 5)
        else:
            blob([((0, 0, 1.03 + z), (.2, .14, .2)), ((0, 0, .89 + z), (.195, .14, .14)), ((0, 0, .82 + z), (.186, .132, .07)), ((-.145, 0, 1.17 + z), (.09, .09, .085)), ((.145, 0, 1.17 + z), (.09, .09, .085)), ((0, 0, 1.2 + z), (.11, .1, .07))], top, s.body, .012, 8)
            tube([(.176 * math.cos(a), .124 * math.sin(a), .775 + z) for a in [i * math.pi / 8 for i in range(17)]], .022, cuff, s.body); tube([(0, -.146, 1.2 + z), (0, -.152, 1.03 + z), (0, -.148, .8 + z)], .008, cuff, s.body)
            blob([('tube', [(.1 * math.cos(a), .095 * math.sin(a), 1.265 + z - .018 * math.sin(a) * -1) for a in [-math.pi / 2 + .35 + i * (2 * math.pi - .7) / 9 for i in range(10)]], .034)], cuff, s.body, .009, 4); ball((0, -.045, 1.255 + z), (.075, .06, .05), 'shirt', s.body)
            for q in (-1, 1): box((q * .1, -.135, .93 + z), (.09, .02, .085), cuff, s.body, (0, 0, q * .22), .012)
        for q in (-1, 1): tube([(q * .1, .08, 1.255 + z), (q * .125, -.06, 1.245 + z), (q * .13, -.148, 1.1 + z), (q * .15, -.12, .95 + z), (q * .175, .04, .88 + z)], .021, 'strap', s.body); box((q * .133, -.166, 1.08 + z), (.05, .014, .04), 'metal', s.body, bevel=.006)
        s.pack = bag(empty((0, .075, 1.08 + z), s.body), 'packW' if W else 'packM', 'roll2' if W else 'roll', .92 if W else 1.05)
        if W: g = empty((.27, .23, .93 + z), s.body); cyl((0, 0, 0), .042, .085, 'white', g); cyl((0, 0, .02), .0435, .012, 'red', g); tube([(.04, 0, .025), (.075, 0, .01), (.04, 0, -.025)], .007, 'white', g)
        lg = 'olive' if W else 'jean'; hipz = .78 + z
        for q in (-1, 1):
            tube([(q * .085, 0, hipz), (q * .1, -.012, .45), (q * .105, .0, .17)], [.105, .083, .074], lg, s.root); ball((q * .105, 0, .165), (.082, .082, .03), lg, s.root)
            b = 'boot2' if W else 'boot'; r = empty((q * .108, 0, 0), s.root); r.rotation_euler[2] = q * .2
            blob([((0, .0, .115), (.066, .07, .075)), ((0, -.055, .07), (.066, .095, .05)), ((0, -.115, .062), (.062, .06, .042))], b, r, .009, 5); blob([((0, -.005, .022), (.07, .078, .022)), ((0, -.11, .022), (.068, .078, .022)), ((0, -.06, .022), (.068, .08, .022))], 'sole', r, .008, 3)
            for j in range(3): tube([(-.03, -.06 - j * .028, .135 - j * .017), (0, -.068 - j * .028, .14 - j * .017), (.03, -.06 - j * .028, .135 - j * .017)], .006, 'lace', r)
        ball((0, 0, hipz - .01), (.17, .125, .13), lg, s.root)
        s.neck = empty((0, 0, s.H - .16), s.body); s.head, s.e = head(empty((0, 0, .16), s.neck), s.skin, 'lipW' if W else 'lipM', who); (s.hairW if W else s.hairM)()
        s.sh = {q: V((q * (.175 if W else .205), 0, 1.165 + z)) for q in (-1, 1)}; s.arm = {}; s.cuff = {}
        for q in (-1, 1): s.arm[q] = tube([(0, 0, i * .1) for i in range(5)], [.066, .06, .056, .05, .046], top, seg=20); s.cuff[q] = ball((0, 0, 0), .05, cuff)
        s.hands = {(q, k): hand(k, s.skin, -q) for q in (-1, 1) for k in ('grip', 'point', 'open')}
    def hairM(s):
        p = [((0, .03, .1), (.196, .185, .13)), ((0, .09, .0), (.19, .13, .17))]
        for i in range(120):
            a, b = random.uniform(-math.pi, math.pi), random.uniform(.12, 1.25); d = V((math.cos(a) * math.cos(b), math.sin(a) * math.cos(b), math.sin(b)))
            if d.y < -.45 and d.z < .72: continue
            p.append((d * .205 + V((0, .015, .045)), random.uniform(.034, .05)))
        blob(p, 'hairM', s.head, .009, 2)
        q = [('tube', [(-.186, -.03, .01), (-.165, -.075, -.09), (-.09, -.135, -.165), (0, -.155, -.18), (.09, -.135, -.165), (.165, -.075, -.09), (.186, -.03, .01)], [.018, .036, .048, .052, .048, .036, .018]), ('tube', [(-.058, -.165, -.085), (0, -.187, -.066), (.058, -.165, -.085)], [.011, .0165, .011]), ('tube', [(-.075, -.15, -.09), (-.07, -.15, -.13), (-.04, -.16, -.155)], .02), ('tube', [(.075, -.15, -.09), (.07, -.15, -.13), (.04, -.16, -.155)], .02)]
        blob(q, 'hairM', s.head, .007, 3)
        for x in (-1, 1):  # round glasses
            tube([(x * .078 + .05 * math.cos(a), -.202 + abs(math.cos(a) * x + 1) * .012 * (1 if x * math.cos(a) > 0 else .3), .028 + .05 * math.sin(a)) for a in [i * math.pi / 8 for i in range(17)]], .0048, 'metal', s.head, 8); tube([(x * .128, -.184, .035), (x * .19, -.08, .03), (x * .2, .01, .02)], .0045, 'metal', s.head, 8)
        tube([(-.028, -.204, .036), (0, -.21, .042), (.028, -.204, .036)], .0045, 'metal', s.head, 8)
    def hairW(s):
        blob([((0, .035, .05), (.215, .195, .195)), ((0, .1, -.05), (.18, .12, .17)), ('tube', [(.02, -.14, .195), (-.09, -.17, .15), (-.175, -.115, .06), (-.198, -.045, -.05)], [.03, .046, .042, .022]), ('tube', [(.02, -.14, .195), (.09, -.165, .16), (.165, -.12, .09), (.2, -.045, -.05)], [.03, .036, .036, .022])], 'hairW', s.head, .009, 4)
        blob([((0, .14, .235), (.1, .095, .09)), ((.045, .1, .27), .055), ((-.05, .17, .26), .05)], 'hairW', s.head, .009, 3)
        tube([(.205 * math.cos(a), .022 + .2 * math.sin(a), .125 + .075 * math.sin(-a) * .9) for a in [math.pi + i * math.pi / 8 for i in range(9)]], .017, 'red', s.head)
        s.braid = empty((-.15, .03, -.12), s.head)
        blob([((-.02 + .016 * (-1) ** i, -.015 * i ** .6, -.045 * i), (.042 - i * .0022, .036 - i * .002, .036)) for i in range(7)], 'hairW', s.braid, .007, 2); ball((-.02, -.05, -.295), (.026, .024, .014), 'red', s.braid); blob([((-.02, -.052, -.33), (.02, .018, .035))], 'hairW', s.braid, .007, 1)
    def pose(s, reach, look, face, sway=(0, 0, 0), hop=0, brow=0, blink=1, gaze=(0, 0)):
        """reach: {side: (hand kind, wrist, fingers' direction, back-of-hand normal, elbow's direction)}; look: head turn (down, tilt, turn)"""
        s.root.location.z = hop; s.body.rotation_euler = sway; s.neck.rotation_euler = (look[0] * .35, look[1] * .4, look[2] * .3); s.head.rotation_euler = (look[0] * .65, look[1] * .6, look[2] * .7)
        for k in ('L', 'R'):
            q = -1 if k == 'L' else 1; s.e['eye' + k].scale = (1, 1, max(.08, blink)); s.e['eye' + k].location = (q * .075 + gaze[0] * .016, -.178, .028 + gaze[1] * .016)
            s.e['brow' + k].location.z = .095 + brow * .022 + (.012 if q == (1 if s.who == 'M' else -1) and face == 'flat' else 0); s.e['brow' + k].rotation_euler = (0, q * (-.1 if face == 'flat' else .16), q * .32)
        for k in ('flat', 'oh', 'smile'):
            o = s.e[k]; hide = k != face
            for c in [o] + list(o.children): c.hide_render = hide
        bpy.context.view_layer.update(); B = s.body.matrix_world; inv = B
        for q in (-1, 1):
            kind, w, d, n, el = reach[q]; a = inv @ s.sh[q]; w = V(w); up = .3 if s.who == 'M' else .28; lo = .29 if s.who == 'M' else .27
            r = w - a; L = min(r.length, (up + lo) * .995); w = a + r.normalized() * L; f = (up * up - lo * lo + L * L) / (2 * L); hh = math.sqrt(max(up * up - f * f, 0)); r.normalize(); e = V(el); e = (e - r * e.dot(r)).normalized(); E = a + r * f + e * hh
            y = -V(d).normalized(); z = V(n); z = (z - y * z.dot(y)).normalized(); x = y.cross(z); rot = Matrix((x, y, z)).transposed().to_4x4()
            reshape(s.arm[q], [a, a.lerp(E, .55) + e * .012, E, E.lerp(w, .5) + e * .006, w - (w - E).normalized() * .02], [.074, .066, .06, .052, .045], 20)
            s.cuff[q].matrix_world = Matrix.Translation(w - (w - E).normalized() * .022) @ (w - E).to_track_quat('Z', 'Y').to_matrix().to_4x4() @ Matrix.Diagonal((.052, .052, .024, 1))
            for k in ('grip', 'point', 'open'):
                o = s.hands[(q, k)]; o.matrix_world = Matrix.Translation(w) @ rot; o.children[0].hide_render = k != kind

# ---------- the dog and the cat ----------
class Dog:  # standing, looking up; faces +x when turned by 0
    def __init__(s, x, y, turn):
        s.root = empty((x, y, 0)); s.root.rotation_euler[2] = turn; s.b = b = empty((0, 0, 0), s.root)
        blob([((.0, 0, .37), (.23, .125, .13)), ((.15, 0, .385), (.13, .128, .145)), ((-.17, 0, .375), (.12, .118, .125)), ('tube', [(.2, 0, .42), (.27, 0, .55)], [.105, .085])], 'dog', b, .01, 6)
        blob([((.225, 0, .37), (.075, .098, .13)), ('tube', [(.255, 0, .36), (.315, 0, .5)], [.075, .06])], 'dogw', b, .009, 5)
        for x0, y0 in ((.17, .075), (.17, -.075), (-.19, .072), (-.19, -.072)):
            tube([(x0, y0, .33), (x0 + (.0 if x0 > 0 else -.03), y0, .18), (x0, y0, .07)], [.06 if x0 > 0 else .078, .042, .038], 'dog', s.root); blob([((x0, y0, .075), (.04, .04, .05)), ((x0 + .025, y0, .03), (.055, .044, .032))], 'dogw', s.root, .008, 4)
        s.neck = empty((.265, 0, .56), b); h = s.head = empty((.03, 0, .07), s.neck)
        blob([((0, 0, .03), (.135, .13, .125)), ((.05, .05, -.02), .07), ((.05, -.05, -.02), .07)], 'dog', h, .009, 6)
        blob([('tube', [(.09, 0, -.02), (.2, 0, -.035)], [.07, .055]), ((.075, 0, .07), (.062, .03, .085)), ((.1, .035, -.035), .05), ((.1, -.035, -.035), .05)], 'dogw', h, .008, 5)
        ball((.252, 0, -.008), (.026, .032, .023), 'ink', h); s.jaw = empty((.1, 0, -.075), h); blob([('tube', [(0, 0, 0), (.095, 0, -.012)], [.045, .036])], 'dogw', s.jaw, .008, 4); s.tongue = blob([('tube', [(.04, 0, .025), (.11, 0, .02), (.135, 0, -.025)], [.022, .025, .021])], 'tongue', s.jaw, .006, 3); s.tongue.scale[1] = 1.15
        s.ears = []; s.eyes = []
        for q in (-1, 1):
            e = empty((-.02, q * .1, .11), h); blob([('tube', [(0, 0, 0), (.0, q * .055, -.03), (.015, q * .072, -.13)], [.04, .052, .035])], 'dogd', e, .008, 4); s.ears.append(e)
            k = empty((.117, q * .062, .05), h); ball((0, 0, 0), (.014, .02, .025), 'ink', k, (0, 0, q * .45)); ball((.012, q * .002 - .005, .009), .0055, 'white', k); s.eyes.append(k); tube([(.1, q * .04, .095), (.105, q * .062, .103), (.092, q * .085, .095)], .009, 'dogd', h)
        cyl((.262, 0, .515), .102, .03, 'red', b, (0, .5, 0)); ball((.352, 0, .455), (.02, .02, .024), 'metal', b)
        g = empty((-.05, 0, .47), b)  # saddle bags
        for q in (-1, 1): box((0, q * .155, -.085), (.23, .09, .2), 'packW', g, (q * -.12, 0, 0), .035); box((0, q * .195, -.04), (.235, .03, .1), 'packW', g, (q * -.12, 0, 0), .014); box((0, q * .213, -.075), (.035, .012, .05), 'metal', g, (q * -.12, 0, 0), .005)
        box((0, 0, .03), (.22, .27, .035), 'strap', g, bevel=.015); cyl((0, 0, .09), .05, .3, 'roll', g, (math.pi / 2, 0, 0), bevel=.015); [cyl((0, q * .09, .09), .054, .02, 'strap', g, (math.pi / 2, 0, 0)) for q in (-1, 1)]
        for z in (.12, -.16): tube([(z - .03, .13 * math.cos(a), .375 + .138 * math.sin(a)) for a in [i * math.pi / 6 for i in range(13)]], .0125, 'strap', b)
        s.tail = tube([(0, 0, 0), (0, 0, .1), (0, 0, .2), (0, 0, .3)], .03, 'dog'); s.tip = ball((0, 0, 0), .03, 'dogw')
    def pose(s, hop=0, up=.3, tilt=0, turn=0, wag=0, pant=0, blink=1, ears=0):
        s.root.location.z = hop; s.neck.rotation_euler = (tilt * .4, -up * .4, turn * .4); s.head.rotation_euler = (tilt * .6, -up * .6, turn * .6); s.jaw.rotation_euler = (0, .1 + pant * .35, 0); s.b.rotation_euler = (wag * .02, -.03 * hop * 10, wag * .05)
        for q, e in zip((-1, 1), s.ears): e.rotation_euler = (q * (ears * .9), 0, 0)
        for e in s.eyes: e.scale = (1, 1, max(.1, blink))
        bpy.context.view_layer.update(); m = s.b.matrix_world; p = [m @ V(q) for q in ((-.27, 0, .43), (-.34, wag * .03, .52), (-.35, wag * .1, .62), (-.3, wag * .16, .7))]
        reshape(s.tail, p, [.04, .04, .036, .028]); s.tip.matrix_world = Matrix.Translation(p[-1]) @ Matrix.Diagonal((.034, .034, .036, 1))
class Cat:  # sitting, looking up; faces +x when turned by 0
    def __init__(s, x, y, turn):
        s.root = empty((x, y, 0)); s.root.rotation_euler[2] = turn; b = s.b = empty((0, 0, 0), s.root)
        blob([((-.05, 0, .13), (.14, .125, .13)), ((.0, 0, .24), (.105, .1, .14)), ((.03, 0, .33), (.075, .08, .09)), ((-.02, .09, .08), (.1, .055, .08)), ((-.02, -.09, .08), (.1, .055, .08))], 'cat', b, .008, 6)
        blob([((.068, 0, .27), (.052, .062, .1))], 'catw', b, .007, 3)
        for q in (-1, 1): tube([(.07, q * .045, .25), (.095, q * .042, .13), (.095, q * .04, .03)], [.04, .031, .028], 'cat', b); ball((.112, q * .04, .022), (.042, .032, .024), 'catw', b); ball((.05, q * .115, .024), (.055, .032, .025), 'catw', b)
        for i, z in enumerate((.17, .235)): tube([(-.05 + .148 * math.cos(a) * (1 - i * .2), .125 * math.sin(a) * (1 - i * .12), z + .012 * math.cos(a)) for a in [math.pi * .62 + j * math.pi * .76 / 6 for j in range(7)]], [.006] + [.012] * 5 + [.006], 'catd', b)
        s.neck = empty((.03, 0, .37), b); h = s.head = empty((.015, 0, .075), s.neck)
        blob([((0, 0, 0), (.115, .125, .108)), ((.06, .045, -.03), .05), ((.06, -.045, -.03), .05)], 'cat', h, .007, 5); blob([((.098, .021, -.035), (.033, .032, .027)), ((.098, -.021, -.035), (.033, .032, .027)), ((.085, 0, -.06), (.03, .03, .02))], 'catw', h, .006, 3); ball((.133, 0, -.017), (.01, .0125, .008), 'pink', h)
        s.ears, s.eyes = [], []
        for q in (-1, 1):
            e = empty((-.005, q * .07, .078), h); cyl((0, 0, .04), .052, .095, 'cat', e, (q * -.28, 0, 0), .009, .008); o = cyl((.018, 0, .036), .034, .07, 'pink', e, (q * -.28, .1, 0), .005, .004); s.ears.append(e)
            k = empty((.097, q * .054, .018), h); ball((0, 0, 0), (.014, .026, .025), 'eye', k, (0, 0, q * .5)); ball((.009, 0, 0), (.0085, .011, .02), 'ink', k, (0, 0, q * .5)); ball((.0165, -.005, .009), .0045, 'white', k); s.eyes.append(k)
            for j in range(3): tube([(.115, q * .03, -.035 - j * .008), (.11, q * .09, -.03 - j * .016), (.085, q * .155, -.022 - j * .026)], [.0018, .0016, .0008], 'white', h, 6)
        for y in (-.032, 0, .032): tube([(.082 - abs(y) * .4, y, .07), (.05, y * 1.2, .097), (.0, y * 1.3, .108)], [.004, .009, .005], 'catd', h, 8)
        g = empty((-.11, 0, .25), b); g.rotation_euler = (0, -.24, 0); box((-.045, 0, 0), (.1, .17, .18), 'packM', g, bevel=.035); box((-.045, 0, .075), (.108, .175, .055), 'packM', g, bevel=.022); box((-.1, 0, -.03), (.035, .11, .08), 'packM', g, bevel=.014); box((-.102, 0, .045), (.01, .022, .09), 'strap', g, bevel=.004); cyl((-.045, 0, .125), .033, .2, 'roll2', g, (math.pi / 2, 0, 0), bevel=.01)
        for q in (-1, 1): tube([(-.12, q * .06, .31), (.0, q * .082, .355), (.085, q * .062, .285), (.05, q * .1, .2), (-.1, q * .08, .18)], .0105, 'strap', b)
        s.tail = tube([(0, 0, 0), (0, 0, .1), (0, 0, .2), (0, 0, .3), (0, 0, .4)], .03, 'cat'); s.tip = ball((0, 0, 0), .03, 'catd')
    def pose(s, up=.3, tilt=0, turn=0, sway=0, blink=1, ear=0, rise=0):
        s.neck.rotation_euler = (tilt * .4, -up * .4, turn * .4); s.head.rotation_euler = (tilt * .6, -up * .6, turn * .6); s.b.scale = (1, 1, 1 + rise)
        s.ears[0].rotation_euler = (0, 0, ear); s.ears[1].rotation_euler = (0, 0, -ear * .4)
        for e in s.eyes: e.scale = (1, 1, max(.1, blink))
        bpy.context.view_layer.update(); m = s.root.matrix_world; p = [m @ V(q) for q in ((-.15, 0, .05), (-.26, -.02, .045), (-.33, -.02 + sway * .03, .14), (-.32 + sway * .02, -.02 + sway * .08, .27), (-.27 + sway * .02, -.02 + sway * .15, .36))]
        reshape(s.tail, p, [.034, .033, .031, .029, .025]); s.tip.matrix_world = Matrix.Translation(p[-1]) @ Matrix.Diagonal((.029, .029, .032, 1))

# ---------- the paper map ----------
MW, MH, NX, NY = 1.36, .68, 72, 36
def sheet():
    me = bpy.data.meshes.new('map'); f = [(j * (NX + 1) + i, j * (NX + 1) + i + 1, (j + 1) * (NX + 1) + i + 1, (j + 1) * (NX + 1) + i) for j in range(NY) for i in range(NX)]
    me.from_pydata([(i / NX, j / NY, 0) for j in range(NY + 1) for i in range(NX + 1)], [], f); u = me.uv_layers.new()
    for l in me.loops: v = l.vertex_index; u.data[l.index].uv = ((v % (NX + 1)) / NX, (v // (NX + 1)) / NY)
    o = put(me, 'paper'); return o
def bend(x, y, a, t):  # folds, sag and a breath of wind; a = 1 loose, 0 pulled tight
    p = abs(((x * 6) % 2) - 1) - .5; q = abs(((y * 2) % 2) - 1) - .5; e = min(1, min(x, 1 - x) * 6)
    return a * (p * .026 + q * .018 + e * (.02 * math.sin(x * 7 + y * 4 + 2 * math.pi * t / LOOP) - .045 * math.sin(math.pi * x) * (1 - .5 * y)))
def map_matrix(tilt, c): return Matrix.Translation(c) @ Matrix.Rotation(tilt, 4, 'X')  # x to the right, y up the sheet, z out of the paper

# ---------- the place ----------
def place():
    b = bmesh.new(); prof = [(-9, 0)] + [(y, 0) for y in (-4, 0, 3, 6)] + [(6 + 5 * math.sin(a), 5 - 5 * math.cos(a)) for a in [i * math.pi / 2 / 12 for i in range(1, 13)]] + [(11, 16)]
    rows = [[b.verts.new((x, y, z)) for x in (-22, 22)] for y, z in prof]; [b.faces.new((r[0], r[1], q[1], q[0])) for r, q in zip(rows, rows[1:])]; me = bpy.data.meshes.new('g'); b.to_mesh(me); b.free(); put(me, 'teal')
    for x, y, r, h, m in ((-5.6, 6.4, 3.0, 1.25, 'hill2'), (-1.9, 7.2, 3.4, 1.9, 'hill2'), (3.4, 6.6, 3.2, 1.55, 'hill2'), (-3.6, 5.2, 2.5, .75, 'hill'), (1.2, 5.4, 2.6, .95, 'hill'), (5.4, 5.0, 2.4, 1.0, 'hill')): ball((x, y, 0), (r, .8, h), m, seg=64)
    p = empty((1.3, .95, 0) if SHAPE == 'wide' else (.0, 1.5, 0)); p.scale = (1 if SHAPE == 'wide' else .9,) * 3; p.rotation_euler = (0, .03, 0); cyl((0, 0, .8), .05, 2.2, 'post', p); ball((0, 0, 1.92), (.065, .065, .04), 'red', p)  # a signpost that is no help at all
    for z, a, d, m in ((1.72, -.25, 1, 'white'), (1.46, .2, -1, 'roll'), (1.2, -.1, 1, 'roll2')):
        g = empty((0, -.02, z), p); g.rotation_euler = (0, 0, a); bb = bmesh.new(); pts = [(-.3, -.09), (.26, -.09), (.38, 0), (.26, .09), (-.3, .09)]
        vs = [bb.verts.new((d * x, -.055, q)) for x, q in pts]; f = bb.faces.new(vs); e = bmesh.ops.extrude_face_region(bb, geom=[f]); bmesh.ops.translate(bb, vec=(0, .035, 0), verts=[v for v in e['geom'] if isinstance(v, bmesh.types.BMVert)]); bmesh.ops.recalc_face_normals(bb, faces=bb.faces); me = bpy.data.meshes.new('s'); bb.to_mesh(me); bb.free(); o = put(me, m, g); k = o.modifiers.new('b', 'BEVEL'); k.width = .012; k.segments = 3; bake(o)
        c = bpy.data.curves.new('q', 'FONT'); c.body = '?'; c.size = .17; c.align_x = 'CENTER'; c.align_y = 'CENTER'; c.extrude = .003; t = bpy.data.objects.new('q', c); S.collection.objects.link(t); c.materials.append(M['ink']); t.parent = g; t.location = (d * .02, -.06, 0); t.rotation_euler = (math.pi / 2, 0, 0)
    for x, y in ((-1.5, .75), (2.15, .1)):  # roadside bollards, the first thing a player learns
        g = empty((x, y, 0)); cyl((0, 0, .27), .058, .54, 'white', g, bevel=.025); cyl((0, 0, .41), .0595, .1, 'red', g, bevel=.002); cyl((0, 0, .01), .075, .03, 'sole', g)
    for x, y, r in ((-1.25, -.35, .1), (-1.42, -.22, .065), (1.72, -.35, .12), (1.9, -.22, .07), (.05, 1.2, .16)): blob([((0, 0, r * .4), (r, r * .8, r * .65)), ((r * .5, .02, r * .35), (r * .6, r * .55, r * .5))], 'rock', empty((x, y, 0)), r * .12, 4)
    def tuft(x, y, k, m):
        for i in range(7): a = i * 2.4; tube([(x, y, 0), (x + .03 * k * math.cos(a), y + .03 * k * math.sin(a), .09 * k), (x + .085 * k * math.cos(a), y + .085 * k * math.sin(a), (.13 + .05 * (i % 3)) * k)], [.012 * k, .011 * k, .003 * k], m, seg=8)
    for x, y, k, m in ((-1.62, .3, 1.2, 'leaf2'), (-1.1, .55, .9, 'leaf'), (1.25, .55, 1.2, 'leaf2'), (2.2, -.3, 1, 'leaf'), (1.05, -.72, .7, 'leaf2'), (-.95, -.75, .7, 'leaf'), (.35, 1.0, 1.1, 'leaf'), (-1.95, -.1, .8, 'leaf')): tuft(x, y, k, m)

# ---------- light and camera ----------
def light(kind, loc, power, size, col, at=(0, 0, .8)):
    d = bpy.data.lights.new('l', kind); d.energy = power; d.color = rgb(col)[:3]
    if kind == 'AREA': d.size = size
    o = bpy.data.objects.new('l', d); o.location = loc; o.rotation_euler = (V(at) - V(loc)).to_track_quat('-Z', 'Y').to_euler(); S.collection.objects.link(o)
light('AREA', (-3.4, -3.6, 4.6), 560, 1.6, '#ffe2b8'); light('AREA', (4.2, -3.2, 2.4), 170, 3, '#a9e6ec'); light('AREA', (2.6, 2.9, 3.6), 260, 1.2, '#ffb877'); light('AREA', (-4.5, 3.2, 5), 160, 4, '#7fd4dc', (-2, 4, 0))
w = bpy.data.worlds.new('w'); S.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = rgb('#2a8a92'); w.node_tree.nodes['Background'].inputs[1].default_value = .6
cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); S.collection.objects.link(cam); S.camera = cam
SIZE = (1280, 720) if SHAPE == 'wide' else (640, 1280)
# the camera stands still, which keeps the films small; the page itself moves in a little (opening.css)
if SHAPE == 'wide': eye, look, shift, BOX = V((-.1, -6.1, 2.05)), V((.1, 0, .95)), -.165, (.24, .0, .95, .92)     # BOX: the part of the picture where anything moves (left, bottom, right, top)
else: eye, look, shift, BOX = V((0, -9.3, 2.7)), V((0, 0, 1.5)), 0, (0, .03, 1, .68)
cam.location = eye; cam.rotation_euler = (look - eye).to_track_quat('-Z', 'Y').to_euler(); cam.data.lens = 50 if SHAPE == 'wide' else 74; cam.data.sensor_width = 36; cam.data.sensor_height = 36; cam.data.sensor_fit = 'HORIZONTAL' if SHAPE == 'wide' else 'VERTICAL'; cam.data.shift_x = shift

# ---------- the performance ----------
ease = lambda x: (lambda k: k * k * (3 - 2 * k))(max(0, min(1, x)))
ramp = lambda t, a, b: ease((t - a) / (b - a))
def over(t, a, b):  # ease with a small overshoot, for the "aha"
    k = max(0, min(1, (t - a) / (b - a))); return ease(k) + math.sin(k * math.pi) * .16 * (1 if k < 1 else 0)
def bump(t, a, b): return math.sin(math.pi * max(0, min(1, (t - a) / (b - a)))) ** 2
def perform(part, t):
    act = part == 'act'; T = t; w = 2 * math.pi * t / LOOP
    aha = over(T, .12, .5) if act else 0; tight = ramp(T, .15, .75) if act else 0; gone = act and T >= TAKE - 1e-6; up = ramp(T, TAKE, TAKE + .55) if act else 0
    th = 2 * math.pi * t / LOOP * (1 if not act else 1); still = 1 - tight; loose = 1 - .97 * tight
    if tight >= 1: loose = 0
    c = V((0, -.3, 1.0 + .012 * math.sin(w) * still + .05 * tight)); tilt = math.radians(44 + 6 * tight); mm = map_matrix(tilt, c)
    paper_o.matrix_world = mm; paper_o.hide_render = gone
    co = []
    for j in range(NY + 1):
        for i in range(NX + 1): x, y = i / NX, j / NY; co += [(x - .5) * MW, (y - .5) * MH, bend(x, y, loose, t)]
    paper_o.data.vertices.foreach_set('co', co); paper_o.data.update()
    at = lambda x, y, dz=0: mm @ V(((x - .5) * MW, (y - .5) * MH, bend(max(0, min(1, x)), y, loose, t) + dz)); R = mm.to_3x3(); nx, ny, nz = R @ V((1, 0, 0)), R @ V((0, 1, 0)), R @ V((0, 0, 1))
    # the pin drops where she points: a place in the middle of the map
    PX, PY = .60, .73; k = over(T, .86, 1.08) if act else 0; pin.hide_render = pin_ball.hide_render = not act or T < .84 or gone; pin.matrix_world = Matrix.Translation(at(PX, PY, .002 + (1 - min(1, k)) * .1)) @ R.to_4x4() @ Matrix.Diagonal((k + .001,) * 3 + (1,)); pin_ball.matrix_world = pin.matrix_world @ Matrix.Translation((0, 0, .085))
    # he holds the left edge, and scratches his head with the other hand while puzzled
    sc = 0 if act else ramp(t, .5, .85) * (1 - ramp(t, 1.75, 2.15)); rub = math.sin(t * 2 * math.pi * 4) * .018 * sc
    gripL = lambda q, y, side: ('grip', at(0 if side < 0 else 1, y) - side * -nx * .0 + side * nx * .105, -side * nx, nz, V((side * .7, .1, -1)))
    hm = man.body.matrix_world @ V((0, 0, man.H)) if False else V((man.root.location.x, man.root.location.y, man.H))
    lo = at(.2, 1.0) + ny * .09; hi = hm + V((.2, -.02, .16 + rub)); wr = lo.lerp(hi, sc) + V((.12, -.1, 0)) * math.sin(math.pi * sc)
    man_r = ('grip', lo, -ny, nz, V((1, 1.2, .1))) if sc < .02 else ('open' if sc > .35 else 'grip', wr, (-ny).lerp(V((-.75, .0, .35)), sc), nz.lerp(V((.5, -.2, .8)), sc), V((1, 1.2, .1)).lerp(V((.9, -.3, -.5)), sc))
    let = up  # the map flies off: the arms open after it
    def free(r, target, d, n): return r if let <= 0 else (('open' if let > .15 else 'grip'), V(r[1]).lerp(V(target), let), V(r[2]).lerp(V(d), let), V(r[3]).lerp(V(n), let), r[4])
    mx, wx = man.root.location.x, woman.root.location.x
    fist = bump(T, 1.0, 1.5) if act else 0
    man.pose({-1: free(gripL(0, .42, -1), (mx - .42, -.22, 1.42), (-.2, -.3, 1), (.2, .8, .2)), 1: free(man_r, (mx + .3, -.3, 1.36), (.2, -.3, 1), (-.2, .8, .2))},
             (.30 + .05 * math.sin(w) - .1 * aha - .42 * up, .10 * math.sin(w) + .13 * sc - .05 * aha, .24 + .2 * math.sin(w + .5) * still - .05 * aha), 'smile' if act and T > .42 else 'flat',
             (.05 - .05 * up, .012 * math.sin(w), .03 * math.sin(w)), .035 * (bump(T, .95, 1.25) if act else 0), brow=aha + .4 * sc, blink=1 - (bump(t, 1.98, 2.14) if not act else bump(T, .2, .32)), gaze=(.35 + .4 * math.sin(w + .5) * still, -.55 + 1.2 * up))
    # she holds the right edge; then her free hand comes round and points
    pt = ramp(T, .3, .84) if act else 0; tap = bump(T, .8, .96) * .02 if act else 0
    rest = at(.8, 1.0) + ny * .09; tip = at(PX, PY); d = (-ny * .86 - nz * .5).normalized(); wrist = tip - d * .178 + nz * (.02 - tap); wrist = rest.lerp(wrist, pt) + (nz * .16 + V((0, 0, .05))) * math.sin(math.pi * pt)
    back = ramp(T, 1.12, 1.5) if act else 0
    if back: wrist = wrist.lerp(rest, back) + nz * .06 * math.sin(math.pi * back); d = d.lerp(-ny, back)
    hand_l = ('grip', rest, -ny, nz, V((-1, 1.2, .1))) if pt < .08 or back > .7 else ('point', wrist, (-ny).lerp(d, pt), nz, V((-1, 1.2, .1)).lerp(V((-1, .9, .5)), pt * (1 - back)))
    chin = 0 if act else bump(t, .9, 2.3)
    woman.pose({1: free(gripL(0, .42, 1), (wx + .4, -.22, 1.36), (.2, -.3, 1), (-.2, .8, .2)), -1: free(hand_l, (wx - .3, -.3, 1.3), (-.2, -.3, 1), (.2, .8, .2))},
               (.30 + .05 * math.sin(w + 2) - .06 * aha - .42 * up, -.09 * math.sin(w + .6) - .12 * chin + .06 * aha, -.26 + .22 * math.sin(w + 2.6) * still), ('oh' if T < .5 else 'smile') if act and T > .16 else 'flat',
               (.05 + .05 * pt * (1 - back) - .05 * up, -.012 * math.sin(w), .03 * math.sin(w + 1)), .03 * (bump(T, .14, .42) if act else 0), brow=1.2 * aha + .3 * chin, blink=1 - (bump(t, .32, .48) if not act else bump(T, .02, .14)), gaze=(-.35 + .4 * math.sin(w + 2.6) * still, -.55 + 1.2 * up))
    woman.braid.rotation_euler = (.05 * math.sin(w + 1), .06 * math.sin(w), 0)
    # the dog tilts its head this way and that; then it jumps for joy. The cat is above all that, until the map takes off
    ti = math.sin(w); ti = math.copysign(abs(ti) ** .4, ti)
    j = (bump(T, .35, .65) + bump(T, .75, 1.05) * .9 + bump(T, 1.75, 2.05)) if act else 0
    dog.pose(hop=.1 * j, up=.55 + .15 * aha + .1 * up, tilt=.3 * ti * still, turn=.06 * math.sin(w), wag=math.sin(t * 2 * math.pi * (5 if act else 2 / LOOP * 2)) * (.6 + .6 * aha), pant=min(1, aha) * (.7 + .3 * math.sin(t * 25)), blink=1 - (bump(t, 1.2, 1.34) if not act else 0), ears=.12 * abs(ti) * still + .5 * j)
    cat.pose(up=.5 + .25 * up, tilt=-.1 * math.sin(w + 1), turn=.16 * math.sin(w + 2) * still, sway=math.sin(w) * (1 if not act else 1 - .5 * tight), blink=1 - (bump(t, .1, .5) * .9 + bump(t, 1.5, 1.62) if not act else 0), ear=.35 * bump(t, .7, .85) if not act else 0, rise=.06 * up)
    return mm

place(); man = Person(-.56, .22, 'M'); woman = Person(.56, .22, 'W'); dog = Dog(-1.16, -.62, -.12) if SHAPE == 'wide' else Dog(-.5, -1.35, -.3); cat = Cat(.8, -.86, math.pi + .62) if SHAPE == 'wide' else Cat(.62, -1.3, math.pi + .75); paper_o = sheet()
pin = cyl((0, 0, 0), .004, .08, 'metal', None, r2=.012); pin.data.transform(Matrix.Translation((0, 0, .04))); pin_ball = ball((0, 0, 0), .034, 'red'); pin_ball.data.transform(Matrix.Diagonal((.034, .034, .034, 1)))
C = S.cycles; S.render.engine = 'CYCLES'; C.samples = 8 if HALF else int(os.environ.get('SAMPLES', 14)); C.use_denoising = True; C.denoising_input_passes = 'RGB_ALBEDO_NORMAL'; C.denoising_quality = 'HIGH'; C.denoising_prefilter = 'FAST'
C.max_bounces = 3; C.diffuse_bounces = 2; C.glossy_bounces = 2; C.use_adaptive_sampling = True; C.adaptive_threshold = .04; C.adaptive_min_samples = 6; C.seed = 3; C.caustics_reflective = C.caustics_refractive = False; S.render.use_persistent_data = True
S.render.resolution_x, S.render.resolution_y = SIZE; S.render.resolution_percentage = 50 if HALF else 100; S.view_settings.view_transform = 'AgX' if False else 'Standard'; S.view_settings.look = 'None'; S.render.image_settings.file_format = 'PNG'
os.makedirs(OUT, exist_ok=True); n = round((LOOP if PART == 'loop' else ACT) * FPS); first = int(A[4]) if len(A) > 4 else 0; last = int(A[5]) if len(A) > 5 else n - 1; step = int(os.environ.get('STEP', 1))
mm = perform('act', TAKE); bpy.context.view_layer.update()  # where the map is when the browser takes it over, for a camera of f = lens/sensor
json.dump({'size': SIZE, 'lens': cam.data.lens / 36, 'fit': cam.data.sensor_fit, 'shift': [cam.data.shift_x, cam.data.shift_y], 'view': [list(r) for r in (cam.matrix_world.normalized().inverted() @ mm)], 'map': [MW, MH], 'take': TAKE, 'loop': LOOP, 'act': ACT, 'fps': FPS}, open(os.path.join(OUT, 'pose.json'), 'w'), indent=1)
S.render.use_border = True; S.render.use_crop_to_border = False; S.render.border_min_x, S.render.border_min_y, S.render.border_max_x, S.render.border_max_y = BOX if PART != 'plate' else (0, 0, 1, 1)
if PART == 'plate': first = last = 0; C.samples = 96
for i in range(first, last + 1, step):
    t0 = time.time()
    perform('loop' if PART == 'plate' else PART, i / FPS); S.render.filepath = os.path.abspath(os.path.join(OUT, '%s-%04d.png' % (PART, i))); bpy.ops.render.render(write_still=True); print('FRAME', i, round(time.time() - t0, 1), flush=True)
