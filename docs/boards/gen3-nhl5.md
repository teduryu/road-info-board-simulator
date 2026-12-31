# 第3世代 国道 NHL5形 3色LED道路情報表示装置

[← 仕様索引](../SPECIFICATIONS.md) | [ドキュメント索引](../README.md)

- **実装モジュール**: `src/boards/gen3-nhl5.js`
- **字形データ**: `src/data/spec-led-fonts.json`（キー `nhl5`、`scripts/build_spec_led_fonts.py` で生成）
- **SVGリグID**: `#rig-gen3-nhl`（`index.html`）

## 仕様・設計根拠

| 項目 | 仕様・実装値 | 根拠 |
| :--- | :--- | :--- |
| 筐体外形 | 約 W 7,020 × H 1,740 mm | **推定**（表示部に縁150 mmを足した値）。仕様書 R4.3 と H22.6 に外形の数値はない |
| 表示部ドット構成 | W 6,720 × H 1,440 mm = **672 × 144ドット**（10 mmピッチ） | 同仕様書 R4.3 |
| 筐体塗装 | マンセル `10R3/2` 半艶（景観グレー切替対応） | 同仕様書 R4.3 |
| 文字ドット構成 | **45 × 39ドット/字**（縦横比 W/H = 0.867）、行ピッチ48ドット（行間3ドット） | 同仕様書 R4.3・主制御機仕様書 R2.3 |
| 字間・文字数 | 標準字間9ドット（48ドット/字：14字/行、左シンボル時11字/行）、16字詰め時は字間3ドットへ自動圧縮 | 主制御機仕様書 R2.3 |
| 書体・線幅 | 丸ゴシック体、線幅3ドット（30 mm） | 国交省仕様書・国道19号実機写真 |
| 左端シンボル | 144 × 144ドット相当領域（48×48離散ドット配列で描画） | 国交省仕様書・岩崎電気製品情報 |
| 交互表示 | 「通行止⇔う回」で2画面を3秒ごとに切り替え（`NHL_PRESETS` の `frames`） | 交互表示ができることは同仕様書 R4.3。3秒は読み切れる長さとして決めた値 |
| 夜の減光 | 赤 1,040→85、橙 1,890→205、黄緑 1,430→120 cd/㎡ の比で減光（`src/core/led-luminance.js`） | 同仕様書 R4.3 の「標準」。画面で見える明るさに直す倍率は見え方の調整値 |
| 表示色・点滅灯 | 3色LED（赤・橙・黄緑）、点滅灯は非搭載 | 同仕様書 R4.3 |

## 実物準拠範囲と推定・補間事項
- **規格・実機準拠**: 672×144ドット（10 mmピッチ）、45×39ドット/字、行間3ドット・字間9/3ドットの自動レイアウト、`10R3/2` 塗装、および国道19号木曽（御岳山噴火通行止）・国道3号熊本（南高江町まで約20分）の表示例は仕様書・実機写真に基づいています。
- **補間・簡略化**: OSフォント非依存とするため、45×39固定ドット字形は丸ゴシック（M PLUS Rounded 1c、OFL 1.1）から線幅約3ドットで事前ラスタライズして `src/data/spec-led-fonts.json` へ格納しています。左端シンボルは48×48離散ドット配列による再現です。

## 編集ポイント
- **表示文面・シンボルの変更**: `src/boards/gen3-nhl5.js` 先頭の `NHL_PRESETS`（`sym`: `"accident" | "closed" | "work" | "snow" | "warn" | null`、`lines`: 3行セグメント配列）を編集します。
- **未収録文字の追加**: プリセット編集後に `python3 scripts/build_spec_led_fonts.py` を実行して `src/data/spec-led-fonts.json` を再生成します（詳細: [`../FONTS.md`](../FONTS.md)）。
- **シンボル図柄の調整**: 同ファイルの `drawNhlSymbol()` 内で48×48ドット図形を編集します。

## 出典・一次資料
- 国土交通省「道路情報表示装置 NHL形表示機 機器仕様書」（令和4年3月）: https://www.mlit.go.jp/tec/it/denki/kikisiyou/touitusiyou_02NHLjouhoubanR0403.pdf
- 国土交通省「道路情報表示装置 機器仕様書」（平成22年6月）: https://www.mlit.go.jp/tec/it/denki/kikisiyou/touitusiyou_02jouhoubanH2206.pdf
- 国土交通省「道路情報表示装置 主制御機 機器仕様書」（令和2年3月）: https://www.mlit.go.jp/tec/it/denki/kikisiyou/touitusiyou_14jouhoubanMCR0203.pdf
- 岩崎電気「道路情報表示システム」: https://www.iwasaki.co.jp/display/road_message_system/
- 建設電気技術協会『建設電気技術』Vol.176 基礎講座: https://www.kendenkyo.or.jp/wp/wp-content/uploads/2020/05/176_basic1.pdf
- 実機写真（国道19号 長野県木曽）: https://commons.wikimedia.org/wiki/File:LED_displays_on_R19_(Kiso,_Nagano,_Japan).JPG
- 実機写真（国道3号 熊本市藤崎宮北交差点）: https://commons.wikimedia.org/wiki/File:Road_information_board_route3_fujisakigu-kita-cross.jpg
