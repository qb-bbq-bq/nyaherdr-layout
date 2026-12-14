# Draws cats/spin/<cat>.png: the cat at 12 angles side by side, for the "Spin" alert. Needs Pillow. Run from mods/nyan.
# Each frame is a square whose side is the cat's diagonal, rounded up to 3 px (main.js moves the strip in 3 px steps).
import json, math, os, re
from PIL import Image
cats = re.findall(r'^  "(\w+)": \{"w": (\d+), "h": (\d+)', open("cats.js").read(), re.M)
os.makedirs("cats/spin", exist_ok=True)
for name, w, h in cats:
    w, h = int(w), int(h)
    side = math.ceil(math.hypot(w, h) / 3) * 3
    cat = Image.open(f"cats/{name}.png").convert("RGBA").resize((w * 2, h * 2), Image.NEAREST)
    frame = Image.new("RGBA", (side * 2, side * 2))
    frame.paste(cat, (side - w, side - h))
    big = frame.resize((side * 8, side * 8), Image.NEAREST)
    strip = Image.new("RGBA", (side * 24, side * 2))
    for i in range(12):
        turned = frame if i == 0 else big.rotate(-30 * i, Image.NEAREST).resize((side * 2, side * 2), Image.BOX)
        strip.paste(turned, (i * side * 2, 0))
    strip.quantize(64, method=Image.Quantize.FASTOCTREE).save(f"cats/spin/{name}.png", optimize=True)
print(len(cats), "strips")
