#!/usr/bin/env python3
"""
Subset a locally obtained GD-高速道路ゴシックJA-OTF (GDhwGoJA-OTF112b2.otf) into
fonts/kodan_geom_clean.woff2 (gitignored) for the Gen 3 Graphic Information Board.
Automatically excludes empty glyphs (e.g. 殿, 現) so they cleanly fall back to
the system/Noto gothic font without blank gaps.

Usage:
  python3 scripts/setup_local_fonts.py path/to/GDhwGoJA-OTF112b2.otf
"""
import sys, os, subprocess
from fontTools.ttLib import TTFont
from fontTools.pens.boundsPen import BoundsPen

TARGET_CHARS = (
    "新東名東京御殿場浜松いなさ三ヶ日東海環状伊勢湾岸道四日市豊田東出口"
    "空港中央関東現在地"
    "名神高速道路岐阜羽島以東チェーン必要大垣－関ヶ原事故通行止天王山トンネル火災進入禁止米原雪一宮渋滞小牧車線規制栗東京都工事津南故障注意付近路面凍結彦根濃霧"
    "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789.- "
)

def main():
    if len(sys.argv) < 2:
        print("Usage: python3 scripts/setup_local_fonts.py path/to/GDhwGoJA-OTF112b2.otf")
        sys.exit(1)
    otf_path = sys.argv[1]
    font = TTFont(otf_path)
    gs = font.getGlyphSet()
    cmap = font.getBestCmap()

    valid_chars = []
    skipped = []
    for ch in sorted(set(TARGET_CHARS)):
        if ch == " ":
            valid_chars.append(ch)
            continue
        gname = cmap.get(ord(ch))
        if not gname:
            skipped.append(ch)
            continue
        pen = BoundsPen(gs)
        gs[gname].draw(pen)
        if pen.bounds is None:
            skipped.append(ch)
        else:
            valid_chars.append(ch)

    out_path = os.path.join("fonts", "kodan_geom_clean.woff2")
    os.makedirs("fonts", exist_ok=True)
    subprocess.check_call([
        "pyftsubset", otf_path,
        f"--text={''.join(valid_chars)}",
        "--flavor=woff2",
        f"--output-file={out_path}",
    ])
    print(f"Created {out_path} ({len(valid_chars)} chars). Skipped empty glyphs: {''.join(skipped)}")

if __name__ == "__main__":
    main()
