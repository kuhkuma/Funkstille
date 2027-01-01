"""Bereitet die gemalten Bilder für die 2D-Testseite auf (einmalig, Ergebnis liegt im Repo).
Aufruf: python3 scripts/2d-assets.py"""
from PIL import Image, ImageEnhance
import numpy as np

SRC, OUT = 'assets/2d-test/', 'public/2d-test/'

# 1. Szenen deckungsgleich machen: Das Drüben ist 2 Pixel schmaler und wird gleichmäßig gestreckt.
hier = Image.open(SRC + 'strasse.png').convert('RGB')
drueben = Image.open(SRC + 'strasse_drueben.png').convert('RGB')
if drueben.size != hier.size:
    drueben = drueben.resize(hier.size, Image.LANCZOS)
    drueben.save(SRC + 'strasse_drueben.png')
hier.save(OUT + 'strasse.webp', quality=84, method=6)
drueben.save(OUT + 'strasse_drueben.webp', quality=84, method=6)

# 2. Mia: vier Tretpositionen in gleich große Felder schneiden.
sheet = np.asarray(Image.open(SRC + 'mia_rad.png').convert('RGBA')).astype(np.float32)
alpha = sheet[..., 3]
cols = (alpha > 20).sum(0)
starts, on = [], False
for x, v in enumerate(cols):
    if v > 0 and not on:
        start, on = x, True
    if v == 0 and on:
        on = False
        if x - start > 30:
            starts.append(start)
rows = np.where((alpha > 20).sum(1) > 0)[0]
top, bottom = rows[0] - 6, rows[-1] + 6
CELL = 540
frames = np.concatenate([sheet[top:bottom, s - 10:s - 10 + CELL] for s in starts], axis=1)

# Milchige Räder: Der graue Schleier zwischen den Speichen hat wenig Deckkraft. Unter einer
# Schwelle wird er entfernt, darüber bleibt alles wie gemalt (Speichen, Kanten).
a = frames[..., 3]
frames[..., 3] = np.where(a >= 235, a, np.clip((a - 70) / 165, 0, 1) ** 1.3 * 235)

def grade(rgba, gain, tint, grey):
    out = rgba.copy()
    rgb = out[..., :3]
    lum = rgb @ np.array([0.3, 0.59, 0.11], dtype=np.float32)
    rgb = lum[..., None] * grey + rgb * (1 - grey)
    out[..., :3] = np.clip(rgb * gain * np.array(tint, dtype=np.float32), 0, 255)
    return Image.fromarray(out.astype(np.uint8), 'RGBA')

h = 360
def save(img, name):
    img = img.resize((round(img.width * h / img.height), h), Image.LANCZOS)
    img.save(OUT + name, quality=90, method=6)
    return img.size
# Dämmerung: etwas dunkler, Schatten kühl. Drüben: fahl und blaugrau.
print('Mia', save(grade(frames, 0.8, (1.0, 0.95, 0.98), 0.08), 'mia_rad.webp'))
save(grade(frames, 0.66, (0.86, 0.97, 1.12), 0.72), 'mia_rad_drueben.webp')
print('Szene', hier.size)
