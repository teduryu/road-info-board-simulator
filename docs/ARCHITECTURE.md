# アーキテクチャ・編集ガイド

[← ドキュメント索引](README.md)

本シミュレーターはビルドステップを持たないネイティブ ES Modules（`<script type="module">`）構成で動作し、GitHub Pages や `python3 -m http.server` でそのまま配信できます。

## ディレクトリ構成

```text
.
├── index.html                  # UIシェル＋SVG共通 <defs>（#rigsMount に各機種リグを展開）
├── styles/main.css             # UIおよびステージ用スタイルシート
├── LICENSE                     # MIT License
├── src/
│   ├── main.js                 # エントリポイント（リグ展開・状態管理・UI配線・タイマー・SVG書き出し）
│   ├── core/
│   │   ├── svg.js              # SVG要素生成・ボルト・門型トラス共通ヘルパー
│   │   ├── led-matrix.js       # spec-led-fonts.json の読込・LED Canvas描画キャッシュ
│   │   └── modes.js            # 全機種共通の11シナリオ定義（MODES）
│   ├── rigs/                   # 標識ごとのSVGリグ定義（#rig-<id>）
│   │   ├── index.js            # RIG_SVGS / mountAllRigs()（SVG名前空間で #rigsMount へ展開）
│   │   ├── gen1-rollsign.js
│   │   ├── gen2-incandescent.js
│   │   ├── gen3-tib-horizontal.js
│   │   ├── gen3-nhl5.js
│   │   ├── gen3-sib-vertical.js
│   │   ├── gen3-graphic.js
│   │   └── gen3-bl13.js
│   ├── data/
│   │   ├── glyphs-15x13.js     # TIB/SIB共通 15×13ドット字形（UPPER_GLYPHS / LOWER_GLYPHS）
│   │   ├── gen1-nar-paths.js   # 第1世代字幕用 ナールDBアウトラインパス
│   │   ├── gen2-bulb-glyphs.js # 第2世代電光式用 15×13文字・15×21ルートマーク
│   │   └── spec-led-fonts.json # NHL5/BL13/図形情報板用 事前生成1bitドットフォント
│   └── boards/                 # 標識ごとの独立ロジックモジュール
│       ├── index.js            # BOARD_LIST / BOARDS_BY_ID レジストリ
│       ├── gen1-rollsign.js
│       ├── gen2-incandescent.js
│       ├── gen3-tib-horizontal.js
│       ├── gen3-nhl5.js
│       ├── gen3-sib-vertical.js
│       ├── gen3-graphic.js
│       └── gen3-bl13.js
├── docs/                       # 仕様・設計・出典ドキュメント
└── scripts/                    # ドットフォント生成・ローカルフォント導入スクリプト
```

## ボードモジュールの共通インターフェース

`src/boards/*.js` の各モジュールは、以下の共通インターフェースを持つオブジェクトをエクスポートし、`src/boards/index.js` に登録します。

| プロパティ / メソッド | 必須 | 役割 |
| :--- | :---: | :--- |
| `id` | 必須 | 機種ID（`src/rigs/` の `#rig-<id>` およびボタンの `data-gen="<id>"` と一致） |
| `meta` | 必須 | UI表示用の名称・説明文・セクションラベル・塗装/仕様切替タイトル（`paintTitle`）・切替ボタン名・点滅灯有無（`hasBlinkLamp`）・点滅半周期（`blinkHalfPeriodMs`）・交互表示対応（`supportsAltFrames`）・出典パス（`docPath`） |
| `init()` | 任意 | 起動時1回限りの静的SVG部品（ボルト・レンズリブ・門型トラス等）の構築 |
| `updatePaint(isGray)` | 任意 | 筐体・支柱の塗装バリアント切替 |
| `render(mode, state)` | 必須 | 現在のシナリオ `mode` と状態 `state` に応じた盤面描画 |
| `renderFrame(mode, state)` | 任意 | 交互表示（1.5秒周期）でフレームのみを再描画する軽量フック |
| `updateLamps(mode, state)` | 任意 | 点滅灯・事故`×`マーク等の位相更新（DOM再構築を伴わない軽量更新） |

## よくある編集手順

### 1. 表示文面（プリセット）を変更する
各標識モジュールの先頭に定義されたプリセット定数を編集します。

- 第1世代 字幕式B型: `src/boards/gen1-rollsign.js` の `GEN1_PRESETS`
- 第2世代 電光式A型: `src/boards/gen2-incandescent.js` の `GEN2_PRESETS`
- 第3世代 横型TIB / 縦型SIB: `src/core/modes.js` の `MODES[].frames`
- 第3世代 国道NHL5形: `src/boards/gen3-nhl5.js` の `NHL_PRESETS`
- 第3世代 図形情報板: `src/boards/gen3-graphic.js` の `GEOM_SCENARIOS`
- 第3世代 路側BL13形: `src/boards/gen3-bl13.js` の `BL_PRESETS`

> **注意**: NHL5・BL13・図形情報板で未収録の文字を追加した場合は、[`FONTS.md`](FONTS.md) に従って `src/data/spec-led-fonts.json` を再生成してください。

### 2. 新しい標識（第8機種以降）を追加する
1. `src/rigs/<new-id>.js` に `<g id="rig-<new-id>" style="display:none">...</g>` をエクスポートし、`src/rigs/index.js` の `RIG_SVGS` に登録する。
2. `index.html` の `#genSelector` に切替ボタン（`data-gen="<new-id>"`）を追加する。
3. `src/boards/<new-id>.js` を作成し、共通インターフェースに沿ってエクスポートし、`src/boards/index.js` の `BOARD_LIST` に追加する。
4. `docs/boards/<new-id>.md` を作成し、`docs/SPECIFICATIONS.md`・`docs/README.md`・`README.md` の一覧へ追記する。
