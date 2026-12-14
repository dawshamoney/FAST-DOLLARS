#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Generates the plugin icons with zero dependencies (pure stdlib PNG writer).

Why no PIL: the build machine may not have it, and a plugin icon should be
reproducible from source in the repo, not a binary blob nobody can regenerate.

Output:
  Resources/Icon128.png   (128x128) — required by the .uplugin / content browser
  Resources/Icon512.png   (512x512) — for the Fab listing thumbnail source

Design: two overlapping speech bubbles + a branching line, which reads as
"branching dialogue" at 32px and stays legible at 128px.
"""

import math
import struct
import zlib
from pathlib import Path

OUT = Path(__file__).resolve().parent.parent / "plugin" / "Resources"

BG = (18, 20, 28, 255)          # near-black panel
BG2 = (28, 32, 44, 255)         # subtle vertical gradient
BUBBLE_FRONT = (245, 246, 250, 255)
BUBBLE_BACK = (255, 190, 70, 255)   # amber — the "second branch"
BRANCH = (120, 200, 255, 255)
DOT = (18, 20, 28, 255)


class Canvas:
    def __init__(self, size):
        self.size = size
        self.px = [[(0, 0, 0, 0) for _ in range(size)] for _ in range(size)]

    def set(self, x, y, color):
        if 0 <= x < self.size and 0 <= y < self.size:
            self.px[y][x] = color

    def blend(self, x, y, color):
        if not (0 <= x < self.size and 0 <= y < self.size):
            return
        dr, dg, db, da = self.px[y][x]
        sr, sg, sb, sa = color
        a = sa / 255.0
        self.px[y][x] = (
            int(sr * a + dr * (1 - a)),
            int(sg * a + dg * (1 - a)),
            int(sb * a + db * (1 - a)),
            max(da, sa),
        )

    def rounded_rect(self, x0, y0, x1, y1, radius, color):
        for y in range(int(y0), int(y1) + 1):
            for x in range(int(x0), int(x1) + 1):
                # distance to the nearest corner centre
                cx = min(max(x, x0 + radius), x1 - radius)
                cy = min(max(y, y0 + radius), y1 - radius)
                if (x - cx) ** 2 + (y - cy) ** 2 <= radius ** 2 or (
                    x0 + radius <= x <= x1 - radius or y0 + radius <= y <= y1 - radius
                ):
                    self.blend(x, y, color)

    def circle(self, cx, cy, r, color):
        for y in range(int(cy - r), int(cy + r) + 1):
            for x in range(int(cx - r), int(cx + r) + 1):
                if (x - cx) ** 2 + (y - cy) ** 2 <= r * r:
                    self.blend(x, y, color)

    def triangle(self, p0, p1, p2, color):
        """Filled triangle via barycentric scan (with supersampling look)."""
        xs = [p0[0], p1[0], p2[0]]
        ys = [p0[1], p1[1], p2[1]]
        x_min, x_max = int(min(xs)), int(max(xs)) + 1
        y_min, y_max = int(min(ys)), int(max(ys)) + 1

        def sign(a, b, c):
            return (a[0] - c[0]) * (b[1] - c[1]) - (b[0] - c[0]) * (a[1] - c[1])

        for y in range(y_min, y_max + 1):
            for x in range(x_min, x_max + 1):
                pt = (x, y)
                d1 = sign(pt, p0, p1)
                d2 = sign(pt, p1, p2)
                d3 = sign(pt, p2, p0)
                has_neg = (d1 < 0) or (d2 < 0) or (d3 < 0)
                has_pos = (d1 > 0) or (d2 > 0) or (d3 > 0)
                if not (has_neg and has_pos):
                    self.blend(x, y, color)

    def rounded_rect_outline(self, x0, y0, x1, y1, radius, width, color):
        """Draws a rounded rectangle border of the given stroke width."""
        for y in range(int(y0), int(y1) + 1):
            for x in range(int(x0), int(x1) + 1):
                cx = min(max(x, x0 + radius), x1 - radius)
                cy = min(max(y, y0 + radius), y1 - radius)
                dist = math.hypot(x - cx, y - cy)

                in_body_x = x0 + radius <= x <= x1 - radius
                in_body_y = y0 + radius <= y <= y1 - radius
                edge_dist = None
                if in_body_x:
                    edge_dist = min(y - y0, y1 - y)
                elif in_body_y:
                    edge_dist = min(x - x0, x1 - x)
                else:
                    edge_dist = abs(dist - radius)

                if edge_dist is not None and 0 <= edge_dist <= width:
                    self.blend(x, y, color)

    def line(self, x0, y0, x1, y1, width, color):
        steps = int(max(abs(x1 - x0), abs(y1 - y0))) * 2 + 1
        for i in range(steps + 1):
            t = i / steps
            x = x0 + (x1 - x0) * t
            y = y0 + (y1 - y0) * t
            self.circle(x, y, width / 2.0, color)


def build(size: int) -> Canvas:
    c = Canvas(size)
    s = size / 128.0  # design units are authored at 128 and scaled

    # Background panel with a soft vertical gradient
    for y in range(size):
        t = y / max(1, size - 1)
        r = int(BG[0] * (1 - t) + BG2[0] * t)
        g = int(BG[1] * (1 - t) + BG2[1] * t)
        b = int(BG[2] * (1 - t) + BG2[2] * t)
        for x in range(size):
            c.px[y][x] = (r, g, b, 255)

    # Vignette-ish rounded frame
    c.rounded_rect(0, 0, size - 1, size - 1, 22 * s, (0, 0, 0, 0))

    # Back bubble (amber, offset up-right) = the branch you did not take
    c.rounded_rect(58 * s, 18 * s, 114 * s, 52 * s, 10 * s, BUBBLE_BACK)

    # Front bubble (white, larger)
    c.rounded_rect(12 * s, 44 * s, 92 * s, 92 * s, 12 * s, BUBBLE_FRONT)

    # Proper filled tail: a triangle hanging off the lower-left of the bubble
    c.triangle(
        (26 * s, 90 * s),
        (44 * s, 90 * s),
        (24 * s, 110 * s),
        BUBBLE_FRONT,
    )

    # Text lines inside the front bubble
    for row, (x0, x1) in enumerate([(24, 70), (24, 78), (24, 56)]):
        y = (56 + row * 11) * s
        c.line(x0 * s, y, x1 * s, y, 5 * s, DOT)

    # Branching connector from the front bubble to the amber one
    c.line(86 * s, 62 * s, 102 * s, 40 * s, 2.4 * s, BRANCH)
    c.circle(105 * s, 36 * s, 3.6 * s, BRANCH)

    # Thin rounded border so the icon reads on both light and dark backgrounds
    c.rounded_rect_outline(1 * s, 1 * s, (128 - 1) * s, (128 - 1) * s, 22 * s, 2 * s,
                           (95, 100, 120, 90))

    return c


def write_png(path: Path, canvas: Canvas):
    size = canvas.size
    raw = bytearray()
    for y in range(size):
        raw.append(0)  # filter: none
        for x in range(size):
            raw.extend(canvas.px[y][x])

    def chunk(tag, data):
        out = struct.pack(">I", len(data)) + tag + data
        out += struct.pack(">I", zlib.crc32(tag + data) & 0xFFFFFFFF)
        return out

    png = b"\x89PNG\r\n\x1a\n"
    png += chunk(b"IHDR", struct.pack(">IIBBBBB", size, size, 8, 6, 0, 0, 0))
    png += chunk(b"IDAT", zlib.compress(bytes(raw), 9))
    png += chunk(b"IEND", b"")

    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_bytes(png)
    return len(png)


if __name__ == "__main__":
    for size, name in [(128, "Icon128.png"), (512, "Icon512.png")]:
        canvas = build(size)
        n = write_png(OUT / name, canvas)
        print(f"  ✓ {name:<14} {size}x{size}  {n/1024:.1f} KB")
    print(f"\nWrote to {OUT}")
