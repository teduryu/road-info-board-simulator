# 第3世代 縦型トンネル情報板（補助警報表示板 SIB・坑口用）

[← 仕様索引](../SPECIFICATIONS.md) | [ドキュメント索引](../README.md)

- **実装モジュール**: `src/boards/gen3-sib-vertical.js`
- **字形データ**: `src/data/glyphs-15x13.js`（横型TIBと共通の15×13ドット字形）
- **SVGリグID**: `#rig-gen3-sib`（`index.html`）

## 仕様・設計根拠

| 項目 | 仕様・実装値 | 根拠 |
| :--- | :--- | :--- |
| 筐体外形 | W 600 × H 2,700 × D 250 mm | 国交省トンネル非常用設備仕様書 R3.3・名古屋電機工業製品仕様 |
| 表示部ドット構成 | 15 × 13ドット × 縦4文字（30 mmピッチ）、赤／橙2色LED | 同仕様書 R3.3 |
| 3文字文面配置 | 上詰め配置（最下段を空白とする） | 星和電機 SIB 実機写真 |
| 固定銘板 | 黄地反射板「トンネル内」 | 国交省仕様書 R3.3・実機写真 |
| 点滅灯 | 上段：赤灯（警報時）、下段：黄灯（補助時）、毎分80回点滅（半周期 375 ms） | 同仕様書 R3.3 |
| 交互表示 | 警報交互モード（「事故発生」⇔「進入禁止」）1.5秒切替 | 同仕様書 R3.3 |
| 支柱塗装 | 黒半艶＋黒柱（星和電機系）／標準 `N7.0` 柱切替対応 | メーカー製品写真 |

## 実物準拠範囲と推定・補間事項
- **規格・実機準拠**: W600×H2,700 mmの縦長筐体、15×13ドット×縦4文字（30 mmピッチ）、3文字文面の上詰め配置、赤／黄2灯の80回/分点滅、黄地「トンネル内」反射板は仕様書とメーカー実機写真に基づいています。
- **補間・簡略化**: 横型TIBと共通の `LOWER_GLYPHS` 15×13ドット配列を使用しています。

## 編集ポイント
- **表示文面の変更**: `src/core/modes.js` の `MODES[].frames` を編集します（3文字文面は自動で上詰め配置）。
- **ドット字形の編集**: 横型TIBと共通の `src/data/glyphs-15x13.js`（`LOWER_GLYPHS`）を編集します。
- **点滅周期・支柱塗装**: `src/boards/gen3-sib-vertical.js` の `meta.blinkHalfPeriodMs`（既定 `375` ms = 80回/分）および `updatePaint()` で調整します。

## 出典・一次資料
- 国土交通省「道路トンネル非常用設備 機器仕様書」（令和3年3月）: https://www.mlit.go.jp/tec/it/denki/kikisiyou/touitusiyou_08tnhijouyouR0303.pdf
- 名古屋電機工業「一般道向け道路情報表示装置」: https://www.nagoya-denki.co.jp/products/local-2/
- 名古屋電機工業 実機写真: https://www.nagoya-denki.co.jp/cms/wp-content/uploads/2022/02/02-02-02_1.jpg
- 星和電機「トンネル情報板（SIB・KIB）」: https://www.seiwa.co.jp/product/it/sibkib.html?sc=it_02
