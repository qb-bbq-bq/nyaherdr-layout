# Pixel-art space backgrounds for the sidebar: drawn at 134x480, saved at 2x so every art pixel is 2x2.
import numpy as np
from PIL import Image
W, H = 134, 480
BAYER = np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]) / 16.0

def hexc(c): return np.array([int(c[i:i + 2], 16) for i in (1, 3, 5)], dtype=np.uint8)

def noise(rng, scale):
    small = Image.fromarray((rng.random((H // scale + 2, W // scale + 2)) * 255).astype(np.uint8))
    return np.asarray(small.resize((W, H), Image.BICUBIC), dtype=float) / 255

def ramp(v, colours):
    """Dithered: v in 0..1 picks a colour, with Bayer noise deciding between neighbours."""
    cols = np.array([hexc(c) for c in colours])
    idx = v * (len(cols) - 1) + np.tile(BAYER, (H // 4 + 1, W // 4 + 1))[:H, :W] - 0.5
    return cols[np.clip(np.rint(idx), 0, len(cols) - 1).astype(int)]

def stars(img, rng, n, colours, plus=0.08):
    for _ in range(n):
        x, y = int(rng.integers(2, W - 2)), int(rng.integers(2, H - 2))
        c = hexc(colours[int(rng.integers(len(colours)))])
        img[y, x] = c
        if rng.random() < plus:
            for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)): img[y + dy, x + dx] = c

def save(img, name): Image.fromarray(img).resize((W * 2, H * 2), Image.NEAREST).save(f'bg/{name}.png')

yy = np.linspace(0, 1, H)[:, None] * np.ones((1, W))

# 1. stars: deep navy, plain star field
rng = np.random.default_rng(1)
img = ramp(yy * 0.6, ["#070a1a", "#0a0f26", "#0d1430"])
stars(img, rng, 150, ["#ffffff", "#ffffff", "#9fb4ff", "#ffe9a8", "#5b6aa8", "#5b6aa8"])
save(img, "stars")  # plain, for the spaces card
# The bottom marks where the sidebar ends: a short sunset glow and a half sun on the horizon.
G = 64  # rows of glow
glow = ramp(np.clip((yy * H - (H - G)) / G, 0, 1) ** 1.7, ["#0d1430", "#1a1640", "#33194d", "#5e2152", "#96324c", "#d45a3c", "#f39a3a"])
img[H - G:] = glow[H - G:]
Ys, Xs = np.mgrid[0:H, 0:W]
d = np.hypot(Xs - W // 2, Ys - (H + 4))
sun = (d <= 24) & ~((Ys >= H - 9) & (Ys % 3 == 0))  # dark slits low on the disc, retro-sun style
img[sun & (d > 20)] = hexc("#ffb347")
img[sun & (d <= 20)] = hexc("#ffe27a")
# Only the lower half, so the agents card (about half the sidebar) shows the sun without cropping it away.
Image.fromarray(img[H // 2:]).resize((W * 2, H), Image.NEAREST).save("bg/sunset.png")

# 2. nebula: purple and teal clouds
rng = np.random.default_rng(7)
n = (noise(rng, 40) * 0.6 + noise(rng, 16) * 0.3 + noise(rng, 6) * 0.1)
n = np.clip((n - 0.42) * 3.2, 0, 1)
img = ramp(n, ["#0a0818", "#110c26", "#1c1238", "#2c1747", "#3d1c55"])
m = np.clip((noise(rng, 30) - 0.55) * 4, 0, 1) * (n < 0.5)
teal = ramp(m, ["#0a0818", "#0b1626", "#0d2430", "#10343c"])
img = np.where((m > 0.15)[..., None], teal, img)
stars(img, rng, 110, ["#ffffff", "#ffd6f5", "#a8e8ff", "#7a6aa8"])
save(img, "nebula")

# 3. planets: a ringed planet, a moon, stars
rng = np.random.default_rng(3)
img = ramp(yy * 0.5, ["#05070f", "#080c1c", "#0b1126"])
stars(img, rng, 120, ["#ffffff", "#ffffff", "#9fb4ff", "#55608f"])
Y, X = np.mgrid[0:H, 0:W]
def ball(cx, cy, r, colours):
    d = np.hypot(X - cx, Y - cy); inside = d <= r
    shade = np.clip(((X - cx) * 0.6 + (Y - cy) * 0.8) / r * 0.5 + 0.5, 0, 1)
    img[inside] = ramp(shade, colours)[inside]
ball(96, 372, 30, ["#ffd08a", "#f0a35a", "#c76a3c", "#7d3a35", "#3d1f33"])
ring = (np.abs(np.hypot((X - 96) / 50.0, (Y - 372) / 9.0) - 1) < 0.07) & ~((np.hypot(X - 96, Y - 372) <= 30) & (Y < 372))
img[ring] = hexc("#e8c9a0")
ball(28, 96, 9, ["#e6e9f2", "#b9bfd4", "#7c84a6", "#454b6b"])
save(img, "planets")

# 4. nyan: the site's own blue sky with its white stars
rng = np.random.default_rng(5)
img = np.zeros((H, W, 3), np.uint8); img[:] = hexc("#0f4d8f")
stars(img, rng, 70, ["#ffffff"], plus=0.45)
save(img, "nyan")

sheet = Image.new("RGB", (4 * 278 + 10, 500), "#202020")
for i, nme in enumerate(["stars", "nebula", "planets", "nyan"]):
    sheet.paste(Image.open(f"bg/{nme}.png").crop((0, 460, 268, 960)), (10 + i * 278, 0))
sheet.save("bg-sheet.png")
