"""Packs the saved frames into one looping picture: python3 tools/banner_pack.py <frames folder> <out.png|out.gif> [colours]
PNG is the kind Google Chat officially takes; GIF is the fallback if Chat does not play it."""
import sys
from pathlib import Path
from PIL import Image

folder, out, colours = Path(sys.argv[1]), Path(sys.argv[2]), int(sys.argv[3]) if len(sys.argv) > 3 else 64
frames = [Image.open(p).convert("RGB") for p in sorted(folder.glob("*.png"))]
w, h = frames[0].size
sheet = Image.new("RGB", (w, h * 9))                     # one palette for the whole loop, so nothing flickers
for n, i in enumerate(range(0, len(frames), len(frames) // 9)):
    if n < 9:
        sheet.paste(frames[i], (0, n * h))
palette = sheet.quantize(colours, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE)
flat = [f.quantize(palette=palette, dither=Image.Dither.NONE) for f in frames]
ms = 4800 / len(flat)
flat[0].save(out, save_all=True, append_images=flat[1:], duration=ms if out.suffix == ".png" else round(ms / 10) * 10, loop=0, optimize=True)
print(out, f"{out.stat().st_size / 1e6:.2f} MB", len(flat), "frames", f"{w}x{h}")
