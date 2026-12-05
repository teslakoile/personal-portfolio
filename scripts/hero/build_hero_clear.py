"""Builds the hero photo with a clear background and no dither.

    uv run --with pillow --with numpy --with opencv-python-headless python scripts/hero/build_hero_clear.py
    ... build_hero_clear.py --export "<folder>"   # also writes the og/1mb/square exports

Inputs, in scripts/hero/sources/:
- clear-render.png: a Codex re-render of public/hero/source.png (1024x1536),
  overcast with fog on the far hills.
- clear-hills-edit.webp: a masked gpt-image-2 edit of that render
  (2048x3072) with the fog removed from the far hills. The model redraws the
  whole frame, so only the part above the water line is used.

Steps:
1. Above the water line, the edit; below it, the render's own pixels
   (10 px blend). This keeps the edit's faint body outline out of the water.
2. Remove a grey see-through slab under the near deck and three dark specks in
   the near tower's bracing, both from the render.
3. Clear-morning grade: +0.22 stop, vibrance, +10% saturation, with skin tones
   kept out of the colour boost.
4. 2x upscale, light unsharp mask, and fine grain.

Outputs: public/hero/portrait-hero-clear.webp (the hero cell, 1500x1772) and
app/_og/kyle-card.png (the share card photo, 660x768).
"""
import argparse
from pathlib import Path

import cv2
import numpy as np
from PIL import Image, ImageFilter

ROOT = Path(__file__).resolve().parents[2]
SRC = ROOT / "scripts/hero/sources"
W, H = 1024, 1536
HERO_BOX = (241, 435, 991, 1321)  # same cell as build_hero_color.py, at 1024x1536
CARD_BOX = (241, 435, 991, 1308)  # same frame as build_brand.build_card
FACE_BOX = (374, 606, 874, 1106)  # the earlier kyle-face.png crop, at 1024x1536
SQUARE_BOX = (448, 804, 2032, 2388)  # the earlier square export, at 2048x3072


def composite() -> np.ndarray:
    base = np.asarray(Image.open(SRC / "clear-render.png").convert("RGB"), dtype=float)
    edit = np.asarray(Image.open(SRC / "clear-hills-edit.webp").convert("RGB").resize((W, H), Image.LANCZOS), dtype=float)
    y1, feather = int(H * 0.478), 10
    w = np.clip((y1 - np.arange(H)) / feather, 0, 1)[:, None, None]
    return (edit * w + base * (1 - w)).round().astype(np.uint8)


def clean_tower(a: np.ndarray) -> np.ndarray:
    hsv = cv2.cvtColor(a, cv2.COLOR_RGB2HSV).astype(int)
    red = ((hsv[..., 0] < 12) | (hsv[..., 0] > 170)) & (hsv[..., 1] > 90)
    out = a.copy()
    # slab: light grey pixels under the deck, filled from the sky just below each column
    x0, y0, x1, y1 = 336, 585, 393, 617
    sl = np.zeros(a.shape[:2], bool)
    box = (slice(y0, y1), slice(x0, x1))
    sl[box] = (hsv[box][..., 1] < 60) & (hsv[box][..., 2] > 90) & ~red[box]
    sl = cv2.dilate(sl.astype(np.uint8), np.ones((3, 3), np.uint8)).astype(bool) & ~red
    rng = np.random.default_rng(3)
    for x in range(x0, x1):
        ys = np.where(sl[:, x])[0]
        if len(ys) == 0:
            continue
        sample = out[ys.max() + 2: ys.max() + 8, x].astype(float).mean(0)
        for y in ys:
            out[y, x] = np.clip(sample + rng.normal(0, 1.5, 3), 0, 255)
    out = (cv2.GaussianBlur(out, (0, 0), 0.6) * sl[..., None] + out * ~sl[..., None]).astype(np.uint8)
    # specks: only truly dark pixels, away from the red steel
    red2 = ((hsv[..., 0] < 14) | (hsv[..., 0] > 168)) & (hsv[..., 1] > 70)
    red2 = cv2.dilate(red2.astype(np.uint8), np.ones((3, 3), np.uint8)) > 0
    sp = np.zeros(a.shape[:2], np.uint8)
    for cx, cy in [(418, 635), (421, 654), (421, 683)]:
        ys, xs = slice(cy - 9, cy + 10), slice(cx - 9, cx + 10)
        sp[ys, xs][(hsv[ys, xs, 2] < 85) & ~red2[ys, xs]] = 255
    return cv2.inpaint(out, sp, 2, cv2.INPAINT_TELEA)


def grade(rgb: np.ndarray, ev=0.22, vib=0.35, sat=1.10, skin_sat=0.88) -> np.ndarray:
    a = rgb.astype(float) / 255
    lin = a ** 2.2 * (2 ** ev)
    lin = lin / (1 + 0.18 * np.clip(lin - 0.75, 0, None))  # soft shoulder so the sky does not clip
    a = np.clip(lin, 0, 1) ** (1 / 2.2)
    mx, mn = a.max(2, keepdims=True), a.min(2, keepdims=True)
    s = (mx - mn) / (mx + 1e-6)
    lum = (a * [0.2126, 0.7152, 0.0722]).sum(2, keepdims=True)
    k = sat * (1 + vib * (1 - s) ** 2)
    h = np.asarray(Image.fromarray((a * 255).round().astype(np.uint8)).convert("HSV"), dtype=float)
    hue, sv, vv = h[..., 0] * 360 / 255, h[..., 1] / 255, h[..., 2] / 255
    warm = np.clip(1 - np.abs(((hue + 180) % 360 - 180) - 18) / 22, 0, 1)
    skin = warm * np.clip((sv - 0.15) / 0.1, 0, 1) * np.clip((vv - 0.3) / 0.15, 0, 1)
    skin = np.asarray(Image.fromarray((skin * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(3)), dtype=float)[..., None] / 255
    k = k * (1 - skin) + skin_sat * skin
    return (np.clip(lum + (a - lum) * k, 0, 1) * 255).round().astype(np.uint8)


def finish(rgb: np.ndarray) -> Image.Image:
    up = Image.fromarray(rgb).resize((W * 2, H * 2), Image.LANCZOS).filter(ImageFilter.UnsharpMask(radius=2.2, percent=70, threshold=2))
    b = np.asarray(up, dtype=float)
    n = np.random.default_rng(7).normal(0, 1, b.shape[:2])
    n = np.asarray(Image.fromarray((n * 40 + 128).clip(0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.6)), dtype=float) - 128
    lum = b.mean(2) / 255
    b = b + (n * (0.05 + 0.05 * (1 - lum)))[..., None]
    return Image.fromarray(b.clip(0, 255).round().astype(np.uint8))


def under(img: Image.Image, path: Path, limit=1_000_000) -> None:
    """Save a PNG under `limit` bytes, shrinking 5% at a time."""
    im = img
    while True:
        im.save(path, optimize=True)
        if path.stat().st_size < limit:
            return
        im = img.resize((round(im.width * 0.95), round(im.height * 0.95)), Image.LANCZOS)


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--export", type=Path, help="folder for kyle-sf-portrait-{og,1mb,square,square-1mb}.png")
    args = ap.parse_args()

    master = finish(grade(clean_tower(composite())))
    x2 = lambda b: tuple(v * 2 for v in b)
    master.crop(x2(HERO_BOX)).save(ROOT / "public/hero/portrait-hero-clear.webp", quality=90, method=6)
    master.crop(x2(CARD_BOX)).resize((660, 768), Image.LANCZOS).save(ROOT / "app/_og/kyle-card.png", optimize=True)
    master.crop(x2(FACE_BOX)).resize((440, 440), Image.LANCZOS).save(ROOT / "app/_og/kyle-face.png", optimize=True)
    print("wrote public/hero/portrait-hero-clear.webp, app/_og/kyle-card.png and app/_og/kyle-face.png")

    if args.export:
        d = args.export
        master.save(d / "kyle-sf-portrait-og.png", optimize=True)
        under(master, d / "kyle-sf-portrait-1mb.png")
        square = master.crop(SQUARE_BOX).resize((1400, 1400), Image.LANCZOS)
        square.save(d / "kyle-sf-portrait-square.png", optimize=True)
        under(square, d / "kyle-sf-portrait-square-1mb.png")
        print(f"wrote exports to {d}")


if __name__ == "__main__":
    main()
