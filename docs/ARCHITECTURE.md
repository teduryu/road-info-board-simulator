# アーキテクチャ・編集ガイド

[← ドキュメント索引](README.md)

本シミュレーターはビルドステップを持たないネイティブ ES Modules（`<script type="module">`）構成で動作し、GitHub Pages や `python3 -m http.server` でそのまま配信できます。

## ディレクトリ構成

```text
.
├── index.html                  # 純粋なUIシェル（~81行：#genSelector・#svgDefsMount・#rigsMount を動的展開）
├── styles/main.css             # UIおよびステージ用スタイルシート
├── LICENSE                     # MIT License
├── src/
│   ├── main.js                 # エントリポイント（動的タブ生成・URLハッシュ同期・WAI-ARIAキーボード操作・状態管理・SVG書き出し）
│   ├── core/
│   │   ├── svg.js              # SVG要素生成・ボルト・門型トラス共通ヘルパー
│   │   ├── alarm.js            # 警報の一連の動き（通報 → 表示と警報音 → 自動停止 → 消滅）。2D・3D共用
│   │   ├── night.js            # 夜に、光っていない部品だけを暗くする
│   │   ├── cycle.js            # 点滅・交互表示の時計（起点からの経過時間で数え、毎分の回数がずれない）
│   │   ├── led-luminance.js    # LEDの昼夜の輝度（仕様値）と、2Dで描く色。3D の led-optics.js も同じ値を使う
│   │   ├── led-matrix.js       # spec-led-fonts.json の読込・LED Canvas描画キャッシュ
│   │   └── modes.js            # 全機種共通の11シナリオ定義（MODES）
│   ├── rigs/                   # 共通SVG <defs> と標識ごとのSVGリグ定義
│   │   ├── index.js            # mountSvgDefs() / mountAllRigs()（SVG名前空間で展開）
│   │   ├── defs.js             # 7機種共通グラデーション・フィルタ・パターン定義
│   │   ├── gen1-rollsign.js
│   │   ├── gen2-incandescent.js
│   │   ├── gen3-tib-horizontal.js
│   │   ├── gen3-nhl5.js
│   │   ├── gen3-sib-vertical.js
│   │   ├── gen3-graphic.js
│   │   └── gen3-bl13.js
│   ├── data/
│   │   ├── glyphs-15x13.js     # TIB/SIB共通 15×13ドット字形（UPPER_GLYPHS / LOWER_GLYPHS）
│   │   ├── gen1-curtain-paths.js # 第1世代字幕用 丸ゴシックの輪郭（M PLUS Rounded 1c・OFL）
│   │   ├── gen2-bulb-glyphs.js # 第2世代電光式用 15×13文字・15×21ルートマーク
│   │   └── spec-led-fonts.json # NHL5/BL13/図形情報板用 事前生成1bitドットフォント
│   └── boards/                 # 標識ごとの独立ロジックモジュール
│       ├── index.js            # BOARD_LIST / BOARDS_BY_ID レジストリ
│       ├── gen1-rollsign.js
│       ├── gen2-incandescent.js
│       ├── gen3-tib-horizontal.js
│       ├── gen3-nhl5.js
│       ├── gen3-sib-vertical.js
│       ├── gen3-graphic.js     # 図形情報板ディスパッチャ・シナリオ定義
│       ├── graphic/
│       │   ├── toyota-jct.js   # NEXCO 豊田JCT 2km手前 実機描画
│       │   └── shutoko.js      # 首都高 C1/C2公式 全路線網描画
│       └── gen3-bl13.js
├── licenses/                   # 元にした書体のライセンス（SIL Open Font License 1.1）
├── docs/                       # 仕様・設計・出典ドキュメント
└── scripts/                    # ドットフォント生成・ローカルフォント導入スクリプト
```

## ボードモジュールの共通インターフェース

`src/boards/*.js` の各モジュールは、以下の共通インターフェースを持つオブジェクトをエクスポートし、`src/boards/index.js` に登録します。

| プロパティ / メソッド | 必須 | 役割 |
| :--- | :---: | :--- |
| `id` | 必須 | 機種ID（`src/rigs/` の `#rig-<id>` およびURLハッシュと一致） |
| `meta` | 必須 | タブ表示用（`tabTag` / `tabTitle` / `tabSub`）・UI説明文・セクションラベル・塗装/仕様切替タイトル（`paintTitle`）・切替ボタン名・点滅灯有無（`hasBlinkLamp`）・点滅半周期（`blinkHalfPeriodMs`）・交互表示対応（`supportsAltFrames`、1画面の長さ `altFramePeriodMs`）・警報の流れ（`hasAlarmFlow`）・大きさの比較図に使う外形（`size`、mm）・ボタンの言葉（`modeLabels`。板に出る内容に合わせる）・出典パス（`docPath`） |
| `init()` | 任意 | 起動時1回限りの静的SVG部品（ボルト・レンズリブ・門型トラス・固定LEDソケット等）の構築 |
| `updatePaint(isGray)` | 任意 | 表示中機種の筐体・支柱塗装バリアント切替 |
| `render(mode, state)` | 必須 | 現在のシナリオ `mode` と状態 `state` に応じた盤面描画 |
| `frameCount(mode)` | 任意 | 交互表示の画面の数。省くと `supportsAltFrames` の機種だけ `mode.frames` の数 |
| `renderFrame(mode, state)` | 任意 | 交互表示（既定1.5秒周期）でフレームのみを再描画する軽量フック |
| `updateLamps(mode, state)` | 任意 | 点滅灯・事故`×`マーク等の位相更新（DOM再構築を伴わない軽量更新） |

## URLハッシュ共有とキーボード操作

- **URLハッシュ同期**: `#<機種ID>/<シナリオID>/<塗装モード>/<時間帯>` 形式で現在状態を自動反映・復元します（例：`#gen3-geom/jiko/gray/night` で首都高C1/C2・事故発生・夜間表示を直接開けます）。
- **キーボード操作**: 機種切替タブ（`role="tablist"`）は `ArrowLeft` / `ArrowRight` / `Home` / `End` キーで移動できます。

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
`index.html` を編集する必要はありません。

1. `src/core/night.js` の `RIG_PARTS` に、光る部品のセレクターを足す（夜に暗くしない部分）。
1. `src/rigs/<new-id>.js` に `<g id="rig-<new-id>" style="display:none">...</g>` をエクスポートし、`src/rigs/index.js` の `RIG_SVGS` に登録する。
2. `src/boards/<new-id>.js` を作成し、`meta.tabTag` / `tabTitle` / `tabSub` を含む共通インターフェースに沿ってエクスポートし、`src/boards/index.js` の `BOARD_LIST` に追加する。
3. `docs/boards/<new-id>.md` を作成し、`docs/SPECIFICATIONS.md`・`docs/README.md`・`README.md` の一覧へ追記する。
