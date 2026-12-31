/**
 * 第1世代 A型（字幕式・透光式）
 * 根拠資料: docs/boards/gen1-atype.md
 * - 昭和47年9月27日 建設省道企発第52号「道路情報表示装置の規格について」A型、参考図-1・参考図-2
 * - 3,000×900mm の表示機を3つ並べる。字幕式だけ、左右に黄色の注意灯（45回/分・上下交互）が付く
 */

import { describeLamp, describeText } from "../core/describe.js";
import { dimUnlitLamp } from "../core/night.js";
import { drawOutlineChar } from "../core/sign-text.js";
import { el } from "../core/svg.js";
import { GEN1_CURTAIN_PATHS } from "../data/gen1-curtain-paths.js";
import { GEN1_LENS_PATHS } from "../data/gen1-lens-paths.js";
import { buildGantryTruss, paintGantry } from "../rigs/gantry.js";
import { S, TOP_Y, UNIT_W, UNITS_X } from "../rigs/gen1-atype.js";

/** 3つの表示機に出す文（左から 場所・原因・規制）。どれも通達の「A型道路情報表示項目一覧表」にある語 */
export const ATYPE_PRESETS = {
  jiko:    ["５ｋｍ先",     "交通事故", "通行止"],
  kasai:   ["○○トンネル", "災害発生", "車両通行止"],
  shinnyu: ["○○峠",       "がけ崩れ", "通行止"],
  alt:     ["この先",       "交通事故", "う回路有"],
  sagyo:   ["３ｋｍ先",     "工事中",   "片側通行"],
  kata:    ["○○地内",     "工事中",   "一方通行"],
  koji:    ["○○峠",       "積雪",     "チェーン必要"],
  kosho:   ["この先",       "交通渋滞", "通行注意"],
  toketsu: ["○○橋",       "路面凍結", "スリップ注意"],
  teiden:  ["○○附近",     "濃霧",     "徐行"],
  off:     ["", "", ""],
};

const isKanaOrNum = (ch) => /[ぁ-んァ-ヶー０-９ｋｍ○]/.test(ch);

/** 文字の寸法（mm）。漢字500・仮名数字350、幅は高さの0.84倍、字間は幅の1/5以上、周りの余白は100以上 */
const KANJI_H = 500;
const KANA_H = 350;
const ASPECT = 0.84;
const MAX_TEXT_W = 2300;
/** 字数が少ないときの字間。規格は下限だけなので、窓の中で間延びしない値にした */
const GAP_BY_LENGTH = { 2: 640, 3: 300, 4: 140 };

/** 1つの窓の文字を、中心からの位置と幅に割り付ける（単位 mm） */
export function layoutUnitText(text) {
  const chars = Array.from(text).map((ch) => ({ ch, h: isKanaOrNum(ch) ? KANA_H : KANJI_H }));
  const gap = GAP_BY_LENGTH[chars.length] ?? KANJI_H * ASPECT * 0.2;
  const total = chars.reduce((w, c) => w + c.h * ASPECT, 0) + gap * (chars.length - 1);
  const squeeze = Math.min(1, MAX_TEXT_W / total);
  let x = (-total * squeeze) / 2;
  return chars.map(({ ch, h }) => {
    const w = h * ASPECT * squeeze;
    const cx = x + w / 2;
    x += w + gap * squeeze;
    return { ch, cx, h, scaleX: ASPECT * squeeze };
  });
}

const unitCenterX = (i) => UNITS_X + UNIT_W * (i + 0.5);
const CENTER_Y = TOP_Y + 450 * S;
/** 書体の字面は文字の大きさより少し小さいので、その分だけ大きく描いて規格の寸法に合わせる */
const FACE_TO_EM = 1.08;
const isRegulation = (text) => text.includes("通行止");

function drawText(parent, paths, i, text, fill) {
  layoutUnitText(text).forEach(({ ch, cx, h, scaleX }) => {
    drawOutlineChar(parent, paths, ch, unitCenterX(i) + cx * S, CENTER_Y, h * S * FACE_TO_EM, { fill, scaleX, middle: 362 });
  });
}

const SOURCES = [
  { label: "建設省通達「道路情報表示装置の規格について」（昭和47年）", url: "https://www.mlit.go.jp/road/sign/kijyun/pdf/19720927hyoujisouchi.pdf" },
];

const LABELS = Object.fromEntries(
  Object.entries(ATYPE_PRESETS).filter(([id]) => id !== "off").map(([id, [, cause, rule]]) => [id, `${cause} ${rule}`])
);

const COMMON_META = {
  modeLabels: LABELS,
  paintTitle: "支えの色",
  paintBrown: "茶色",
  paintGray: "灰色",
  defaultPaint: "gray",
  docPath: "docs/boards/gen1-atype.md",
  sources: SOURCES,
};

const describeUnits = (mode) => describeText(ATYPE_PRESETS[mode.id] || ATYPE_PRESETS.off);

export const gen1RollATypeBoard = {
  id: "gen1a",
  meta: {
    ...COMMON_META,
    shortName: "第1世代・A型字幕式",
    tabTag: "第1世代",
    tabTitle: "A型 字幕式",
    tabSub: "道路をまたぐ、幕を巻く3連の板",
    summary: "道路の上に3つ並べ、文字を書いた幕を巻いて表示を替える板です。左から場所、原因、規制の順に読みます。",
    alarmLabel: "通行止・う回の表示",
    auxLabel: "工事・天気などの表示",
    blinkTitle: "注意灯（黄色・上下交互 45回/分）",
    blinkHalfPeriodMs: 667,
    size: { w: 9600, h: 900, color: "#3b3f44" },
    specs: [
      ["表示機", "幅3,000×高さ900mmを3つ"],
      ["表示窓", "幅2,500×高さ700mm"],
      ["文字", "漢字500mm、仮名と数字350mm。丸ゴシック"],
      ["注意灯", "黄色。左右の箱の上下で交互に、毎分45回"],
      ["推定した所", "箱の色、支えの形と色"],
    ],
  },

  init() {
    buildGantryTruss("gen1a");
  },

  updatePaint(isGray) {
    paintGantry("gen1a", isGray);
  },

  describe: (mode, state) => describeUnits(mode) + describeLamp("左右の黄色い注意灯", mode.color !== "off", state.blinkMode, "上下交互に点滅しています"),

  render(mode, state) {
    const isOff = mode.color === "off";
    const isNight = state.timeMode === "night";
    const film = isNight
      ? (isOff ? "url(#gen1FilmNightOff)" : "url(#gen1FilmNightLit)")
      : (isOff ? "url(#gen1FilmDayOff)" : "url(#gen1FilmDayLit)");
    const root = document.getElementById("gen1aWindows");
    root.replaceChildren();
    ATYPE_PRESETS[mode.id].forEach((text, i) => {
      const x = unitCenterX(i) - 1250 * S;
      const y = CENTER_Y - 350 * S;
      const box = { x: x.toFixed(2), y: y.toFixed(2), width: (2500 * S).toFixed(2) };
      root.appendChild(el("rect", { ...box, height: (700 * S).toFixed(2), fill: film }));
      drawText(root, GEN1_CURTAIN_PATHS, i, text, isRegulation(text) ? "#c6392c" : "#222528");
      root.appendChild(el("rect", { ...box, height: 8, fill: "url(#gen1WindowTopShadow)", opacity: isNight ? 0.4 : 0.7 }));
    });
  },

  updateLamps(mode, state) {
    const isNight = state.timeMode === "night";
    const isOn = mode.color !== "off";
    const solid = state.blinkMode === "solid";
    ["L", "R"].forEach((side) => {
      [["Top", state.lampPhase], ["Bottom", !state.lampPhase]].forEach(([part, phase]) => {
        const lit = isOn && (solid || phase);
        const id = `gen1aLamp${side}${part}`;
        document.querySelector(`#${id} .glow`).setAttribute("opacity", lit ? "1" : "0");
        dimUnlitLamp(id, isNight, lit);
      });
    });
  },
};

export const gen1LensATypeBoard = {
  id: "gen1t",
  meta: {
    ...COMMON_META,
    shortName: "第1世代・A型透光式",
    tabTag: "第1世代",
    tabTitle: "A型 透光式",
    tabSub: "黒い面に光の文字が浮かぶ",
    summary: "黒い幕の透き通った文字に後ろから光を当て、レンズの粒で光らせる板です。昭和47年の規格で加わりました。",
    alarmLabel: "通行止・う回の表示",
    auxLabel: "工事・天気などの表示",
    blinkTitle: "注意灯（透光式には付かない）",
    hasBlinkLamp: false,
    size: { w: 9000, h: 900, color: "#191a1c" },
    specs: [
      ["表示機", "幅3,000×高さ900mmを3つ"],
      ["表示窓", "幅2,500×高さ600mm"],
      ["文字", "漢字500mm、仮名と数字350mm。線の太さ20〜30mm"],
      ["光り方", "後ろの反射鏡の光を、文字の形の幕と表のレンズに通す"],
      ["推定した所", "レンズの粒の細かさ、光の色、支えの形と色"],
    ],
  },

  init() {
    buildGantryTruss("gen1t");
  },

  updatePaint(isGray) {
    paintGantry("gen1t", isGray);
  },

  describe: describeUnits,

  render(mode, state) {
    const isNight = state.timeMode === "night";
    const root = document.getElementById("gen1tWindows");
    root.replaceChildren();
    ATYPE_PRESETS[mode.id].forEach((text, i) => {
      const box = {
        x: (unitCenterX(i) - 1250 * S).toFixed(2), y: (CENTER_Y - 300 * S).toFixed(2),
        width: (2500 * S).toFixed(2), height: (600 * S).toFixed(2),
      };
      root.appendChild(el("rect", { ...box, fill: isNight ? "#060607" : "#101113" }));
      if (text) {
        const fill = isRegulation(text) ? (isNight ? "#f0402e" : "#ff5a45") : (isNight ? "#f3dca4" : "#fff6dc");
        const g = el("g", { filter: "url(#ledGlowSoft)" });
        drawText(g, GEN1_LENS_PATHS, i, text, fill);
        root.appendChild(g);
      }
      // レンズの継ぎ目。1粒を線の太さと同じ25mmと見なした
      root.appendChild(el("rect", { ...box, fill: "url(#gen1tLensGrid)" }));
    });
  },
};
