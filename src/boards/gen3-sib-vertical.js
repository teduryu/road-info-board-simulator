/**
 * 第3世代 縦型トンネル情報板（補助警報表示板 SIB・坑口用）
 * 根拠資料: docs/boards/gen3-sib-vertical.md
 * - 国土交通省「道路トンネル非常用設備 機器仕様書」（令和3年3月）＋名古屋電機工業・星和電機実機
 * - W600×H2,700×D250mm（名古屋電機工業の公表寸法。仕様書に外形の数値はない）、15×13ドット×縦4文字（30mmピッチ、3文字時は上詰め）、赤/黄2灯（80回/分）
 */

import { describeLamp, describeText } from "../core/describe.js";
import { dimUnlitLamp } from "../core/night.js";
import { ledTone } from "../core/led-luminance.js";
import { drawSignText } from "../core/sign-text.js";
import { dotPath, el } from "../core/svg.js";
import { LOWER_GLYPHS } from "../data/glyphs-15x13.js";

function renderMatrix(frameText, colorMode, isNight) {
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
  const tone = ledTone(colorMode, isNight);

  const offPaths = [];
  const litPaths = [];
  const corePaths = [];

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
          litPaths.push(dotPath(cx, cy, 2.2));
          corePaths.push(dotPath(cx, cy, 1.0));
        } else {
          offPaths.push(dotPath(cx, cy, 1.45));
        }
      }
    }
  });

  if (offPaths.length) {
    layer.appendChild(el("path", { d: offPaths.join(""), fill: "#232a32" }));
  }
  if (litPaths.length) {
    layer.appendChild(el("path", { d: litPaths.join(""), fill: tone.main, opacity: "0.95" }));
    layer.appendChild(el("path", { d: corePaths.join(""), fill: tone.core }));
  }
}

export const gen3SibVerticalBoard = {
  id: "gen3-sib",
  meta: {
    shortName: "第3世代・縦型SIB",
    tabTag: "第3世代",
    tabTitle: "トンネル縦型（SIB）",
    tabSub: "トンネルの入口に立つ、縦長の板",
    summary: "トンネルの入口に立ち、中の事故や火災、作業を縦書きで知らせる板です。警報のときは音も鳴ります。",
    alarmLabel: "警報の表示（赤い文字）",
    auxLabel: "作業・注意の表示（橙の文字）",
    blinkTitle: "点滅灯（上が赤、下が黄 80回/分）",
    paintTitle: "支柱の色",
    paintBrown: "黒",
    paintGray: "標準の灰色",
    defaultPaint: "gray",
    blinkHalfPeriodMs: 375, // 80回/分
    supportsAltFrames: true,
    hasAlarmFlow: true,
    size: { w: 600, h: 2700, color: "#1b1f25" },
    docPath: "docs/boards/gen3-sib-vertical.md",
    specs: [
      ["外形", "幅600×高さ2,700×奥行250mm"],
      ["文字", "縦に4文字。1文字15×13粒、間隔30mm"],
      ["点滅灯", "赤と黄。毎分80回"],
      ["警報音", "警報のときだけ鳴り、5分以内に自動で止まる"],
      ["決めた値", "交互表示の間隔（1.5秒）、警報音の長さ（20秒）"],
    ],
    sources: [
      { label: "国土交通省「道路トンネル非常用設備 機器仕様書」（令和3年3月）", url: "https://www.mlit.go.jp/tec/it/denki/kikisiyou/touitusiyou_08tnhijouyouR0303.pdf" },
      { label: "名古屋電機工業の製品ページ（外形寸法）", url: "https://www.nagoya-denki.co.jp/products/local-2/" },
    ],
  },

  init() {
    const panel = document.getElementById("sibReflectorText");
    Array.from("トンネル内").forEach((ch, i) => {
      drawSignText(panel, "zenBold", ch, { x: 530, y: 216 + i * 39, size: 32, fill: "#161616", anchor: "middle", baseline: "middle" });
    });
  },

  describe: (mode, state) => `黄色い板に「トンネル内」。${describeText([mode.frames.map((t) => t.trim()).join("」と「")])}${describeLamp(mode.color === "red" ? "上の赤い点滅灯" : mode.color === "amber" ? "下の黄色い点滅灯" : "点滅灯", mode.color !== "off", state.blinkMode)}`,

  updatePaint(isGray) {
    document.getElementById("sibMast").setAttribute("fill", isGray ? "url(#mastGradGray)" : "url(#mastGradBrown)");
  },

  render(mode, state) {
    const frameText = mode.frames[state.frameIdx % mode.frames.length];
    renderMatrix(frameText, mode.color, state.timeMode === "night");
  },

  renderFrame(mode, state) {
    const frameText = mode.frames[state.frameIdx % mode.frames.length];
    renderMatrix(frameText, mode.color, state.timeMode === "night");
  },

  updateLamps(mode, state) {
    const activeOn = state.blinkMode === "solid" ? true : state.lampPhase;
    const redLit = mode.color === "red" && activeOn;
    const yelLit = mode.color === "amber" && activeOn;
    document.getElementById("sibLampRed").setAttribute("fill", redLit ? "url(#sibRedLit)" : "url(#sibRedOff)");
    document.getElementById("sibLampYellow").setAttribute("fill", yelLit ? "url(#sibYellowLit)" : "url(#sibYellowOff)");
    const isNight = state.timeMode === "night";
    dimUnlitLamp("sib-lamp-red", isNight, redLit);
    dimUnlitLamp("sib-lamp-yellow", isNight, yelLit);
  },
};
