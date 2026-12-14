# Draws portal/blue.png and portal/orange.png: 8 frames side by side, 27x72 each at 2x. Own drawing. Needs Pillow.
# Frame 0 is empty, 1 to 4 open it, 5 to 7 are the open portal swirling (main.js picks the frames).
import math, random
from PIL import Image
W, H = 27, 72 # art pixels are 2x2 on screen at 1x, so the art is drawn at half size
def portal(name, deep, mid, hot, seed):
    r = random.Random(seed); strip = Image.new("RGBA", (W * 8, H)); px = strip.load(); cx, cy = (W - 1) / 2, (H - 1) / 2
    waves = [(r.randint(3, 9), r.random() * 6.3, r.uniform(.02, .05), r.choice([-1, 1])) for _ in range(4)]
    for f in range(1, 8):
        size = [0, .25, .5, .75, .92, 1, 1, 1][f]
        for y in range(H):
            for x in range(W):
                X, Y = x // 2 * 2 + .5, y // 2 * 2 + .5
                a = math.atan2((Y - cy) / (H / 2), (X - cx) / (W / 2)); d = math.hypot((X - cx) / (W / 2), (Y - cy) / (H / 2)) / size
                d += sum(k * math.sin(n * a + p + s * f * 2.1) for n, p, k, s in waves)
                c = ((*[int(v * .22) for v in deep], 235) if d < .52 else (*deep, 255) if d < .64 else (*mid, 255) if d < .74 else (*hot, 255) if d < .84
                     else (*mid, 255) if d < .92 else (*deep, 150) if d < .98 else (*deep, 60) if d < 1.06 else None)
                if c: px[f * W + x, y] = c
    strip.resize((W * 16, H * 2), Image.NEAREST).save(f"portal/{name}.png", optimize=True)
portal("blue", (0, 92, 214), (30, 160, 255), (190, 236, 255), 3)
portal("orange", (214, 84, 0), (255, 150, 20), (255, 232, 170), 5)
