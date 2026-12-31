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
# システム標準の日本語ゴシック（Noto Sans CJK / IPA / ヒラギノ / 游ゴシック等）を使用
python3 scripts/build_spec_led_fonts.py

# 任意のフォントディレクトリやフォールバック書体を明示指定する場合
python3 scripts/build_spec_led_fonts.py --font-dir /path/to/fonts
python3 scripts/build_spec_led_fonts.py --fallback-font /path/to/NotoSansCJK-Regular.ttc
# 環境変数 ROAD_BOARD_FONT_DIR でも指定可能
```

## 2. 第三者フォントの再配布方針

公開リポジトリのライセンス遵守のため、再配布条件のある以下の第三者フォントバイナリはリポジトリに含めません（`.gitignore` で除外済み）。

- **`GD-高速道路ゴシックJA-OTF`（公団ゴシック）**: 配布元 `readme.txt` にてウェブサイトでの再配布・組込配信には作者への連絡・許諾が必要と定められているため、バイナリ非同梱。
- **商用フォント（モリサワ等）**: 商用ライセンス品のため、バイナリ非同梱。

## 3. オプション：ローカル環境での公団ゴシック適用

ご自身で入手した `GD-高速道路ゴシックJA-OTF`（`GDhwGoJA-OTF112b2.otf`）を図形情報板の板面固定文字に適用する場合は、以下を実行してください。板面で使用する文字だけを抽出した軽量サブセット `fonts/kodan_geom_clean.woff2`（`.gitignore` 対象）が生成され、未収録グリフ（`殿`・`現`）は自動的にシステムゴシックへフォールバックされます。

```bash
python3 scripts/setup_local_fonts.py /path/to/GDhwGoJA-OTF112b2.otf
```

> **補足**: `src/main.js` の `loadOptionalLocalFonts()` はローカル環境（`localhost` / `127.0.0.1` / `::1`）でのみ `fonts/kodan_geom_clean.woff2` を動的ロードします。GitHub Pages 等の公開ホスト上ではリクエスト自体を発行しないため、ブラウザコンソールに 404 エラーは出ません。

## 4. 自作「公団丸ゴシック（Kodan Maru Gothic）」ベクターアウトライン（`src/data/kodan-maru-paths.js`）

昭和期の道路情報板銘板（「道路情報」など）に見られる、公団ゴシックの幾何学的骨格を丸ゴシック化した書体を 100% 自作の閉曲線 SVG パスとして整備しています（MIT License・外部商用フォント非依存）。

- **データ・ヘルパーモジュール**: `src/data/kodan-maru-paths.js`
  - `KODAN_MARU_META`（`1000 × 1000` em-box・SVG 標準 y-down）
  - `KODAN_MARU_PATHS`（文字キー → 単一ユニオン済み閉曲線 SVG `d` パス。2D SVG の `<path>` だけでなく、Canvas / Three.js の `new Path2D(d)` でもそのまま再利用可能）
  - `drawKodanMaruChar(...)` / `drawKodanMaruText(...)`（長体倍率 `scaleX` 対応の SVG 描画ヘルパー）
- **生成スクリプト**: `scripts/build_kodan_maru_paths.py`
  - `GLYPH_STROKES` に 1000×1000 座標系の骨格（線分・2次ベジェ曲線）を追加して `python3 scripts/build_kodan_maru_paths.py` を実行するだけで、他機種・他銘板向けの文字を同じデザイン言語のまま追加・再生成できます。
