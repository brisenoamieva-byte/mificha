from pathlib import Path

OUT = Path(__file__).resolve().parents[1] / "docs/brand/kit/01-escudo"
names = [
    "mificha-escudo.svg",
    "mificha-escudo-blanco.svg",
    "mificha-escudo-traced.svg",
]

try:
    import cairosvg

    for name in names:
        src = OUT / name
        if not src.exists():
            continue
        dest = OUT / name.replace(".svg", "-preview.png")
        cairosvg.svg2png(
            url=str(src), write_to=str(dest), output_width=1024, output_height=1024
        )
        print("ok", dest)
except Exception as e:
    print("cairosvg fail:", e)
    import subprocess

    js = r"""
const sharp = require("sharp");
const names = ["mificha-escudo.svg","mificha-escudo-blanco.svg","mificha-escudo-traced.svg"];
(async () => {
  for (const n of names) {
    const src = "docs/brand/kit/01-escudo/" + n;
    const out = src.replace(".svg", "-preview.png");
    try {
      await sharp(src, { density: 300 })
        .resize(1024, 1024, { fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } })
        .png()
        .toFile(out);
      console.log("ok", out);
    } catch (err) {
      console.error("fail", n, err.message);
    }
  }
})();
"""
    subprocess.check_call(["node", "-e", js])
