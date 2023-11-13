"""
draws the toolbar icons: a small box (like the ones round names) with the
scan line running through it. two versions:

  dim  grey, shown on most pages
  lit  acid yellow, shown on pages that look like articles

run:  python3 tools/make_icons.py
writes icons/dim-16.png, icons/lit-16.png and so on.

png files are written by hand with python's standard library (zlib), so
there's nothing to install. a png is just: a header, the pixel rows
squashed with zlib, and an end marker.
"""

import struct
import zlib
from pathlib import Path

BG = (12, 12, 11, 255)
COLOURS = {"dim": (139, 138, 131, 255), "lit": (228, 255, 58, 255)}
SIZES = [16, 32, 48, 128]
OUT = Path(__file__).resolve().parent.parent / "icons"


def draw(size, colour):
    """returns rows of (r, g, b, a) pixels"""
    px = [[(0, 0, 0, 0)] * size for _ in range(size)]
    radius = max(2, round(size * 0.18))
    line = max(1, round(size / 16))  # line thickness

    # dark rounded square
    for y in range(size):
        for x in range(size):
            # distance into the nearest corner, for the rounding
            cx = min(x, size - 1 - x)
            cy = min(y, size - 1 - y)
            if cx < radius and cy < radius:
                dx, dy = radius - cx - 0.5, radius - cy - 0.5
                if dx * dx + dy * dy > radius * radius:
                    continue
            px[y][x] = BG

    # the box
    x0, x1 = round(size * 0.22), round(size * 0.78) - 1
    y0, y1 = round(size * 0.34), round(size * 0.66) - 1
    for y in range(y0, y1 + 1):
        for x in range(x0, x1 + 1):
            if x < x0 + line or x > x1 - line or y < y0 + line or y > y1 - line:
                px[y][x] = colour

    # the scan line, a little wider than the box
    ly = round(size * 0.5) - line // 2
    for y in range(ly, ly + line):
        for x in range(round(size * 0.1), round(size * 0.9)):
            px[y][x] = colour
    return px


def png(px):
    size = len(px)
    raw = b"".join(b"\x00" + b"".join(struct.pack("4B", *p) for p in row) for row in px)

    def chunk(kind, data):
        return struct.pack(">I", len(data)) + kind + data + struct.pack(">I", zlib.crc32(kind + data) & 0xFFFFFFFF)

    header = struct.pack(">IIBBBBB", size, size, 8, 6, 0, 0, 0)  # 8-bit rgba
    return b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", header) + chunk(b"IDAT", zlib.compress(raw, 9)) + chunk(b"IEND", b"")


if __name__ == "__main__":
    OUT.mkdir(exist_ok=True)
    for name, colour in COLOURS.items():
        for size in SIZES:
            (OUT / ("%s-%d.png" % (name, size))).write_bytes(png(draw(size, colour)))
    print("wrote icons to", OUT)
