"""Bereitet die gemalten Bilder der Pixel-Testszene auf: Figuren, Verdeckungsmasken, Wasserfläche.
Aufruf: python3 scripts/pixel-assets.py   (braucht pillow, numpy, opencv-python)"""
from pathlib import Path
import cv2
import numpy as np
from PIL import Image

SRC, OUT = Path('assets/pixel-test'), Path('public/pixel-test')
OUT.mkdir(parents=True, exist_ok=True)
hier = np.array(Image.open(SRC / 'dorfstrasse.png').convert('RGB'))
drueben = np.array(Image.open(SRC / 'dorfstrasse_drueben.png').convert('RGB'))
assert hier.shape == drueben.shape
H, W = hier.shape[:2]

def save(a, name, q=90):
    Image.fromarray(a).save(OUT / f'{name}.webp', quality=q, method=6)

def poly(mask, pts, v):
    cv2.fillPoly(mask, [np.array(pts, np.int32)], v)

# Vordergrund: alles, was unterhalb der Straße steht und Mia verdeckt.
SURE = [
    [(0, 715), (24, 705), (24, 648), (86, 648), (92, 732), (248, 732), (292, 855), (292, 941), (0, 941)],
    [(292, 868), (470, 862), (712, 856), (742, 866), (742, 941), (292, 941)],
    [(908, 858), (945, 846), (1120, 842), (1120, 820), (1238, 820), (1240, 830), (1552, 822), (1540, 732), (1672, 645), (1672, 941), (945, 941)],
]
MAYBE = [
    [(0, 695), (20, 640), (92, 640), (98, 722), (258, 722), (300, 765), (400, 765), (620, 785), (620, 835), (745, 840), (752, 941), (0, 941)],
    [(898, 941), (898, 850), (935, 830), (958, 765), (1080, 765), (1085, 812), (1320, 800), (1325, 745), (1510, 745), (1530, 790), (1530, 722), (1672, 622), (1672, 941)],
]
def foreground(img, dead):
    if dead:  # Im Drüben ähneln sich Sand und Gras: feste Umrisse plus dunkle Zweige
        sure, maybe = np.zeros((H, W), np.uint8), np.zeros((H, W), np.uint8)
        for p in SURE: poly(sure, p, 1)
        for p in MAYBE: poly(maybe, p, 1)
        sure[:670, :120] = 0
        lum = img @ np.array([.3, .59, .11])
        near = cv2.GaussianBlur(lum, (0, 0), 12)
        twig = (maybe > 0) & (lum < 62) & (lum < near - 14)
        twig[:775] = False
        twig[:, 620:950] = False
        return ((sure > 0) | twig).astype(np.uint8) * 255
    m = np.full((H, W), cv2.GC_BGD, np.uint8)
    for p in MAYBE: poly(m, p, cv2.GC_PR_FGD)
    for p in SURE: poly(m, p, cv2.GC_FGD)
    m[:600] = cv2.GC_BGD
    cv2.grabCut(img[..., ::-1].copy(), m, None, np.zeros((1, 65)), np.zeros((1, 65)), 6, cv2.GC_INIT_WITH_MASK)
    fg = ((m == cv2.GC_FGD) | (m == cv2.GC_PR_FGD)).astype(np.uint8)
    n, lab, st, _ = cv2.connectedComponentsWithStats(fg)   # lose Flecken (Laub auf der Straße) weg
    for i in range(1, n):
        if st[i, 4] < 60: fg[lab == i] = 0
    sure = np.zeros((H, W), np.uint8)
    for p in SURE: poly(sure, p, 1)
    c = img.astype(int)
    fg[(sure == 0) & (c[..., 2] > c[..., 0] + 6) & (c.sum(2) > 110)] = 0   # bläuliches Pflaster bleibt Straße
    return fg * 255

# Laterne: steht auf dem Gehweg, verdeckt Mia nur, wenn sie dahinter fährt.
def lamp():
    m = np.zeros((H, W), np.uint8)
    poly(m, [(1097, 495), (1106, 495), (1108, 625), (1113, 668), (1112, 674), (1090, 674), (1089, 668), (1094, 625)], 255)
    poly(m, [(1102, 436), (1120, 460), (1113, 496), (1091, 496), (1084, 460)], 255)
    return m

for name, img in (('hier', hier), ('drueben', drueben)):
    save(img, name)
    fg = foreground(img, name == 'drueben')
    ys = 620
    save(np.dstack([img, fg])[ys:], f'vorn_{name}')
    save(np.dstack([img, lamp()])[430:680, 1080:1125], f'laterne_{name}')

# Watt: Fläche, die bei Flut voll Wasser steht (ohne Baum, Schafe, Pfosten und Station).
r, g, b = (hier[..., i].astype(int) for i in range(3))
watt = ((b > r + 18) & (b > 75)).astype(np.uint8)
watt[205:] = 0; watt[:, 1180:] = 0
watt = cv2.morphologyEx(watt, cv2.MORPH_CLOSE, np.ones((3, 3), np.uint8)) * 255.0
watt *= np.clip((np.arange(H) - 25) / 60, 0, 1)[:, None] * np.clip((1180 - np.arange(W)) / 160, 0, 1)[None]
flood = np.zeros((H, W, 3), np.uint8)
rng = np.random.default_rng(4)
t = np.clip(np.arange(H) / 205, 0, 1)[:, None, None]
flood[:] = (np.array([92, 116, 172]) * (1 - t) + np.array([62, 84, 140]) * t).astype(np.uint8)
for _ in range(900):  # kleine Wellenstriche
    y = int(rng.integers(40, 200)) // 2 * 2; x = int(rng.integers(0, 1160)); w = int(rng.integers(6, 12 + y // 6))
    flood[y:y + 2, x:x + w] = (118, 146, 204) if rng.random() < .6 else (50, 70, 122)
save(np.dstack([flood, watt.astype(np.uint8)])[:206, :1180], 'flut')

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
