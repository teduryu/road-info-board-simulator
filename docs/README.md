# ドキュメント索引

本リポジトリの設計・仕様・出典・フォント運用ドキュメントの案内です。

## 全体ドキュメント

| ドキュメント | 内容 |
| :--- | :--- |
| [`SPECIFICATIONS.md`](SPECIFICATIONS.md) | 収録7機種の横断仕様比較表、表示対象範囲の共通方針、一次資料URL一覧 |
| [`ARCHITECTURE.md`](ARCHITECTURE.md) | ディレクトリ構成、ボードモジュールの共通インターフェース、プリセット編集・新機種追加手順 |
| [`FONTS.md`](FONTS.md) | 固定ドットフォント（`spec-led-fonts.json`）の再生成手順、第三者フォントの再配布方針、公団ゴシックのローカル導入手順 |

## 標識ごとの仕様・出典ドキュメント（`docs/boards/`）

各ファイルに「対応ソースコード」「一次資料に基づく仕様表」「実物準拠範囲と推定・補間事項」「編集ポイント」「出典URL」をまとめています。

1. [`boards/gen1-rollsign.md`](boards/gen1-rollsign.md) — 第1世代 道路情報表示装置 B型（字幕式）
2. [`boards/gen2-incandescent.md`](boards/gen2-incandescent.md) — 第2世代 電光式道路情報表示装置 A型（白熱電球マトリクス）
3. [`boards/gen3-tib-horizontal.md`](boards/gen3-tib-horizontal.md) — 第3世代 横型トンネル警報表示板（TIB）
4. [`boards/gen3-nhl5.md`](boards/gen3-nhl5.md) — 第3世代 国道 NHL5形 3色LED道路情報表示装置
5. [`boards/gen3-sib-vertical.md`](boards/gen3-sib-vertical.md) — 第3世代 縦型トンネル情報板（補助警報表示板 SIB・坑口用）
6. [`boards/gen3-graphic.md`](boards/gen3-graphic.md) — 第3世代 高速道路・都市高速 3色LED図形情報板
7. [`boards/gen3-bl13.md`](boards/gen3-bl13.md) — 第3世代 路側 3色LED B型情報板（BL13形）
