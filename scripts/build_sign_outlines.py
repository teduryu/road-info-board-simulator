#!/usr/bin/env python3
"""
板や標識の固定文字を、書体から取り出した輪郭データにする。

見る人の端末に入っている書体や、外部の書体配信に頼らずに同じ字形を出すためのデータです。
何をどの書体から作るかは scripts/sign_outlines.json にまとめています。

    python3 scripts/build_sign_outlines.py --font-dir /path/to/fonts

Google Fonts で配布されている次のファイルを1つのフォルダに置いて渡してください（どれも SIL OFL 1.1）。
    MPLUSRounded1c-Light.ttf / MPLUSRounded1c-Bold.ttf / MPLUSRounded1c-ExtraBold.ttf
    ZenKakuGothicNew-Medium.ttf / ZenKakuGothicNew-Bold.ttf / YujiSyuku-Regular.ttf / YuseiMagic-Regular.ttf

追加のライブラリは要りません。書体が見つからないとき、文字の収録がないときは、代わりを探さずに止まります。
"""

import argparse
import json
import pathlib
import re
import sys

from ttf_outline import TrueTypeFont

ROOT = pathlib.Path(__file__).resolve().parent.parent

CREDITS = {
    "MPLUSRounded1c": ("M PLUS Rounded 1c（Copyright 2016 The Rounded M+ Project Authors）", "licenses/OFL-MPLUSRounded1c.txt"),
    "ZenKakuGothicNew": ("Zen Kaku Gothic New（Copyright 2022 The Zen Kaku Gothic Project Authors）", "licenses/OFL-ZenKakuGothicNew.txt"),
    "YuseiMagic": ("Yusei Magic（Copyright 2020 The Yusei Magic Project Authors）", "licenses/OFL-YuseiMagic.txt"),
    "YujiSyuku": ("Yuji Syuku（Copyright 2021 The Yuji Project Authors）", "licenses/OFL-Yuji.txt"),
}


def preset_chars(path):
    """ボードの *_PRESETS に書かれた表示文の文字をすべて集める"""
    src = (ROOT / path).read_text(encoding="utf-8")
    out = ""
    for m in re.finditer(r"const \w*_PRESETS = \{(.*?)\n\};", src, re.S):
        block = re.sub(r"//.*", "", m.group(1))
        out += "".join(re.findall(r'"([^"]*)"', block))
    if not out:
        sys.exit(f"{path} に表示文のプリセットが見つかりません")
    return out


def build(output, fonts):
    faces, credits = [], []
    for face in output["faces"]:
        font = fonts(face["font"])
        family = face["font"].split("-")[0]
        if family not in credits:
            credits.append(family)
        chars = sorted(set(face["chars"] + "".join(preset_chars(p) for p in face.get("presets", []))))
        rows = []
        for ch in chars:
            d = font.svg_path(ch)
            if d is None or (not d and not ch.isspace()):
                sys.exit(f"{face['font']} にない文字です: {ch}")
            key = json.dumps(ch, ensure_ascii=False)
            rows.append(f'  {key}: [{font.advance(ch)}, "{d}"],' if output.get("advance") else f'  {key}: "{d}",')
        faces.append(f"export const {face['export']} = {{\n" + "\n".join(rows) + "\n};\n")
        print(f"  {face['export']}: {len(chars)}文字")
    names = "\n".join(f" * 元の書体: {CREDITS[c][0]}" for c in credits)
    files = "、".join(CREDITS[c][1] for c in credits)
    shape = "値は [送り幅, 輪郭]。" if output.get("advance") else ""
    header = f"""/**
 * {output['title']}
 *
{names}
 * ライセンス: SIL Open Font License 1.1（{files}）。このファイルは MIT License の対象外です。
 * 生成: scripts/build_sign_outlines.py（手で編集しない）
 *
 * {shape}座標は 1000 × 1000 の字面、上が＋。
 */

"""
    path = ROOT / output["file"]
    path.write_text(header + "\n".join(faces), encoding="utf-8")
    print(f"{output['file']}: {path.stat().st_size:,} bytes")


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--font-dir", required=True, type=pathlib.Path)
    args = ap.parse_args()
    cache = {}

    def fonts(name):
        if name not in cache:
            path = args.font_dir / name
            if not path.is_file():
                sys.exit(f"書体が見つかりません: {path}")
            cache[name] = TrueTypeFont(path)
        return cache[name]

    manifest = json.loads((ROOT / "scripts/sign_outlines.json").read_text(encoding="utf-8"))
    for output in manifest["outputs"]:
        build(output, fonts)


if __name__ == "__main__":
    main()
