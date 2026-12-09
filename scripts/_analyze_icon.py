from PIL import Image
import numpy as np
from pathlib import Path

root = Path(__file__).resolve().parents[1]
im = Image.open(root / "public/brand/mificha-icon.png").convert("RGBA")
arr = np.array(im)
print("size", im.size)
a = arr[:, :, 3]
r, g, b = arr[:, :, 0], arr[:, :, 1], arr[:, :, 2]
opaque = a > 200
green = opaque & (g > 150) & (g > r + 30) & (g > b + 20)
navy = opaque & ~green & (b > 80) & (r < 100)
print("opaque", int(opaque.sum()), "navy", int(navy.sum()), "green", int(green.sum()))
ys, xs = np.where(opaque)
print("bbox", int(xs.min()), int(ys.min()), int(xs.max()), int(ys.max()))
gys, gxs = np.where(green)
print(
    "green",
    int(gxs.min()),
    int(gys.min()),
    int(gxs.max()),
    int(gys.max()),
    "cx",
    float(gxs.mean()),
    "cy",
    float(gys.mean()),
    "r~",
    (gxs.max() - gxs.min()) / 2,
)

out = root / "docs/brand/kit/01-escudo"
out.mkdir(parents=True, exist_ok=True)
bin_img = np.zeros((arr.shape[0], arr.shape[1], 4), dtype=np.uint8)
bin_img[navy] = [27, 79, 140, 255]
bin_img[green] = [52, 211, 153, 255]
Image.fromarray(bin_img).save(out / "_binary.png")

# Upscale binary for cleaner geometry inspection
Image.fromarray(bin_img).resize((1024, 1024), Image.NEAREST).save(out / "_binary-1024.png")

# Also try morphological clean + contour via skimage if available
try:
    from skimage import measure

    contours = measure.find_contours(navy.astype(float), 0.5)
    print("navy contours", len(contours), "lens", sorted([len(c) for c in contours], reverse=True)[:10])
except Exception as e:
    print("no skimage", e)

print("saved binary")
