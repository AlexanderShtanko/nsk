"""Процедурные текстуры для модели домов на ул. Дуси Ковальчук (numpy + PIL).

Все текстуры бесшовные (шум строится через FFT, поэтому периодичен).
Запуск:  python3 textures.py   ->  tex/*.jpg, tex/*.png
Цвета и фактуры подобраны по панорамам Google Street View (см. README.md);
сами фотографии в текстуры НЕ входят.
"""
import os
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'tex')
N = 512
rs = np.random.RandomState(89)


def fnoise(n, beta, seed):
    """Периодический шум со спектром 1/f^beta, нормирован в 0..1."""
    r = np.random.RandomState(seed)
    f = np.fft.fftfreq(n)
    fx, fy = np.meshgrid(f, f)
    k = np.sqrt(fx * fx + fy * fy)
    k[0, 0] = 1
    spec = (r.normal(size=(n, n)) + 1j * r.normal(size=(n, n))) / k ** beta
    spec[0, 0] = 0
    a = np.real(np.fft.ifft2(spec))
    a -= a.min()
    return a / a.max()


def blur(a, s):
    """Периодическое гауссово размытие через FFT."""
    n = a.shape[0]
    f = np.fft.fftfreq(n)
    fx, fy = np.meshgrid(f, f)
    g = np.exp(-2 * (np.pi * s) ** 2 * (fx * fx + fy * fy))
    return np.real(np.fft.ifft2(np.fft.fft2(a) * g))


def normal_from_height(h, strength):
    dx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * strength
    dy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * strength
    nz = np.ones_like(h)
    l = np.sqrt(dx * dx + dy * dy + nz * nz)
    n = np.stack([-dx / l, dy / l, nz / l], -1)
    return ((n * 0.5 + 0.5) * 255).clip(0, 255).astype(np.uint8)


def save(name, rgb, q=88):
    a = (np.clip(rgb, 0, 1) * 255).astype(np.uint8) if rgb.dtype != np.uint8 else rgb
    Image.fromarray(a).save(os.path.join(OUT, name), quality=q)


def pebble():
    """Панель с «щебёночной» фактурой (серый бетон с обнажённым заполнителем)."""
    st = fnoise(N, 0.2, 1)
    st = blur(st, 1.1)
    st = (st - st.mean()) / st.std()
    stones = np.clip(st * 0.9, -1.6, 1.6)
    big = fnoise(N, 2.2, 2) - 0.5
    tint = fnoise(N, 0.6, 3)
    base = np.array([0.50, 0.49, 0.46])
    c = base[None, None, :] * (1 + 0.20 * stones[..., None] + 0.22 * big[..., None])
    warm = np.array([0.06, 0.03, -0.03])
    c += (blur(tint, 1.5)[..., None] - 0.5) * warm * 2.2
    save('peb.jpg', c)
    save('peb_n.jpg', normal_from_height(stones, 1.6), 90)


def tile():
    """Мелкая облицовочная плитка «ириска» 48 мм: 32 плитки на 1,5 м."""
    P = 16
    yy, xx = np.mgrid[0:N, 0:N]
    gx, gy = xx % P, yy % P
    grout = ((gx < 2) | (gy < 2)).astype(float)
    tid = (yy // P) * 64 + (xx // P)
    r = np.random.RandomState(5)
    tone = r.normal(0, 0.035, 64 * 64)[tid]
    hue = r.normal(0, 0.012, 64 * 64)[tid]
    miss = (r.rand(64 * 64) < 0.003)[tid]
    c = np.empty((N, N, 3))
    c[..., 0] = 0.86 + tone + hue
    c[..., 1] = 0.86 + tone
    c[..., 2] = 0.84 + tone - hue * 2
    cement = np.array([0.66, 0.64, 0.60])
    c[miss] = cement
    c[grout > 0] = c[grout > 0] * 0.25 + np.array([0.60, 0.59, 0.56]) * 0.75
    dirt = fnoise(N, 2.0, 6)
    c *= (0.90 + 0.14 * dirt)[..., None]
    save('tile.jpg', c)
    h = 1 - grout
    h[miss] = 0.3
    save('tile_n.jpg', normal_from_height(blur(h, 0.7), 2.2), 90)


def concrete():
    a = fnoise(N, 1.8, 11)
    b = fnoise(N, 0.6, 12)
    pores = (blur(fnoise(N, 0.0, 13), 0.8) > 0.62).astype(float)
    v = 0.56 + 0.20 * (a - 0.5) + 0.07 * (b - 0.5) - 0.10 * pores
    c = np.stack([v * 1.0, v * 0.99, v * 0.96], -1)
    save('conc.jpg', c)
    save('conc_n.jpg', normal_from_height(blur(b, 1.0) - pores * 0.4, 1.2), 90)


def stone():
    """Цоколь первого этажа: облицовка колотым камнем на растворе."""
    n = 256
    r = np.random.RandomState(21)
    pts = r.rand(110, 2) * n
    col = r.rand(110)
    yy, xx = np.mgrid[0:n, 0:n]
    d1 = np.full((n, n), 1e9)
    d2 = np.full((n, n), 1e9)
    idx = np.zeros((n, n), int)
    for i, (px, py) in enumerate(pts):
        dx = np.abs(xx - px)
        dx = np.minimum(dx, n - dx)
        dy = np.abs(yy - py)
        dy = np.minimum(dy, n - dy)
        d = np.hypot(dx, dy)
        m = d < d1
        d2 = np.where(m, d1, np.minimum(d2, d))
        idx = np.where(m, i, idx)
        d1 = np.where(m, d, d1)
    edge = np.clip((d2 - d1) / 3.0, 0, 1)
    v = (0.24 + 0.22 * col[idx]) * (0.55 + 0.45 * edge)
    c = np.stack([v * 1.08, v * 0.98, v * 0.88], -1)
    c = c * (1 - (edge < 0.25)[..., None] * 0.0) + (edge < 0.3)[..., None] * 0.10
    im = Image.fromarray((np.clip(c, 0, 1) * 255).astype(np.uint8)).resize((N, N), Image.LANCZOS)
    c = np.asarray(im) / 255.0
    c *= (0.85 + 0.3 * fnoise(N, 0.8, 22))[..., None]
    save('stone.jpg', c)
    h = np.asarray(Image.fromarray((edge * 255).astype(np.uint8)).resize((N, N), Image.LANCZOS)) / 255.0
    save('stone_n.jpg', normal_from_height(h + 0.3 * fnoise(N, 0.5, 23), 3.0), 90)


def roofing():
    a = fnoise(N, 1.6, 31)
    b = fnoise(N, 0.3, 32)
    v = 0.13 + 0.07 * (a - 0.5) + 0.04 * (b - 0.5)
    c = np.stack([v, v, v * 1.05], -1)
    # заплатки рубероида
    r = np.random.RandomState(33)
    for _ in range(9):
        x, y, w, h = r.randint(0, N), r.randint(0, N), r.randint(40, 130), r.randint(25, 70)
        ys = (np.arange(y, y + h) % N)[:, None]
        xs = (np.arange(x, x + w) % N)[None, :]
        c[ys, xs] *= r.uniform(0.7, 1.5)
    save('roof.jpg', c)


def paint():
    """Гладкая окрашенная панель с облупившейся краской (лестничные клетки, входы)."""
    a = fnoise(N, 1.3, 41)
    peel = blur((fnoise(N, 1.9, 42) > 0.80).astype(float), 1.0)
    v = 0.90 + 0.08 * (a - 0.5)
    c = np.stack([v, v, v * 0.985], -1)
    under = np.array([0.55, 0.54, 0.50])
    c = c * (1 - peel[..., None]) + under * peel[..., None]
    c *= (0.92 + 0.12 * fnoise(N, 2.2, 43))[..., None]
    save('paint.jpg', c)


def ribbed():
    """Ребристый экран ограждения лоджий (вертикальный профиль), серый, с потёками."""
    yy, xx = np.mgrid[0:N, 0:N]
    rib = 0.5 + 0.5 * np.cos(xx * 2 * np.pi / 16)
    a = fnoise(N, 1.8, 71)
    streak = blur(fnoise(N, 1.2, 72), 0.1)
    streak = np.repeat(streak[:1, :], N, 0) * 0.5 + streak * 0.5
    v = 0.70 + 0.10 * (rib - 0.5) + 0.14 * (a - 0.5) - 0.16 * (streak - 0.5)
    c = np.stack([v, v, v], -1)
    save('rib.jpg', c)
    save('rib_n.jpg', normal_from_height(rib, 2.5), 90)


def glass_atlas():
    """Атлас 4x4 «окно с улицы»: тёмное стекло, тюль, шторы, жалюзи."""
    C = 128
    im = Image.new('RGB', (N, N))
    r = np.random.RandomState(51)
    for j in range(4):
        for i in range(4):
            cell = Image.new('RGB', (C, C))
            d = ImageDraw.Draw(cell)
            for y in range(C):
                t = y / C
                d.line([(0, y), (C, y)], fill=(int(96 - 40 * t), int(108 - 44 * t), int(122 - 46 * t)))
            k = (i + j * 4) % 8
            if k in (0, 1, 4, 5):
                tw = r.randint(110, 190)
                o = Image.new('RGB', (C, C), (226, 226, 220))
                m = Image.new('L', (C, C), 0)
                md = ImageDraw.Draw(m)
                for x in range(0, C, 5):
                    md.rectangle([x, 0, x + 2, C], fill=int(tw + 40 * np.sin(x * 0.7)))
                cell = Image.composite(o, cell, m)
            if k in (1, 2, 6):
                colr = [(120, 84, 60), (88, 96, 120), (150, 130, 96), (96, 60, 60)][r.randint(4)]
                w = r.randint(18, 40)
                d = ImageDraw.Draw(cell)
                d.rectangle([0, 0, w, C], fill=colr)
                if r.rand() < 0.6:
                    d.rectangle([C - w, 0, C, C], fill=colr)
            if k == 3:
                d = ImageDraw.Draw(cell)
                for y in range(4, C, 6):
                    d.line([(0, y), (C, y)], fill=(170, 168, 160), width=3)
            if k == 7:
                d = ImageDraw.Draw(cell)
                d.rectangle([0, C - 26, C, C], fill=(40, 60, 36))
                for x in range(8, C, 22):
                    d.ellipse([x, C - 44, x + 18, C - 20], fill=(52, 84, 44))
            im.paste(cell, (i * C, j * C))
    im = im.filter(ImageFilter.GaussianBlur(0.6))
    im.save(os.path.join(OUT, 'glass.jpg'), quality=88)


def decals():
    """Атлас потёков 4 столбца (RGBA): грязь под отливами, ржавчина под балконами."""
    W, H = 256, 256
    a = np.zeros((H, W, 4))
    yy = np.linspace(0, 1, H)[:, None]
    for k in range(4):
        r = np.random.RandomState(60 + k)
        x = np.linspace(0, 1, 64)[None, :]
        al = np.zeros((H, 64))
        for _ in range(7):
            cx, w, ln = r.uniform(0.12, 0.88), r.uniform(0.02, 0.09), r.uniform(0.35, 1.0)
            al += np.exp(-((x - cx) / w) ** 2) * np.clip(1 - yy / ln, 0, 1) ** 1.4 * r.uniform(0.3, 0.8)
        al *= np.clip(np.sin(np.pi * x) * 3, 0, 1)
        al = np.clip(al, 0, 0.85)
        colr = [(0.16, 0.15, 0.13), (0.20, 0.18, 0.15), (0.42, 0.22, 0.10), (0.14, 0.14, 0.13)][k]
        a[:, k * 64:(k + 1) * 64, :3] = colr
        a[:, k * 64:(k + 1) * 64, 3] = al
    Image.fromarray((a * 255).astype(np.uint8), 'RGBA').save(os.path.join(OUT, 'decal.png'))


def signs():
    """Табличка «89» (нижняя строка атласа) и вывески дома 91; надписи набраны обычным шрифтом, логотипы не копируются."""
    im = Image.new('RGB', (N * 2, N * 2), (236, 236, 240))
    d = ImageDraw.Draw(im)
    t = lambda x, y, s, size, fill, fp=FB: d.text((x, y), s, font=ImageFont.truetype(fp, size), fill=fill, anchor='mm')
    t(N, 7 * 128 + 64, '89', 80, (40, 60, 130))
    d.rectangle((0, 0, 511, 127), fill=(200, 38, 40)); d.rectangle((8, 8, 503, 119), fill=(238, 232, 226)); t(256, 66, 'МАГНИТ', 92, (200, 38, 40))
    d.rectangle((512, 0, 1023, 127), fill=(22, 38, 190)); t(768, 38, 'СУПЕРМАРКЕТ', 40, (240, 242, 250)); t(768, 90, 'ЛЕНТА', 62, (250, 196, 40))
    d.rectangle((0, 128, 255, 511), fill=(240, 240, 232)); d.rectangle((0, 128, 255, 180), fill=(22, 38, 190)); t(128, 154, 'ЛЕНТА', 34, (250, 196, 40))     # плакат у входа
    for x, y, r, c in ((90, 270, 48, (244, 170, 40)), (170, 330, 40, (232, 120, 40)), (110, 420, 60, (120, 176, 60)), (200, 440, 34, (214, 60, 50))): d.ellipse((x - r, y - r, x + r, y + r), fill=c)
    d.rectangle((256, 128, 639, 511), fill=(40, 24, 24))                                                                                                   # двери клуба «Цитадель Силы»
    for x0, y0, x1, y1 in ((268, 140, 442, 210), (454, 140, 628, 210), (268, 222, 442, 500), (454, 222, 508, 500), (518, 222, 628, 500)): d.rectangle((x0, y0, x1, y1), fill=(206, 54, 62))
    d.polygon([(320, 260), (390, 260), (390, 330), (355, 372), (320, 330)], fill=(240, 236, 232)); t(355, 300, 'ЦС', 38, (206, 54, 62)); t(355, 404, 'ЦИТАДЕЛЬ', 27, (250, 246, 244)); t(355, 436, 'СИЛЫ', 27, (250, 246, 244)); t(541, 176, 'СПОРТИВНЫЙ КЛУБ', 16, (250, 246, 244))
    d.rectangle((0, 512, 1023, 895), fill=(104, 100, 92)); d.rectangle((0, 512, 1023, 590), fill=(84, 84, 82))                                               # зал магазина за витриной [ДОП]
    for x in range(30, 1000, 128): d.rectangle((x, 540, x + 84, 550), fill=(255, 250, 235))
    q = np.random.default_rng(5)
    for y in range(620, 860, 48):
        d.rectangle((0, y + 38, 1023, y + 44), fill=(150, 146, 138))
        x = 6
        while x < 1010:
            w = int(q.integers(10, 26)); h = int(q.integers(18, 36)); d.rectangle((x, y + 38 - h, x + w, y + 38), fill=tuple(int(v) for v in q.integers(50, 190, 3))); x += w + int(q.integers(2, 8))
    d.rectangle((640, 128, 767, 255), fill=(244, 244, 246)); t(704, 192, '91', 80, (40, 60, 130))
    im.save(os.path.join(OUT, 'signs.jpg'), quality=90)


# ---------------------------------------------------------------- первый этаж дома 89: вывески и витрины
FB = '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
FS = '/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf'
FI = '/usr/share/fonts/truetype/freefont/FreeSerifBoldItalic.ttf'
FR = '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'
SL = 131.7          # длина уличного фасада, м
PM = 120            # пикселей на метр при рисовании
NSTRIP = 8          # лента режется на 8 полос и складывается в атлас
GREEN, GRAPH, RED = (58, 176, 52), (43, 44, 48), (214, 44, 42)
# [SV] магазины по длине фасада с ЮЗ на СВ (метры; границы оценены по панораме с точностью ~1-2 м)
SHOPS = [(0, 53, 'pyat'), (53, 62, 'eda'), (62, 70, 'ptica'), (70, 74, 'none'), (74, 80, 'sweet'),
         (80, 85, 'service'), (85, 92, 'kruger'), (92, 98, 'flowers'), (98, 105, 'apteka'),
         (105, 121, 'tools'), (121, SL, 'dark')]


def _txt(d, x, y, t, fp, size, fill, anchor='mm', stroke=0, sfill=None):
    d.text((x, y), t, font=ImageFont.truetype(fp, int(size)), fill=fill, anchor=anchor, stroke_width=stroke, stroke_fill=sfill)


def _five(d, cx, cy, r):
    """Круглая эмблема-«пятёрка»: красный круг, белая цифра (упрощённая перерисовка)."""
    d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=(226, 40, 40), outline=(255, 255, 255), width=max(2, r // 9))
    _txt(d, cx, cy, '5', FB, r * 1.35, (255, 255, 255))


def _cross(d, cx, cy, r, col=(40, 170, 80)):
    d.rectangle([cx - r, cy - r / 3, cx + r, cy + r / 3], fill=col)
    d.rectangle([cx - r / 3, cy - r, cx + r / 3, cy + r], fill=col)


def _atlas(im, name, w, h, q=88):
    """Длинную ленту режем на NSTRIP полос и складываем одну над другой."""
    sw = im.width // NSTRIP
    out = Image.new('RGB', (sw, im.height * NSTRIP))
    for k in range(NSTRIP):
        out.paste(im.crop((k * sw, 0, (k + 1) * sw, im.height)), (0, k * im.height))
    out.resize((w, h), Image.LANCZOS).save(os.path.join(OUT, name), quality=q)


def fascia():
    """[SV] Пояс вывесок дома 89. Названия, цвета и порядок — как на панораме; шрифты и эмблемы перерисованы упрощённо."""
    H = int(1.2 * PM)
    W = int(SL * PM) // NSTRIP * NSTRIP
    im = Image.new('RGB', (W, H), GRAPH)
    d = ImageDraw.Draw(im)
    X = lambda m: int(m / SL * W)
    cy = H // 2
    d.rectangle([0, 0, X(53), H], fill=GREEN)
    d.rectangle([X(105), 0, X(121), H], fill=RED)
    for m in (53, 62, 74, 80, 85, 92, 98, 105, 121):          # стыки панелей
        d.line([X(m), 0, X(m), H], fill=(20, 20, 22), width=3)
    for m in np.arange(1.5, 53, 3.0):                          # кассеты зелёного пояса
        d.line([X(m), 0, X(m), H], fill=(50, 160, 46), width=2)
    # Пятёрочка
    _five(d, X(30.6), cy, 46)
    _txt(d, X(31.3), cy, 'Пятёрочка', FB, 74, (255, 255, 255), 'lm')
    d.rectangle([X(23.8), cy - 34, X(28.6), cy + 34], fill=(240, 240, 232))   # рекламный баннер рядом с вывеской
    d.rectangle([X(24.0), cy - 30, X(25.6), cy + 30], fill=(120, 150, 70))
    _five(d, X(28.0), cy, 22)
    _five(d, X(50.6), cy, 50)                                  # над входом
    # Магазин вкусной еды
    x = X(54.2)
    d.polygon([(x, cy - 44), (x + 78, cy - 44), (x + 78, cy + 22), (x + 39, cy + 48), (x, cy + 22)], fill=(28, 28, 30), outline=(235, 235, 235))
    d.ellipse([x + 26, cy - 38, x + 52, cy - 12], fill=(214, 44, 42))
    _txt(d, x + 39, cy + 2, 'ТОРГОВАЯ', FB, 13, (240, 240, 240)); _txt(d, x + 39, cy + 18, 'ПЛОЩАДЬ', FB, 13, (240, 240, 240))
    _txt(d, X(55.2), cy - 20, 'МАГАЗИН', FB, 36, (245, 245, 245), 'lm')
    _txt(d, X(55.2), cy + 22, 'ВКУСНОЙ ЕДЫ', FB, 36, (245, 245, 245), 'lm')
    # Новосибирская птицефабрика
    cx = X(63.4)
    d.ellipse([cx - 46, cy - 46, cx + 46, cy + 46], fill=(226, 40, 40), outline=(255, 255, 255), width=4)
    d.ellipse([cx - 20, cy - 12, cx + 22, cy + 28], fill=(255, 255, 255)); d.ellipse([cx - 2, cy - 30, cx + 22, cy - 6], fill=(255, 255, 255))
    d.polygon([(cx + 20, cy - 20), (cx + 34, cy - 16), (cx + 20, cy - 12)], fill=(255, 255, 255))
    _txt(d, X(64.0), cy - 16, 'Новосибирская', FB, 34, (245, 245, 245), 'lm')
    _txt(d, X(64.0), cy + 22, 'птицефабрика', FB, 28, (245, 245, 245), 'lm')
    # Сладкое желание
    _txt(d, X(77.0), cy, 'Сладкое желание', FI, 58, (236, 72, 150), 'mm', 4, (255, 255, 255))
    for k in (-1, 0, 1):
        d.ellipse([X(74.55) + k * 20 - 10, cy - 26 - abs(k) * 6, X(74.55) + k * 20 + 10, cy - 6 - abs(k) * 6], fill=(236, 72, 150), outline=(255, 255, 255), width=2)
    # Red Service
    d.rectangle([X(81.0), cy - 44, X(81.0) + 46, cy - 6], fill=(214, 44, 42)); _txt(d, X(81.0) + 23, cy - 25, 'Red', FB, 20, (255, 255, 255))
    _txt(d, X(81.0) + 54, cy - 25, 'Service', FB, 32, (245, 245, 245), 'lm')
    _txt(d, X(81.0), cy + 26, 'Сервисный центр', FR, 26, (235, 235, 235), 'lm')
    # Krüger Haus
    _txt(d, X(88.5), cy, 'Krüger Haus', FS, 70, (250, 250, 250))
    # Цветы · БукетОпт
    _txt(d, X(92.4), cy, 'ЦВЕТЫ', FB, 54, (250, 214, 40), 'lm')
    cx = X(95.25)
    for a in range(6):
        d.ellipse([cx + 20 * np.cos(a) - 14, cy + 20 * np.sin(a) - 14, cx + 20 * np.cos(a) + 14, cy + 20 * np.sin(a) + 14], fill=(226, 50, 60))
    d.ellipse([cx - 12, cy - 12, cx + 12, cy + 12], fill=(250, 214, 40))
    d.rectangle([X(95.7), cy - 30, X(97.85), cy + 18], fill=(60, 160, 60)); _txt(d, X(96.78), cy - 6, 'БУКЕТ ОПТ', FB, 30, (250, 220, 60))
    _txt(d, X(96.78), cy + 36, 'ЦВЕТОЧНАЯ БАЗА', FB, 15, (230, 230, 230))
    # Аптека от склада
    _cross(d, X(98.7), cy, 30)
    _txt(d, X(99.2), cy, 'АПТЕКА ОТ СКЛАДА', FB, 50, (250, 250, 250), 'lm')
    # Инструмент · Хозтовары
    _five(d, X(106.2), cy, 44)
    _txt(d, X(107.0), cy, 'ИНСТРУМЕНТ', FB, 54, (255, 255, 255), 'lm')
    d.line([X(111.9), cy - 40, X(111.9), cy + 40], fill=(255, 255, 255), width=4)
    _txt(d, X(112.4), cy, 'ХОЗТОВАРЫ', FB, 54, (255, 255, 255), 'lm')
    # 121..131,7 м: вывеска на панораме нечитаема — оставлен пустой тёмный пояс
    d.rectangle([0, 0, W, 5], fill=(30, 30, 32)); d.rectangle([0, H - 4, W, H], fill=(25, 25, 27))
    _atlas(im, 'fascia.jpg', 2048, 1024)


def shopfront():
    """[SV] Витрины дома 89 (z 0,35..3,1 м): тип и цвет каждой витрины по панораме, детали остекления — [ДОП]."""
    Z0, Z1 = 0.35, 3.1
    H = int((Z1 - Z0) * PM)
    W = int(SL * PM) // NSTRIP * NSTRIP
    r = np.random.RandomState(8989)
    im = Image.new('RGB', (W, H), (60, 66, 72))
    d = ImageDraw.Draw(im)
    X = lambda m: int(m / SL * W)
    Y = lambda z: int((Z1 - z) / (Z1 - Z0) * H)
    ALU, WHT = (70, 72, 76), (232, 232, 228)

    def glaze(a, b, n, frame=ALU, tint=(46, 56, 64), transom=2.45, fw=7, inner=None):
        st = (b - a) / n
        for k in range(n):
            x0, x1 = X(a + k * st), X(a + (k + 1) * st)
            g = r.uniform(0.75, 1.25)
            d.rectangle([x0, Y(Z1), x1, Y(Z0)], fill=tuple(int(c * g) for c in tint))
            if inner:
                inner(x0, x1, k)
            d.rectangle([x0, Y(Z1), x1, Y(Z0)], outline=frame, width=fw)
        if transom:
            d.rectangle([X(a), Y(transom) - fw // 2, X(b), Y(transom) + fw // 2], fill=frame)

    def door(m, w=1.0, frame=WHT, glass=(52, 62, 70)):
        d.rectangle([X(m - w / 2), Y(2.3), X(m + w / 2), Y(Z0)], fill=glass, outline=frame, width=8)
        d.rectangle([X(m) - 3, Y(2.3), X(m) + 3, Y(Z0)], fill=frame) if w > 1.3 else None
        d.rectangle([X(m + w / 2) - 22, Y(1.35), X(m + w / 2) - 14, Y(1.05)], fill=(200, 200, 200))

    def shelves(x0, x1, k):                                     # свет торгового зала и полки за стеклом
        for z in (2.0, 1.6):
            d.rectangle([x0 + 8, Y(z + 0.1), x1 - 8, Y(z)], fill=(96, 100, 96))
        d.rectangle([x0, Y(2.9), x1, Y(2.75)], fill=(150, 150, 140))

    # 0..9,4 м — глухая кирпичная стена (в модели это геометрия; здесь запасной фон)
    d.rectangle([0, 0, X(9.4), H], fill=(199, 178, 148))
    # Пятёрочка: лента остекления, зелёная плёнка с листьями по низу
    def leaf(x0, x1, k):
        shelves(x0, x1, k)
        d.rectangle([x0, Y(1.25), x1, Y(Z0)], fill=(52, 150, 50))
        for i in range(5):
            cx, cy, rr = r.randint(x0, x1), r.randint(Y(1.2), Y(0.45)), r.randint(14, 30)
            d.ellipse([cx - rr, cy - rr // 2, cx + rr, cy + rr // 2], fill=(96, 190, 70))
    glaze(9.4, 49, 24, inner=leaf)
    d.rectangle([X(49), 0, X(53), H], fill=GREEN)                # входной портал
    d.rectangle([X(49.7), Y(2.6), X(52.3), Y(Z0)], fill=(40, 50, 58), outline=WHT, width=10)
    d.rectangle([X(51) - 4, Y(2.6), X(51) + 4, Y(Z0)], fill=WHT)
    d.rectangle([X(49.7), Y(1.3), X(52.3), Y(1.18)], fill=(226, 40, 40))
    # Магазин вкусной еды: светлая стена, бело-красная маркиза
    d.rectangle([X(53), 0, X(62), H], fill=(222, 212, 196))
    glaze(53.6, 58.6, 3, frame=WHT, tint=(80, 86, 88), transom=None)
    door(60.4, 1.5)
    for k in range(40):
        x0 = X(53.3) + k * (X(59.6) - X(53.3)) // 40
        d.polygon([(x0, Y(3.05)), (x0 + 28, Y(3.05)), (x0 + 28, Y(2.45)), (x0, Y(2.45))], fill=(214, 44, 42) if k % 2 else (245, 245, 240))
    d.rectangle([X(53.3), Y(2.45), X(59.6), Y(2.38)], fill=(190, 40, 40))
    # Новосибирская птицефабрика: красные рамы
    glaze(62, 70, 5, frame=(200, 36, 36), tint=(74, 56, 56), fw=12)
    d.rectangle([X(62), Y(3.1), X(70), Y(2.85)], fill=(200, 36, 36))
    door(66.8, 1.1, frame=(200, 36, 36))
    # без вывески: тёмное остекление с решётками
    def grille(x0, x1, k):
        for x in range(x0 + 10, x1 - 6, 16):
            d.line([x, Y(2.4), x, Y(Z0)], fill=(96, 98, 100), width=2)
    glaze(70, 74, 3, inner=grille)
    # Сладкое желание: розовые панели с выпечкой
    d.rectangle([X(74), 0, X(80), H], fill=(244, 200, 216))
    for k in range(4):
        x0, x1 = X(74.2 + k * 1.2), X(75.3 + k * 1.2)
        d.rectangle([x0, Y(2.5), x1, Y(1.15)], fill=(250, 238, 224), outline=(236, 72, 150), width=4)
        cx, cy = (x0 + x1) // 2, (Y(2.5) + Y(1.15)) // 2 + 10
        d.ellipse([cx - 44, cy - 26, cx + 44, cy + 30], fill=[(196, 120, 60), (240, 170, 60), (150, 80, 50), (236, 150, 170)][k])
        d.ellipse([cx - 38, cy - 30, cx + 38, cy + 6], fill=[(250, 240, 220), (250, 220, 150), (110, 60, 40), (250, 230, 235)][k])
        d.ellipse([cx - 7, cy - 22, cx + 7, cy - 8], fill=(200, 30, 50))
    d.rectangle([X(74), Y(1.0), X(79), Y(Z0)], fill=(232, 120, 170))
    door(79.4, 0.9)
    # Red Service: белые панели, красная колонна
    d.rectangle([X(80), 0, X(85), H], fill=(236, 236, 234))
    d.rectangle([X(82.4), 0, X(82.9), H], fill=(214, 44, 42))
    glaze(80.3, 82.2, 1, frame=WHT, transom=None); door(84.0, 1.0)
    # Krüger Haus: тёмное остекление, красные простенки
    glaze(85, 92, 5, tint=(40, 44, 48))
    for m in (85.1, 91.5):
        d.rectangle([X(m), 0, X(m + 0.4), H], fill=(190, 40, 40))
    door(88.5, 1.5, frame=ALU)
    # Цветы: пёстрая оклейка
    def flw(x0, x1, k):
        d.rectangle([x0, Y(2.4), x1, Y(1.9)], fill=(250, 214, 40))
        for i in range(14):
            cx, cy = r.randint(x0 + 12, x1 - 12), r.randint(Y(1.8), Y(0.5))
            d.ellipse([cx - 11, cy - 11, cx + 11, cy + 11], fill=[(226, 50, 60), (250, 214, 40), (236, 110, 170), (70, 170, 70), (245, 245, 245)][i % 5])
    glaze(92, 98, 4, tint=(24, 30, 26), inner=flw)
    door(96.9, 0.9, frame=ALU)
    # Аптека от склада
    glaze(98, 105, 5, frame=WHT, tint=(66, 80, 84))
    _cross(d, X(99.5), Y(1.7), 34); door(103.2, 1.0)
    # Инструмент · Хозтовары: белёная стена с окнами, зелёные кресты аптеки по краям
    d.rectangle([X(105), 0, X(121), H], fill=(226, 224, 216))
    for a in (107.4, 110.4, 115.2):
        glaze(a, a + 2.2, 2, frame=WHT, tint=(70, 78, 82), transom=None)
        d.rectangle([X(a), Y(Z1), X(a + 2.2), Y(2.6)], fill=(226, 224, 216)); d.rectangle([X(a), Y(1.0), X(a + 2.2), Y(Z0)], fill=(226, 224, 216))
    door(113.6, 1.4, frame=(214, 44, 42)); door(118.4, 1.0)
    for m in (105.6, 119.6):
        d.rectangle([X(m) - 44, Y(2.9), X(m) + 44, Y(2.15)], fill=(245, 245, 245), outline=(40, 170, 80), width=4); _cross(d, X(m), Y(2.52), 32)
    # северо-восточный конец: тёмное остекление
    glaze(121, SL, 7, tint=(40, 46, 52))
    door(126, 1.4, frame=ALU)
    # загрязнение понизу и лёгкий шум
    a = np.asarray(im).astype(np.float32)
    n = np.repeat(np.repeat(r.rand(H // 4 + 1, W // 4 + 1), 4, 0), 4, 1)[:H, :W, None]
    a *= 0.94 + 0.1 * n
    fade = np.clip((np.arange(H)[:, None, None] - H * 0.9) / (H * 0.1), 0, 1)
    a = a * (1 - 0.25 * fade) + np.array([150, 150, 150]) * 0.25 * fade
    _atlas(Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)), 'shopfront.jpg', 2048, 2048)


def main():
    os.makedirs(OUT, exist_ok=True)
    pebble(); tile(); concrete(); stone(); roofing(); paint(); ribbed(); glass_atlas(); decals(); signs(); fascia(); shopfront()
    print('textures ->', OUT, sorted(os.listdir(OUT)))


if __name__ == '__main__':
    main()
