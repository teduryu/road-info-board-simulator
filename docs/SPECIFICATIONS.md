# 収録7機種の仕様・一次資料リファレンス索引

本リポジトリに収録した7機種の詳細な寸法・ドット構成・検証済み事項／推定事項・一次資料URLは、標識ごとの個別ドキュメントに整理しています。

| 世代・機種 | 実装モジュール | 詳細仕様・出典ドキュメント | 主な表示仕様・ドット構成 |
| :--- | :--- | :--- | :--- |
| **第1世代 字幕式B型** | `src/boards/gen1-rollsign.js` | [`docs/boards/gen1-rollsign.md`](boards/gen1-rollsign.md) | 1,100×1,100 mm、`5YR6/13`橙筐体、50×180 mm注意灯（45回/分）、3段900×200 mm乳白幕 |
| **第2世代 電光式A型** | `src/boards/gen2-incandescent.js` | [`docs/boards/gen2-incandescent.md`](boards/gen2-incandescent.md) | W8,000×H850 mm、両端15×21ルートマークB、11×(15×13)白熱電球窓、門型トラス |
| **第3世代 横型TIB** | `src/boards/gen3-tib-horizontal.js` | [`docs/boards/gen3-tib-horizontal.md`](boards/gen3-tib-horizontal.md) | 上段6×5固定LED「トンネル内」、下段15×13ドット×4窓、赤/黄点滅灯（80回/分） |
| **第3世代 国道NHL5形** | `src/boards/gen3-nhl5.js` | [`docs/boards/gen3-nhl5.md`](boards/gen3-nhl5.md) | 672×144ドット（10 mmピッチ）、45×39ドット/字（丸ゴシック・線幅3ドット）、左144×144シンボル |
| **第3世代 縦型SIB** | `src/boards/gen3-sib-vertical.js` | [`docs/boards/gen3-sib-vertical.md`](boards/gen3-sib-vertical.md) | W600×H2,700 mm、15×13ドット×縦4文字（30 mmピッチ・3文字上詰め）、赤/黄点滅灯（80回/分） |
| **第3世代 3色LED図形情報板** | `src/boards/gen3-graphic.js` | [`docs/boards/gen3-graphic.md`](boards/gen3-graphic.md) | 豊田JCT（160×48時間窓・連続発光路線帯）／首都高C1/C2（280×84文字窓＋全路線網・区間分割渋滞） |
| **第3世代 路側BL13形** | `src/boards/gen3-bl13.js` | [`docs/boards/gen3-bl13.md`](boards/gen3-bl13.md) | W1,300 mm角、112×96ドット（10 mmピッチ）、標準22×19／6〜8字長体22×13ドット、LED注意灯（45回/分） |

## 共通方針
- **表示対象範囲**: 支柱・アーム・門型トラスおよび表示板筐体のみを再現対象としています（歩廊・手すり・スピーカー等の付帯設備は省略）。
- **固定ドットフォント**: 3色LED機種（NHL5・BL13・図形情報板）は OS フォントに依存せず実機ドット配列を再現するため、1bitビットマップを `src/data/spec-led-fonts.json` に事前生成しています（生成スクリプト：`scripts/build_spec_led_fonts.py`）。
- **第三者フォントの取り扱い**: 再配布条件のある商用・有償または要許諾フォント（公団ゴシック等）のバイナリは公開リポジトリに同梱せず、ローカル環境で任意導入する構成としています（`scripts/setup_local_fonts.py`）。
