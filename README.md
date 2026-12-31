# 日本の道路情報板・トンネル警報表示板シミュレーター

昭和47年規格の字幕式・電光式から、第3世代の3色LED情報板（NHL5形・縦型SIB・図形情報板・路側BL13形）まで、日本の実在する道路情報表示装置7機種を一次仕様書と実機写真に基づいて再現したブラウザシミュレーターです。

- **ライブデモ（GitHub Pages）**: https://teduryu.github.io/road-info-board-simulator/
- **第3世代 横型TIB 3Dモデル（Three.js）**: https://teduryu.github.io/road-info-board-simulator/3d/
- **ドキュメント索引**: [`docs/README.md`](docs/README.md)

## 収録機種（7機種）

| # | 機種 | 実装コード | 仕様・出典 |
| :-: | :--- | :--- | :--- |
| 1 | **第1世代 字幕式B型**（昭和47年建設省道企発第52号 図-1） | [`src/boards/gen1-rollsign.js`](src/boards/gen1-rollsign.js) | [`gen1-rollsign.md`](docs/boards/gen1-rollsign.md) |
| 2 | **第2世代 電光式A型**（昭和47年規格 参考図-3・白熱電球） | [`src/boards/gen2-incandescent.js`](src/boards/gen2-incandescent.js) | [`gen2-incandescent.md`](docs/boards/gen2-incandescent.md) |
| 3 | **第3世代 横型トンネル警報表示板（TIB）** | [`src/boards/gen3-tib-horizontal.js`](src/boards/gen3-tib-horizontal.js) | [`gen3-tib-horizontal.md`](docs/boards/gen3-tib-horizontal.md) |
| 4 | **第3世代 国道NHL5形 3色LED情報板** | [`src/boards/gen3-nhl5.js`](src/boards/gen3-nhl5.js) | [`gen3-nhl5.md`](docs/boards/gen3-nhl5.md) |
| 5 | **第3世代 縦型トンネル情報板（SIB・坑口用）** | [`src/boards/gen3-sib-vertical.js`](src/boards/gen3-sib-vertical.js) | [`gen3-sib-vertical.md`](docs/boards/gen3-sib-vertical.md) |
| 6 | **第3世代 高速・都市高速 3色LED図形情報板** | [`src/boards/gen3-graphic.js`](src/boards/gen3-graphic.js) | [`gen3-graphic.md`](docs/boards/gen3-graphic.md) |
| 7 | **第3世代 路側3色LED B型情報板（BL13形）** | [`src/boards/gen3-bl13.js`](src/boards/gen3-bl13.js) | [`gen3-bl13.md`](docs/boards/gen3-bl13.md) |

## クイックスタート

ビルド不要のネイティブ ES Modules 構成です。ローカル HTTP サーバーを起動してブラウザで開きます。

```bash
python3 -m http.server 8080
# -> http://localhost:8080/
```

GitHub Codespaces では `.devcontainer/devcontainer.json` により Python 3.12 と `pillow`, `fonttools`, `brotli` が自動導入されます。

## ドキュメント

- [`docs/README.md`](docs/README.md) — ドキュメント全体索引
- [`docs/SPECIFICATIONS.md`](docs/SPECIFICATIONS.md) — 7機種の横断仕様比較表・一次資料一覧
- [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) — モジュール設計・プリセット編集・新機種追加ガイド
- [`docs/FONTS.md`](docs/FONTS.md) — 固定ドットフォント生成手順・公団ゴシックのローカル適用とライセンス方針

## ライセンス

ソースコードおよび自作SVG・ドキュメントは [MIT License](LICENSE) の下で公開しています。書体から作った `src/data/gen1-curtain-paths.js` と `src/data/spec-led-fonts.json` は、元の書体と同じ SIL Open Font License 1.1（[`licenses/`](licenses/)）に従います。第三者フォントの取り扱いについては [`docs/FONTS.md`](docs/FONTS.md) を参照してください。
