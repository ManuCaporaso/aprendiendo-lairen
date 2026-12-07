"""Genera los iconos PWA del grimorio de Lairen con Pillow.

Uso: python scripts/generate-icons.py
"""

from pathlib import Path
from PIL import Image, ImageDraw

OUT = Path(__file__).resolve().parents[1] / "public" / "icons"
OUT.mkdir(parents=True, exist_ok=True)

BG_TOP = (20, 24, 33, 255)
BG_BOTTOM = (11, 13, 18, 255)
GOLD = (212, 175, 55, 255)
GOLD_LIGHT = (229, 184, 75, 255)


def gradient(size: int) -> Image.Image:
    img = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)
    for y in range(size):
        t = y / max(size - 1, 1)
        color = tuple(int(BG_TOP[i] * (1 - t) + BG_BOTTOM[i] * t) for i in range(3)) + (255,)
        draw.line((0, y, size, y), fill=color)
    return img


def make_icon(size: int) -> Image.Image:
    scale = 4
    s = size * scale
    img = gradient(s)
    mask = Image.new("L", (s, s), 0)
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, s - 1, s - 1), radius=int(s * 0.19), fill=255)
    bg = Image.new("RGBA", (s, s), (0, 0, 0, 0))
    bg.paste(img, (0, 0), mask)
    draw = ImageDraw.Draw(bg)

    pad = int(s * 0.055)
    draw.rounded_rectangle(
        (pad, pad, s - pad, s - pad),
        radius=int(s * 0.15),
        outline=(*GOLD[:3], int(GOLD[3] * 0.38)),
        width=max(2, int(s * 0.008)),
    )

    # Pirámide estilizada
    apex = (s // 2, int(s * 0.19))
    left = (int(s * 0.16), int(s * 0.74))
    right = (int(s * 0.84), int(s * 0.74))
    w = max(2, int(s * 0.027))
    draw.line([apex, left, right, apex], fill=GOLD_LIGHT, width=w, joint="curve")
    inner_left = (int(s * 0.31), int(s * 0.74))
    inner_right = (int(s * 0.69), int(s * 0.74))
    inner_apex = (s // 2, int(s * 0.38))
    draw.line(
        [inner_apex, inner_left, inner_right, inner_apex],
        fill=(*GOLD[:3], 140),
        width=max(1, int(s * 0.014)),
        joint="curve",
    )

    r = int(s * 0.032)
    cx, cy = s // 2, int(s * 0.17)
    draw.ellipse((cx - r, cy - r, cx + r, cy + r), fill=GOLD_LIGHT)

    base_y = int(s * 0.83)
    draw.line(
        (int(s * 0.33), base_y, int(s * 0.67), base_y),
        fill=GOLD_LIGHT,
        width=max(2, int(s * 0.024)),
    )

    return bg.resize((size, size), Image.Resampling.LANCZOS)


for size, filename in [
    (192, "icon-192.png"),
    (512, "icon-512.png"),
    (180, "apple-touch-icon.png"),
]:
    path = OUT / filename
    make_icon(size).save(path, "PNG", optimize=True)
    print(f"Generado {path}")
