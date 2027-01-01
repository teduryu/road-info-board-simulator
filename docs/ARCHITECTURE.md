# アーキテクチャ・編集ガイド

[← ドキュメント索引](README.md)

組み立て（ビルド）のないネイティブ ES Modules です。GitHub Pages や `python3 -m http.server` でそのまま動き、外部のサイトからは何も読み込みません。

- 2D（`index.html`）: 11機種を SVG で描く
- 3D（`3d/index.html`）: トンネル横型（TIB）だけを three.js で描く

## ディレクトリ構成

```text
.
├── index.html / 3d/index.html  # 画面の骨組み。読み込みの一覧は scripts/stamp.mjs が書く
├── styles/                     # main.css（2D）、3d.css（3D）
├── assets/                     # アイコンと、共有したときに出る画像（og.png は2D、og-3d.jpg は3D）
├── src/
│   ├── main.js                 # 2Dの入口。状態、URL、描画、点滅、警報の流れ、操作をつなぐ
│   ├── core/                   # 2Dと3Dで共用する、画面に依存しない部分
│   │   ├── modes.js            # 全機種共通の表示の一覧（MODES）
│   │   ├── url-state.js        # URLの読み書き
│   │   ├── alarm.js            # 警報の流れ（通報 → 表示と警報音 → 自動停止 → 消滅）
│   │   ├── cycle.js            # 点滅と交互表示の時計（毎分の回数がずれない）
│   │   ├── led-luminance.js    # LEDの昼夜の輝度（仕様値）と、2Dで描く色
│   │   ├── led-matrix.js       # LEDの字形の読み込みと、粒の描画
│   │   ├── sign-text.js        # 固定文字を、書体ではなく輪郭で描く
│   │   ├── describe.js         # 読み上げ用の、板の内容の言葉
│   │   ├── night.js            # 夜に、光っていない部品だけを暗くする
│   │   └── svg.js              # SVGの要素、ボルト、点、トラス
│   ├── ui/                     # 画面の部品（タブ、切り替えボタン、仕様と出典、大きさの図、SVG保存、動きを減らす設定）
│   ├── rigs/                   # 機種ごとの、動かない部分のSVG。defs.js は共通のグラデーションなど
│   ├── boards/                 # 機種ごとの、表示文と描き方。index.js が画面に並ぶ順の一覧
│   │   └── graphic/            # 図形情報板の2枚（豊田JCT、首都高）と、板面の文字
│   ├── data/                   # 字形と輪郭のデータ（ほとんどはスクリプトが作る。FONTS.md）
│   └── 3d/                     # 3Dモデル（下の「3Dモデルの作り」）
├── vendor/three@0.170.0/       # three.js（MIT License）。使う部品だけを置いている
├── test/                       # 自動テスト
├── scripts/                    # 字形と輪郭のデータ作り、読み込みの一覧の書き込み
├── licenses/                   # 元にした書体のライセンス
└── docs/                       # この資料
```

## 2Dの動き

1. `main.js` がURLを読み、選ばれた機種を決める。
2. その機種を初めて開いたときに、リグを組み込み（`mountRig`）、`init()` で動かない部品を作る。開いていない機種は作らない。
3. `meta.needsLedFonts` の機種では、LEDの字形を読む。読めなくても、ほかの機種は使える。
4. 操作のたびに `render(mode, state)` で表示を描き、点滅では `updateLamps(mode, state)` だけを呼ぶ。

塗装と板の種類は、機種ごとに覚えます。初めの色は `meta.defaultPaint` です。

## ボードモジュールの共通インターフェース

`src/boards/*.js` の各モジュールは、以下の共通インターフェースを持つオブジェクトをエクスポートし、`src/boards/index.js` に登録します。

| プロパティ / メソッド | 必須 | 役割 |
| :--- | :---: | :--- |
| `id` | 必須 | 機種ID（`src/rigs/` の `#rig-<id>` およびURLハッシュと一致） |
| `meta` | 必須 | 画面に出す言葉と、動きの設定（下の表） |
| `describe(mode, state)` | 必須 | 読み上げに使う、板の内容の文 |
| `init()` | 任意 | その機種を初めて開いたときに1回だけ呼ばれる。動かないSVG部品（ボルト・レンズリブ・門型トラス・固定LEDソケット等）の構築 |
| `updatePaint(isGray)` | 任意 | 表示中機種の筐体・支柱塗装バリアント切替 |
| `render(mode, state)` | 必須 | 現在のシナリオ `mode` と状態 `state` に応じた盤面描画 |
| `frameCount(mode)` | 任意 | 交互表示の画面の数。省くと `supportsAltFrames` の機種だけ `mode.frames` の数 |
| `renderFrame(mode, state)` | 任意 | 交互表示（既定1.5秒周期）でフレームのみを再描画する軽量フック |
| `updateLamps(mode, state)` | 任意 | 点滅灯・事故`×`マーク等の位相更新（DOM再構築を伴わない軽量更新） |

| `meta` の項目 | 内容 |
| :--- | :--- |
| `tabTag` / `tabTitle` / `tabSub` | 機種のボタンの言葉。`tabSub` は16字くらいまで |
| `shortName` / `summary` | 状態の表示と、画面の上の説明。`summary` には専門用語と寸法を書かない |
| `specs` / `sources` / `docPath` | 「この板の仕様と出典」に出す表、出典、資料のパス |
| `alarmLabel` / `auxLabel` / `modeLabels` | 表示のボタンの見出しと言葉。板に出る内容に合わせる |
| `paintTitle` / `paintBrown` / `paintGray` / `defaultPaint` | 塗装の切り替え。塗装が1つの機種では書かない |
| `variantTitle` / `variants` | 板の種類の切り替え（図形情報板） |
| `blinkTitle` / `hasBlinkLamp` / `blinkHalfPeriodMs` | 点滅灯の名前、有無、半周期 |
| `supportsAltFrames` / `altFramePeriodMs` | 交互表示の対応と、1画面の長さ |
| `hasAlarmFlow` | 通報から消滅までの流れと警報音を出すか |
| `needsLedFonts` | `spec-led-fonts.json` を使うか |
| `size` | 大きさを比べる図に使う外形（mm） |

## URLの形式

いまの状態は、いつもURLに書かれます。後ろの `名前=値` は、初めの設定と違うものだけが付きます。

- **2D**: `#<機種>/<表示>/<塗装または板の種類>/<昼夜>[/blink=solid]`
  - 例: `#gen3-geom/jiko/shutoko/night` は、首都高C1・C2の事故の表示の夜
- **3D**: `#<表示>/<塗装>/<昼夜>[/blink=solid][/age=weathered][/door=open][/cover=test][/view=<視点>]`
  - 視点を手で動かしたときは、`view` の代わりに `cam=<位置3つ>,<注視点3つ>,<画角>` が付く
  - 例: `#jiko/gray/night/view=driver`

3Dは、開いたままURLを書き換えても、その内容に変わります。

## 操作と読み上げ

- **2D**: 機種のボタンは、矢印キー、Home、End で移れます。
- **3D**: 数字の 1〜9 と 0 で10の視点、W A S D か矢印で移動、E と Q で上下、R で初めの視点に戻ります。画面の「視点の動かし方」にも出ます。
- 選ばれているボタンは `aria-pressed` で、板の内容は SVG の説明文で、表示の変化は状態の欄で、読み上げに伝わります。
- 端末の「動きを減らす」設定が入っていると、点滅させずに始め、視点と扉はすぐに切り替えます（`src/ui/motion.js`）。

## 3Dモデルの作り

```text
src/3d/
├── main.js             # 入口。場面の組み立て、状態、URL、描画の繰り返し
├── ui.js               # 操作パネルと視点のボタン
├── controls.js         # 視点の動き（マウス、指、キー、走行）
├── constants.js        # 表示板の寸法（DIM）、塗装の色、視点（CAMERA_PRESETS）
├── layout.js           # 道路の線形と、表示板、坑口、標識の置き場所
├── environment.js      # 空、光、影、もや
├── materials.js        # 塗装、金属、ガラスなどの質感
├── led-optics.js       # LEDの色と昼夜の明るさ
├── post-processing.js  # にじみ、色の仕上げ
├── canvas-text.js      # テクスチャの文字を、書体ではなく輪郭で描く
├── utils/              # 描画の数を減らす処理、決まった並びの乱数
└── builders/           # 部品ごとの組み立て
    ├── housing / upper-display / lower-display / lamps / mast / accessories   # 表示板
    ├── surroundings / surroundings-terrain / -pbr              # 道路、坑門、山の地形
    ├── nature/         # 2000年4月下旬の山。木と草、土地の使われ方、遠くの山、谷の向かいの集落
    ├── road-shoulder / slope-shotcrete                         # 路肩と側溝、吹付けの斜面
    ├── tunnel-surfaces / tunnel-depth / tunnel-light           # 坑内の壁と路面、奥、光
    ├── portal-plates                                           # 坑口の扁額と工事の銘板
    ├── weathering                                              # 30年の汚れと錆。材質ごとに、場面の中の位置で決める
    ├── interior / test-cover                                   # 表示板の扉の中、「試験中」の幕
    ├── added/          # 30年のあいだに足された設備（電気室、電柱、地点標、国道番号、字幕式の情報板）
    ├── board-works / inspection-marks                          # 表示板の工事の跡、1999年の点検の跡
    └── equipment/      # 標識、ガードレールや照明、坑内の設備、路面標示
```

- **座標**: 単位は m。表示板の真下の地面が原点で、車は +Z から -Z（坑口）へ進みます。
- **寸法**: 表示板は `constants.js` の `DIM`、置き場所は `layout.js` だけで決めます。根拠は [`boards/gen3-tib-horizontal.md`](boards/gen3-tib-horizontal.md) にあります。
- **描くとき**: 動きがあったときだけ描きます。点滅だけのときは毎秒30回までにし、灯が視界の外なら描きません。
- **新しい材質と古い材質**: `surroundings.js` は、渡された新しい材質を `createOldMaterials` で古びさせてから道の設備に使います。新しいままなのは、表示板と、`layout.js` で `isNew` を付けた柵だけです。
- **数を減らす工夫**（`utils/optimize.js`）:
  - 同じ材質の動かない部品を1つにまとめる。道沿いのものは30mごとに分け、視界の外を描かない。
  - LEDの粒は、2.4m より離れたら面の少ない形にする。
  - `added/` と `interior.js` は、いろいろな面を1枚の絵に並べ（`utils/atlas.js`）、形も1つにまとめる。部品を足しても、描く回数は増えない。
  - `nature/` の木と草も、1枚の絵と1つの材質で描く。手前の木だけ幹と枝を立体にし、奥の木は1本の絵を交差させた板にする。影を落とすのは手前だけ。
- **影**: 太陽の影は、扉が動いたときと、視点が坑口側へ移ったときだけ描き直します。
- **確かめるための入口**: ブラウザのコンソールから `__TIB_3D__.setPreset("driver")` や `__TIB_3D__.getStats()` を使えます。

## 読み込みの一覧と目印（`scripts/stamp.mjs`）

2つのHTMLには、読み込むファイルごとに、中身から決めた目印（`?v=…`）が付いています。中身が変わると目印も変わるので、更新の直後に新旧のファイルが混ざりません。`src/` か `styles/` を変えたら、コミットの前に実行します。

```bash
node scripts/stamp.mjs
```

## 自動テスト

```bash
node --test "test/*.test.mjs"
```

- `boards.test.mjs`: 全機種のすべての表示を、昼夜、塗装、点滅の組み合わせで描き、文字や色の定義の抜けを探す
- `core.test.mjs`: URLの読み書き、点滅の回数、警報の流れ、HTMLの目印、使われていないファイル、紹介文と画像とアイコン
- `viewer-text.test.mjs`: 3Dの標識や銘板の文字が、字形データにあるか

3Dの描画と、実際のブラウザでの見た目は、テストでは確かめていません。GitHub では、プルリクエストのたびに同じテストが動きます（`.github/workflows/test.yml`）。

## よくある編集手順

### 0. ページの紹介文や共有用の画像を変える
紹介文、共有用の画像、アイコンは、`index.html` と `3d/index.html` の先頭にあります。`description` と `og:description` は同じ文にします。画像は 1200×630 で、どちらも画面を撮って題字を載せたものです。機種を増やしたら、文と `assets/og.png` の「11機種」も直します。

### 1. 表示文面（プリセット）を変更する
各標識モジュールの先頭に定義されたプリセット定数を編集します。

- 第1世代 B型とC型: `src/boards/gen1-rollsign.js` の `GEN1_PRESETS`
- 第1世代 A型: `src/boards/gen1-atype.js` の `ATYPE_PRESETS`
- 第1世代 名神高速: `src/boards/gen1-meishin.js` の `GEN1_MEISHIN_PRESETS`
- 第2世代 A型 電光式: `src/boards/gen2-incandescent.js` の `GEN2_PRESETS`
- 第3世代 横型TIB / 縦型SIB: `src/core/modes.js` の `MODES[].frames`
- 第3世代 国道NHL5形: `src/boards/gen3-nhl5.js` の `NHL_PRESETS`
- 第3世代 図形情報板: `src/boards/gen3-graphic.js` の `GEOM_SCENARIOS`
- 第3世代 路側BL13形: `src/boards/gen3-bl13.js` の `BL_PRESETS`

> **注意**: 新しい文字を使ったら、[`FONTS.md`](FONTS.md) に従って字形や輪郭のデータを作り直してください。足りない文字は、自動テストが見つけます。

### 2. 新しい機種を足す
`index.html` を編集する必要はありません。

1. `src/rigs/<new-id>.js` に `<g id="rig-<new-id>">...</g>` を書き、`src/rigs/index.js` の `RIG_SVGS` に登録する。
2. `src/boards/<new-id>.js` を作り、`src/boards/index.js` の `BOARD_LIST` に足す。
3. `src/core/night.js` の `RIG_PARTS` に、光る部品のセレクターを足す（夜に暗くしない部分）。
4. `docs/boards/<new-id>.md` を作り、`docs/SPECIFICATIONS.md`、`docs/README.md`、`README.md` の一覧に足す。
5. `node scripts/stamp.mjs` と自動テストを実行する。
