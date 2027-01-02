"""Bereitet die gemalten Bilder der Pixel-Testszene auf: Figuren, Verdeckungsmasken, Wasserfläche.
Aufruf: python3 scripts/pixel-assets.py   (braucht pillow, numpy, opencv-python)"""
from pathlib import Path
import cv2
import numpy as np
from PIL import Image

SRC, OUT = Path('assets/pixel-test'), Path('public/pixel-test')
OUT.mkdir(parents=True, exist_ok=True)
H, W = 941, 1672
def scene(name):
    a = np.array(Image.open(SRC / f'{name}.png').convert('RGB'))
    assert a.shape == (H, W, 3), name
    return a

def save(a, name, q=90):
    Image.fromarray(a).save(OUT / f'{name}.webp', quality=q, method=6)

def poly(mask, pts, v):
    cv2.fillPoly(mask, [np.array(pts, np.int32)], v)

# Vordergrund je Ort: sichere Umrisse und Bereiche, in denen Zweige und Büsche liegen können.
PLACES = {
    'dorf': dict(
        hier='dorfstrasse', drueben='dorfstrasse_drueben', lamps=[(1102, 0)], cut=(670, 120), twig_top=775, gap=(620, 950),
        sure=[
            [(0, 715), (24, 705), (24, 648), (86, 648), (92, 732), (248, 732), (292, 855), (292, 941), (0, 941)],
            [(292, 868), (470, 862), (712, 856), (742, 866), (742, 941), (292, 941)],
            [(908, 858), (945, 846), (1120, 842), (1120, 820), (1238, 820), (1240, 830), (1552, 822), (1540, 732), (1672, 645), (1672, 941), (945, 941)],
        ],
        maybe=[
            [(0, 695), (20, 640), (92, 640), (98, 722), (258, 722), (300, 765), (400, 765), (620, 785), (620, 835), (745, 840), (752, 941), (0, 941)],
            [(898, 941), (898, 850), (935, 830), (958, 765), (1080, 765), (1085, 812), (1320, 800), (1325, 745), (1510, 745), (1530, 790), (1530, 722), (1672, 622), (1672, 941)],
        ]),
    'hafen': dict(
        hier='hafen', drueben='hafen_drueben', lamps=[(297, 3), (1092, 5)], cut=(0, 0), twig_top=765, gap=(600, 920),
        sure=[
            [(0, 834), (30, 832), (30, 788), (82, 788), (86, 834), (184, 834), (236, 912), (245, 872), (440, 858), (682, 858), (688, 846), (716, 846), (716, 941), (0, 941)],
            [(874, 850), (904, 850), (910, 862), (1085, 858), (1087, 818), (1114, 818), (1116, 832), (1188, 832), (1190, 818), (1214, 818), (1218, 845), (1506, 858), (1530, 834), (1594, 834), (1598, 788), (1644, 788), (1648, 834), (1672, 834), (1672, 941), (905, 941)],
        ],
        maybe=[
            [(0, 824), (22, 822), (24, 778), (90, 778), (92, 824), (200, 824), (260, 805), (318, 772), (415, 772), (440, 815), (468, 815), (470, 768), (590, 768), (592, 825), (685, 835), (722, 838), (722, 941), (0, 941)],
            [(866, 941), (866, 842), (912, 836), (915, 765), (1042, 765), (1046, 822), (1082, 808), (1222, 808), (1325, 795), (1328, 762), (1490, 762), (1494, 815), (1525, 822), (1588, 824), (1590, 778), (1654, 778), (1656, 822), (1672, 822), (1672, 941)],
        ]),
}
def foreground(img, c, dead):
    sure, maybe = np.zeros((H, W), np.uint8), np.zeros((H, W), np.uint8)
    for p in c['sure']: poly(sure, p, 1)
    for p in c['maybe']: poly(maybe, p, 1)
    if dead:  # Im Drüben ähneln sich Sand und Gras: feste Umrisse plus dunkle Zweige
        sure[:c['cut'][0], :c['cut'][1]] = 0
        lum = img @ np.array([.3, .59, .11])
        twig = (maybe > 0) & (lum < c.get('dark', 62)) & (lum < cv2.GaussianBlur(lum, (0, 0), 12) - 14)
        twig[:c['twig_top']] = False
        twig[:, c['gap'][0]:c['gap'][1]] = False
        twig = twig.astype(np.uint8)
        twig[cv2.morphologyEx(twig, cv2.MORPH_OPEN, np.ones((1, 7), np.uint8)) > 0] = 0   # waagerechte Pflasterfugen
        n, lab, st, _ = cv2.connectedComponentsWithStats(twig | (sure > 0).astype(np.uint8), connectivity=8)
        for i in range(1, n):
            if st[i, 4] < 90: twig[lab == i] = 0
        return ((sure > 0) | (twig > 0)).astype(np.uint8) * 255
    m = np.full((H, W), cv2.GC_BGD, np.uint8)
    m[maybe > 0] = cv2.GC_PR_FGD
    m[sure > 0] = cv2.GC_FGD
    cv2.grabCut(img[..., ::-1].copy(), m, None, np.zeros((1, 65)), np.zeros((1, 65)), 6, cv2.GC_INIT_WITH_MASK)
    fg = ((m == cv2.GC_FGD) | (m == cv2.GC_PR_FGD)).astype(np.uint8)
    n, lab, st, _ = cv2.connectedComponentsWithStats(fg)   # lose Flecken (Laub auf der Straße) weg
    for i in range(1, n):
        if st[i, 4] < 60: fg[lab == i] = 0
    q = img.astype(int)
    fg[(sure == 0) & (q[..., 2] > q[..., 0] + 6) & (q.sum(2) > 110)] = 0   # bläuliches Pflaster bleibt Straße
    return fg * 255

# Laternen stehen auf dem Gehweg und verdecken Mia nur, wenn sie dahinter fährt.
def lamp(cx, dy):
    m = np.zeros((H, W), np.uint8)
    at = lambda pts: [(x - 1102 + cx, y + dy) for x, y in pts]
    poly(m, at([(1097, 495), (1106, 495), (1108, 625), (1113, 668), (1112, 674), (1090, 674), (1089, 668), (1094, 625)]), 255)
    poly(m, at([(1102, 436), (1120, 460), (1113, 496), (1091, 496), (1084, 460)]), 255)
    return m

for place, c in PLACES.items():
    for world in ('hier', 'drueben'):
        img = scene(c[world])
        save(img, f'{place}_{world}')
        save(np.dstack([img, foreground(img, c, world == 'drueben')])[620:], f'{place}_vorn_{world}')
        for i, (cx, dy) in enumerate(c['lamps']):
            save(np.dstack([img, lamp(cx, dy)])[430:690, cx - 22:cx + 23], f'{place}_laterne{i}_{world}')
# Deichvorland: kein Vordergrund, dafür vier Schilfinseln mitten in der Szene zum Verstecken.
REED = [
    [(8, 792), (20, 700), (45, 640), (100, 612), (190, 592), (292, 608), (332, 690), (338, 765), (325, 802), (150, 808), (20, 802)],
    [(370, 792), (390, 700), (440, 628), (520, 595), (612, 595), (702, 648), (722, 690), (720, 782), (690, 805), (420, 805)],
    [(946, 792), (950, 700), (980, 638), (1060, 612), (1150, 595), (1192, 612), (1277, 658), (1288, 765), (1270, 802), (1000, 808)],
    [(1316, 782), (1336, 690), (1390, 638), (1500, 592), (1592, 608), (1658, 660), (1658, 782), (1630, 802), (1380, 808)],
]
deich, deich_d = scene('deich'), scene('deich_drueben')
save(deich, 'deich_hier'); save(deich_d, 'deich_drueben')
for i, pts in enumerate(REED):
    m = np.full((H, W), cv2.GC_BGD, np.uint8)
    poly(m, pts, cv2.GC_PR_FGD)
    cx, cy = np.mean([p[0] for p in pts]), 760
    poly(m, [(cx + (x - cx) * .8, cy + (y - cy) * .55) for x, y in pts], cv2.GC_FGD)
    cv2.grabCut(deich[..., ::-1].copy(), m, None, np.zeros((1, 65)), np.zeros((1, 65)), 6, cv2.GC_INIT_WITH_MASK)
    a = ((m == cv2.GC_FGD) | (m == cv2.GC_PR_FGD)).astype(np.uint8)
    x0 = min(p[0] for p in pts); x1 = max(p[0] for p in pts)
    for world, img, mask in (('hier', deich, a), ('drueben', deich_d, cv2.dilate(a, np.ones((3, 3), np.uint8)))):
        save(np.dstack([img, mask * 255])[590:810, x0:x1], f'deich_schilf{i}_{world}')

# Watt: Fläche, die bei Flut voll Wasser steht (ohne Bäume, Schafe, Pfosten und Station).
def flood(img, name, bottom, right, soft):
    r, g, b = (img[..., i].astype(int) for i in range(3))
    watt = ((b > r + 18) & (b > 75)).astype(np.uint8)
    watt[bottom:] = 0; watt[:, right:] = 0
    watt = cv2.morphologyEx(watt, cv2.MORPH_CLOSE, np.ones((3, 3), np.uint8)) * 255.0
    watt *= np.clip((np.arange(H) - 25) / 60, 0, 1)[:, None] * np.clip((right - np.arange(W)) / 160, 0, 1)[None]
    watt *= np.clip((bottom - np.arange(H)) / soft, 0, 1)[:, None]
    sea = np.zeros((H, W, 3), np.uint8)
    rng = np.random.default_rng(4)
    t = np.clip(np.arange(H) / bottom, 0, 1)[:, None, None]
    sea[:] = (np.array([92, 116, 172]) * (1 - t) + np.array([62, 84, 140]) * t).astype(np.uint8)
    for _ in range(900 * bottom // 205):  # kleine Wellenstriche
        y = int(rng.integers(40, bottom - 5)) // 2 * 2; x = int(rng.integers(0, right - 20)); w = int(rng.integers(6, 12 + y // 6))
        sea[y:y + 2, x:x + w] = (118, 146, 204) if rng.random() < .6 else (50, 70, 122)
    save(np.dstack([sea, watt.astype(np.uint8)])[:bottom + 1, :right], name)
flood(scene('dorfstrasse'), 'dorf_flut', 205, 1180, 1)
flood(deich, 'deich_flut', 440, 1000, 50)

# Hafenwasser: Stellen ohne Boote, Steg und Poller, an denen Lichter glitzern dürfen.
q = scene('hafen').astype(int)
sea = ((q[..., 2] > q[..., 0] + 28) & (q[..., 2] > 70)).astype(np.uint8)
sea[:152] = 0; sea[450:] = 0
sea = cv2.erode(cv2.morphologyEx(sea, cv2.MORPH_CLOSE, np.ones((3, 5), np.uint8)), np.ones((7, 19), np.uint8))
ys, xs = np.nonzero(sea)
pick = np.random.default_rng(7).choice(len(xs), 150, replace=False)
Path('src/pixel/glitter.ts').write_text('// Erzeugt von scripts/pixel-assets.py\nexport const GLITTER: readonly (readonly [number, number])[] = ' + str([[int(xs[i]), int(ys[i])] for i in pick]).replace(' ', '') + '\n')

# Mia: 12 Felder (Seite, vorn, hinten je 4), gleiche Größe, Grundlinie unten, Mitte = Auflagepunkt.
FW, FH = 264, 256
def cells(path, rows):
    im = np.array(Image.open(SRC / path).convert('RGBA'))
    solid = im[..., 3] > 200
    out = []
    for y0, y1 in rows:
        cols = solid[y0:y1].any(0)
        e = np.flatnonzero(np.diff(np.r_[0, cols.astype(int), 0]))
        for a, z in [(a, z) for a, z in zip(e[::2], e[1::2]) if z - a > 100]:
            out.append(im[y0:y1, a:z].copy())
    return out
side = cells('mia_seite.png', [(131, 597)])
both = cells('mia_vorn_hinten.png', [(40, 516), (586, 1056)])
assert len(side) == 4 and len(both) == 8
sheet = Image.new('RGBA', (FW * 12, FH))
for i, c in enumerate(side + both):
    light = c[..., :3].min(2) > 150
    c[(c[..., 3] < 235) & light] = 0          # milchiger Schleier zwischen den Speichen
    c[c[..., 3] < 60] = 0
    k = (244 if i < 4 else 250) / c.shape[0]
    p = c.astype(float); al = p[..., 3:] / 255; p[..., :3] *= al   # vormultipliziert verkleinern
    size = (round(c.shape[1] * k), round(c.shape[0] * k))
    s = cv2.resize(p, size, interpolation=cv2.INTER_AREA)
    a = np.clip(s[..., 3:] / 255, 1e-4, 1); s[..., :3] = np.clip(s[..., :3] / a, 0, 255)
    sheet.paste(Image.fromarray(s.astype(np.uint8)), (FW * i + (FW - size[0]) // 2, FH - size[1]))
m = np.array(sheet).astype(float)
dusk = m.copy(); dusk[..., :3] *= (.84, .84, .95)
save(np.clip(dusk, 0, 255).astype(np.uint8), 'mia', 92)
grey = m[..., :3] @ (.3, .59, .11)
cold = m.copy(); cold[..., :3] = (m[..., :3] * .45 + grey[..., None] * .55) * (.68, .80, .98)
save(np.clip(cold, 0, 255).astype(np.uint8), 'mia_drueben', 92)

# Bewohner, Schatten und Köpfe für Gespräche.
def shrink(c, height):
    k = height / c.shape[0]
    p = c.astype(float); p[..., :3] *= p[..., 3:] / 255
    s = cv2.resize(p, (round(c.shape[1] * k), height), interpolation=cv2.INTER_AREA)
    a = np.clip(s[..., 3:] / 255, 1e-4, 1); s[..., :3] = np.clip(s[..., :3] / a, 0, 255)
    return s
def trim(c, limit=120):
    m = c[..., 3] > limit
    ys, xs = np.flatnonzero(m.any(1)), np.flatnonzero(m.any(0))
    return c[ys[0]:ys[-1] + 1, xs[0]:xs[-1] + 1]
def tone(s, rgb):
    s = s.copy(); s[..., :3] *= rgb
    return np.clip(s, 0, 255).astype(np.uint8)
def biggest(c):  # einzelne Pixelkrümel neben der Figur entfernen
    n, lab, stat, _ = cv2.connectedComponentsWithStats((c[..., 3] > 40).astype(np.uint8), connectivity=8)
    c = c.copy(); c[lab != 1 + stat[1:, cv2.CC_STAT_AREA].argmax()] = 0
    return c
for a, b in (('mama', 'brodersen'), ('luehrs', 'hinnerk')):
    folk = np.array(Image.open(SRC / f'{a}_{b}.png').convert('RGBA'))
    folk[folk[..., 3] < 40] = 0
    half = folk.shape[1] // 2
    for name, c in ((a, trim(biggest(folk[:, :half]))), (b, trim(biggest(folk[:, half:])))):
        save(tone(shrink(c, 270), (.84, .84, .95)), name, 92)
        top = c[:round(c.shape[0] * (.33 if name in ('luehrs', 'hinnerk') else .36))]
        save(tone(shrink(trim(top), 112), (1, 1, 1)), f'kopf_{name}', 92)
mia_head = np.array(Image.open(SRC / 'mia_vorn_hinten.png').convert('RGBA'))[38:186, 100:262]
save(tone(shrink(mia_head, 112), (1, 1, 1)), 'kopf_mia', 92)
ghost = np.array(Image.open(SRC / 'schatten.png').convert('RGBA'))
ghost[ghost[..., 3] < 24] = 0
step = ghost.shape[1] / 4
rows = np.flatnonzero((ghost[..., 3] > 160).sum(1) > 4)
frames = [shrink(ghost[rows[0]:rows[-1] + 1, round(step * i):round(step * (i + 1))], 440) for i in range(4)]
save(tone(np.concatenate([f[:, :min(x.shape[1] for x in frames)] for f in frames], 1), (.5, .58, .72)), 'schatten', 90)
print('Schatten: Feldbreite', min(x.shape[1] for x in frames), 'Höhe 440')

# ---------- Kapitel 2: Marktplatz, Krähenholz, Schrottplatz ----------
def provisional(img):
    """Vorläufiges Drüben, solange das gemalte Bild fehlt: entsättigt, kalt, Lichter aus."""
    f = img.astype(float)
    grey = f @ np.array([.3, .59, .11])
    out = (f * .25 + grey[..., None] * .75) * np.array([.60, .70, .90]) + 8
    warm = (f[..., 0] > f[..., 2] + 55) & (grey > 135)
    out[warm] *= .42
    return np.clip(out, 0, 255).astype(np.uint8)

def prop_mask(img, box, sure, road=False):
    """Maske für etwas Hohes mitten im Bild (Pumpe, Schrottinsel), hinter dem Figuren verschwinden."""
    x0, y0, x1, y1 = box
    m = np.full((H, W), cv2.GC_BGD, np.uint8)
    m[y0:y1, x0:x1] = cv2.GC_PR_FGD
    for p in sure: poly(m, p, cv2.GC_FGD)
    cv2.grabCut(img[..., ::-1].copy(), m, None, np.zeros((1, 65)), np.zeros((1, 65)), 6, cv2.GC_INIT_WITH_MASK)
    a = ((m == cv2.GC_FGD) | (m == cv2.GC_PR_FGD)).astype(np.uint8)
    if road:  # bläuliches Pflaster gehört nicht dazu
        keep = np.zeros((H, W), np.uint8)
        for p in sure: poly(keep, p, 1)
        q = img.astype(int)
        a[(keep == 0) & (q[..., 2] > q[..., 0] + 14) & (q.sum(2) > 150)] = 0
    n, lab, st, _ = cv2.connectedComponentsWithStats(a)
    for i in range(1, n):
        if st[i, 4] < 80: a[lab == i] = 0
    return a * 255

rect = lambda x0, y0, x1, y1: [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]
NEW = {
    'markt': dict(
        sure=[
            [(0, 792), (40, 786), (45, 722), (110, 722), (112, 786), (250, 792), (300, 900), (300, 941), (0, 941)],
            [(300, 941), (300, 885), (345, 855), (600, 865), (690, 868), (716, 872), (716, 941)],
            [(924, 941), (924, 874), (980, 864), (1440, 870), (1440, 941)],
            [(1390, 941), (1470, 862), (1672, 862), (1672, 941)],
        ],
        maybe=[
            [(0, 772), (36, 706), (118, 706), (122, 776), (255, 776), (270, 762), (360, 762), (450, 798), (530, 798), (620, 836), (724, 856), (724, 941), (0, 941)],
            [(916, 941), (916, 862), (970, 842), (1010, 803), (1110, 803), (1150, 836), (1300, 826), (1450, 852), (1480, 846), (1672, 846), (1672, 941)],
        ],
        props=[((750, 572, 906, 758), [[(816, 592), (842, 592), (846, 722), (894, 726), (897, 748), (761, 748), (763, 726), (811, 722)]])],
    ),
    'wald': dict(
        sure=[[(0, 800), (230, 822), (400, 852), (640, 892), (900, 906), (1100, 882), (1280, 852), (1400, 802), (1500, 762), (1672, 742), (1672, 941), (0, 941)]],
        maybe=[[(0, 718), (100, 712), (260, 758), (420, 783), (520, 828), (700, 833), (820, 868), (960, 868), (1040, 818), (1200, 798), (1270, 778), (1370, 768), (1440, 698), (1560, 678), (1672, 678), (1672, 941), (0, 941)]],
        props=[],
        dead=dict(cut=(0, 0), twig_top=690, gap=(0, 0), dark=100),
    ),
    'schrott': dict(
        sure=[[(0, 852), (100, 846), (800, 862), (1672, 852), (1672, 941), (0, 941)]],
        maybe=[[(0, 758), (130, 788), (800, 800), (840, 842), (880, 800), (1560, 788), (1672, 758), (1672, 941), (0, 941)]],
        props=[
            ((162, 212, 712, 406), [rect(182, 312, 694, 394)]),
            ((948, 202, 1492, 406), [rect(968, 318, 1474, 394)]),
            ((122, 552, 698, 754), [rect(142, 636, 680, 742)]),
            ((926, 538, 1558, 758), [rect(946, 636, 1538, 746)]),
        ],
    ),
}
for place, c in NEW.items():
    img = scene(place)
    painted = (SRC / f'{place}_drueben.png').exists()
    other = scene(f'{place}_drueben') if painted else provisional(img)
    fg = foreground(img, c, False)
    # Wo drüben kahle Zweige statt Büschen stehen, braucht das Drüben eine eigene Maske.
    fg_there = foreground(other, {**c, **c['dead']}, True) if painted and 'dead' in c else fg
    for world, im in (('hier', img), ('drueben', other)):
        save(im, f'{place}_{world}')
        save(np.dstack([im, fg if world == 'hier' else fg_there])[620:], f'{place}_vorn_{world}')
        for i, (box, sure) in enumerate(c['props']):
            x0, y0, x1, y1 = box
            save(np.dstack([im, prop_mask(img if place == 'markt' or not painted else im, box, sure, place == 'markt')])[y0:y1, x0:x1], f'{place}_schilf{i}_{world}')
    print(place, 'Drüben gemalt' if painted else 'Drüben vorläufig')

# Tobi, Karla, Ole: gleiche Feldordnung wie Mia (Seite, vorn, hinten je 4), etwas größeres Feld.
KW, KH = 290, 300
for kid, ks, kf in (('tobi', .44, .50), ('karla', .42, .50), ('ole', .39, .47)):
    def grab(path, count):
        im = np.array(Image.open(SRC / path).convert('RGBA'))
        rows = (im[..., 3] > 200).sum(1) > 4
        e = np.flatnonzero(np.diff(np.r_[0, rows.astype(int), 0]))
        out = cells(path, [(a, z) for a, z in zip(e[::2], e[1::2]) if z - a > 200])
        assert len(out) == count, (path, len(out))
        return out
    a, b = grab(f'{kid}_seite.png', 4), grab(f'{kid}_vorn_hinten.png', 8)
    top = b[0][:round(b[0].shape[0] * .33)].copy(); top[top[..., 3] < 60] = 0
    save(tone(shrink(trim(top), 112), (1, 1, 1)), f'kopf_{kid}', 92)
    big = np.zeros((KH, KW * 12, 4))
    for i, c in enumerate(a + b):
        c = c.copy()
        c[(c[..., 3] < 235) & (c[..., :3].min(2) > 150)] = 0
        c[c[..., 3] < 60] = 0
        t = shrink(c, round(c.shape[0] * (ks if i < 4 else kf)))
        h, w = t.shape[:2]; x = KW * i + (KW - w) // 2
        big[KH - h:, x:x + w] = t
    save(tone(big, (.84, .84, .95)), kid, 92)
    gr = big[..., :3] @ (.3, .59, .11); cd = big.copy()
    cd[..., :3] = (big[..., :3] * .45 + gr[..., None] * .55) * (.68, .80, .98)
    save(np.clip(cd, 0, 255).astype(np.uint8), f'{kid}_drueben', 92)
