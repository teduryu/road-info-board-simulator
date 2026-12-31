# 第3世代 高速道路・都市高速 3色LED図形情報板

[← 仕様索引](../SPECIFICATIONS.md) | [ドキュメント索引](../README.md)

- **実装モジュール**: `src/boards/gen3-graphic.js`
- **字形データ**: `src/data/spec-led-fonts.json`（キー `nx_dig`, `nx_fun`, `nx_kji`, `sh_dig`, `sh_kji`）
- **SVGリグID**: `#rig-gen3-geom`（`src/rigs/gen3-graphic.js`）

## 仕様・設計根拠

### モードA：豊田JCT 2km手前 実機（NEXCO中日本・名古屋電機工業）

| 項目 | 仕様・実装値 | 根拠 |
| :--- | :--- | :--- |
| 盤面外形 | W 7,000 × H 6,000 × D 1,000 mm（3段アルミパネル継目・下端突出赤三角現在地） | 名古屋電機工業 豊田JCT実機写真（`01-01-11.jpg`） |
| 路線帯LED | 新東名・東名の2系統を連続発光3色LED帯（赤／橙／緑）＋ユニット継目＋引出線（クランク含む）で再現 | 実機写真・NEXCO標準仕様書 |
| 所要時間LED窓 | 4窓（御殿場JCT×2、浜松いなさJCT、三ヶ日JCT）、推定 1,595×473 mm（約160×48ドット） | 実機写真からの寸法計測 |
| 所要時間書体 | 角ゴシック・右詰め・縦長半角数字（45×24ドット, W/H≒0.54）＋「分」（45×36ドット） | 実機写真・NEXCO標準仕様書 |
| 標準表示例（作業中） | `150分`(橙) / `45分`(橙) / `170分`(赤) / `45分`(緑) | 実機写真（`01-01-11.jpg`） |
| 板面固定文字 | 和文は Zen Kaku Gothic New Medium、欧文は同 Bold を横に縮めた輪郭（`src/data/sign-outlines.js`）。公団ゴシックを自分の環境に入れていれば、和文はその書体で出す | 実機写真 |

### モードB：首都高速道路 C1/C2 公式図形情報板

| 項目 | 仕様・実装値 | 根拠 |
| :--- | :--- | :--- |
| 2段構成 | 上段：3色LED文字・所要時間表示部（推定280×84ドット、3行）／下段：緑地路線図板 | 首都高公式図形情報板案内・星和電機製品ページ |
| 路線網トポロジー | `B`(湾岸線)・`C2`(中央環状)・`C1`(都心環状)・`5`・`6`・`9`・`11`・`1`・`3`・`7`・`4`・`S1` 全路線網、五角形／丸形路線番号、進行方向矢印、首都高シンボル、「現在地」＋右側白上矢印 | 首都高公式図（`shutoko_geom.png`） |
| 渋滞・混雑LED表示 | 順調区間は消灯黒チャンネル、混雑区間は橙・渋滞区間は赤の区間分割連続発光＋事故`×`点滅 | 首都高公式図・実機運用仕様 |

## 実物準拠範囲と推定・補間事項
- **規格・実機準拠**: 豊田JCT実機（`01-01-11.jpg`）の盤面レイアウト、地名・出口枠（国道248・IC2 豊田東出口）・引出線形状、所要時間4窓の数値配色および右詰め縦長数字、ならびに首都高公式図の全路線トポロジー・盾マーク形状・区間分割発光方式は一次資料・実機写真に基づいています。
- **推定・補間事項**: 豊田JCT所要時間窓の160×48ドットおよび首都高上段の280×84ドットは実機写真・カタログ外観からの推定ドット数です（NEXCO各型式で実機解像度に個体差あり）。板面の書体は、実物の公団ゴシックとは少し違います（公団ゴシックは再配布できないため）。

## 編集ポイント
- **板の切り替え**: 豊田JCTと首都高は、画面の「板の種類」で選びます（URLでは3番目が `toyota` か `shutoko`。以前の `brown` と `gray` も読めます）。
- **渋滞・所要時間シナリオの変更**: `src/boards/gen3-graphic.js` 先頭の `GEOM_SCENARIOS` を編集します。
- **路線図・ラベルの調整**: 豊田JCTは `renderToyotaJct()`、首都高C1/C2は `renderShutoko()` をそれぞれ独立して編集できます。
- **公団ゴシックのローカル適用**: [`../FONTS.md`](../FONTS.md) の手順で `fonts/kodan_geom_clean.woff2` を生成します。

## 出典・一次資料
- 名古屋電機工業「高速道路向け道路情報表示装置」: https://www.nagoya-denki.co.jp/products/highway/
- 名古屋電機工業 豊田JCT 2km実機写真: https://www.nagoya-denki.co.jp/cms/wp-content/uploads/2022/02/01-01-11.jpg
- 名古屋電機工業 所要時間情報板写真: https://www.nagoya-denki.co.jp/cms/wp-content/uploads/2022/02/01-01-12.jpg
- NEXCO総研 標準仕様書（A/F型）: https://shop.ri-nexco.co.jp/contents/pdf/2107/738_126.pdf
- NEXCO総研 標準仕様書（K型）: https://shop.ri-nexco.co.jp/contents/pdf/2107/738_131.pdf
- NEXCO中日本 技術基準（xLSM型）: https://contract.c-nexco.co.jp/point/technical_standard/pdf/xlsm-type.pdf
- 首都高速道路「図形情報板」: https://www.shutoko.jp/driving/convenience/geometry/
- 首都高速道路「所要時間表示板」: https://www.shutoko.jp/driving/convenience/time/
- 星和電機「都市高速向け道路情報板（首都高）」: https://www.seiwa.co.jp/product/it/city_shuto.html?sc=01-0
