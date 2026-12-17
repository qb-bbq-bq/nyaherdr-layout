# Draws cats/glow/<cat>.svg: an outline and a stepped glow in the cat's shape, shown behind the cats of the shown
# space when the sky holds every space's cats. One colour, so svg() can tint it with the space's colour.
# Needs Pillow. Run from mods/nyan. PAD is the room around the cat, in drawn px (main.js: GLOW).
# No blur filter and no overlapping shapes: every pixel is drawn once, fainter the farther it is from the cat.
import os, re
from PIL import Image, ImageFilter
PAD = 6
FADE = [1, 0.45, 0.28, 0.15, 0.07, 0.03]  # how strong the outline is, then the glow 1 to 5 px from it: falls off like a blur
os.makedirs("cats/glow", exist_ok=True)
cats = re.findall(r'^  "(\w+)": \{"w": (\d+), "h": (\d+)', open("cats.js").read(), re.M)
for name, w, h in cats:
    w, h = int(w), int(h)
    W, H = w + 2 * PAD, h + 2 * PAD
    shape = Image.new("L", (W, H))
    shape.paste(Image.open(f"cats/{name}.png").convert("RGBA").resize((w, h), Image.NEAREST).getchannel("A").point(lambda a: 255 if a > 127 else 0), (PAD, PAD))
    grown = [shape.filter(ImageFilter.MaxFilter(2 * d + 1)).load() for d in range(1, PAD + 1)]  # the shape grown by 1..PAD px
    def strength(x, y):  # the outline, then each px outwards
        d = next((i for i, g in enumerate(grown) if g[x, y]), None)
        return 0 if d is None else FADE[d]
    runs = []  # [x, y, width, height, strength]; equal runs on top of each other are joined
    for y in range(H):
        x = 0
        while x < W:
            s, x0 = strength(x, y), x
            while x < W and strength(x, y) == s: x += 1
            if not s: continue
            up = next((r for r in runs if r[0] == x0 and r[2] == x - x0 and r[4] == s and r[1] + r[3] == y), None)
            if up: up[3] += 1
            else: runs.append([x0, y, x - x0, 1, s])
    rects = "".join(f'<rect x="{x}" y="{y}" width="{n}" height="{m}"' + (f' fill-opacity="{s}"' if s < 1 else "") + "/>" for x, y, n, m, s in runs)
    open(f"cats/glow/{name}.svg", "w").write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" fill="#fff" shape-rendering="crispEdges">{rects}</svg>\n')
print(len(cats), "glows")
