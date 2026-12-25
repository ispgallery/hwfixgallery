#!/usr/bin/env python3
"""Write simple PNG icons for the PWA without extra libraries."""
import os
import struct
import zlib

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ASSETS = os.path.join(ROOT, "assets")


def chunk(tag, data):
    return struct.pack(">I", len(data)) + tag + data + struct.pack(">I", zlib.crc32(tag + data) & 0xFFFFFFFF)


def write_png(path, size, maskable=False):
    bg = (9, 10, 9, 255)
    accent = (79, 227, 78, 255)
    ink = (4, 33, 10, 255)
    rows = []
    pad = int(size * (0.18 if maskable else 0.08))
    inner = size - 2 * pad
    radius = int(inner * 0.28)
    for y in range(size):
        row = bytearray([0])
        for x in range(size):
            px, py = x - pad, y - pad
            color = bg
            if 0 <= px < inner and 0 <= py < inner:
                dx = min(px, inner - 1 - px)
                dy = min(py, inner - 1 - py)
                inside = dx >= radius or dy >= radius or (radius - dx) ** 2 + (radius - dy) ** 2 <= radius ** 2
                if inside:
                    color = accent
                    # wrench-like mark
                    cx, cy = inner / 2, inner / 2
                    if abs((px - cx) + (py - cy) * 0.15) < inner * 0.08 and abs(py - cy) < inner * 0.28:
                        color = ink
                    if (px - inner * 0.32) ** 2 + (py - inner * 0.68) ** 2 < (inner * 0.08) ** 2:
                        color = ink
            row.extend(color)
        rows.append(bytes(row))
    raw = b"".join(rows)
    ihdr = struct.pack(">IIBBBBB", size, size, 8, 6, 0, 0, 0)
    png = b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", ihdr) + chunk(b"IDAT", zlib.compress(raw, 9)) + chunk(b"IEND", b"")
    with open(path, "wb") as fh:
        fh.write(png)


def write_ico(path, png_path):
    with open(png_path, "rb") as fh:
        png = fh.read()
    # ICO with embedded PNG
    header = struct.pack("<HHH", 0, 1, 1)
    entry = struct.pack("<BBBBHHII", 32, 32, 0, 0, 1, 32, len(png), 22)
    with open(path, "wb") as fh:
        fh.write(header + entry + png)


def main():
    os.makedirs(ASSETS, exist_ok=True)
    write_png(os.path.join(ASSETS, "favicon-32.png"), 32)
    write_png(os.path.join(ASSETS, "apple-touch-icon.png"), 180)
    write_png(os.path.join(ASSETS, "icon-192.png"), 192)
    write_png(os.path.join(ASSETS, "icon-512.png"), 512)
    write_png(os.path.join(ASSETS, "icon-maskable-512.png"), 512, maskable=True)
    write_ico(os.path.join(ASSETS, "favicon.ico"), os.path.join(ASSETS, "favicon-32.png"))
    # root favicon.ico referenced by some browsers
    write_ico(os.path.join(ROOT, "favicon.ico"), os.path.join(ASSETS, "favicon-32.png"))
    print("icons written")


if __name__ == "__main__":
    main()
