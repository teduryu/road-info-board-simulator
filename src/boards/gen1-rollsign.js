/**
 * 第1世代 道路情報表示装置 B型（字幕式）
 * 根拠資料: docs/boards/gen1-rollsign.md
 * - 昭和47年9月27日 建設省道企発第52号「道路情報表示装置の規格について」図-1準拠
 * - 1,100×1,100mm筐体（淡かつ色 5YR6/13）、50×180mm橙色注意灯（45回/分交互点滅）
 * - 3段900×200mm乳白巻取幕、写研ナールDB丸ゴシック
 */

import { el } from "../core/svg.js";
import { GEN1_NAR_PATHS } from "../data/gen1-nar-paths.js";

/** シナリオ別3段字幕プリセット（上段:規制赤文字 / 中下段:事象・区間黒文字） */
export const GEN1_PRESETS = {
  jiko:    ["通行止",       "交通事故", "○○トンネル"],
  kasai:   ["車両通行止",   "災害発生", "○○トンネル"],
  shinnyu: ["車両通行止",   "がけ崩れ", "○○峠"],
  alt:     ["通行止",       "落石",     "３ｋｍ先"],
  sagyo:   ["片側通行",     "作業中",   "○○附近"],
  kata:    ["一方通行",     "工事中",   "三石第一トンネル"],
  koji:    ["片側交互通行", "工事中",   "○○地内"],
  kosho:   ["通行注意",     "事故",     "○○附近"],
  toketsu: ["スリップ注意", "凍結",     "○○橋"],
  teiden:  ["徐行",         "路面冠水", "○○方面"],
  off:     ["", "", ""],
};

const isKanaOrNum = (ch) => /[ぁ-んァ-ヶー０-９0-9ｋｍkm○]/.test(ch);

function drawNarChar(parent, ch, cx, cy, sizePx, fillCol, opacityVal) {
  const d = GEN1_NAR_PATHS[ch];
  if (!d) return;
  const sc = sizePx / 1000;
  parent.appendChild(el("path", {
    d,
    fill: fillCol,
    opacity: opacityVal,
    transform: `translate(${cx.toFixed(1)},${cy.toFixed(1)}) scale(${sc.toFixed(5)},${(-sc).toFixed(5)}) translate(-500,-390)`,
  }));
}

export const gen1RollsignBoard = {
  id: "gen1",
  meta: {
    shortName: "第1世代・字幕式B型",
    subtitle: "第1世代・道路情報表示装置 B型 字幕式（昭和47年建設省道企発第52号 図-1完全準拠：1,100mm角・淡かつ色5YR6/13・50×180mm橙色注意灯・3段900×200mm乳白幕・写研ナールDB丸ゴシック）",
    alarmLabel: "規制表示（昭和47年規格B型 参考例：上段赤文字・中下段黒文字）",
    auxLabel: "補助・工事表示（昭和47年規格B型 参考例・三石第一トンネル実機）",
    blinkTitle: "注意灯（50×180mm橙色・交互点滅）",
    paintBrown: "規格 5YR6/13",
    paintGray: "実機グレー",
    blinkHalfPeriodMs: 667, // 45回/分 交互点滅
    docPath: "docs/boards/gen1-rollsign.md",
  },

  updatePaint(isGray) {
    document.getElementById("gen1Face").setAttribute("fill", isGray ? "url(#gen1BoxGray)" : "url(#gen1BoxOchre)");
    document.getElementById("gen1Shell").setAttribute("fill", isGray ? "#3a3d42" : "#8a4200");
    document.getElementById("gen1MastRect").setAttribute("fill", "url(#mastGradGray)");
    document.getElementById("gen1ArmUpper").setAttribute("fill", "url(#armGradGray)");
    document.getElementById("gen1ArmLower").setAttribute("fill", "url(#armGradGray)");
  },

  render(mode, state) {
    const isOff = mode.color === "off";
    const isNight = state.timeMode === "night";
    const filmFill = isNight
      ? (!isOff ? "url(#gen1FilmNightLit)" : "url(#gen1FilmNightOff)")
      : (!isOff ? "url(#gen1FilmDayLit)" : "url(#gen1FilmDayOff)");

    document.getElementById("gen1HeaderBg").setAttribute("fill", filmFill);

    // 上部銘板「道路情報」（規格3(1): 150×150mm, 間隔40mm）
    const hdrG = document.getElementById("gen1HeaderText");
    hdrG.innerHTML = "";
    const hdrOp = isNight && isOff ? "0.55" : "0.96";
    const hdrXs = [531.5, 610.5, 689.5, 768.5];
    ["道", "路", "情", "報"].forEach((ch, i) => {
      drawNarChar(hdrG, ch, hdrXs[i], 125.2, 58, "#181818", hdrOp);
    });

    // 3段巻取窓（図-1: 900×200mm = 378×84px, 間隔50mm = 21px）
    const winContainer = document.getElementById("gen1FilmWindows");
    winContainer.innerHTML = "";

    const wx = 461.0;
    const ww = 378.0;
    const wh = 84.0;
    const gap = 21.0;
    const y0 = 184.0;
    const rows = GEN1_PRESETS[mode.id] || GEN1_PRESETS.off;

    rows.forEach((txtStr, idx) => {
      const wy = y0 + idx * (wh + gap);
      const wg = el("g", { id: `gen1-win-${idx + 1}` });
      wg.appendChild(el("rect", {
        x: (wx - 2.6).toFixed(1), y: (wy - 2.6).toFixed(1),
        width: (ww + 5.2).toFixed(1), height: (wh + 5.2).toFixed(1), rx: 1.5,
        fill: "url(#gen1FrameMatte)", stroke: "#18191c", "stroke-width": 1.5,
      }));
      wg.appendChild(el("rect", {
        x: wx.toFixed(1), y: wy.toFixed(1), width: ww.toFixed(1), height: wh.toFixed(1),
        fill: filmFill, stroke: "#141517", "stroke-width": 1.1,
      }));
      wg.appendChild(el("rect", { x: (wx + 1).toFixed(1), y: (wy + 1).toFixed(1), width: (ww - 2).toFixed(1), height: 5.5, fill: "#000000", opacity: isNight ? 0.28 : 0.12 }));
      wg.appendChild(el("rect", { x: (wx + 1).toFixed(1), y: (wy + wh - 4.5).toFixed(1), width: (ww - 2).toFixed(1), height: 3.5, fill: "#000000", opacity: isNight ? 0.20 : 0.08 }));

      if (!isOff && txtStr) {
        if (isNight) {
          wg.appendChild(el("rect", { x: (wx + 12).toFixed(1), y: (wy + 22).toFixed(1), width: (ww - 24).toFixed(1), height: 40, rx: 10, fill: "#ffffff", opacity: 0.18 }));
        }
        const fillCol = idx === 0 ? "#c8161d" : "#181818";
        const chars = Array.from(txtStr);
        const len = chars.length;
        const baseKanji = len >= 8 ? 44 : len >= 6 ? 52 : len === 5 ? 60 : 68;
        const pitch = Math.min((ww - 24) / len, len <= 2 ? 124 : len === 3 ? 100 : len === 4 ? 84 : 68);
        const startCx = wx + ww / 2 - ((len - 1) * pitch) / 2;
        chars.forEach((ch, ci) => {
          const fs = isKanaOrNum(ch) ? Math.round(baseKanji * 0.833) : baseKanji;
          drawNarChar(wg, ch, startCx + ci * pitch, wy + wh * 0.5, fs, fillCol, "0.96");
        });
      } else {
        wg.appendChild(el("line", {
          x1: wx + 6, y1: wy + wh * 0.5, x2: wx + ww - 6, y2: wy + wh * 0.5,
          stroke: isNight ? "#44484d" : "#b5b3a8", "stroke-width": 0.9, opacity: 0.35,
        }));
      }
      winContainer.appendChild(wg);
    });
  },

  updateLamps(mode, state) {
    const isOff = mode.color === "off";
    const leftOn = !isOff && (state.blinkMode === "solid" ? true : state.lampPhase);
    const rightOn = !isOff && (state.blinkMode === "solid" ? true : !state.lampPhase);
    document.getElementById("gen1LampLeftGlass").setAttribute("fill", leftOn ? "url(#gen1RectLampLit)" : "url(#gen1RectLampOff)");
    document.getElementById("gen1LampLeftGlow").setAttribute("opacity", leftOn ? "1" : "0");
    document.getElementById("gen1LampRightGlass").setAttribute("fill", rightOn ? "url(#gen1RectLampLit)" : "url(#gen1RectLampOff)");
    document.getElementById("gen1LampRightGlow").setAttribute("opacity", rightOn ? "1" : "0");
  },
};
