/**
 * 第3世代 路側 3色LED B型道路情報表示装置（BL13形）
 * 根拠資料: docs/boards/gen3-bl13.md
 * - BL形表示機 機器仕様書（R8.6 / R6.7）＋名古屋電機工業 BL13冷水峠実機写真
 * - W1,300×H1,300×D250mm、10YR2/1半艶、112×96ドット（10mmピッチ）
 * - 標準22×19ドット（5字×4段）／6〜8字長体22×13ドット、丸ゴシック体、LED注意灯（45回/分）
 */

import { describeLamp, describeText } from "../core/describe.js";
import { dimUnlitLamp } from "../core/night.js";
import { appendCachedLedImage, stampSpecGlyph } from "../core/led-matrix.js";
import { drawSignText } from "../core/sign-text.js";

/** シナリオ別BL13表示プリセット（冷水峠実機・徳島県仕様書実例含む） */
export const BL_PRESETS = {
  jiko:    [["通行止", "red"],       ["交通事故のため", "amber"], ["５ｋｍ先", "amber"],     ["う回願います", "green"]],
  kasai:   [["車両通行止", "red"],   ["災害発生", "red"],         ["○○峠 付近", "amber"],  ["進入不可", "red"]],
  shinnyu: [["全面通行止", "red"],   ["がけ崩れ発生", "amber"],   ["○○トンネル先", "amber"],["復旧未定", "red"]],
  alt:     [["異常気象", "red"],     ["通行規制中", "red"],       ["落石の恐れ", "amber"],   ["う回願います", "amber"]],
  sagyo:   [["片側交互通行", "amber"],["道路維持作業", "amber"],  ["２ｋｍ先", "amber"],     ["徐行願います", "green"]],
  kata:    [["片側通行", "amber"],   ["舗装工事中", "amber"],     ["この先 １ｋｍ", "amber"],["通行注意", "amber"]],
  koji:    [["道路工事中", "amber"], ["昼間車線規制", "amber"],   ["○○地内", "amber"],     ["ご協力下さい", "green"]],
  kosho:   [["只今の気温", "green"], ["－２℃", "amber"],         ["路面凍結", "amber"],     ["スリップ注意", "red"]], // 徳島県仕様書実例
  toketsu: [["冷水峠", "amber"],     ["積雪・凍結のため", "amber"],["チェーン等", "red"],    ["必要", "red"]],         // 名古屋電機BL13実機再現
  teiden:  [["濃霧発生", "amber"],   ["視界不良", "amber"],       ["点灯・徐行", "green"],   ["車間距離確保", "amber"]],
  off:     [],
};

/** 注意灯の色は、表示の内容ごとにあらかじめ決めておく仕組み（静岡県の特記仕様書 5.1）。積雪・凍結は冷水峠の再現に合わせて赤 */
const usesRedLamp = (mode) => mode.color === "red" || mode.id === "toketsu";

export const gen3Bl13Board = {
  id: "gen3-bl",
  meta: {
    shortName: "第3世代・路側BL13形",
    tabTag: "第3世代",
    tabTitle: "路側 BL13形",
    tabSub: "道ばたに立つ、四角い3色LEDの板",
    summary: "道ばたに立つ四角いLEDの板で、幕を手で巻くB型の後を継いだ形です。4段の文字で規制や天気を伝えます。",
    alarmLabel: "通行止・規制の表示",
    auxLabel: "工事・天気・気温の表示",
    blinkTitle: "注意灯（左が赤、右が黄 45回/分）",
    paintTitle: "箱の色",
    paintBrown: "標準のこげ茶",
    paintGray: "昔のB型の色",
    defaultPaint: "brown",
    blinkHalfPeriodMs: 667, // 45回/分
    needsLedFonts: true,
    specs: [
      ["外形", "幅1,300×高さ1,300mm"],
      ["表示部", "112×96粒、間隔10mm"],
      ["文字", "1文字22×19粒。6〜8文字のときは幅を13粒に縮める"],
      ["注意灯", "赤と黄。毎分45回"],
      ["推定した所", "どの内容で赤と黄のどちらをつけるか"],
    ],
    sources: [
      { label: "静岡県道路公社の特記仕様書（道路情報表示機、2026年5月）", url: "https://siz-road.or.jp/cms/wp-content/uploads/2026/05/特記仕様書.pdf" },
      { label: "名古屋電機工業の冷水峠の実機の写真（文面の手本）" },
    ],
    modeLabels: {
      jiko: "事故 通行止",
      kasai: "災害 車両通行止",
      shinnyu: "がけ崩れ 全面通行止",
      alt: "異常気象 通行規制",
      sagyo: "維持作業 片側交互通行",
      kata: "舗装工事 片側通行",
      koji: "道路工事 車線規制",
      kosho: "気温 路面凍結",
      toketsu: "積雪・凍結 チェーン必要",
      teiden: "濃霧 徐行",
    },
    size: { w: 1300, h: 1300, color: "#2a2623" },
    docPath: "docs/boards/gen3-bl13.md",
  },

  init() {
    drawSignText(document.getElementById("blPlaqueText"), "zenBold", "道路情報", { x: 590, y: 98, size: 26, fill: "#141618", anchor: "middle", baseline: "middle", letterSpacing: 0.46 });
  },

  describe: (mode, state) => describeText((BL_PRESETS[mode.id] || []).map(([t]) => t)) + describeLamp(usesRedLamp(mode) ? "左の赤い注意灯" : mode.color === "off" ? "注意灯" : "右の黄色い注意灯", mode.color !== "off", state.blinkMode),

  updatePaint(isGray) {
    document.getElementById("blFace").setAttribute("fill", isGray ? "url(#gen1BoxOchre)" : "url(#blBodyDark)");
    document.getElementById("blShell").setAttribute("fill", isGray ? "#8a4200" : "#1e1c1a");
  },

  render(mode, state) {
    const isNight = state.timeMode === "night";
    const layer = document.getElementById("blLedLayer");
    layer.innerHTML = "";
    const rows = BL_PRESETS[mode.id] || [];
    if (!rows.length) return;

    // BL形仕様: 10mmピッチ 112×96ドット（標準22×19／6〜8字長体22×13）
    const cacheKey = `bl13_${mode.id}_${state.timeMode}`;
    appendCachedLedImage(layer, cacheKey, 423, 131, 334, 284, 112, 96, 4, (ctx, px) => {
      rows.forEach(([str, col], rowIdx) => {
        const chars = Array.from(str);
        const useCnd = chars.length >= 6;
        const fk = useCnd ? "bl13_cnd" : "bl13_std";
        const cw = useCnd ? 13 : 19;
        const spW = useCnd ? 6 : 10;
        const gap = useCnd ? (chars.length >= 8 ? 1 : 2) : 3;
        const totalW = chars.reduce((a, ch, i) => a + ((ch === " " || ch === "　") ? spW : cw) + (i > 0 ? gap : 0), 0);
        let curX = Math.round((112 - totalW) / 2);
        const rowY = 1 + rowIdx * 24; // 22ドット文字＋2ドット行間
        chars.forEach((ch) => {
          if (ch === " " || ch === "　") {
            curX += spW + gap;
          } else {
            stampSpecGlyph(ctx, fk, ch, curX, rowY, px, col, isNight);
            curX += cw + gap;
          }
        });
      });
    });
  },

  updateLamps(mode, state) {
    const activeOn = state.blinkMode === "solid" ? true : state.lampPhase;
    const useRed = usesRedLamp(mode);
    const redLit = mode.color !== "off" && useRed && activeOn;
    const yelLit = mode.color !== "off" && !useRed && activeOn;
    document.getElementById("blLampRed").setAttribute("fill", redLit ? "#ff3524" : "#4a1616");
    document.getElementById("blLampYellow").setAttribute("fill", yelLit ? "#ffbe18" : "#3b3e42");
    const isNight = state.timeMode === "night";
    dimUnlitLamp("blLampRed", isNight, redLit);
    dimUnlitLamp("blLampYellow", isNight, yelLit);
  },
};
