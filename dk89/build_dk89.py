"""Параметрическая модель дома ул. Дуси Ковальчук, 89 (Новосибирск) и соседних домов.

Запуск:
    python3 textures.py                 # один раз: процедурные текстуры -> tex/
    python3 build_dk89.py               # dk89.blend + dk89.glb
    python3 build_dk89.py --render      # ещё и рендеры Cycles -> renders/
    (в Blender: blender -b -P build_dk89.py -- --render)

Система координат сцены: X — восток, Y — север, Z — вверх, метры.
Начало координат: 55.0554 с.ш., 82.9020 в.д. (как в игре).

ИСТОЧНИКИ (подробно в README.md):
  [OSM]  контуры и этажность — OpenStreetMap (footprints.json);
  [SV]   раскладка фасадов, цвета, материалы — панорамы Google Street View 2021–2022 гг.;
  [ДОП]  допущение: по фотографиям не видно или не измерить, принято типовое значение.
Каждый параметр ниже помечен одним из этих тегов.
"""
import os
import sys
import json
import math
import random

import bpy
from mathutils import Vector

HERE = os.path.dirname(os.path.abspath(__file__))
TEX = os.path.join(HERE, 'tex')
ARGS = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]
UP = Vector((0, 0, 1))


def lin(c):
    """sRGB (0..1) -> линейный цвет для вершинных цветов."""
    return tuple(((x / 12.92) if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4) for x in c)


def tone(c, k):
    return tuple(min(1.0, x * k) for x in c)


WHITE = (1, 1, 1)

# ---------------------------------------------------------------- материалы
# name: (текстура, карта нормалей, метров на повтор, roughness, metallic, базовый цвет, режим)
MATS = {
    'tile':   ('tile.jpg', 'tile_n.jpg', 1.5, 0.55, 0, None, ''),      # [SV] белая плитка-«ириска» уличного фасада
    'peb':    ('peb.jpg', 'peb_n.jpg', 2.0, 0.95, 0, None, ''),        # [SV] серая щебёночная панель двора/торцов
    'conc':   ('conc.jpg', 'conc_n.jpg', 3.0, 0.9, 0, None, ''),       # [SV] бетон ограждений лоджий, козырьков
    'rib':    ('rib.jpg', 'rib_n.jpg', 2.0, 0.85, 0, None, ''),        # [SV] ребристые экраны лоджий
    'stone':  ('stone.jpg', 'stone_n.jpg', 1.6, 0.9, 0, None, ''),     # [SV] каменная облицовка цоколя во дворе
    'paint':  ('paint.jpg', None, 3.0, 0.8, 0, None, ''),              # [SV] окрашенные панели лестничных клеток
    'roof':   ('roof.jpg', None, 6.0, 0.95, 0, None, ''),              # [ДОП] рулонная кровля (с улицы не видна)
    'frame':  (None, None, 1, 0.5, 0, (0.92, 0.92, 0.90), ''),         # рамы окон
    'metal':  (None, None, 1, 0.45, 0.6, (0.62, 0.63, 0.64), ''),      # отливы, парапетная жесть
    'flat':   (None, None, 1, 0.8, 0, (1, 1, 1), ''),                  # цвет только из вершин (швы, вывески, двери)
    'glass':  ('glass.jpg', None, 1, 0.08, 0, None, ''),               # окно: стекло со шторами (атлас)
    'glasslit': ('glass.jpg', None, 1, 0.08, 0, None, ''),             # то же; в игре светится ночью
    'lglass': (None, None, 1, 0.05, 0, (0.42, 0.48, 0.54), 'blend'),   # остекление лоджий/витрин, полупрозрачное
    'fascia': ('fascia.jpg', None, 1, 0.5, 0, None, ''),               # [SV] пояс вывесок дома 89 (атлас из 8 полос)
    'shopfront': ('shopfront.jpg', None, 1, 0.3, 0, None, ''),         # [SV] витрины дома 89 (атлас из 8 полос)
    'plate':  ('signs.jpg', None, 1, 0.6, 0, None, ''),                # адресные таблички «89»
    'decal':  ('decal.png', None, 1, 0.9, 0, None, 'decal'),           # потёки (mesh-декали)
}
# материалы без текстуры сводятся к 'flat' (цвет запекается в вершины) — меньше отрисовок в игре
ALIAS = {'frame': (0.92, 0.92, 0.90), 'metal': (0.62, 0.63, 0.64)}
_mat_cache = {}


def material(name):
    if name in _mat_cache:
        return _mat_cache[name]
    tex, nrm, _, rough, metal, base, mode = MATS[name]
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    bsdf = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
    bsdf.inputs['Roughness'].default_value = rough
    bsdf.inputs['Metallic'].default_value = metal
    vc = nt.nodes.new('ShaderNodeVertexColor')
    vc.layer_name = 'Col'
    mix = nt.nodes.new('ShaderNodeMix')
    mix.data_type = 'RGBA'
    mix.blend_type = 'MULTIPLY'
    mix.inputs[0].default_value = 1.0
    col_a, col_b, col_out = mix.inputs[6], mix.inputs[7], mix.outputs[2]
    if tex:
        img = nt.nodes.new('ShaderNodeTexImage')
        img.image = bpy.data.images.load(os.path.join(TEX, tex), check_existing=True)
        nt.links.new(img.outputs['Color'], col_a)
        if mode == 'decal':
            nt.links.new(img.outputs['Alpha'], bsdf.inputs['Alpha'])
    else:
        col_a.default_value = (*lin(base), 1)
    nt.links.new(vc.outputs['Color'], col_b)
    nt.links.new(col_out, bsdf.inputs['Base Color'])
    if nrm:
        ni = nt.nodes.new('ShaderNodeTexImage')
        ni.image = bpy.data.images.load(os.path.join(TEX, nrm), check_existing=True)
        ni.image.colorspace_settings.name = 'Non-Color'
        nm = nt.nodes.new('ShaderNodeNormalMap')
        nm.inputs['Strength'].default_value = 0.45
        nt.links.new(ni.outputs['Color'], nm.inputs['Color'])
        nt.links.new(nm.outputs['Normal'], bsdf.inputs['Normal'])
    if mode == 'blend':
        bsdf.inputs['Alpha'].default_value = 0.4
    if mode:
        try:
            m.surface_render_method = 'BLENDED'
        except Exception:
            m.blend_method = 'BLEND'
    if name == 'glasslit':
        m['lit'] = 1
    _mat_cache[name] = m
    return m


# ---------------------------------------------------------------- построитель сетки
class MB:
    """Копит четырёхугольники (у каждого свои вершины, нормали плоские)."""

    def __init__(self):
        self.v, self.uv, self.col, self.fm = [], [], [], []

    def quad(self, pts, hint, mat, col=WHITE, uv=None):
        if mat in ALIAS:
            base = lin(ALIAS[mat])
            col = tuple(a * c for a, c in zip(base, col))
            mat = 'flat'
        p = [Vector(q) for q in pts]
        n = (p[1] - p[0]).cross(p[2] - p[0])
        if n.dot(hint) < 0:
            p.reverse()
            if uv:
                uv = list(reversed(uv))
        if uv is None:
            s = MATS[mat][2]
            a = Vector(hint).normalized()
            if abs(a.z) > 0.7:
                uv = [(q.x / s, q.y / s) for q in p]
            else:
                t = UP.cross(a).normalized()
                uv = [(q.dot(t) / s, q.z / s) for q in p]
        self.v += [tuple(q) for q in p]
        self.uv += uv
        self.col += [col] * 4 if isinstance(col[0], (int, float)) else list(col)
        self.fm.append(mat)

    def mesh(self, name):
        me = bpy.data.meshes.new(name)
        nq = len(self.fm)
        names = []
        for m in self.fm:
            if m not in names:
                names.append(m)
        me.from_pydata(self.v, [], [tuple(range(i * 4, i * 4 + 4)) for i in range(nq)])
        for m in names:
            me.materials.append(material(m))
        me.polygons.foreach_set('material_index', [names.index(m) for m in self.fm])
        uvl = me.uv_layers.new(name='UVMap')
        flat = []
        for poly in me.polygons:
            for vi in poly.vertices:
                flat += self.uv[vi]
        uvl.data.foreach_set('uv', flat)
        ca = me.color_attributes.new(name='Col', type='FLOAT_COLOR', domain='POINT')
        cf = []
        for c in self.col:
            cf += [c[0], c[1], c[2], 1.0]
        ca.data.foreach_set('color', cf)
        me.color_attributes.active_color = ca
        me.color_attributes.render_color_index = 0
        me.update()
        return me


class F:
    """Плоскость фасада: u — вдоль фасада (вправо, если смотреть снаружи), z — вверх, d — наружу."""

    def __init__(self, mb, origin, udir):
        self.mb = mb
        self.o = Vector(origin)
        self.u = Vector(udir).normalized()
        self.n = self.u.cross(UP)

    def p(self, u, z, d=0.0):
        return self.o + self.u * u + UP * z + self.n * d

    def rect(self, u0, u1, z0, z1, d, mat, col=WHITE, uv=None, back=False):
        self.mb.quad([self.p(u0, z0, d), self.p(u1, z0, d), self.p(u1, z1, d), self.p(u0, z1, d)],
                     -self.n if back else self.n, mat, col, uv)

    def side(self, u, z0, z1, d0, d1, sgn, mat, col=WHITE):
        self.mb.quad([self.p(u, z0, d0), self.p(u, z0, d1), self.p(u, z1, d1), self.p(u, z1, d0)],
                     self.u * sgn, mat, col)

    def hor(self, u0, u1, z, d0, d1, sgn, mat, col=WHITE):
        self.mb.quad([self.p(u0, z, d0), self.p(u1, z, d0), self.p(u1, z, d1), self.p(u0, z, d1)],
                     UP * sgn, mat, col)

    def box(self, u0, u1, z0, z1, d0, d1, mat, col=WHITE, skip=''):
        if 'f' not in skip: self.rect(u0, u1, z0, z1, d1, mat, col)
        if 'k' not in skip: self.rect(u0, u1, z0, z1, d0, mat, col, back=True)
        if 'l' not in skip: self.side(u0, z0, z1, d0, d1, -1, mat, col)
        if 'r' not in skip: self.side(u1, z0, z1, d0, d1, 1, mat, col)
        if 't' not in skip: self.hor(u0, u1, z1, d0, d1, 1, mat, col)
        if 'b' not in skip: self.hor(u0, u1, z0, d0, d1, -1, mat, col)

    # --- стена с проёмами: openings = [(u0,u1,z0,z1), ...] не пересекаются, по возрастанию u
    def wall(self, u0, u1, z0, z1, openings, mat, col=WHITE, d=0.0):
        x = u0
        for (a, b, c, e) in openings:
            if a > x: self.rect(x, a, z0, z1, d, mat, col)
            if c > z0: self.rect(a, b, z0, c, d, mat, col)
            if e < z1: self.rect(a, b, e, z1, d, mat, col)
            x = b
        if u1 > x: self.rect(x, u1, z0, z1, d, mat, col)

    def window(self, u0, u1, z0, z1, rng, leaves=2, wall='peb', wcol=WHITE, d=0.0, deep=0.18,
               fcol=WHITE, lit=0.25, sill=True, door=False):
        """Окно в проёме: откосы, отлив, рама, импосты, стекло из атласа."""
        di = d - deep
        shade = tone(wcol, 0.8)
        self.side(u0, z0, z1, di, d, 1, wall, shade)
        self.side(u1, z0, z1, di, d, -1, wall, shade)
        self.hor(u0, u1, z1, di, d, -1, wall, shade)
        if sill and not door:
            self.hor(u0 - 0.03, u1 + 0.03, z0 + 0.01, di, d + 0.05, 1, 'metal')
            self.rect(u0 - 0.03, u1 + 0.03, z0 - 0.02, z0 + 0.01, d + 0.05, 'metal')
        else:
            self.hor(u0, u1, z0, di, d, 1, wall, shade)
        fw, df, dg = 0.06, di + 0.05, di + 0.03
        self.rect(u0, u0 + fw, z0, z1, df, 'frame', fcol)
        self.rect(u1 - fw, u1, z0, z1, df, 'frame', fcol)
        self.rect(u0 + fw, u1 - fw, z1 - fw, z1, df, 'frame', fcol)
        self.rect(u0 + fw, u1 - fw, z0, z0 + fw, df, 'frame', fcol)
        for k in range(1, leaves):
            x = u0 + (u1 - u0) * k / leaves
            self.rect(x - 0.035, x + 0.035, z0 + fw, z1 - fw, df, 'frame', fcol)
        i, j = rng.randrange(4), rng.randrange(4)
        uv = [(i / 4 + .01, j / 4 + .01), (i / 4 + .24, j / 4 + .01), (i / 4 + .24, j / 4 + .24), (i / 4 + .01, j / 4 + .24)]
        self.rect(u0 + fw, u1 - fw, z0 + fw, z1 - fw, dg, 'glasslit' if rng.random() < lit else 'glass', WHITE, uv)

    def decal(self, u0, u1, z0, z1, k, d=0.012, a=1.0):
        uv = [(k / 4 + 0.01, 0.0), (k / 4 + 0.24, 0.0), (k / 4 + 0.24, 1.0), (k / 4 + 0.01, 1.0)]
        self.rect(u0, u1, z0, z1, d, 'decal', (a, a, a), uv)

    def seam_v(self, u, z0, z1, col, d=0.004):
        self.rect(u - 0.018, u + 0.018, z0, z1, d, 'flat', col)

    def seam_h(self, u0, u1, z, col, d=0.004):
        self.rect(u0, u1, z - 0.018, z + 0.018, d, 'flat', col)


SEAM_OLD = lin((0.30, 0.30, 0.29))    # [SV] старая мастика швов
SEAM_NEW = lin((0.62, 0.62, 0.60))    # [SV] свежая заделка швов — светлые полосы
WOOD = lin((0.50, 0.36, 0.24))
PVC = lin((0.95, 0.95, 0.93))


def seam_col(rng):
    return SEAM_NEW if rng.random() < 0.3 else tone(SEAM_OLD, rng.uniform(0.8, 1.2))


# ---------------------------------------------------------------- элементы фасада (одна ячейка = пролёт x этаж)
def bay_window(f, u, b, fh, rng, S, wide=False):
    w = S['w3'] if wide else S['w2']
    col = tone(S['wcol'], rng.uniform(0.90, 1.05))            # [SV] разнотон панелей
    a = u + (b - w) / 2
    z0, z1 = S['sill'], S['sill'] + S['wh']
    f.wall(u, u + b, 0, fh, [(a, a + w, z0, z1)], S['wall'], col)
    f.window(a, a + w, z0, z1, rng, 3 if wide else 2, S['wall'], col, fcol=PVC if rng.random() < 0.8 else WOOD)
    if rng.random() < S.get('streak', 0.45):                  # [SV] потёки под отливами
        f.decal(a - 0.1, a + w + 0.1, z0 - rng.uniform(0.6, 0.85), z0 - 0.02, rng.choice([0, 1, 3]), a=rng.uniform(0.6, 1))
    if rng.random() < S.get('ac', 0.0):                       # [SV] наружные блоки кондиционеров
        x = a + w + 0.05 if rng.random() < 0.5 else a - 0.85
        x = min(max(x, u + 0.05), u + b - 0.85)
        f.box(x, x + 0.8, z0 - 0.75, z0 - 0.2, 0.0, 0.30, 'frame', lin((0.85, 0.85, 0.83)), skip='k')
    f.seam_v(u, 0, fh, S.get('seam') or seam_col(rng))
    f.seam_h(u, u + b, 0, S.get('seam') or seam_col(rng))


def bay_stair(f, u, b, fh, rng, S):
    """[SV] Лестничная клетка: гладкая окрашенная панель, узкое ленточное окно между этажами."""
    col = tone(lin((0.86, 0.86, 0.83)), rng.uniform(0.9, 1.05))
    a, w = u + 0.55, b - 1.1
    z0 = fh * 0.5 - 0.3
    f.wall(u, u + b, 0, fh, [(a, a + w, z0, z0 + 0.6)], 'paint', col)
    f.window(a, a + w, z0, z0 + 0.6, rng, 3, 'paint', col, lit=0.5)
    if rng.random() < 0.6:
        f.decal(a, a + w, z0 - 0.9, z0 - 0.02, rng.choice([0, 1, 3]))
    f.seam_v(u, 0, fh, seam_col(rng))
    f.seam_h(u, u + b, 0, seam_col(rng))


def bay_balcony(f, u, b, fh, rng, S):
    """[SV] Навесной балкон: плита, бетонный экран спереди, часть балконов застеклена."""
    col = tone(S['wcol'], rng.uniform(0.90, 1.05))
    wa, wb = u + 0.45, u + 0.45 + 1.3
    da, db = wb + 0.0, wb + 0.75
    z0, z1 = S['sill'], S['sill'] + S['wh']
    f.wall(u, u + b, 0, fh, [(wa, wb, z0, z1), (da, db, 0.12, z1)], S['wall'], col)
    f.window(wa, wb, z0, z1, rng, 2, S['wall'], col, sill=False)
    f.window(da, db, 0.12, z1, rng, 1, S['wall'], col, door=True)
    P = S.get('bal_out', 0.95)
    x0, x1 = u + 0.12, u + b - 0.12
    pc = tone(lin((0.80, 0.80, 0.78)), rng.uniform(0.8, 1.1))
    f.box(x0, x1, -0.14, 0.0, 0, P, 'conc', pc, skip='k')
    f.box(x0 + 0.03, x1 - 0.03, 0.04, 1.05, P - 0.07, P, 'conc', pc, skip='b')
    f.box(x0, x0 + 0.05, 0.04, 1.05, 0, P - 0.07, 'conc', pc, skip='bfk')
    f.box(x1 - 0.05, x1, 0.04, 1.05, 0, P - 0.07, 'conc', pc, skip='bfk')
    if rng.random() < 0.6:
        f.decal(x0 + 0.2, x1 - 0.2, -0.14 - rng.uniform(0.5, 0.9), -0.14, 2, a=rng.uniform(0.5, 1))   # ржавые потёки
    if rng.random() < S.get('bal_glazed', 0.5):
        fc = PVC if rng.random() < 0.55 else WOOD
        zt = fh - 0.2
        for k in range(5):
            x = x0 + (x1 - x0) * k / 4
            f.box(x - 0.03, x + 0.03, 1.05, zt, P - 0.06, P, 'frame', fc, skip='kbt')
        f.box(x0, x1, zt, zt + 0.06, 0, P + 0.05, 'frame', fc, skip='k')
        f.rect(x0, x1, 1.05, zt, P - 0.03, 'lglass')
        f.side(x0, 1.05, zt, 0, P, -1, 'lglass')
        f.side(x1, 1.05, zt, 0, P, 1, 'lglass')
    f.seam_v(u, 0, fh, seam_col(rng))
    f.seam_h(u, u + b, 0, seam_col(rng))


def bay_loggia(f, u, b, fh, rng, S):
    """[SV] Лоджия уличного фасада: утоплена в корпус, ребристый серый экран чуть выступает из плоскости стены."""
    R, P, t = 1.1, 0.22, 0.10                                 # [ДОП] глубина 1,1 м и вынос экрана 0,22 м — оценка по теням
    cc = tone(lin((0.74, 0.74, 0.72)), rng.uniform(0.9, 1.08))
    col = tone(S['wcol'], 0.70)
    wa = u + b * 0.5 - 1.2
    wb, da, db = wa + 1.4, wa + 1.4, wa + 2.15
    z0, z1 = S['sill'], S['sill'] + S['wh']
    f.wall(u + t, u + b - t, 0, fh, [(wa, wb, z0, z1), (da, db, 0.12, z1)], S['wall'], col, d=-R)
    f.window(wa, wb, z0, z1, rng, 2, S['wall'], col, d=-R, sill=False, deep=0.12)
    f.window(da, db, 0.12, z1, rng, 1, S['wall'], col, d=-R, door=True, deep=0.12)
    for x0, x1 in ((u, u + t), (u + b - t, u + b)):           # боковые стенки
        f.rect(x0, x1, 0, fh, 0.0, 'conc', cc)
        f.side(x1, 0, fh, -R, 0, 1, 'conc', tone(cc, 0.75))
        f.side(x0, 0, fh, -R, 0, -1, 'conc', tone(cc, 0.75))
    f.rect(u + t, u + b - t, -0.16, 0.02, 0.0, 'conc', cc)    # торец плиты
    f.hor(u + t, u + b - t, 0.0, -R, 0, 1, 'conc', tone(cc, 0.6))
    f.hor(u + t, u + b - t, fh - 0.16, -R, 0, -1, 'conc', tone(cc, 0.7))
    pc = tone(S.get('rib') or lin((0.84, 0.87, 0.90)), rng.uniform(0.85, 1.08))
    f.box(u + 0.02, u + b - 0.02, -0.12, 1.02, 0.0, P, 'rib', pc, skip='')
    if rng.random() < 0.35:
        f.decal(u + 0.2, u + b - 0.2, -0.75, 0.0, rng.choice([0, 1, 3]), d=P + 0.004, a=rng.uniform(0.4, 0.9))
    if rng.random() < S.get('log_glazed', 0.8):               # [SV] большинство лоджий застеклено, рамы разные
        fc = PVC if rng.random() < 0.65 else WOOD
        zt = fh - 0.16
        nl = rng.choice([3, 4, 4, 5])
        for k in range(nl + 1):
            x = u + t + (b - 2 * t) * k / nl
            f.rect(max(u + t, x - 0.035), min(u + b - t, x + 0.035), 1.02, zt, P - 0.06, 'frame', fc)
        f.rect(u + t, u + b - t, zt - 0.07, zt, P - 0.06, 'frame', fc)
        f.rect(u + t, u + b - t, 1.02, 1.09, P - 0.06, 'frame', fc)
        if rng.random() < 0.5:
            f.rect(u + t, u + b - t, zt - 0.5, zt - 0.45, P - 0.06, 'frame', fc)
        f.rect(u + t, u + b - t, 1.02, zt, P - 0.08, 'lglass')
    f.seam_h(u, u + b, fh - 0.16, SEAM_OLD, d=0.002)


BAY = {'W': bay_window, 'V': lambda *a: bay_window(*a, wide=True), 'S': bay_stair, 'B': bay_balcony, 'L': bay_loggia}


def widths(pattern, SL):
    """Шаблон фасада: строка ('BVWSWV' — равные пролёты) или список (тип, ширина в м); масштабируется до длины секции."""
    pat = [(c, 1.0) for c in pattern] if isinstance(pattern, str) else list(pattern)
    k = SL / sum(w for _, w in pat)
    out, u = [], 0.0
    for c, w in pat:
        out.append((c, u, w * k))
        u += w * k
    return out


def face(f, pattern, SL, fh, rng, S):
    for ch, u, w in widths(pattern, SL):
        BAY[ch](f, u, w, fh, rng, S)


# ---------------------------------------------------------------- описания домов
FP = json.load(open(os.path.join(HERE, 'footprints.json')))

# Уличный фасад 89: 7 секций «лоджия + 4 окна + лоджия» (на стыках секций лоджии спарены, у торцов одиночные) —
# посчитано по панорамам [SV]. Шаг окон 2,63 м получен из отношения шаг/высота этажа на фронтальном кадре
# (105:112 при высоте этажа 2,8 м); ширина лоджии 4,15 м — остаток длины секции 131,7/7 = 18,81 м.
# Дворовый фасад 89: балкон, окна, лестничная клетка — порядок пролётов внутри секции восстановлен по двум
# панорамам двора [SV]; ширина отдельных окон (2 или 3 створки) — [ДОП].
B9 = dict(
    sections=7, front=[('L', 4.15), ('W', 2.63), ('W', 2.63), ('W', 2.63), ('W', 2.63), ('L', 4.15)], back='BVWSWV', fh=2.8,       # высота этажа 2,8 м — [ДОП] типовая для серии
    front_S=dict(wall='tile', wcol=lin((0.97, 0.97, 0.96)), w2=1.35, w3=2.0, wh=1.5, sill=0.85, ac=0.3, streak=0.3),
    back_S=dict(wall='peb', wcol=lin((0.93, 0.93, 0.92)), w2=1.35, w3=2.0, wh=1.5, sill=0.85, ac=0.04),
)
BUILD = {
    # дом: A,B — концы уличной (главной) длинной стороны из OSM; depth — ширина корпуса
    '89': dict(B9, kind=9, floors=8, base=4.5, shops=True, annex=1.5),       # [SV] 8 жилых этажей над магазинами
    # [SV] 8 жилых этажей над пристроенным магазинным этажом; улица — светло-серая крашеная панель с жёлто-бурой шовной мастикой
    # и тёмными ребристыми экранами лоджий, двор и торцы — серо-бежевая щебёночная панель
    '91': dict(B9, kind=9, floors=8, base=4.5, shops='91', annex=1.5,
               front_S=dict(B9['front_S'], wall='paint', wcol=lin((0.85, 0.86, 0.87)), ac=0.08, streak=0.45, seam=lin((0.56, 0.51, 0.41)), rib=lin((0.74, 0.725, 0.70)), log_glazed=0.93),
               back_S=dict(B9['back_S'], wcol=lin((1.0, 0.965, 0.90)), bal_glazed=0.65)),
    # пятиэтажки: цвета по [SV]; раскладка пролётов — [ДОП] типовая для панельных пятиэтажек, с фото видны частично
    '87': dict(kind=5, sections=4, floors=5, base=1.0, fh=2.7, front='WBWSWW', back='WBWWBW',
               front_S=dict(wall='tile', wcol=lin((0.86, 0.74, 0.42)), w2=1.3, w3=1.9, wh=1.45, sill=0.85, bal_out=0.8),
               back_S=dict(wall='tile', wcol=lin((0.86, 0.74, 0.42)), w2=1.3, w3=1.9, wh=1.45, sill=0.85, bal_out=0.8)),
    '87/1': dict(kind=5, sections=5, floors=5, base=1.0, fh=2.7, front='WBWSWW', back='WBWWBW',
                 front_S=dict(wall='tile', wcol=lin((0.90, 0.93, 0.90)), w2=1.3, w3=1.9, wh=1.45, sill=0.85, bal_out=0.8),
                 back_S=dict(wall='tile', wcol=lin((0.90, 0.93, 0.90)), w2=1.3, w3=1.9, wh=1.45, sill=0.85, bal_out=0.8)),
    '91/1': dict(kind=5, sections=3, floors=5, base=1.0, fh=2.7, front='WBWSWW', back='WBWWBW',
                 front_S=dict(wall='tile', wcol=lin((0.84, 0.78, 0.60)), w2=1.3, w3=1.9, wh=1.45, sill=0.85, bal_out=0.8),
                 back_S=dict(wall='tile', wcol=lin((0.84, 0.78, 0.60)), w2=1.3, w3=1.9, wh=1.45, sill=0.85, bal_out=0.8)),
}
# главная сторона (A->B) и глубина: из footprints.json
EDGE = {
    '89': ((-44.38, -2.19), (64.02, 72.58), 13.5),     # уличная сторона, вход в подъезды со двора
    '91': ((83.80, 87.76), (192.27, 162.64), 13.5),
    '87': ((-63.84, -2.84), (-105.93, 59.06), 12.4),   # сторона к двору дома 89 (подъезды видны на [SV])
    '87/1': ((-113.47, 69.15), (-37.63, 120.15), 13.0),  # [ДОП] сторона подъездов не видна на панорамах
    '91/1': ((-12.97, 108.60), (37.16, 142.55), 10.7),   # [ДОП] то же; контур упрощён до прямоугольника
}
NV = {9: 4, 5: 2}   # число вариантов модуля «секция x этаж» (разные шторы, остекление, потёки)


def link(name, mesh, parent, loc=(0, 0, 0)):
    ob = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(ob)
    ob.parent = parent
    ob.location = loc
    return ob


def build(key):
    P = BUILD[key]
    A, B_, depth = EDGE[key]
    A, B_ = Vector((*A, 0)), Vector((*B_, 0))
    L = (B_ - A).length
    ang = math.atan2(B_.y - A.y, B_.x - A.x)
    root = bpy.data.objects.new('DK' + key.replace('/', '_'), None)
    bpy.context.scene.collection.objects.link(root)
    # локальные оси: +X вдоль фасада A->B, +Y вглубь корпуса; точки в EDGE заданы так,
    # что корпус лежит слева от направления A->B (проверено по вершинам контуров OSM).
    root.location = A
    root.rotation_euler = (0, 0, ang)
    ns, fh, nf, base = P['sections'], P['fh'], P['floors'], P['base']
    an = P.get('annex', 0.0) if P['kind'] == 9 else 0.0     # вынос витрин 1-го этажа (входит в контур OSM)
    y0, y1 = an, depth                                      # плоскости уличного и дворового фасадов
    nb = len(P['back'])
    SL = L / ns
    b = SL / nb                                             # шаг дворового фасада
    rng = random.Random({'89': 1, '91': 2, '87': 3, '87/1': 4, '91/1': 5}[key])
    # --- модули «секция x этаж»
    mods = []
    for v in range(NV[P['kind']]):
        mb = MB()
        face(F(mb, (0, y0, 0), (1, 0, 0)), P['front'], SL, fh, rng, P['front_S'])
        face(F(mb, (SL, y1, 0), (-1, 0, 0)), P['back'], SL, fh, rng, P['back_S'])
        mods.append(mb.mesh(f'{root.name}_mod{v}'))
    for s in range(ns):
        for fl in range(nf):
            link(f'{root.name}_s{s}f{fl}', mods[rng.randrange(len(mods))], root, (s * SL, 0, base + fl * fh))
    # --- статическая часть: торцы, низ, крыша
    mb = MB()
    top = base + nf * fh
    fs = F(mb, (0, y0, 0), (1, 0, 0))       # улица
    fy = F(mb, (L, y1, 0), (-1, 0, 0))      # двор
    fa = F(mb, (0, y1, 0), (0, -1, 0))      # торец у точки A
    fb = F(mb, (L, y0, 0), (0, 1, 0))       # торец у точки B
    W = y1 - y0
    ecol = P['back_S']['wcol']
    ewall = P['back_S']['wall']
    S = P['back_S']
    for fe in (fa, fb):                     # [SV] торцы: глухие панели, два столбца окон
        npan = 4
        pw = W / npan
        for fl in range(nf):
            z = base + fl * fh
            for k in range(npan):
                col = tone(ecol, rng.uniform(0.88, 1.04))
                if k in (1, 2):
                    a = k * pw + (pw - 1.2) / 2
                    fe.wall(k * pw, (k + 1) * pw, z, z + fh, [(a, a + 1.2, z + S['sill'], z + S['sill'] + S['wh'])], ewall, col)
                    fe.window(a, a + 1.2, z + S['sill'], z + S['sill'] + S['wh'], rng, 2, ewall, col)
                    if rng.random() < 0.5:
                        fe.decal(a - 0.1, a + 1.3, z + S['sill'] - 0.8, z + S['sill'] - 0.02, rng.choice([0, 1, 3]))
                else:
                    fe.rect(k * pw, (k + 1) * pw, z, z + fh, 0, ewall, col)
                fe.seam_v(k * pw, z, z + fh, seam_col(rng))
                fe.seam_h(k * pw, (k + 1) * pw, z, seam_col(rng))
        for k in range(npan):               # потёки от парапета
            if rng.random() < 0.8:
                fe.decal(k * pw + 0.2, (k + 1) * pw - 0.2, top - rng.uniform(1.5, 3.0), top, rng.choice([0, 1, 3]))
    # --- парапет и кровля
    ph = 0.7 if P['kind'] == 9 else 0.25
    pcol = lin((0.70, 0.70, 0.68))
    for fe, ln in ((fs, L), (fy, L), (fa, W), (fb, W)):
        fe.rect(-0.0, ln, top, top + ph, 0.0, 'conc', pcol)
        fe.box(-0.12, ln + 0.12, top + ph, top + ph + 0.06, -0.3, 0.14, 'metal', WHITE, skip='')      # жестяной отлив парапета
        fe.rect(0, ln, top, top + ph, -0.25, 'conc', tone(pcol, 0.7), back=True)
        fe.box(-0.1, ln + 0.1, top - 0.12, top, 0, 0.10, 'conc', tone(pcol, 0.85), skip='k')     # карнизная полка
    for k in range(ns * nb):                # [SV] грязевые потёки под карнизом
        if rng.random() < 0.5:
            fs.decal(k * b + 0.3, (k + 1) * b - 0.3, top - 0.12 - rng.uniform(0.8, 1.8), top - 0.12, rng.choice([0, 1, 3]), a=0.8)
        if rng.random() < 0.6:
            fy.decal(k * b + 0.3, (k + 1) * b - 0.3, top - 0.12 - rng.uniform(0.8, 2.0), top - 0.12, rng.choice([0, 1, 3]))
    mb.quad([(0, y0, top + 0.05), (L, y0, top + 0.05), (L, y1, top + 0.05), (0, y1, top + 0.05)], UP, 'roof')
    # [ДОП] надстройки на кровле (с земли не видны): машинные помещения лифтов над лестничными клетками, вентшахты
    si = P['back'].find('S')
    for s in range(ns):
        us = (s * nb + si + 0.5) * b        # координата лестничной клетки вдоль дворового фасада
        if P['kind'] == 9:
            fy.box(us - 2.2, us + 2.2, top + 0.05, top + 2.7, -5.0, -0.6, 'conc', lin((0.66, 0.66, 0.64)), skip='b')
            fy.box(us - 2.35, us + 2.35, top + 2.7, top + 2.8, -5.15, -0.45, 'roof', WHITE, skip='b')
        for du in (-6.0, 6.0):
            fy.box(us + du - 0.5, us + du + 0.5, top + 0.05, top + 1.3, -7.0, -6.0, 'conc', lin((0.6, 0.6, 0.58)), skip='b')
            fy.box(us + du - 0.6, us + du + 0.6, top + 1.3, top + 1.38, -7.1, -5.9, 'metal', WHITE)
    # козырьки верхних лоджий/балконов
    for s in range(ns):
        for ch, u0, w in widths(P['front'], SL):
            if ch == 'L':
                fs.box(s * SL + u0, s * SL + u0 + w, top - 0.16, top - 0.02, -1.1, 0.22, 'conc', lin((0.7, 0.7, 0.68)), skip='k')
    # --- низ здания
    if P.get('shops') == '91':
        ground_91(fs, fy, fa, fb, L, W, b, nb, ns, base, an, P, rng)
    elif P['kind'] == 9 and P['shops']:
        ground_shops(fs, fy, fa, fb, L, W, b, nb, ns, base, an, P, rng)
    else:
        ground_res(fs, fy, fa, fb, L, W, b, nb, ns, base, P, rng)
    link(root.name + '_static', mb.mesh(root.name + '_static'), root)
    return root


def entrance(fy, us, b, rng, zc=2.75, kiosk=True):
    """[SV] Подъезд: бирюзовые боковые стенки, бетонный козырёк, металлическая дверь, ступени."""
    mint = tone(lin((0.42, 0.74, 0.68)), rng.uniform(0.85, 1.05))
    x0, x1 = us - 1.25, us + 1.25
    for a, c in ((x0 - 0.22, x0), (x1, x1 + 0.22)):
        fy.box(a, c, 0, zc, 0, 1.7, 'paint', mint, skip='kb')
    fy.box(x0 - 0.5, x1 + 0.5, zc, zc + 0.14, 0, 2.1, 'conc', lin((0.66, 0.66, 0.63)), skip='k')
    fy.decal(x0 - 0.3, x1 + 0.3, zc - 0.5, zc, 3, d=2.11)
    fy.rect(x0, x1, 0, zc, 0.3, 'paint', tone(mint, 0.8))
    fy.box(us - 0.65, us + 0.65, 0.3, 2.35, 0.3, 0.36, 'flat', lin((0.33, 0.30, 0.28)), skip='k')     # дверь
    fy.rect(us - 0.5, us + 0.5, 2.42, 2.68, 0.31, 'glass', WHITE, [(0, 0), (0.24, 0), (0.24, 0.1), (0, 0.1)])
    for k in range(2):                       # ступени
        fy.box(x0, x1, 0, 0.3 - k * 0.15, 0.3, 1.2 + k * 0.35, 'conc', lin((0.6, 0.6, 0.58)), skip='kb')
    if kiosk:                                # [SV] побелённая кирпичная вентшахта у подъезда (видна у двух подъездов; у остальных — [ДОП])
        fy.box(x1 + 0.9, x1 + 2.3, 0, 2.5, 0, 1.4, 'paint', lin((0.88, 0.88, 0.85)), skip='kb')
        fy.box(x1 + 0.8, x1 + 2.4, 2.5, 2.6, 0, 1.5, 'conc', lin((0.6, 0.6, 0.58)), skip='k')
        fy.rect(x1 + 1.2, x1 + 2.0, 1.7, 2.3, 1.41, 'flat', lin((0.18, 0.18, 0.18)))


def ground_shops(fs, fy, fa, fb, L, W, b, nb, ns, base, an, P, rng):
    """Первый этаж дома 89: витрины магазинов с улицы [SV], остекление и подъезды со двора [SV]."""
    zf0, zf1 = 3.1, 4.3                      # [SV] пояс вывесок; точные отметки — [ДОП]
    PR = an                                  # плоскость витрин вынесена на 1,5 м (ширина контура OSM 13,5 м минус корпус 12 м)
    # улица: цоколь, витрины, пояс вывесок
    fs.rect(0, L, 0, 0.35, PR, 'conc', lin((0.45, 0.45, 0.44)))
    brick = lin((0.78, 0.70, 0.58))
    ub = 9.4                                 # [SV] у юго-западного угла глухая стена с табличкой «89»
    fs.rect(0, ub, 0.35, zf0, PR, 'tile', brick)
    fs.rect(ub - 1.6, ub - 1.0, 1.9, 2.3, PR + 0.02, 'plate', WHITE, [(0.3, 0.0), (0.7, 0.0), (0.7, 0.125), (0.3, 0.125)])
    alu = lin((0.25, 0.26, 0.28))

    def strips(mat, u0, z0, z1, d, NS=8):    # лента-атлас: 8 полос по L/8, сложенных по вертикали
        for k in range(NS):
            a, c = max(u0, k * L / NS), (k + 1) * L / NS
            if c <= a:
                continue
            ua, v0, v1 = (a - k * L / NS) / (L / NS), 1 - (k + 1) / NS + 0.003, 1 - k / NS - 0.003
            fs.rect(a, c, z0, z1, d, mat, WHITE, [(ua, v0), (1, v0), (1, v1), (ua, v1)])
    # [SV] витрины: Пятёрочка, Магазин вкусной еды, Новосибирская птицефабрика, Сладкое желание, Red Service,
    # Krüger Haus, Цветы, Аптека от склада, Инструмент/Хозтовары — нарисованы в textures.py по панораме
    strips('shopfront', ub, 0.35, zf0, PR - 0.05)
    fs.box(ub - 0.04, ub + 0.04, 0.35, zf0, PR - 0.06, PR, 'flat', alu, skip='kbt')
    # короб пояса вывесок (цвета по длине дома) и лицевая лента с названиями
    bands = [(0.0, 53 / 131.7, (0.23, 0.69, 0.20)), (53 / 131.7, 105 / 131.7, (0.17, 0.17, 0.19)),
             (105 / 131.7, 121 / 131.7, (0.84, 0.17, 0.16)), (121 / 131.7, 1.0, (0.17, 0.17, 0.19))]
    for a, c, col in bands:
        fs.box(a * L, c * L, zf0, zf1, 0, PR + 0.12, 'flat', lin(col), skip='kt')
    strips('fascia', 0, zf0, zf1, PR + 0.13)
    fs.hor(0, L, zf1, 0, PR + 0.12, 1, 'roof')
    fs.side(0, 0, zf1, 0, PR, -1, 'tile', brick)
    fs.side(L, 0, zf1, 0, PR, 1, 'tile', brick)
    band = lin((0.80, 0.80, 0.78))           # [SV] светлый пояс мелкой плитки над первым этажом
    fs.rect(0, L, zf1, base, 0, 'tile', band)
    # двор: каменный цоколь, тёмное остекление, пояс плитки, подъезды
    si = P['back'].find('S')
    for s in range(ns):
        for k in range(nb):
            u = (s * nb + k) * b
            if k == si:
                fy.rect(u, u + b, 0, zf0, 0, 'paint', lin((0.8, 0.8, 0.78)))
                entrance(fy, u + b / 2, b, rng)
            else:
                fy.rect(u, u + b, 0, 1.0, 0.06, 'stone', tone(WHITE, rng.uniform(0.85, 1.05)))
                fy.hor(u, u + b, 1.0, 0, 0.06, 1, 'stone')
                fy.rect(u, u + b, 1.0, zf0, -0.08, 'flat', lin((0.10, 0.12, 0.13)))
                fy.rect(u, u + b, 1.0, zf0, -0.04, 'lglass')
                for x in (u, u + b / 2):
                    fy.box(x - 0.04, x + 0.04, 1.0, zf0, -0.08, 0, 'flat', alu, skip='kbt')
            fy.rect(u, u + b, zf0, base, 0.02, 'tile', tone(band, rng.uniform(0.9, 1.04)))
            fy.seam_v(u, zf0, base, seam_col(rng), d=0.025)
            if rng.random() < 0.5:
                fy.decal(u + 0.2, u + b - 0.2, zf0, base, rng.choice([0, 1, 3]), d=0.03, a=0.7)
    fy.rect(0, L, zf0 + 0.35, zf0 + 0.39, 0.03, 'flat', lin((0.12, 0.12, 0.12)))        # [SV] кабели вдоль пояса
    fy.rect(0, L, zf0 + 0.48, zf0 + 0.50, 0.03, 'flat', lin((0.15, 0.15, 0.15)))
    for fe in (fa, fb):                      # торцы: камень внизу, пояс плитки
        fe.rect(0, W, 0, zf0, 0.05, 'stone')
        fe.rect(0, W, zf0, base, 0.02, 'tile', band)
    fb.rect(W - 4.2, W - 0.8, zf0 + 0.3, zf0 + 1.0, 0.03, 'plate', WHITE, [(0.3, 0.0), (0.7, 0.0), (0.7, 0.125), (0.3, 0.125)])


def ground_91(fs, fy, fa, fb, L, W, b, nb, ns, base, an, P, rng):
    """[SV] Пристроенный первый этаж дома 91: слева белый профлист с красными полосами («Магнит», панорама 2021 г.), дальше зелёный пояс,
    синий пояс и витрины «Ленты», у северо-восточного угла — глухая щебёночная стена с узкими окнами под потолком. Границы — по углам на панорамах, ±2 м."""
    PR, z1, zt = an, 3.95, 4.42
    RED, GREEN, BLUE = lin((0.74, 0.16, 0.18)), lin((0.18, 0.66, 0.27)), lin((0.09, 0.15, 0.74))
    PW, alu = lin((0.93, 0.93, 0.92)), lin((0.86, 0.87, 0.88))
    brown = lin((1.0, 0.89, 0.79))
    UV = lambda x0, y0, x1, y1: [(x0 / 1024 + .002, 1 - y1 / 1024 + .002), (x1 / 1024 - .002, 1 - y1 / 1024 + .002), (x1 / 1024 - .002, 1 - y0 / 1024 - .002), (x0 / 1024 + .002, 1 - y0 / 1024 - .002)]
    # профлист и цоколь
    for a, c, col in ((0, 53.5, RED), (53.5, 80, GREEN)):
        fs.rect(a, c, 0, 0.3, PR + 0.03, 'conc', lin((0.55, 0.55, 0.54)))
        fs.rect(a, c, 0.3, 0.75, PR + 0.02, 'flat', col)
        fs.rect(a, c, 0.75, 3.2, PR, 'flat', PW)
        k = a + 0.25
        while k < c - 0.1:                                    # гофр профлиста
            fs.box(k, k + 0.11, 0.75, 3.2, PR, PR + 0.035, 'flat', tone(PW, 0.93), skip='ktb')
            k += 0.5
        fs.box(a, c, 3.2, z1, PR - 0.05, PR + 0.12, 'flat', col, skip='k')
    # «Лента»: синий пояс, витрины с белыми рамами
    fs.box(80, L, 3.05, z1, PR - 0.05, PR + 0.15, 'flat', BLUE, skip='k')
    fs.rect(80, 110, 0, 0.55, PR, 'conc', lin((0.62, 0.62, 0.60)))
    for k in range(4):
        fs.rect(80 + 7.5 * k, 87.5 + 7.5 * k, 0.55, 3.05, PR - 0.10, 'plate', (0.6, 0.6, 0.6), UV(0, 512, 1024, 896))
    fs.rect(80, 110, 0.55, 3.05, PR - 0.06, 'lglass')
    for k in range(21):
        x = 80 + 1.5 * k
        fs.box(x - 0.04, x + 0.04, 0.55, 3.05, PR - 0.10, PR, 'flat', alu, skip='kbt')
    fs.box(80, 110, 2.3, 2.37, PR - 0.10, PR, 'flat', alu, skip='k')
    fs.box(80, 110, 0.55, 0.62, PR - 0.10, PR + 0.03, 'flat', alu, skip='k')
    fs.rect(110, 115, 0.45, 3.05, PR + 0.03, 'flat', PW)
    fs.rect(112.9, 114.7, 0.5, 3.0, PR + 0.05, 'plate', WHITE, UV(0, 128, 256, 512))
    fs.rect(110, 115, 0, 0.45, PR + 0.03, 'conc', lin((0.6, 0.6, 0.58)))
    # вход в магазин: ступени, козырёк
    fs.box(101, 107, 0, 0.45, PR, PR + 1.5, 'conc', lin((0.62, 0.62, 0.6)), skip='kb')
    fs.box(101.6, 106.4, 0, 0.22, PR + 1.5, PR + 1.9, 'conc', lin((0.6, 0.6, 0.58)), skip='kb')
    fs.box(100.7, 107.3, 2.86, 3.04, PR, PR + 1.7, 'flat', BLUE, skip='k')
    for x in (103.05, 104.55):
        fs.box(x, x + 1.35, 0.5, 2.6, PR - 0.02, PR + 0.02, 'flat', alu, skip='k')
        fs.rect(x + 0.1, x + 1.25, 0.7, 2.5, PR + 0.03, 'flat', lin((0.16, 0.19, 0.22)))
    # глухая стена у угла
    ops = [(116.4 + 2.95 * k, 118.0 + 2.95 * k, 2.2, 2.85) for k in range(5)]
    fs.wall(115, L, 0, 3.05, ops, 'peb', brown, d=PR)
    for a, c, e, g in ops:
        fs.window(a, c, e, g, rng, 2, 'peb', brown, d=PR, lit=0.3)
    # наклонная металлическая кровля пристройки, пояс до жилых этажей
    fs.mb.quad([fs.p(0, z1, PR + 0.15), fs.p(L, z1, PR + 0.15), fs.p(L, zt, 0.24), fs.p(0, zt, 0.24)], fs.n + UP, 'flat', lin((0.86, 0.88, 0.90)))
    fs.rect(0, L, z1, base, 0.0, 'paint', P['front_S']['wcol'])
    fs.side(0, 0, z1, 0, PR, -1, 'flat', PW)
    fs.side(L, 0, z1, 0, PR, 1, 'peb', brown)
    for u, sg in ((0, -1), (L, 1)):
        fs.mb.quad([fs.p(u, z1, 0), fs.p(u, z1, PR + 0.15), fs.p(u, zt, 0.24), fs.p(u, zt, 0)], fs.u * sg, 'flat', PW)
    # вывески
    def board(a, c, e, g, d, uv):
        fs.box(a, c, e, g, d - 0.12, d, 'flat', PW, skip='k')
        fs.rect(a + 0.02, c - 0.02, e + 0.02, g - 0.02, d + 0.01, 'plate', WHITE, UV(*uv))
    board(8.6, 13.2, 3.1, 4.25, PR + 0.32, (0, 0, 512, 128))
    board(101.6, 106.4, 3.08, 4.28, PR + 0.34, (512, 0, 1024, 128))
    # крыльцо с навесом у юго-западного угла
    fs.box(0.2, 4.2, 2.7, 3.05, PR, PR + 1.7, 'conc', lin((0.80, 0.80, 0.78)), skip='k')
    for x in (0.3, 3.8):
        fs.box(x, x + 0.3, 0, 2.7, PR + 1.3, PR + 1.6, 'conc', lin((0.80, 0.80, 0.78)), skip='kbt')
    fs.box(0.2, 4.2, 0, 0.3, PR, PR + 1.7, 'conc', lin((0.6, 0.6, 0.58)), skip='kb')
    fs.box(1.3, 3.1, 0.3, 2.45, PR, PR + 0.06, 'flat', lin((0.90, 0.90, 0.89)), skip='k')
    fs.rect(2.17, 2.23, 0.3, 2.45, PR + 0.07, 'flat', lin((0.45, 0.45, 0.45)))
    # двор: щебёночный цоколь, окна подсобок, подъезды
    si = P['back'].find('S')
    pw = lin((0.95, 0.85, 0.76))
    for s in range(ns):
        for k in range(nb):
            u = (s * nb + k) * b
            if k == si:
                fy.rect(u, u + b, 0, base, 0, 'paint', lin((0.80, 0.79, 0.76)))
                entrance(fy, u + b / 2, b, rng, kiosk=False)
            else:
                fy.wall(u, u + b, 0, 3.6, [(u + 0.7, u + b - 0.7, 1.5, 2.9)], 'peb', pw)
                fy.window(u + 0.7, u + b - 0.7, 1.5, 2.9, rng, 2, 'peb', pw)
                fy.rect(u, u + b, 3.6, base, 0, 'conc', lin((0.72, 0.71, 0.68)))
            fy.seam_v(u, 0, base, seam_col(rng))
    # торцы
    for fe in (fa, fb):
        fe.rect(0, W, 0, 3.6, 0.03, 'peb', pw)
        fe.rect(0, W, 3.6, base, 0.03, 'conc', lin((0.72, 0.71, 0.68)))
    BLK = lin((0.14, 0.13, 0.13))                             # [SV] вход в клуб «Цитадель Силы» в юго-западном торце, у двора
    fa.box(0.3, 5.4, 0, 3.5, 0.03, 0.12, 'flat', BLK, skip='kb')
    fa.box(0.95, 4.75, 0.05, 3.1, 0.12, 0.18, 'flat', lin((0.80, 0.16, 0.18)), skip='kb')
    fa.rect(1.1, 4.6, 0.1, 3.0, 0.19, 'plate', WHITE, UV(256, 128, 640, 512))
    fb.rect(W - 2.2, W - 1.0, 4.9, 5.6, 0.03, 'plate', WHITE, UV(640, 128, 768, 256))


def ground_res(fs, fy, fa, fb, L, W, b, nb, ns, base, P, rng):
    """Жилой первый этаж (дом 91 и пятиэтажки): цоколь и подъезды. Сторона подъездов — см. BUILD."""
    pc = lin((0.42, 0.42, 0.41))
    for fe, ln in ((fs, L), (fy, L), (fa, W), (fb, W)):
        fe.rect(0, ln, 0, base, 0.04, 'conc', pc)
        fe.hor(0, ln, base, 0, 0.04, 1, 'conc', pc)
    nine = P['kind'] == 9
    ent_face, pat = (fy, P['back']) if nine else (fs, P['front'])
    si = pat.find('S')
    b = (L / ns) / len(pat)
    nb = len(pat)
    for s in range(ns):
        us = (s * nb + si + 0.5) * b
        entrance(ent_face, us, b, rng, zc=base + 1.9, kiosk=False)


# ---------------------------------------------------------------- сцена, рендер, экспорт
def clear():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def environment():
    sc = bpy.context.scene
    w = bpy.data.worlds.new('sky')
    sc.world = w
    w.use_nodes = True
    nt = w.node_tree
    bg = nt.nodes['Background']
    sky = nt.nodes.new('ShaderNodeTexSky')
    for t in ('MULTIPLE_SCATTERING', 'SINGLE_SCATTERING', 'NISHITA', 'HOSEK_WILKIE'):
        try:
            sky.sky_type = t
            break
        except Exception:
            pass
    try:
        sky.sun_elevation = math.radians(38)
        sky.sun_rotation = math.radians(200)      # солнце с юга-юго-запада, как на панорамах улицы
        sky.sun_intensity = 1.0
    except Exception:
        pass
    nt.links.new(sky.outputs[0], bg.inputs[0])
    bg.inputs[1].default_value = 0.11
    # земля (только для рендера, в GLB не идёт)
    me = bpy.data.meshes.new('ground')
    me.from_pydata([(-400, -300, -0.02), (500, -300, -0.02), (500, 450, -0.02), (-400, 450, -0.02)], [], [(0, 1, 2, 3)])
    g = bpy.data.objects.new('ground_render_only', me)
    m = bpy.data.materials.new('asphalt')
    m.use_nodes = True
    bs = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    bs.inputs['Base Color'].default_value = (0.13, 0.13, 0.13, 1)
    bs.inputs['Roughness'].default_value = 0.9
    me.materials.append(m)
    sc.collection.objects.link(g)
    return g


# камеры: (имя, позиция x,y,z, цель x,y,z, фокусное мм). Первые четыре стоят в точках панорам Street View.
CAMS = [
    ('08_91_street', (125.0, 69.0, 2.5), (100.0, 100.0, 14.0), 17),
    ('09_91_ne', (206.0, 134.0, 2.5), (186.0, 156.0, 8.0), 15),
    ('10_91_sw', (68.0, 88.0, 2.5), (84.0, 100.0, 7.0), 14),
    ('11_91_yard', (61.0, 111.0, 2.5), (120.0, 135.0, 12.0), 16),
    ('01_street_front', (23.0, 10.0, 2.5), (5.0, 45.0, 13.0), 14),
    ('02_street_along', (55.6, 35.5, 2.5), (-10.0, 20.0, 12.0), 16),
    ('03_yard', (1.6, 51.1, 2.5), (30.0, 62.0, 9.0), 13),
    ('04_yard_entrance', (-38.0, 26.3, 2.5), (-20.0, 28.0, 4.0), 16),
    ('05_end_ne', (60.5, 92.5, 2.5), (62.0, 76.0, 13.0), 13),
    ('06_aerial', (120.0, -90.0, 110.0), (10.0, 60.0, 5.0), 28),
    ('07_closeup', (14.0, 18.0, 9.0), (6.0, 33.0, 12.0), 28),
]


def render(only=None):
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    sc.cycles.samples = 48
    try:
        sc.cycles.use_denoising = True
    except Exception:
        pass
    sc.render.resolution_x, sc.render.resolution_y = 1280, 800
    sc.view_settings.view_transform = 'Standard'
    sc.view_settings.exposure = 0.0
    cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam'))
    sc.collection.objects.link(cam)
    sc.camera = cam
    cam.data.clip_end = 2000
    for name, pos, tgt, fl in CAMS:
        if only and not any(o in name for o in only):
            continue
        cam.location = pos
        d = Vector(tgt) - Vector(pos)
        cam.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()
        cam.data.lens = fl
        sc.render.filepath = os.path.join(HERE, 'renders', name + '.png')
        bpy.ops.render.render(write_still=True)
        print('rendered', name)
    bpy.data.objects.remove(cam)


def main():
    clear()
    roots = [build(k) for k in ('89', '91', '87', '87/1', '91/1')]
    tris = sum(len(o.data.polygons) * 2 for o in bpy.data.objects if o.type == 'MESH')
    print('objects', len(bpy.data.objects), 'triangles(with instances)', tris)
    # GLB: только здания
    for o in bpy.data.objects:
        o.select_set(True)
    bpy.ops.export_scene.gltf(filepath=os.path.join(HERE, 'dk89.glb'), export_format='GLB', use_selection=True,
                              export_apply=False, export_yup=True, export_gpu_instances=True,
                              export_vertex_color='MATERIAL', export_image_format='AUTO', export_extras=True)
    g = environment()
    bpy.ops.file.pack_all()
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(HERE, 'dk89.blend'))
    if '--render' in ARGS:
        i = ARGS.index('--render')
        render(ARGS[i + 1:] or None)


if __name__ == '__main__':
    main()
