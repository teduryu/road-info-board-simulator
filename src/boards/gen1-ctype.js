/**
 * 第1世代 C型（表示板の差し替え式）
 * 根拠資料: docs/boards/gen1-ctype.md
 * - 昭和47年9月27日 建設省道企発第52号「道路情報表示装置の規格について」C型、図-2
 * - 1,100×1,200mm、870×240mm の乳白色の表示板を、手で3段の受けに差し込む。灯も照明もない
 */

import { describeText } from "../core/describe.js";
import { drawOutlineChar } from "../core/sign-text.js";
import { el } from "../core/svg.js";
import { GEN1_CURTAIN_PATHS } from "../data/gen1-curtain-paths.js";
import { drawKodanMaruText } from "../data/kodan-maru-paths.js";
import { GEN1_LABELS, GEN1_PRESETS } from "./gen1-rollsign.js";

const S = 0.4;
const Y0 = 20;
const CX = 590;
/** 3段の受けの上端（mm）。上から 50＋文字150＋100、以降は受け200＋間隔100 */
const HOLDER_TOPS = [300, 600, 900];
const HOLDER_W = 900;
const HOLDER_H = 200;
const PLATE_W = 870;
const PLATE_H = 240;
const FACE_TO_EM = 1.06;

const isKanaOrNum = (ch) => /[ぁ-んァ-ヶー０-９ｋｍ○]/.test(ch);

function drawPlate(root, text, row) {
  const bottom = Y0 + (HOLDER_TOPS[row] + HOLDER_H - 8) * S;
  const y = bottom - PLATE_H * S;
  root.appendChild(el("rect", {
    x: CX - (PLATE_W * S) / 2, y, width: PLATE_W * S, height: PLATE_H * S, rx: 1,
    fill: "#eeebdd", stroke: "#8f8b7c", "stroke-width": 1,
  }));
  // 漢字180mm、仮名と数字150mm。入りきらない長い文は横だけ縮める
  const chars = Array.from(text).map((ch) => ({ ch, h: isKanaOrNum(ch) ? 150 : 180 }));
  const gap = { 2: 220, 3: 90, 4: 30 }[chars.length] ?? 6;
  const total = chars.reduce((w, c) => w + c.h, 0) + gap * (chars.length - 1);
  const squeeze = Math.min(1, (PLATE_W - 50) / total);
  let x = CX - (total * squeeze * S) / 2;
  chars.forEach(({ ch, h }) => {
    const w = h * squeeze * S;
    drawOutlineChar(root, GEN1_CURTAIN_PATHS, ch, x + w / 2, y + (PLATE_H * S) / 2 - 1, h * S * FACE_TO_EM, {
      fill: row === 0 ? "#c6392c" : "#222528", scaleX: squeeze, middle: 362,
    });
    x += w + gap * squeeze * S;
  });
}

export const gen1CTypeBoard = {
  id: "gen1c",
  meta: {
    shortName: "第1世代・C型",
    tabTag: "第1世代",
    tabTitle: "C型 差し替え式",
    tabSub: "文字の板を手で差し替える",
    summary: "道ばたに立ち、文字を書いた板を係の人が手で差し替える、いちばん簡単な形です。電気は使いません。",
    alarmLabel: "通行止の表示",
    auxLabel: "工事・天気などの表示",
    blinkTitle: "注意灯（C型には付かない）",
    hasBlinkLamp: false,
    modeLabels: GEN1_LABELS,
    size: { w: 1100, h: 1200, color: "#c76a10" },
    docPath: "docs/boards/gen1-ctype.md",
    specs: [
      ["外形", "幅1,100×高さ1,200mm"],
      ["表示板", "幅870×高さ240mm、乳白色。3段の受けに差す"],
      ["文字", "漢字180mm、仮名と数字150mm。上段は赤、中段と下段は黒"],
      ["色", "マンセル 5YR6/13（淡かつ色）"],
      ["推定した所", "支柱の形と色、受けの金具の見え方"],
    ],
    sources: [
      { label: "建設省通達「道路情報表示装置の規格について」（昭和47年）図-2", url: "https://www.mlit.go.jp/road/sign/kijyun/pdf/19720927hyoujisouchi.pdf" },
    ],
  },

  init() {
    // 「道路情報」は 150mm 角・間隔40mm の黒い丸ゴシック
    const header = document.getElementById("gen1cHeader");
    drawKodanMaruText(header, "道路情報", CX, Y0 + 125 * S, 150 * S * 1.2, 190 * S, "#1b1c1e");
    const holders = document.getElementById("gen1cHolders");
    const lips = document.getElementById("gen1cHolderLips");
    const left = CX - (HOLDER_W * S) / 2;
    const right = CX + (HOLDER_W * S) / 2;
    HOLDER_TOPS.forEach((mm) => {
      const top = Y0 + mm * S;
      const bottom = top + HOLDER_H * S;
      holders.appendChild(el("rect", { x: left, y: top, width: right - left, height: bottom - top, fill: "#000000", opacity: 0.1 }));
      const d = `M${left},${top}V${bottom}H${right}V${top}`;
      lips.appendChild(el("path", { d, fill: "none", stroke: "#3b1d00", "stroke-width": 7.5 }));
      lips.appendChild(el("path", { d, fill: "none", stroke: "#b8650f", "stroke-width": 4.6 }));
    });
  },

  describe: (mode) => describeText(GEN1_PRESETS[mode.id] || GEN1_PRESETS.off),

  render(mode) {
    const root = document.getElementById("gen1cPlates");
    root.replaceChildren();
    (GEN1_PRESETS[mode.id] || GEN1_PRESETS.off).forEach((text, row) => {
      if (text) drawPlate(root, text, row);
    });
  },
};
