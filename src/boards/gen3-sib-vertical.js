/**
 * 第3世代 縦型トンネル情報板（補助警報表示板 SIB・坑口用）
 * 根拠資料: docs/boards/gen3-sib-vertical.md
 * - 国土交通省「道路トンネル非常用設備 機器仕様書」（令和3年3月）＋名古屋電機工業・星和電機実機
 * - W600×H2,700×D250mm、15×13ドット×縦4文字（30mmピッチ、3文字時は上詰め）、赤/黄2灯（80回/分）
 */

import { el } from "../core/svg.js";
import { LOWER_GLYPHS } from "../data/glyphs-15x13.js";

function renderMatrix(frameText, colorMode) {
  const layer = document.getElementById("sibMatrixLayer");
  layer.innerHTML = "";

  // 実機（星和電機SIB等）準拠: 3文字文面は上詰め配置（最下段空白）
  const trimmed = (frameText || "").trim();
  const chars = Array.from(trimmed.padEnd(4, " ")).slice(0, 4);
  const cellX = 5.2;
  const cellY = 5.2;
  const matW = 13 * cellX;
  const startX = 571 + (83 - matW) / 2;
  const startY0 = 64;
  const charStepY = 88;
  const isOff = colorMode === "off";
  const litFill = colorMode === "red" ? "#ff3b28" : "#ff9d1a";
  const litCore = colorMode === "red" ? "#ffd0c4" : "#fff0be";

  chars.forEach((ch, idx) => {
    const bm = LOWER_GLYPHS[ch] || LOWER_GLYPHS[" "];
    const yBase = startY0 + idx * charStepY;
    for (let r = 0; r < 15; r++) {
      const row = bm[r] || ".............";
      for (let c = 0; c < 13; c++) {
        const cx = startX + c * cellX + cellX / 2;
        const cy = yBase + r * cellY + cellY / 2;
        const on = !isOff && row[c] === "#";
        if (on) {
          layer.appendChild(el("circle", { cx: cx.toFixed(1), cy: cy.toFixed(1), r: "2.2", fill: litFill, opacity: "0.95" }));
          layer.appendChild(el("circle", { cx: cx.toFixed(1), cy: cy.toFixed(1), r: "1.0", fill: litCore }));
        } else {
          layer.appendChild(el("circle", { cx: cx.toFixed(1), cy: cy.toFixed(1), r: "1.45", fill: "#232a32" }));
        }
      }
    }
  });
}

export const gen3SibVerticalBoard = {
  id: "gen3-sib",
  meta: {
    shortName: "第3世代・縦型SIB",
    subtitle: "第3世代・縦型トンネル情報板 補助警報表示板 SIB（国交省R3.3＋名古屋電機実機：W600×H2,700・15×13縦4文字・赤黄2灯80回/分・黄地トンネル内反射板）",
    alarmLabel: "警報表示（赤色15×13縦4字・上段 赤点滅灯）",
    auxLabel: "補助表示（橙色15×13縦4字・下段 黄点滅灯）",
    blinkTitle: "点滅灯（国交省R3.3規格 80回/分）",
    paintBrown: "黒半艶＋黒柱",
    paintGray: "標準N7.0柱",
    blinkHalfPeriodMs: 375, // 80回/分
    supportsAltFrames: true,
    docPath: "docs/boards/gen3-sib-vertical.md",
  },

  updatePaint(isGray) {
    document.getElementById("sibMast").setAttribute("fill", isGray ? "url(#mastGradGray)" : "url(#mastGradBrown)");
  },

  render(mode, state) {
    const frameText = mode.frames[state.frameIdx % mode.frames.length];
    renderMatrix(frameText, mode.color);
  },

  renderFrame(mode, state) {
    const frameText = mode.frames[state.frameIdx % mode.frames.length];
    renderMatrix(frameText, mode.color);
  },

  updateLamps(mode, state) {
    const activeOn = state.blinkMode === "solid" ? true : state.lampPhase;
    const redLit = mode.color === "red" && activeOn;
    const yelLit = mode.color === "amber" && activeOn;
    document.getElementById("sibLampRed").setAttribute("fill", redLit ? "url(#sibRedLit)" : "url(#sibRedOff)");
    document.getElementById("sibLampYellow").setAttribute("fill", yelLit ? "url(#sibYellowLit)" : "url(#sibYellowOff)");
  },
};
