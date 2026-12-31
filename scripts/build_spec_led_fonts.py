#!/usr/bin/env python3
"""
固定ドットのLED字形（src/data/spec-led-fonts.json）を作る。

1. NHL5 (国交省 R4.3): 672x144 の表示部、1文字 45x39、丸ゴシック体
2. BL13 (BL形): 112x96 の表示部、標準 22x19 と長体 22x13（6〜8文字の行）、丸ゴシック体
3. 図形情報板 NEXCO (豊田JCT): 160x48 の所要時間窓。数字 45x24 は手作りの図形、「分」45x36、「通行止」45x39
4. 図形情報板 首都高: 漢字 24x21、数字 24x13

元の書体は、自由に再配布できる SIL Open Font License 1.1 の次の2つだけを使います。
Google Fonts で配布されているファイルを1つのフォルダに置き、--font-dir で渡してください。

- 丸ゴシック: M PLUS Rounded 1c（MPLUSRounded1c-Regular.ttf / MPLUSRounded1c-Light.ttf）
- 角ゴシック: Zen Kaku Gothic New（ZenKakuGothicNew-Medium.ttf / ZenKakuGothicNew-Regular.ttf）

入っている書体で結果が変わらないよう、見つからないときは代わりの書体を探さずに止まります。
"""

import argparse
import base64
import json
import math
import os
import re
from PIL import Image, ImageDraw, ImageFont

from ttf_outline import TrueTypeFont

OUT_DIR = "scripts/out_led_fonts"

MARU_REGULAR = "MPLUSRounded1c-Regular.ttf"
MARU_LIGHT = "MPLUSRounded1c-Light.ttf"
KAKU_MEDIUM = "ZenKakuGothicNew-Medium.ttf"
KAKU_REGULAR = "ZenKakuGothicNew-Regular.ttf"


def resolve_font(font_dir, filename):
    path = os.path.join(os.path.expanduser(font_dir or ""), filename)
    if not os.path.exists(path):
        raise SystemExit(f"{filename} が見つかりません。--font-dir か環境変数 ROAD_BOARD_FONT_DIR でフォルダを指定してください。")
    return path

def read_block(path, start_pat, end_pat):
    with open(path, encoding="utf-8") as f:
        txt = f.read()
    s = txt.find(start_pat)
    e = txt.find(end_pat, s) if end_pat else len(txt)
    return txt[s:e]

def extract_chars(blk):
    strs = re.findall(r'"([^"]+)"', blk)
    chars = set()
    for st in strs:
        if any(ord(c) > 127 for c in st) or re.match(r'^[\d分km℃－\s]+$', st):
            for c in st:
                if c not in ' \u3000':
                    chars.add(c)
    return sorted(chars)

nhl_chars = extract_chars(read_block("src/boards/gen3-nhl5.js", "export const NHL_PRESETS =", "const symCanvas"))
bl_blk = read_block("src/boards/gen3-bl13.js", "export const BL_PRESETS =", "export const gen3Bl13Board")
bl_chars = extract_chars(bl_blk)
# Find which BL13 rows have >= 6 chars (need condensed 22x13 glyphs)
bl_cnd_chars = set()
for st in re.findall(r'\["([^"]+)"\s*,\s*"(?:red|amber|green)"\]', bl_blk):
    if len(st) >= 6:
        for c in st:
            if c not in ' \u3000':
                bl_cnd_chars.add(c)
bl_cnd_chars = sorted(bl_cnd_chars)

shuto_chars = sorted(set("0123456789Ckm分通行止渋滞事故火災故障車混雑規制中順調空港中央まで↖⑤竹橋経由▲大橋↗"))
nexco_kanji = ["分", "通", "行", "止"]

def draw_diagonal_arrow(direction, w=21, h=24, super_s=8):
    """↖ ↗（元の書体にないので図形で描く）"""
    img = Image.new("L", (w * super_s, h * super_s), 0)
    dr = ImageDraw.Draw(img)
    pt = lambda x, y: ((x if direction == "↗" else w - x) * super_s, y * super_s)
    st = int(1.5 * super_s)
    dr.line([pt(3, 20.5), pt(18, 4)], fill=255, width=st)
    dr.line([pt(8.5, 4), pt(18.4, 4)], fill=255, width=st)
    dr.line([pt(18, 3.6), pt(18, 14)], fill=255, width=st)
    px = img.resize((w, h), Image.Resampling.BOX).load()
    return [[1 if px[x, y] >= 116 else 0 for x in range(w)] for y in range(h)]


def check_coverage(font_path, chars):
    cmap = TrueTypeFont(font_path).cmap
    missing = [ch for ch in chars if ord(ch) not in cmap]
    if missing:
        raise SystemExit(f"{os.path.basename(font_path)} にない文字があります: {''.join(missing)}")


def rasterize_glyph(ch, font_path, w, h, scale_x=1.0, thresh=128, pad_y=1, pad_x=1, super_s=4):
    """Render a single character cleanly into an exact (w x h) binary bitmap (list of rows of 0/1)."""
    sw, sh = w * super_s, h * super_s
    # Draw onto oversized canvas to measure exact ink bounding box
    canvas_w = int(sw * 2.0)
    canvas_h = int(sh * 2.0)
    # Start with font size roughly matching target height
    fsize = int(sh * 0.94)
    font = ImageFont.truetype(font_path, fsize)
    img = Image.new("L", (canvas_w, canvas_h), 0)
    draw = ImageDraw.Draw(img)
    draw.text((canvas_w // 4, canvas_h // 4), ch, fill=255, font=font)
    bbox = img.getbbox()
    if not bbox:
        return [[0]*w for _ in range(h)]

    crop = img.crop(bbox)
    cw, ch_px = crop.size

    # Special punctuation sizing so ・ ー － 〜 ○ ℃ keep natural proportions instead of stretching full box!
    if ch in ("・",):
        tw = max(super_s * 3, int(sw * 0.24))
        th = tw
    elif ch in ("ー", "－", "〜"):
        tw = int((w - 2 * pad_x) * super_s * 0.88)
        th = max(super_s * 2, int(ch_px * (tw / max(1, cw))))
        th = min(th, int((h - 2 * pad_y) * super_s * 0.45))
    elif ch in ("ｋ", "ｍ", "k", "m"):
        # Lowercase km slightly shorter than full kanji height (about 78% height, bottom-aligned)
        avail_w = int((w - 2 * pad_x) * super_s * scale_x)
        avail_h = int((h - 2 * pad_y) * super_s * 0.78)
        r = min(avail_w / cw, avail_h / ch_px)
        tw, th = max(1, int(cw * r)), max(1, int(ch_px * r))
    elif ch in ("℃",):
        avail_w = int((w - 2 * pad_x) * super_s * scale_x)
        avail_h = int((h - 2 * pad_y) * super_s * 0.88)
        r = min(avail_w / cw, avail_h / ch_px)
        tw, th = max(1, int(cw * r)), max(1, int(ch_px * r))
    else:
        avail_w = int((w - 2 * pad_x) * super_s)
        avail_h = int((h - 2 * pad_y) * super_s)
        # Preserve aspect ratio up to slight horizontal fit for condensed glyphs
        if scale_x < 0.99:
            tw = min(avail_w, max(1, int(cw * (avail_h / ch_px) * scale_x)))
            th = avail_h
        else:
            # Allow natural slightly-tall kanji proportion (39/45 = 0.867, 19/22 = 0.864)
            # Fit cleanly within (avail_w x avail_h)
            r = min(avail_w / cw, avail_h / ch_px)
            # For narrow kana like い/し/１ or thin kanji, don't blow up height beyond avail_h
            # For square kanji, gently condense horizontally to fill avail_w x avail_h like real LED boards
            if cw / ch_px > 0.88 and (avail_w / avail_h) < 0.92:
                tw = avail_w
                th = avail_h
            else:
                tw = max(1, int(cw * r))
                th = max(1, int(ch_px * r))

    resized = crop.resize((tw, th), Image.Resampling.LANCZOS)
    placed = Image.new("L", (sw, sh), 0)
    ox = (sw - tw) // 2
    if ch in ("ｋ", "ｍ", "k", "m"):
        oy = sh - pad_y * super_s - th
    else:
        oy = (sh - th) // 2
    placed.paste(resized, (ox, oy))

    # Downsample to exact (w, h) using BOX (area average) for faithful dot sampling
    small = placed.resize((w, h), Image.Resampling.BOX)
    px = small.load()
    grid = [[1 if px[x, y] >= thresh else 0 for x in range(w)] for y in range(h)]
    return grid


def draw_nexco_digit(d, w=24, h=45):
    """
    Hand-crafted geometric vector -> 45x24 (W/H=0.533) fixed dot-matrix bitmap
    for NEXCO 豊田JCT 図形情報板 (01-01-11.jpg & 01-01-12.jpg):
    - Stroke width: ~3.2 dots (matching NEXCO 30mm / 3-dot standard)
    - '1': vertical stem + short upper-left flag, NO bottom foot bar
    - '0': vertical stadium (straight vertical sides, rounded top/bottom), no slash
    - '4': closed triangle apex + protruding right vertical leg
    - '5': flat top + left vertical + rounded open lower bowl
    - '7': top bar with short left downward serif hook + gently curved leg
    """
    S = 8
    sw, sh = w * S, h * S
    img = Image.new("L", (sw, sh), 0)
    dr = ImageDraw.Draw(img)
    st = int(3.3 * S)  # ~3.3 dot stroke width -> clean 3-dot solid strokes

    def thick_poly(pts, width=st, closed=False):
        if closed:
            pts = pts + [pts[0]]
        for i in range(len(pts) - 1):
            dr.line([pts[i], pts[i+1]], fill=255, width=width)
        r = width // 2
        for (px, py) in pts:
            dr.ellipse([px - r, py - r, px + r, py + r], fill=255)

    def arc_pts(cx, cy, rx, ry, a0, a1, n=28):
        return [(cx + rx * math.cos(math.radians(a0 + (a1 - a0) * i / n)),
                 cy + ry * math.sin(math.radians(a0 + (a1 - a0) * i / n))) for i in range(n + 1)]

    m = 2.6 * S
    L, R = m, sw - m
    T, B = 2.8 * S, sh - 2.8 * S
    MX, MY = sw / 2, sh / 2

    if d == "0":
        rx = (R - L) / 2
        ry = 7.5 * S
        pts = (
            arc_pts(MX, T + ry, rx, ry, 180, 360) +
            [(R, B - ry)] +
            arc_pts(MX, B - ry, rx, ry, 0, 180) +
            [(L, T + ry)]
        )
        thick_poly(pts, closed=True)
    elif d == "1":
        # Vertical stem slightly right of center + short upper-left angled flag, NO bottom bar
        stem_x = sw * 0.60
        thick_poly([(stem_x, T), (stem_x, B)])
        thick_poly([(stem_x, T + 0.5*S), (sw * 0.24, T + 6.0*S)])
    elif d == "2":
        rx = (R - L) / 2
        ry = 7.2 * S
        top_arc = arc_pts(MX, T + ry, rx, ry, 195, 360)
        # Smooth curve down to bottom-left, then horizontal bottom bar
        diag = [(R, T + ry + 2.0*S), (MX + 2*S, MY + 4*S), (L, B)]
        thick_poly(top_arc + diag + [(R, B)])
    elif d == "3":
        rx = (R - L) / 2
        mid_y = MY - 1.2 * S
        ry_t = (mid_y - T) / 2
        ry_b = (B - mid_y) / 2
        top_bowl = arc_pts(MX, T + ry_t, rx, ry_t, 195, 450)
        bot_bowl = arc_pts(MX, mid_y + ry_b, rx, ry_b, 270, 525)
        thick_poly(top_bowl)
        thick_poly(bot_bowl)
        thick_poly([(MX - 2.2*S, mid_y), (MX + 1.8*S, mid_y)])
    elif d == "4":
        # Closed triangle apex + horizontal crossbar + protruding right vertical leg
        stem_x = R - 3.6 * S
        bar_y = B - 11.5 * S
        thick_poly([(stem_x, T), (L, bar_y), (R, bar_y)])
        thick_poly([(stem_x, T), (stem_x, B)])
    elif d == "5":
        # Flat top + left vertical + rounded open lower bowl
        mid_y = MY - 3.2 * S
        thick_poly([(R - 0.5*S, T), (L + 0.8*S, T), (L + 0.4*S, mid_y + 1.5*S)])
        rx = (R - L) / 2
        ry = (B - mid_y) / 2
        bowl = [(L + 0.8*S, mid_y + 1.0*S), (MX + 1.5*S, mid_y)] + arc_pts(MX, mid_y + ry, rx, ry, 285, 520)
        thick_poly(bowl)
    elif d == "6":
        rx = (R - L) / 2
        ry_b = 8.4 * S
        # Sweeping top curve down left side into closed bottom bowl
        top_c = arc_pts(MX + 0.5*S, T + 8.5*S, rx, 8.5*S, 330, 180)
        thick_poly(top_c + [(L, B - ry_b)])
        bowl = arc_pts(MX, B - ry_b, rx, ry_b, 0, 360)
        thick_poly(bowl, closed=True)
    elif d == "7":
        # Real Toyota JCT 01-01-11.jpg '7': top bar with short downward left hook + gentle curve down
        thick_poly([(L, T + 5.0*S), (L, T), (R, T)])
        pts = [(R, T), (R - 1.0*S, T + 5.5*S), (MX + 1.0*S, MY + 1.5*S), (MX - 2.2*S, B - 8*S), (MX - 3.0*S, B)]
        thick_poly(pts)
    elif d == "8":
        rx_t = (R - L) * 0.46
        rx_b = (R - L) * 0.50
        mid_y = MY - 1.2 * S
        ry_t = (mid_y - T) / 2
        ry_b = (B - mid_y) / 2
        thick_poly(arc_pts(MX, T + ry_t, rx_t, ry_t, 0, 360), closed=True)
        thick_poly(arc_pts(MX, mid_y + ry_b, rx_b, ry_b, 0, 360), closed=True)
    elif d == "9":
        rx = (R - L) / 2
        ry_t = 8.2 * S
        thick_poly(arc_pts(MX, T + ry_t, rx, ry_t, 0, 360), closed=True)
        bot_c = [(R, T + ry_t)] + arc_pts(MX - 0.5*S, B - 8.5*S, rx, 8.5*S, 0, 150)
        thick_poly(bot_c)

    small = img.resize((w, h), Image.Resampling.BOX)
    px = small.load()
    return [[1 if px[x, y] >= 115 else 0 for x in range(w)] for y in range(h)]


def pack_grid(grid):
    """Pack binary 2D grid (h x w) into compact base64 bitstring."""
    h = len(grid)
    w = len(grid[0]) if h else 0
    bits = []
    for row in grid:
        bits.extend(row)
    out = bytearray((len(bits) + 7) // 8)
    for i, b in enumerate(bits):
        if b:
            out[i >> 3] |= (1 << (7 - (i & 7)))
    return base64.b64encode(bytes(out)).decode("ascii")


def save_contact_sheet(glyphs, w, h, title, out_path, cols_per_row=16, scale=3):
    keys = list(glyphs.keys())
    rows_n = (len(keys) + cols_per_row - 1) // cols_per_row
    cell_w = w * scale + 10
    cell_h = h * scale + 16
    img = Image.new("RGB", (cols_per_row * cell_w + 16, rows_n * cell_h + 32), (16, 18, 20))
    dr = ImageDraw.Draw(img)
    dr.text((8, 6), f"{title} ({len(keys)} chars, {w}x{h} dots)", fill=(200, 210, 220))
    for idx, ch in enumerate(keys):
        gx = idx % cols_per_row
        gy = idx // cols_per_row
        ox = 8 + gx * cell_w
        oy = 28 + gy * cell_h
        dr.rectangle([ox - 1, oy - 1, ox + w * scale, oy + h * scale], outline=(42, 46, 52), fill=(10, 12, 14))
        grid = glyphs[ch]
        for r in range(h):
            for c in range(w):
                if grid[r][c]:
                    x0 = ox + c * scale
                    y0 = oy + r * scale
                    dr.ellipse([x0, y0, x0 + scale - 1, y0 + scale - 1], fill=(255, 165, 28))
    img.save(out_path)


def main():
    parser = argparse.ArgumentParser(
        description="Build spec-conformant fixed dot-matrix LED bitmap fonts (src/data/spec-led-fonts.json)."
    )
    parser.add_argument(
        "--font-dir",
        default=os.environ.get("ROAD_BOARD_FONT_DIR", ""),
        help="Directory containing the two OFL font families listed above (or set ROAD_BOARD_FONT_DIR).",
    )
    args = parser.parse_args()

    os.makedirs(OUT_DIR, exist_ok=True)
    FONT_MARU_NHL = resolve_font(args.font_dir, MARU_REGULAR)
    FONT_MARU_BL_STD = resolve_font(args.font_dir, MARU_LIGHT)
    FONT_MARU_BL_CND = resolve_font(args.font_dir, MARU_LIGHT)
    FONT_KAKU_NEXCO = resolve_font(args.font_dir, KAKU_MEDIUM)
    FONT_KAKU_SHUTO = resolve_font(args.font_dir, KAKU_REGULAR)

    check_coverage(FONT_MARU_NHL, nhl_chars)
    check_coverage(FONT_MARU_BL_STD, bl_chars)
    check_coverage(FONT_KAKU_NEXCO, nexco_kanji)
    check_coverage(FONT_KAKU_SHUTO, [ch for ch in shuto_chars if ch not in "↖↗"])

    # 1. Build NHL5 (45x39, 丸ゴシック体)
    nhl_glyphs = {}
    for ch in nhl_chars:
        nhl_glyphs[ch] = rasterize_glyph(ch, FONT_MARU_NHL, 39, 45, thresh=136, pad_x=1, pad_y=1)
    save_contact_sheet(nhl_glyphs, 39, 45, "NHL5 MLIT R4.3 (M PLUS Rounded 1c)", os.path.join(OUT_DIR, "sheet_nhl5.png"), cols_per_row=14, scale=2)

    # 2. Build BL13 Standard (22x19, 丸ゴシック体)
    bl_std_glyphs = {}
    for ch in bl_chars:
        bl_std_glyphs[ch] = rasterize_glyph(ch, FONT_MARU_BL_STD, 19, 22, thresh=104, pad_x=0, pad_y=0)
    save_contact_sheet(bl_std_glyphs, 19, 22, "BL13 Std 5-char/row (M PLUS Rounded 1c Light)", os.path.join(OUT_DIR, "sheet_bl13_std.png"), cols_per_row=16, scale=3)

    # 3. Build BL13 Condensed (22x13, 6-8 char compressed rows like 積雪・凍結のため, thin 1-dot strokes)
    bl_cnd_glyphs = {}
    for ch in bl_cnd_chars:
        bl_cnd_glyphs[ch] = rasterize_glyph(ch, FONT_MARU_BL_CND, 13, 22, scale_x=0.76, thresh=92, pad_x=0, pad_y=0)
    save_contact_sheet(bl_cnd_glyphs, 13, 22, "BL13 Condensed 6-8 char/row", os.path.join(OUT_DIR, "sheet_bl13_cnd.png"), cols_per_row=16, scale=3)

    # 4. Build GEOM NEXCO (45x24 hand-crafted digits + 45x36 分 + 45x39 通行止)
    nexco_digits = {d: draw_nexco_digit(d, 24, 45) for d in "0123456789"}
    save_contact_sheet(nexco_digits, 24, 45, "GEOM NEXCO Digits (Toyota JCT)", os.path.join(OUT_DIR, "sheet_nexco_digits.png"), cols_per_row=10, scale=3)

    nexco_kanji_glyphs = {}
    nexco_kanji_glyphs["分"] = rasterize_glyph("分", FONT_KAKU_NEXCO, 36, 45, thresh=128, pad_x=1, pad_y=1)
    for ch in ["通", "行", "止"]:
        nexco_kanji_glyphs[ch] = rasterize_glyph(ch, FONT_KAKU_NEXCO, 39, 45, thresh=128, pad_x=1, pad_y=1)
    save_contact_sheet({k: v for k, v in nexco_kanji_glyphs.items() if k != "分"}, 39, 45, "GEOM NEXCO Kanji", os.path.join(OUT_DIR, "sheet_nexco_kanji.png"), cols_per_row=4, scale=3)

    # 5. Build GEOM Shutoko (24x21 kanji + 24x13 digits, 角ゴシック体)
    shuto_kanji_glyphs = {}
    shuto_digit_glyphs = {}
    for ch in shuto_chars:
        if ch in "↖↗":
            shuto_kanji_glyphs[ch] = draw_diagonal_arrow(ch)
        elif ch in "0123456789Ckm":
            shuto_digit_glyphs[ch] = rasterize_glyph(ch, FONT_KAKU_SHUTO, 13, 24, thresh=116, pad_x=0, pad_y=1)
        else:
            shuto_kanji_glyphs[ch] = rasterize_glyph(ch, FONT_KAKU_SHUTO, 21, 24, thresh=116, pad_x=0, pad_y=1)
    save_contact_sheet(shuto_kanji_glyphs, 21, 24, "GEOM Shutoko Kanji (Zen Kaku Gothic New)", os.path.join(OUT_DIR, "sheet_shuto_kanji.png"), cols_per_row=10, scale=3)
    save_contact_sheet(shuto_digit_glyphs, 13, 24, "GEOM Shutoko Digits (Zen Kaku Gothic New)", os.path.join(OUT_DIR, "sheet_shuto_digits.png"), cols_per_row=12, scale=3)

    # Save packed JSON
    bundle = {
        "nhl5":      {"w": 39, "h": 45, "g": {k: pack_grid(v) for k, v in nhl_glyphs.items()}},
        "bl13_std":  {"w": 19, "h": 22, "g": {k: pack_grid(v) for k, v in bl_std_glyphs.items()}},
        "bl13_cnd":  {"w": 13, "h": 22, "g": {k: pack_grid(v) for k, v in bl_cnd_glyphs.items()}},
        "nx_dig":    {"w": 24, "h": 45, "g": {k: pack_grid(v) for k, v in nexco_digits.items()}},
        "nx_fun":    {"w": 36, "h": 45, "g": {"分": pack_grid(nexco_kanji_glyphs["分"])}},
        "nx_kji":    {"w": 39, "h": 45, "g": {k: pack_grid(v) for k, v in nexco_kanji_glyphs.items() if k != "分"}},
        "sh_dig":    {"w": 13, "h": 24, "g": {k: pack_grid(v) for k, v in shuto_digit_glyphs.items()}},
        "sh_kji":    {"w": 21, "h": 24, "g": {k: pack_grid(v) for k, v in shuto_kanji_glyphs.items()}},
    }
    json_str = json.dumps(bundle, ensure_ascii=False, separators=(",", ":"))
    OUT_JSON = "src/data/spec-led-fonts.json"
    os.makedirs(os.path.dirname(OUT_JSON), exist_ok=True)
    with open(OUT_JSON, "w", encoding="utf-8") as f:
        f.write(json_str)

    print(f"Generated {OUT_JSON}: {len(json_str):,} bytes ({len(json_str)/1024:.1f} KB)")
    print("Contact sheets saved to:", OUT_DIR)


if __name__ == "__main__":
    main()
