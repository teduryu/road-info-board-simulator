#!/usr/bin/env python3
"""
自作「公団丸ゴシック（Kodan Maru Gothic）」SVGアウトライン生成スクリプト

公団ゴシックの幾何学的な骨格（直立したりっしんべん・直線的足へん・簡潔な折れ）を
等幅の丸ペン（円端・円結合）で肉付けし、Shapely で単一パスへユニオン結合した
純粋な閉曲線 SVG パス（`src/data/kodan-maru-paths.js`）を生成します。

特徴:
- 外部商用フォント非依存（100% 自作幾何学アウトライン・MIT License 適合）
- 2D SVG（<path d="...">）だけでなく、HTML5 Canvas / Three.js の Path2D(d) にも流用可能
- GLYPH_STROKES に文字骨格を追加して再実行するだけで収録文字を拡張可能
"""

import json
import pathlib
import numpy as np
from shapely.geometry import LineString, Polygon
from shapely.geometry.polygon import orient
from shapely.ops import unary_union


UNITS_PER_EM = 1000
DEFAULT_STROKE_RADIUS = 40.0


def quad_curve(p0, p1, p2, n=20):
    ts = np.linspace(0.0, 1.0, n)
    return [
        (
            float((1 - t) ** 2 * p0[0] + 2 * (1 - t) * t * p1[0] + t ** 2 * p2[0]),
            float((1 - t) ** 2 * p0[1] + 2 * (1 - t) * t * p1[1] + t ** 2 * p2[1]),
        )
        for t in ts
    ]


# 1000x1000 (y-down) em-box geometric centerlines for Kodan Maru Gothic
GLYPH_STROKES = {
    "道": [
        # 辶 top geometric diagonal slash
        [(102, 128), (242, 240)],
        # 辶 horizontal bar + straight vertical drop + curved lower-left tail
        [(94, 424), (238, 424), (238, 690)] + quad_curve((238, 690), (232, 812), (90, 900), 18),
        # 辶 bottom horizontal sweep bar
        quad_curve((238, 678), (254, 868), (446, 892), 18) + [(908, 892)],
        # 首 top converging dots (丷)
        [(466, 102), (528, 220)],
        [(776, 102), (714, 220)],
        # 首 top horizontal bar
        [(352, 246), (898, 246)],
        # 首 center short vertical neck
        [(624, 246), (624, 356)],
        # 目 outer rounded-corner box
        [(416, 358), (836, 358), (836, 744), (416, 744), (416, 358)],
        # 目 inner 2 evenly spaced horizontal bars
        [(416, 486), (836, 486)],
        [(416, 616), (836, 616)],
    ],
    "路": [
        # 足へん top 口 (tall geometric box)
        [(114, 106), (382, 106), (382, 370), (114, 370), (114, 106)],
        # 足へん center vertical stem
        [(252, 370), (252, 864)],
        # 足へん right horizontal spur
        [(252, 584), (378, 584)],
        # 足へん left short vertical leg
        [(116, 542), (116, 882)],
        # 足へん straight geometric bottom foot bar
        [(96, 884), (402, 858)],
        # 各 top-left diagonal sweep
        [(596, 86)] + quad_curve((596, 86), (558, 260), (456, 412), 16),
        # 各 top bar + sweeping diagonal down-left
        [(574, 178), (866, 178)] + quad_curve((866, 178), (764, 424), (454, 564), 22),
        # 各 crossing diagonal down-right
        quad_curve((532, 294), (674, 444), (912, 564), 20),
        # 各 bottom 口 (wide rounded box)
        [(522, 622), (880, 622), (880, 892), (522, 892), (522, 622)],
    ],
    "情": [
        # 忄 central tall vertical stem
        [(246, 86), (246, 916)],
        # 忄 left straight vertical bar (Kodan Gothic hallmark)
        [(106, 272), (106, 520)],
        # 忄 right straight vertical bar (Kodan Gothic hallmark)
        [(366, 272), (366, 472)],
        # 青 top 3 parallel horizontal bars
        [(464, 184), (882, 184)],
        [(508, 304), (842, 304)],
        [(430, 424), (914, 424)],
        # 青 top center vertical stem
        [(674, 86), (674, 424)],
        # 月 left vertical stem
        [(506, 536), (506, 914)],
        # 月 top bar + right vertical stem + subtle inward bottom hook
        [(506, 536), (846, 536), (846, 864)] + quad_curve((846, 864), (844, 914), (772, 914), 12),
        # 月 inner 2 horizontal bars
        [(506, 660), (846, 660)],
        [(506, 778), (846, 778)],
    ],
    "報": [
        # 幸 top center vertical stem
        [(282, 86), (282, 314)],
        # 幸 top short horizontal bar
        [(134, 198), (434, 198)],
        # 幸 middle wide horizontal bar
        [(90, 314), (474, 314)],
        # 幸 two small diagonal strokes (丷)
        [(172, 356), (206, 474)],
        [(392, 356), (358, 474)],
        # 幸 lower horizontal bars + center vertical stem
        [(102, 514), (464, 514)],
        [(114, 678), (452, 678)],
        [(282, 514), (282, 914)],
        # 卩 tall left vertical stem
        [(572, 128), (572, 914)],
        # 卩 top bar + right drop + compact inward hook
        [(572, 128), (886, 128), (886, 304)] + quad_curve((886, 304), (884, 376), (788, 376), 14),
        # 又 horizontal + sweeping diagonal down-left
        [(572, 488), (874, 488)] + quad_curve((874, 488), (812, 744), (620, 898), 22),
        # 又 crossing diagonal leg down-right
        quad_curve((630, 566), (748, 742), (916, 902), 18),
    ],
}


def ring_to_svg(coords):
    pts = list(coords)
    if len(pts) >= 2 and pts[0] == pts[-1]:
        pts = pts[:-1]
    parts = [f"M{pts[0][0]:.1f} {pts[0][1]:.1f}"]
    for x, y in pts[1:]:
        parts.append(f"L{x:.1f} {y:.1f}")
    parts.append("Z")
    return "".join(parts)


def build_glyph_svg_path(strokes, radius=DEFAULT_STROKE_RADIUS):
    polys = []
    for st in strokes:
        if isinstance(st, tuple) and len(st) == 2 and isinstance(st[0], list):
            pts, r = st
        else:
            pts, r = st, radius
        line = LineString(pts)
        polys.append(line.buffer(r, cap_style="round", join_style="round", quad_segs=10))

    merged = unary_union(polys).simplify(1.4, preserve_topology=True)
    geoms = [merged] if isinstance(merged, Polygon) else list(merged.geoms)

    d_parts = []
    for poly in geoms:
        # Orient exterior CCW and holes CW so nonzero & evenodd both fill cleanly
        p = orient(poly, sign=1.0)
        d_parts.append(ring_to_svg(p.exterior.coords))
        for interior in p.interiors:
            d_parts.append(ring_to_svg(interior.coords))
    return "".join(d_parts)


def main():
    repo_root = pathlib.Path(__file__).resolve().parent.parent
    out_path = repo_root / "src" / "data" / "kodan-maru-paths.js"

    paths_map = {}
    for ch, strokes in GLYPH_STROKES.items():
        paths_map[ch] = build_glyph_svg_path(strokes, DEFAULT_STROKE_RADIUS)

    js = f"""/**
 * 自作「公団丸ゴシック（Kodan Maru Gothic）」ベクターアウトラインデータ
 *
 * 公団ゴシック（日本道路公団・建設省道路標識書体）の幾何学的骨格を丸ゴシック化した
 * 100% 自作の閉曲線 SVG パス集（MIT License / 外部商用フォント非依存）。
 *
 * - 座標系: 1000 × 1000 em-box（SVG 標準 y-down: 上端 0 〜 下端 1000）
 * - 生成元: scripts/build_kodan_maru_paths.py（骨格定義を追加して再生成・拡張可能）
 * - 用途: 2D SVG（<path d="...">）および Canvas / Three.js（new Path2D(d)）で共通利用可能
 */

export const KODAN_MARU_META = {{
  family: "KodanMaruGothic",
  unitsPerEm: {UNITS_PER_EM},
  yDown: true,
  strokeRadius: {DEFAULT_STROKE_RADIUS},
}};

export const KODAN_MARU_PATHS = {json.dumps(paths_map, ensure_ascii=False, indent=2)};

/**
 * SVG 親要素へ公団丸ゴシック 1 文字を中央揃えで描画するヘルパー
 *
 * @param {{SVGElement}} parent - 追加先の SVG <g> 等
 * @param {{string}} ch - 描画する 1 文字
 * @param {{number}} cx - 中心 X 座標
 * @param {{number}} cy - 中心 Y 座標
 * @param {{number}} sizePx - 文字高さ（px）
 * @param {{string}} fillCol - 塗り色
 * @param {{string|number}} [opacityVal="1"] - 不透明度
 * @param {{number}} [scaleX=1.0] - 長体/平体倍率（1.0 = 正体, 0.85 = 85%長体）
 * @returns {{boolean}} 収録文字を描画できた場合 true
 */
export function drawKodanMaruChar(parent, ch, cx, cy, sizePx, fillCol, opacityVal = "1", scaleX = 1.0) {{
  const d = KODAN_MARU_PATHS[ch];
  if (!d) return false;
  const scY = sizePx / KODAN_MARU_META.unitsPerEm;
  const scX = scY * scaleX;
  const ns = "http://www.w3.org/2000/svg";
  const path = document.createElementNS(ns, "path");
  path.setAttribute("d", d);
  path.setAttribute("fill", fillCol);
  path.setAttribute("fill-rule", "evenodd");
  path.setAttribute("opacity", String(opacityVal));
  path.setAttribute(
    "transform",
    `translate(${{cx.toFixed(1)}},${{cy.toFixed(1)}}) scale(${{scX.toFixed(5)}},${{scY.toFixed(5)}}) translate(-500,-500)`
  );
  parent.appendChild(path);
  return true;
}}

/**
 * SVG 親要素へ公団丸ゴシック文字列を等間隔で中央揃え描画するヘルパー
 */
export function drawKodanMaruText(parent, text, cx, cy, sizePx, pitchPx, fillCol, opacityVal = "1", scaleX = 1.0) {{
  const chars = Array.from(text);
  const startCx = cx - ((chars.length - 1) * pitchPx) / 2;
  chars.forEach((ch, i) => {{
    drawKodanMaruChar(parent, ch, startCx + i * pitchPx, cy, sizePx, fillCol, opacityVal, scaleX);
  }});
}}
"""

    out_path.write_text(js, encoding="utf-8")
    print(f"Generated {out_path} ({len(paths_map)} glyphs, {len(js):,} bytes)")


if __name__ == "__main__":
    main()
