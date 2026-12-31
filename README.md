# 日本の道路情報板・トンネル警報表示板シミュレーター

日本の道路情報板を、昭和47年規格の幕を巻く板から3色LEDの板まで11機種、仕様書と実機の写真をもとに再現したシミュレーターです。ブラウザで動きます。

- **ライブデモ（GitHub Pages）**: https://teduryu.github.io/road-info-board-simulator/
- **第3世代 横型TIB 3Dモデル（Three.js）**: https://teduryu.github.io/road-info-board-simulator/3d/
- **ドキュメント索引**: [`docs/README.md`](docs/README.md)

## 収録機種（11機種）

| # | 機種 | どんな板か | 実装 | 仕様と出典 |
| :-: | :--- | :--- | :--- | :--- |
| 1 | **第1世代 B型 字幕式** | 昭和47年 建設省通達 図-1。道ばたに立ち、幕を手で巻く | [`gen1-rollsign.js`](src/boards/gen1-rollsign.js) | [`gen1-rollsign.md`](docs/boards/gen1-rollsign.md) |
| 2 | **第1世代 C型 差し替え式** | 同 図-2。文字の板を手で差し替える | [`gen1-ctype.js`](src/boards/gen1-ctype.js) | [`gen1-ctype.md`](docs/boards/gen1-ctype.md) |
| 3 | **第1世代 A型 字幕式** | 同 A型。道路をまたぎ、幕を巻く表示機が3つ並ぶ | [`gen1-atype.js`](src/boards/gen1-atype.js) | [`gen1-atype.md`](docs/boards/gen1-atype.md) |
| 4 | **第1世代 A型 透光式** | 同 A型。黒い面に光の文字が浮かぶ | [`gen1-atype.js`](src/boards/gen1-atype.js) | [`gen1-atype.md`](docs/boards/gen1-atype.md) |
| 5 | **第1世代 名神高速 ロール式** | 昭和の名神高速道路にあった、幕を巻く板 | [`gen1-meishin.js`](src/boards/gen1-meishin.js) | [`gen1-meishin.md`](docs/boards/gen1-meishin.md) |
| 6 | **第2世代 A型 電光式** | 昭和47年規格 参考図-3。白熱電球の粒で文字を作る | [`gen2-incandescent.js`](src/boards/gen2-incandescent.js) | [`gen2-incandescent.md`](docs/boards/gen2-incandescent.md) |
| 7 | **第3世代 トンネル横型（TIB）** | トンネルの手前で警報を出す板 | [`gen3-tib-horizontal.js`](src/boards/gen3-tib-horizontal.js) | [`gen3-tib-horizontal.md`](docs/boards/gen3-tib-horizontal.md) |
| 8 | **第3世代 国道NHL5形** | 国道をまたぐ3色LEDの板 | [`gen3-nhl5.js`](src/boards/gen3-nhl5.js) | [`gen3-nhl5.md`](docs/boards/gen3-nhl5.md) |
| 9 | **第3世代 トンネル縦型（SIB）** | トンネルの入口に立つ板 | [`gen3-sib-vertical.js`](src/boards/gen3-sib-vertical.js) | [`gen3-sib-vertical.md`](docs/boards/gen3-sib-vertical.md) |
| 10 | **第3世代 高速・都市高速 図形情報板** | 豊田JCTと首都高C1・C2 | [`gen3-graphic.js`](src/boards/gen3-graphic.js) | [`gen3-graphic.md`](docs/boards/gen3-graphic.md) |
| 11 | **第3世代 路側BL13形** | 道ばたに立つ3色LEDの板 | [`gen3-bl13.js`](src/boards/gen3-bl13.js) | [`gen3-bl13.md`](docs/boards/gen3-bl13.md) |

3Dモデルがあるのは、トンネル横型（TIB）だけです。

## クイックスタート

組み立て（ビルド）は要りません。ローカルのHTTPサーバーを起動して、ブラウザで開きます。

```bash
python3 -m http.server 8080
# -> http://localhost:8080/
```

`src/` か `styles/` のファイルを変えたら、コミットの前に次の2つを実行します（Node.js 22 以降。追加のライブラリは要りません）。

```bash
node scripts/stamp.mjs              # HTMLの読み込み一覧を、いまのファイルに合わせる
node --test "test/*.test.mjs"       # 自動テスト
```

書体のデータを作り直すスクリプトには Python 3 を使います。GitHub Codespaces では `.devcontainer/devcontainer.json` により、必要なライブラリも入ります。

## ドキュメント

- [`docs/README.md`](docs/README.md) — ドキュメント全体索引
- [`docs/SPECIFICATIONS.md`](docs/SPECIFICATIONS.md) — 11機種の仕様の比較表と一次資料の一覧
- [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) — 2Dと3Dの作り、URLの形式、表示文の変え方、機種の足し方
- [`docs/FONTS.md`](docs/FONTS.md) — 書体データの作り方とライセンス

## ライセンス

ソースコードおよび自作SVG・ドキュメントは [MIT License](LICENSE) の下で公開しています。次のものは、それぞれの元のライセンスに従います。

- 書体から作ったデータ（`src/data/` の `gen1-curtain-paths.js`、`gen1-lens-paths.js`、`sign-outlines.js`、`sign-outlines-3d.js`、`spec-led-fonts.json`）: SIL Open Font License 1.1（[`licenses/`](licenses/)）
- 同梱している three.js（`vendor/three@0.170.0/`）: [MIT License](vendor/three@0.170.0/LICENSE)

第三者フォントの取り扱いについては [`docs/FONTS.md`](docs/FONTS.md) を参照してください。
