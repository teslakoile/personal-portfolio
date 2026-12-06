"""Builds the dithered twin of the clear hero photo, for the hover samples.

    uv run --with pillow --with numpy python build_hero_dither.py

The whole photo, Kyle included, as an 8x8 Bayer dither in its own colours:
public/hero/portrait-hero-clear-dither.webp. It runs on
public/hero/portrait-hero-clear.webp, so the two line up pixel for pixel.
Chosen 2026-12-06 over build_brand.photo_dither, which Kyle found too sparse,
and kept over finer, coarser, more and less saturated, and fewer-colour
variants of itself:

- 6px cells, so a cell is the same size on screen as the old 3px hero's.
- Tone raised to the power 1.4 and the threshold lifted 0.06, so mid and light
  tones get more dots.
- Gaps take a pale tint of the local colour (45% colour, 55% white) instead of
  cream, so no area reads as empty.
- Dark tones (the hoodie, hair) get a floor of about 0.3 for the dot test, so
  they keep some gaps, and their gaps are a lifted shade of the same colour
  instead of the pale tint, so the hoodie reads as dithered but stays dark.
"""
import numpy as np
from PIL import Image, ImageEnhance, ImageOps

from build_brand import B8, ROOT

CELL, GAMMA, LIFT, SAT, SHADE, TINT = 6, 1.4, 0.06, 1.5, 0.82, 0.45
DARK_FLOOR, DARK_LIFT = 0.3, 1.8


def tinted_dither(img: Image.Image) -> Image.Image:
    sw, sh = img.width // CELL, img.height // CELL
    small = img.resize((sw, sh), Image.BOX)
    col = np.asarray(ImageEnhance.Color(small).enhance(SAT), dtype=np.float32)
    tone = (np.asarray(ImageOps.autocontrast(small.convert("L"), cutoff=2), dtype=np.float32) / 255) ** GAMMA
    t = np.tile(B8, (sh // 8 + 1, sw // 8 + 1))[:sh, :sw]
    dot = tone + DARK_FLOOR * (1 - tone) ** 4 < t * 0.85 + 0.08 + LIFT
    dot_c = np.clip(col * SHADE, 0, 255)
    pale = col * TINT + 255 * (1 - TINT)
    k = tone[..., None]
    gap_c = np.clip(pale * k + col * DARK_LIFT * (1 - k), 0, 255)
    arr = np.where(dot[..., None], dot_c, gap_c).astype(np.uint8)
    return Image.fromarray(arr).resize((sw * CELL, sh * CELL), Image.NEAREST).resize(img.size, Image.NEAREST)


if __name__ == "__main__":
    clear = Image.open(ROOT / "public/hero/portrait-hero-clear.webp").convert("RGB")
    out = tinted_dither(clear)
    out.save(ROOT / "public/hero/portrait-hero-clear-dither.webp", quality=88, method=6)
    print("wrote public/hero/portrait-hero-clear-dither.webp", out.size)
