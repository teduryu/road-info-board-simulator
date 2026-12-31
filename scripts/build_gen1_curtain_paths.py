#!/usr/bin/env python3
"""
第1世代 字幕式B型の幕に使う丸ゴシックの輪郭データ（src/data/gen1-curtain-paths.js）を作る。

元の書体は M PLUS Rounded 1c Bold（SIL Open Font License 1.1）です。
Google Fonts で配布されている MPLUSRounded1c-Bold.ttf を渡してください。追加のライブラリは要りません。

    python3 scripts/build_gen1_curtain_paths.py path/to/MPLUSRounded1c-Bold.ttf

src/boards/gen1-rollsign.js の GEN1_PRESETS に出てくる文字をすべて書き出します。
"""

import json
import pathlib
import re
import sys

from ttf_outline import TrueTypeFont

ROOT = pathlib.Path(__file__).resolve().parent.parent

HEADER = """/**
 * 第1世代 字幕式B型の幕に使う丸ゴシックの輪郭
 *
 * 元の書体: M PLUS Rounded 1c Bold（Copyright 2016 The Rounded M+ Project Authors）
 * ライセンス: SIL Open Font License 1.1（licenses/OFL-MPLUSRounded1c.txt）。このファイルは MIT License の対象外です。
 * 生成: scripts/build_gen1_curtain_paths.py（手で編集しない）
 *
 * 座標は 1000 × 1000 の字面、上が＋。
 */

"""


def main():
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    font = TrueTypeFont(sys.argv[1])
    src = (ROOT / "src/boards/gen1-rollsign.js").read_text(encoding="utf-8")
    block = src[src.index("export const GEN1_PRESETS"):]
    block = block[:block.index("};")]
    chars = sorted(set("".join(re.findall(r'"([^"]*)"', block))))
    paths = {ch: font.svg_path(ch) for ch in chars}
    missing = [ch for ch, d in paths.items() if not d]
    if missing:
        sys.exit("書体にない文字があります: " + "".join(missing))
    out = ROOT / "src/data/gen1-curtain-paths.js"
    body = ",\n".join(f"  {json.dumps(ch, ensure_ascii=False)}: \"{d}\"" for ch, d in paths.items())
    out.write_text(f"{HEADER}export const GEN1_CURTAIN_PATHS = {{\n{body},\n}};\n", encoding="utf-8")
    print(f"{out.relative_to(ROOT)}: {len(paths)}文字, {out.stat().st_size:,} bytes")


if __name__ == "__main__":
    main()
