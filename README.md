# 日本の道路情報板・トンネル警報表示板シミュレーター

昭和47年規格の字幕式・電光式から、第3世代の3色LED情報板（NHL5形・縦型SIB・図形情報板・路側BL13形）まで、日本の実在する道路情報表示装置7機種を一次仕様書と実機写真に基づいて再現したブラウザシミュレーターです。

- **ライブデモ（GitHub Pages）**: https://teduryu.github.io/road-info-board-simulator/

## 収録機種と個別ドキュメント（7機種）

| # | 機種 | コード | 仕様・出典 |
| :-: | :--- | :--- | :--- |
| 1 | **第1世代 字幕式B型**（昭和47年建設省道企発第52号 図-1） | `src/boards/gen1-rollsign.js` | [`docs/boards/gen1-rollsign.md`](docs/boards/gen1-rollsign.md) |
| 2 | **第2世代 電光式A型**（昭和47年規格 参考図-3・白熱電球） | `src/boards/gen2-incandescent.js` | [`docs/boards/gen2-incandescent.md`](docs/boards/gen2-incandescent.md) |
| 3 | **第3世代 横型トンネル警報表示板（TIB）** | `src/boards/gen3-tib-horizontal.js` | [`docs/boards/gen3-tib-horizontal.md`](docs/boards/gen3-tib-horizontal.md) |
| 4 | **第3世代 国道NHL5形 3色LED情報板** | `src/boards/gen3-nhl5.js` | [`docs/boards/gen3-nhl5.md`](docs/boards/gen3-nhl5.md) |
| 5 | **第3世代 縦型トンネル情報板（SIB・坑口用）** | `src/boards/gen3-sib-vertical.js` | [`docs/boards/gen3-sib-vertical.md`](docs/boards/gen3-sib-vertical.md) |
| 6 | **第3世代 高速・都市高速 3色LED図形情報板** | `src/boards/gen3-graphic.js` | [`docs/boards/gen3-graphic.md`](docs/boards/gen3-graphic.md) |
| 7 | **第3世代 路側3色LED B型情報板（BL13形）** | `src/boards/gen3-bl13.js` | [`docs/boards/gen3-bl13.md`](docs/boards/gen3-bl13.md) |

全体の仕様索引は [`docs/SPECIFICATIONS.md`](docs/SPECIFICATIONS.md) を参照してください。

## ディレクトリ構成

ビルド不要のネイティブ ES Modules（`<script type="module">`）構成で、標識ごとにファイルを分割しています。

```text
.
├── index.html                  # UIシェル＋7機種分のSVGリグ定義
├── styles/main.css             # スタイルシート
├── src/
│   ├── main.js                 # エントリポイント（状態管理・UI配線・タイマー・SVG出力）
│   ├── core/
│   │   ├── svg.js              # SVG生成・ボルト・門型トラス共通ヘルパー
│   │   ├── led-matrix.js       # 固定ドットLEDフォント読込・Canvas描画エンジン
│   │   └── modes.js            # 全機種共通の表示シナリオ定義
│   ├── data/
│   │   ├── glyphs-15x13.js     # TIB/SIB共通 15×13ドット字形
│   │   ├── gen1-nar-paths.js   # 第1世代字幕用 ナールDBアウトライン
│   │   ├── gen2-bulb-glyphs.js # 第2世代電光式用 白熱電球字形・ルートマーク
│   │   └── spec-led-fonts.json # NHL5/BL13/図形情報板用 事前生成1bitドットフォント
│   └── boards/                 # 標識ごとの独立モジュール（index.js で登録）
│       ├── index.js
│       ├── gen1-rollsign.js
│       ├── gen2-incandescent.js
│       ├── gen3-tib-horizontal.js
│       ├── gen3-nhl5.js
│       ├── gen3-sib-vertical.js
│       ├── gen3-graphic.js
│       └── gen3-bl13.js
├── docs/
│   ├── SPECIFICATIONS.md       # 7機種の仕様・出典マスター索引
│   └── boards/*.md             # 標識ごとの詳細仕様・検証状況・一次資料URL
└── scripts/
    ├── build_spec_led_fonts.py # src/boards/*.js のプリセットから spec-led-fonts.json を再生成
    └── setup_local_fonts.py    # （任意）ローカル公団ゴシックのサブセットWOFF2化
```

## 開発・プレビュー手順（ローカル / GitHub Codespaces）

ES Modules を読み込むため、ローカル HTTP サーバー経由で開いてください（ビルド不要）。

```bash
python3 -m http.server 8080
```

ブラウザで `http://localhost:8080/` を開いて確認できます。GitHub Codespaces では `.devcontainer/devcontainer.json` により Python 3.12 と `pillow`, `fonttools`, `brotli` が自動導入されます。

## オプション：図形情報板への公団ゴシック適用

第三者フォントの再配布規定を遵守するため、この公開リポジトリには公団ゴシック等のフォントファイルは同梱していません。ご自身で入手した `GD-高速道路ゴシックJA-OTF`（`GDhwGoJA-OTF112b2.otf`）を図形情報板の板面へ適用する場合は、以下を実行してください（生成される `fonts/kodan_geom_clean.woff2` は `.gitignore` 対象です）。

```bash
python3 scripts/setup_local_fonts.py /path/to/GDhwGoJA-OTF112b2.otf
```
