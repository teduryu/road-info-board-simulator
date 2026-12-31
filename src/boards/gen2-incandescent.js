/**
 * 第2世代 電光式道路情報表示装置 A型（白熱電球マトリクス）
 * 根拠資料: docs/boards/gen2-incandescent.md
 * - 昭和47年9月27日 建設省道企発第52号「道路情報表示装置の規格について」参考図-3準拠
 * - W8,000×H850mm、両端15×21ルートマークB＋11×(15×13)白熱電球窓、門型鋼管ワーレントラス
 */

import { el, buildTruss } from "../core/svg.js";
import { GEN2_BULB_15X13, GEN2_ROUTE_15X21 } from "../data/gen2-bulb-glyphs.js";

/** シナリオ別13ブロック（両端ルートマークB＋中央11文字）プリセット */
export const GEN2_PRESETS = {
  jiko:    ["R1",  "５", "ｋ", "ｍ", "先", " ", "事", "故", " ", "通", "行", "止", " "],
  kasai:   ["R1",  " ",  "災", "害", "発", "生", " ", "車", "両", "通", "行", "止", " "],
  shinnyu: [" ",   "○", "○", "峠", " ", "が", "け", "崩", "れ", " ", "通", "行", "止"],
  alt:     ["R4",  " ",  "交", "通", "事", "故", " ", "う", "回", "路", " ", " ", "R17"],
  sagyo:   ["R2",  "３", "ｋ", "ｍ", "先", " ", "工", "事", "中", " ", "片", "側", " "],
  kata:    [" ",   "こ", "の", "先", " ", "工", "事", "中", " ", "片", "側", "通", "行"],
  koji:    ["R1",  " ",  "除", "雪", "中", " ", "チ", "ェ", "ー", "ン", "必", "要", " "],
  kosho:   [" ",   "交", "通", "事", "故", "多", "発", "ス", "ピ", "ー", "ド", "注", "意"],
  toketsu: ["R20", " ",  "路", "面", "凍", "結", "ス", "リ", "ッ", "プ", "注", "意", " "],
  teiden:  [" ",   "○", "○", "ト", "ン", "ネ", "ル", " ", "濃", "霧", "徐", "行", " "],
  off:     [" ",   " ",  " ",  " ",  " ",  " ",  " ",  " ",  " ",  " ",  " ",  " ",  " "],
};

export const gen2IncandescentBoard = {
  id: "gen2",
  meta: {
    shortName: "第2世代・電光式A型",
    tabTag: "第2世代",
    tabTitle: "電光式 道路情報表示装置（A型）",
    tabSub: "昭和47年規格 参考図-3完全準拠 ／ W8000×H850・両端15×21ルートマーク＋15×13×11窓",
    subtitle: "第2世代・電光式道路情報表示装置 A型（昭和47年建設省道企発第52号 参考図-3完全準拠：W8,000×H850・両端15×21ルートマークB＋15×13A×11窓・白熱電球1ドット字形）",
    alarmLabel: "規制表示（昭和47年規格A型 3ブロック＋ルートマーク・単色白熱電球）",
    auxLabel: "補助・広報表示（昭和47年規格A型・電光式実機写真準拠）",
    blinkTitle: "点滅灯（電光式A型は非搭載）",
    hasBlinkLamp: false,
    paintBrown: "景観ブラウン",
    paintGray: "標準トラス灰",
    modeLabels: {
      jiko: "事故 通行止",
      kasai: "災害発生 車両通行止",
      shinnyu: "がけ崩れ 通行止",
      alt: "交通事故 う回路",
      sagyo: "工事中 片側",
      kata: "工事中 片側通行",
      koji: "除雪中 チェーン必要",
      kosho: "事故多発 スピード注意",
      toketsu: "路面凍結 スリップ注意",
      teiden: "濃霧 徐行",
    },
    size: { w: 8000, h: 850, color: "#17181b" },
    docPath: "docs/boards/gen2-incandescent.md",
  },

  init() {
    buildTruss("gen2TrussContainer", "gen2ChordTop", "gen2ChordBot", 84, 1096, 346, 428, 12, {
      memberClass: "gen2-truss-member",
      outerStroke: "#2b3332",
      outerWidth: 7.5,
      innerStrokeA: "#8c9e9b",
      innerStrokeB: "#7d8f8c",
      innerWidth: 4.2,
      chordPadX: 2,
      chordOffsetY: 6,
      chordHeight: 14,
      chordStrokeWidth: 1.4,
    });
  },

  updatePaint(isGray) {
    const trussGrad = isGray ? "url(#gen2TrussGray)" : "url(#gen2TrussBrown)";
    document.getElementById("gen2ColLeft").setAttribute("fill", trussGrad);
    document.getElementById("gen2ColRight").setAttribute("fill", trussGrad);
    document.getElementById("gen2ChordTop").setAttribute("fill", trussGrad);
    document.getElementById("gen2ChordBot").setAttribute("fill", trussGrad);
    document.querySelectorAll(".gen2-truss-member").forEach((m) => {
      m.setAttribute("stroke", isGray ? "#869895" : "#5e5356");
    });
  },

  render(mode, state) {
    const isOff = mode.color === "off";
    const isNight = state.timeMode === "night";
    const container = document.getElementById("gen2LampBlocks");
    container.innerHTML = "";

    const glowUrl = isNight ? "url(#bulbGlowWarmNight)" : "url(#bulbGlowWarmDay)";
    const glowOp = isNight ? 0.98 : 0.88;
    const tokens = GEN2_PRESETS[mode.id] || GEN2_PRESETS.off;

    // 参考図-3 ミリ寸法準拠（縮尺 0.1235 px/mm: W8,000mm = 988px, H850mm = 105px）
    const S = 0.1235;
    const faceX = 96.0;
    const faceY = 224.0;
    const wTop = faceY + 200 * S;
    const wH = 450 * S;
    const pitch = 30 * S;
    const gapPx = 110 * S;
    const bulbR = pitch * 0.36;

    let curX = faceX + 565 * S;

    for (let idx = 0; idx < 13; idx++) {
      const isRouteBlock = idx === 0 || idx === 12;
      const cols = isRouteBlock ? 21 : 13;
      const rows = 15;
      const wW = cols * pitch;
      const tok = tokens[idx] || " ";

      let bm = null;
      let colOffset = 0;
      if (isRouteBlock && GEN2_ROUTE_15X21[tok]) {
        bm = GEN2_ROUTE_15X21[tok];
      } else {
        bm = GEN2_BULB_15X13[tok] || GEN2_BULB_15X13[" "];
        colOffset = isRouteBlock ? 4 : 0;
      }

      const bg = el("g", { id: `gen2-block-${idx + 1}` });
      bg.appendChild(el("rect", {
        x: curX.toFixed(2), y: wTop.toFixed(2), width: wW.toFixed(2), height: wH.toFixed(2),
        fill: "#090a0c", stroke: "#24272c", "stroke-width": 0.9,
      }));

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const cx = curX + (c + 0.5) * pitch;
          const cy = wTop + (r + 0.5) * pitch;
          const bc = c - colOffset;
          const lit = !isOff && bc >= 0 && bc < bm[r].length && bm[r][bc] === "#";
          if (lit) {
            bg.appendChild(el("circle", { cx: cx.toFixed(2), cy: cy.toFixed(2), r: (pitch * 0.78).toFixed(2), fill: glowUrl, opacity: glowOp }));
            bg.appendChild(el("circle", { cx: cx.toFixed(2), cy: cy.toFixed(2), r: bulbR.toFixed(2), fill: "#ffda82" }));
            bg.appendChild(el("circle", { cx: cx.toFixed(2), cy: cy.toFixed(2), r: (bulbR * 0.54).toFixed(2), fill: "#fffef4" }));
          } else {
            bg.appendChild(el("circle", { cx: cx.toFixed(2), cy: cy.toFixed(2), r: (bulbR * 0.76).toFixed(2), fill: "#17191d", stroke: "#252830", "stroke-width": 0.35 }));
          }
        }
      }
      container.appendChild(bg);
      curX += wW + gapPx;
    }
  },
};
