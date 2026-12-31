/**
 * 第1世代 日本道路公団・名神高速道路 ロール式情報板
 * 根拠資料: docs/boards/gen1-meishin.md
 * - 昭和期 名神高速道路 初期ロール式（字幕式）情報板
 * - 片持ち単柱＋点検用足場・手すり、明グレー箱型筐体、丸型黄・赤警報灯、黒地白抜き「名神高速道路」銘板、2段白幕・黒文字
 */

import { describeLamp, describeText } from "../core/describe.js";
import { dimUnlitLamp } from "../core/night.js";
import { drawSignText } from "../core/sign-text.js";
import { el } from "../core/svg.js";

/** 名神高速道路 2段ロール幕プリセット（上段: 区間・場所 / 下段: 規制・事象、いずれも黒文字） */
export const GEN1_MEISHIN_PRESETS = {
  jiko:    ["大垣−関ヶ原",   "事故通行止"],
  kasai:   ["天王山トンネル", "火災進入禁止"],
  shinnyu: ["関ヶ原−米原",   "大雪通行止"],
  alt:     ["一宮−岐阜羽島", "事故渋滞"],
  sagyo:   ["岐阜羽島以東",   "チェーン必要"],
  kata:    ["一宮−小牧",     "車線規制"],
  koji:    ["栗東−京都東",   "工事渋滞"],
  kosho:   ["大津−京都南",   "故障車注意"],
  toketsu: ["関ヶ原付近",     "路面凍結"],
  teiden:  ["米原−彦根",     "濃霧注意"],
  off:     ["", ""],
};

const isKanaOrSymbol = (ch) => /[ぁ-んァ-ヶー−]/.test(ch);

/** 幕と銘板の1文字。公団ゴシックを入れている端末ではその書体、ほかでは Zen Kaku Gothic New の輪郭 */
function drawRollChar(parent, ch, cx, cy, size, fill, opacity, scaleX = 0.92) {
  drawSignText(parent, "zenBold", ch, { x: cx, y: cy + size * 0.03, size, fill, opacity, scaleX, anchor: "middle", baseline: "middle", kodan: true });
}

export const gen1MeishinBoard = {
  id: "gen1meishin",
  meta: {
    shortName: "第1世代・名神ロール式",
    tabTag: "第1世代・高速",
    tabTitle: "名神高速 ロール式",
    tabSub: "昭和の名神高速道路にあった板",
    summary: "昭和の名神高速道路にあった、幕を巻く方式の板です。上の段が区間、下の段が規制や注意です。",
    alarmLabel: "通行止・渋滞の表示",
    auxLabel: "規制・注意の表示",
    blinkTitle: "警報灯（左が黄、右が赤）",
    paintTitle: "箱と支柱の色",
    paintBrown: "当時の灰色",
    paintGray: "茶色",
    defaultPaint: "brown",
    blinkHalfPeriodMs: 600,
    specs: [
      ["表示", "2段の白い幕を中から照らす。文字は黒"],
      ["灯", "丸い警報灯が左右に1つずつ。注意は黄、通行止は赤"],
      ["書体", "公団ゴシックに近い角ゴシック"],
      ["推定した所", "寸法の資料がないため、形と大きさは写真の比率から"],
    ],
    sources: [{ label: "昭和の名神高速道路の写真（形と色の手本）" }],
    modeLabels: {
      jiko: "事故 通行止",
      kasai: "火災 進入禁止",
      shinnyu: "大雪 通行止",
      alt: "事故渋滞",
      sagyo: "チェーン必要",
      kata: "車線規制",
      koji: "工事渋滞",
      kosho: "故障車注意",
      toketsu: "路面凍結",
      teiden: "濃霧注意",
    },
    docPath: "docs/boards/gen1-meishin.md",
  },

  describe: (mode, state) => describeText(GEN1_MEISHIN_PRESETS[mode.id] || GEN1_MEISHIN_PRESETS.off) + describeLamp(mode.color === "red" ? "右の赤い警報灯" : mode.color === "amber" ? "左の黄色い警報灯" : "警報灯", mode.color !== "off", state.blinkMode),

  updatePaint(isBrown) {
    document.getElementById("gen1mFace").setAttribute("fill", isBrown ? "url(#gen1mBoxBrown)" : "url(#gen1mBoxGray)");
    document.getElementById("gen1mShell").setAttribute("fill", isBrown ? "#3e312a" : "#707578");
    const pole = document.getElementById("gen1m-pole");
    if (isBrown) pole.setAttribute("filter", "url(#tintBrown)");
    else pole.removeAttribute("filter");
    document.getElementById("gen1mHood").setAttribute("fill", isBrown ? "url(#gen1mHoodBrown)" : "url(#gen1mHoodDark)");
  },

  render(mode, state) {
    const isOff = mode.color === "off";
    const isNight = state.timeMode === "night";

    // 上部黒地銘板「名神高速道路」（白抜き文字）
    const hdrG = document.getElementById("gen1mHeaderText");
    hdrG.innerHTML = "";
    const hdrChars = ["名", "神", "高", "速", "道", "路"];
    const hdrPitch = 49.5;
    const hdrStart = 676 - ((hdrChars.length - 1) * hdrPitch) / 2;
    const hdrFill = isNight && !isOff ? "#f7f9f2" : "#eceee8";
    const hdrOp = isNight && isOff ? "0.52" : "0.96";
    hdrChars.forEach((ch, i) => {
      drawRollChar(hdrG, ch, hdrStart + i * hdrPitch, 112.5, 42, hdrFill, hdrOp, 0.90);
    });

    // 2段ロール幕表示窓（x=464..888, W=424, H=88, 間隔=22）
    const winContainer = document.getElementById("gen1mFilmWindows");
    winContainer.innerHTML = "";

    const wx = 464.0;
    const ww = 424.0;
    const wh = 88.0;
    const gap = 22.0;
    const y0 = 166.0;
    const rows = GEN1_MEISHIN_PRESETS[mode.id] || GEN1_MEISHIN_PRESETS.off;

    const filmFill = isNight
      ? (!isOff ? "url(#gen1mFilmNightLit)" : "url(#gen1mFilmNightOff)")
      : (!isOff ? "url(#gen1mFilmDayLit)" : "url(#gen1mFilmDayOff)");

    rows.forEach((txtStr, idx) => {
      const wy = y0 + idx * (wh + gap);
      const wg = el("g", { id: `gen1m-win-${idx + 1}` });

      // Recessed outer frame bevel
      wg.appendChild(el("rect", {
        x: (wx - 3.0).toFixed(1), y: (wy - 3.0).toFixed(1),
        width: (ww + 6.0).toFixed(1), height: (wh + 6.0).toFixed(1), rx: 1.5,
        fill: "#4a4e52", stroke: "#282b2e", "stroke-width": 1.3,
      }));

      // Backlit off-white roll-sign curtain
      wg.appendChild(el("rect", {
        x: wx.toFixed(1), y: wy.toFixed(1), width: ww.toFixed(1), height: wh.toFixed(1),
        fill: filmFill, stroke: "#2c2f32", "stroke-width": 1.0,
      }));

      // Subtle roll curtain sheen
      wg.appendChild(el("rect", {
        x: wx.toFixed(1), y: wy.toFixed(1), width: ww.toFixed(1), height: wh.toFixed(1),
        fill: "url(#gen1SheetSheen)", opacity: isNight ? 0.14 : 0.36,
      }));

      if (!isOff && txtStr) {
        if (isNight) {
          wg.appendChild(el("rect", {
            x: (wx + 14).toFixed(1), y: (wy + 20).toFixed(1),
            width: (ww - 28).toFixed(1), height: 48, rx: 12,
            fill: "#fffdf0", opacity: 0.20,
          }));
        }
        const chars = Array.from(txtStr);
        const len = chars.length;
        const baseSize = len >= 7 ? 52 : len === 6 ? 58 : len === 5 ? 62 : 66;
        const pitch = Math.min((ww - 26) / len, len <= 4 ? 92 : len === 5 ? 76 : 65);
        const startCx = wx + ww / 2 - ((len - 1) * pitch) / 2;
        chars.forEach((ch, ci) => {
          const fs = isKanaOrSymbol(ch) ? Math.round(baseSize * 0.88) : baseSize;
          const scX = len >= 6 ? 0.86 : 0.92;
          drawRollChar(wg, ch, startCx + ci * pitch, wy + wh * 0.50, fs, "#232527", "0.94", scX);
        });
      } else {
        wg.appendChild(el("line", {
          x1: wx + 8, y1: wy + wh * 0.5, x2: wx + ww - 8, y2: wy + wh * 0.5,
          stroke: isNight ? "#44484d" : "#a8a79f", "stroke-width": 0.9, opacity: 0.35,
        }));
      }

      // Recessed inner top & side shadows
      wg.appendChild(el("rect", {
        x: wx.toFixed(1), y: wy.toFixed(1), width: ww.toFixed(1), height: 10.5,
        fill: "url(#gen1WindowTopShadow)", opacity: isNight ? 0.45 : 0.65,
      }));
      wg.appendChild(el("rect", {
        x: wx.toFixed(1), y: wy.toFixed(1), width: 4.5, height: wh.toFixed(1),
        fill: "#000000", opacity: isNight ? 0.22 : 0.14,
      }));
      wg.appendChild(el("rect", {
        x: (wx + ww - 4.5).toFixed(1), y: wy.toFixed(1), width: 4.5, height: wh.toFixed(1),
        fill: "#000000", opacity: isNight ? 0.20 : 0.12,
      }));

      winContainer.appendChild(wg);
    });
  },

  updateLamps(mode, state) {
    const isRed = mode.color === "red";
    const isAmber = mode.color === "amber";
    const solid = state.blinkMode === "solid";

    // 当時写真（黄色点灯＋赤色レンズ待機）に準拠：補助・注意時は左の黄灯、緊急・通行止時は右の赤灯だけが点く（点滅・常時点灯とも）
    const leftOn = isAmber && (solid || state.lampPhase);
    const rightOn = isRed && (solid || state.lampPhase);

    document.getElementById("gen1mLampLeftGlass").setAttribute("fill", leftOn ? "url(#gen1mYellowLit)" : "url(#gen1mYellowOff)");
    document.getElementById("gen1mLampLeftGlow").setAttribute("opacity", leftOn ? "1" : "0");
    document.getElementById("gen1mLampRightGlass").setAttribute("fill", rightOn ? "url(#gen1mRedLit)" : "url(#gen1mRedOff)");
    document.getElementById("gen1mLampRightGlow").setAttribute("opacity", rightOn ? "1" : "0");
    const isNight = state.timeMode === "night";
    dimUnlitLamp("gen1m-lamp-left", isNight, leftOn);
    dimUnlitLamp("gen1m-lamp-right", isNight, rightOn);
  },
};
