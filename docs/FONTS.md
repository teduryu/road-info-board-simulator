# フォント生成・ライセンス運用ガイド

[← ドキュメント索引](README.md)

## 1. 固定ドットマトリクスLEDフォント（`src/data/spec-led-fonts.json`）

NHL5形・BL13形・図形情報板（NEXCO・首都高）のLED表示部は、閲覧環境のOSフォントに依存せず実機ドット配列を再現するため、1bitビットマップを事前生成して `src/data/spec-led-fonts.json` に格納しています。

### 収録フォントセット

| キー | 対象機種 | 1文字ドット数（幅×高） | 用途 |
| :--- | :--- | :---: | :--- |
| `nhl5` | 国道 NHL5形 | `39 × 45` | 丸ゴシック体・線幅3ドット |
| `bl13_std` | 路側 BL13形 | `19 × 22` | 標準5文字/段（丸ゴシック体） |
| `bl13_cnd` | 路側 BL13形 | `13 × 22` | 6〜8文字圧縮長体（1ドット細線） |
| `nx_dig` | 図形情報板（豊田JCT） | `24 × 45` | 所要時間窓・縦長半角数字 |
| `nx_fun` | 図形情報板（豊田JCT） | `36 × 45` | 所要時間窓「分」 |
| `nx_kji` | 図形情報板（豊田JCT） | `39 × 45` | 所要時間窓「通行止」等 |
| `sh_dig` | 図形情報板（首都高） | `13 × 24` | 上段LED・半角数字/`C`/`k`/`m` |
| `sh_kji` | 図形情報板（首都高） | `21 × 24` | 上段LED・漢字/記号 |

### 再生成手順

`src/boards/gen3-nhl5.js` や `src/boards/gen3-bl13.js` のプリセットに新しい文字を追加した場合、以下を実行して `src/data/spec-led-fonts.json` と確認用コンタクトシート（`scripts/out_led_fonts/*.png`、`.gitignore` 対象）を更新できます。

```bash
# Google Fonts で配布されている次の4ファイルを1つのフォルダに置いて渡す
#   MPLUSRounded1c-Regular.ttf / MPLUSRounded1c-Light.ttf
#   ZenKakuGothicNew-Medium.ttf / ZenKakuGothicNew-Regular.ttf
python3 scripts/build_spec_led_fonts.py --font-dir /path/to/fonts
```

丸ゴシックは M PLUS Rounded 1c、角ゴシックは Zen Kaku Gothic New です。入っている書体で結果が変わらないよう、見つからないときは代わりの書体を探さずに止まります。数字（`nx_dig`）と矢印（`↖` `↗`）は書体を使わず図形で描きます。

## 2. 固定文字の輪郭

幕の文字、銘板、標識、3Dモデルの設備の文字は、どの端末でも同じ形に見えるよう、書体を読み込まず、輪郭のデータで描きます。使う文字だけを取り出しています。

| ファイル | 使っている所 | 元の書体 |
| :--- | :--- | :--- |
| `src/data/gen1-curtain-paths.js` | 第1世代のB型、C型、A型字幕式の文字 | M PLUS Rounded 1c Bold |
| `src/data/gen1-lens-paths.js` | 第1世代 A型透光式の文字 | M PLUS Rounded 1c Light |
| `src/data/sign-outlines.js` | 2Dの銘板、図形情報板の板面、名神の幕 | Zen Kaku Gothic New Medium / Bold、M PLUS Rounded 1c Bold |
| `src/data/sign-outlines-3d.js` | 3Dの標識、銘板、坑内の設備 | M PLUS Rounded 1c Bold / ExtraBold、Zen Kaku Gothic New Bold、Yuji Syuku（1970年の坑口の板）、Yusei Magic（手書きの看板） |

どのファイルにどの文字を入れるかは `scripts/sign_outlines.json` に書いてあります。機種のプリセット（`*_PRESETS`）の文字は自動で入ります。それ以外の文字を足すときは、`chars` に加えてから作り直します（追加のライブラリは要りません）。

```bash
# 上の表の書体の TTF を1つのフォルダに置いて渡す
python3 scripts/build_sign_outlines.py --font-dir /path/to/fonts
```

書体や文字が足りないときは、代わりを探さずに止まります。

## 3. 書体のライセンス

上の4つのファイルと `src/data/spec-led-fonts.json` は、次の書体から作ったデータです。MIT License の対象外で、元の書体と同じ SIL Open Font License 1.1 に従います。

| 書体 | ライセンス |
| :--- | :--- |
| M PLUS Rounded 1c | [`licenses/OFL-MPLUSRounded1c.txt`](../licenses/OFL-MPLUSRounded1c.txt) |
| Zen Kaku Gothic New | [`licenses/OFL-ZenKakuGothicNew.txt`](../licenses/OFL-ZenKakuGothicNew.txt) |
| Yuji Syuku | [`licenses/OFL-Yuji.txt`](../licenses/OFL-Yuji.txt) |
| Yusei Magic | [`licenses/OFL-YuseiMagic.txt`](../licenses/OFL-YuseiMagic.txt) |

再配布に条件のある書体は、フォントファイルだけでなく、そこから取り出した輪郭やドットのデータも入れません。

- **`GD-高速道路ゴシックJA-OTF`（公団ゴシック）**: 配布元 `readme.txt` にてウェブサイトでの再配布・組込配信には作者への連絡・許諾が必要と定められているため、同梱しません（フォントファイルは `.gitignore` で除外済み）。
- **商用書体（写研・モリサワ等）**: 同梱しません。

## 4. 公団ゴシックを自分の環境で使う

ご自身で入手した `GD-高速道路ゴシックJA-OTF`（`GDhwGoJA-OTF112b2.otf`）を、図形情報板の板面と名神の幕で使う場合は、以下を実行してください。板面で使用する文字だけを抽出した軽量サブセット `fonts/kodan_geom_clean.woff2`（`.gitignore` 対象）が生成され、入っていない文字（`殿`・`現`）は、ほかの書体で出ます。

```bash
python3 scripts/setup_local_fonts.py /path/to/GDhwGoJA-OTF112b2.otf
```

> **補足**: この書体を探すのは、ローカル環境（`localhost` / `127.0.0.1` / `::1`）だけです（`src/core/sign-text.js` の `detectKodanFont()`）。端末に入っていれば、公開ページでもその書体で出ます。SVGの保存では、いつも輪郭を使います。

## 5. 自作「公団丸ゴシック（Kodan Maru Gothic）」ベクターアウトライン（`src/data/kodan-maru-paths.js`）

昭和期の道路情報板銘板（「道路情報」など）に見られる、公団ゴシックの幾何学的骨格を丸ゴシック化した書体を 100% 自作の閉曲線 SVG パスとして整備しています（MIT License・外部商用フォント非依存）。

- **データ・ヘルパーモジュール**: `src/data/kodan-maru-paths.js`
  - `KODAN_MARU_META`（`1000 × 1000` em-box・SVG 標準 y-down）
  - `KODAN_MARU_PATHS`（文字キー → 単一ユニオン済み閉曲線 SVG `d` パス。2D SVG の `<path>` だけでなく、Canvas / Three.js の `new Path2D(d)` でもそのまま再利用可能）
  - `drawKodanMaruChar(...)` / `drawKodanMaruText(...)`（長体倍率 `scaleX` 対応の SVG 描画ヘルパー）
- **生成スクリプト**: `scripts/build_kodan_maru_paths.py`
  - `GLYPH_STROKES` に 1000×1000 座標系の骨格（線分・2次ベジェ曲線）を追加して `python3 scripts/build_kodan_maru_paths.py` を実行するだけで、他機種・他銘板向けの文字を同じデザイン言語のまま追加・再生成できます。
