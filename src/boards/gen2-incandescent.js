/**
 * 第2世代 電光式道路情報表示装置 A型（白熱電球マトリクス）
 * 根拠資料: docs/boards/gen2-incandescent.md
 * - 昭和47年9月27日 建設省道企発第52号「道路情報表示装置の規格について」参考図-3準拠
 * - W8,000×H850mm、両端15×21ルートマークB＋11×(15×13)白熱電球窓、門型鋼管ワーレントラス
 */

import { describeText } from "../core/describe.js";
import { dotPath, el } from "../core/svg.js";
import { GEN2_BULB_15X13, GEN2_ROUTE_15X21 } from "../data/gen2-bulb-glyphs.js";
import { buildGantryTruss, paintGantry } from "../rigs/gantry.js";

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

// 参考図-3 ミリ寸法準拠（縮尺 0.1235 px/mm: W8,000mm = 988px, H850mm = 105px）
const S = 0.1235;
const FACE_X = 96.0;
const WINDOW_TOP = 224.0 + 200 * S;
const PITCH = 30 * S;
const GAP = 110 * S;
const ROWS = 15;
const BULB_R = PITCH * 0.36;

/** 13ブロックの、点いた電球だけを入れる <g>。地と消えた電球は init で1度だけ作る */
let blocks = [];
/** 文字と昼夜ごとに描いた、点いた電球。押すたびに作り直さない */
const litCache = new Map();

const bulbCenter = (r, c) => [(c + 0.5) * PITCH, (r + 0.5) * PITCH];

function initBlocks() {
  const container = document.getElementById("gen2LampBlocks");
  container.replaceChildren();
  let x = FACE_X + 565 * S;
  blocks = Array.from({ length: 13 }, (_, idx) => {
    const isRoute = idx === 0 || idx === 12;
    const cols = isRoute ? 21 : 13;
    const w = cols * PITCH;
    const g = el("g", { id: `gen2-block-${idx + 1}`, transform: `translate(${x.toFixed(2)},${WINDOW_TOP.toFixed(2)})` });
    const unlit = [];
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < cols; c++) unlit.push(dotPath(...bulbCenter(r, c), +(BULB_R * 0.76).toFixed(2)));
    const lit = el("g");
    g.append(
      el("rect", { width: w.toFixed(2), height: (450 * S).toFixed(2), fill: "#090a0c", stroke: "#24272c", "stroke-width": 0.9 }),
      el("path", { d: unlit.join(""), fill: "#17191d", stroke: "#252830", "stroke-width": 0.35 }),
      lit
    );
    container.appendChild(g);
    x += w + GAP;
    return { lit, isRoute };
  });
}

function buildLitBulbs(tok, isRoute, isNight) {
  const route = isRoute ? GEN2_ROUTE_15X21[tok] : null;
  const bm = route || GEN2_BULB_15X13[tok];
  const offset = isRoute && !route ? 4 : 0;
  const centers = [];
  bm.forEach((row, r) => Array.from(row).forEach((v, c) => { if (v === "#") centers.push(bulbCenter(r, c + offset)); }));
  const g = el("g");
  const glow = { r: (PITCH * 0.78).toFixed(2), fill: isNight ? "url(#bulbGlowWarmNight)" : "url(#bulbGlowWarmDay)", opacity: isNight ? 0.98 : 0.88 };
  centers.forEach(([cx, cy]) => g.appendChild(el("circle", { cx: cx.toFixed(2), cy: cy.toFixed(2), ...glow })));
  const dots = (r, fill) => g.appendChild(el("path", { d: centers.map(([cx, cy]) => dotPath(cx, cy, +r.toFixed(2))).join(""), fill }));
  dots(BULB_R, "#ffda82");
  dots(BULB_R * 0.54, "#fffef4");
  return g;
}

export const gen2IncandescentBoard = {
  id: "gen2",
  meta: {
    shortName: "第2世代・A型電光式",
    tabTag: "第2世代",
    tabTitle: "A型 電光式",
    tabSub: "道路をまたぐ、電球の粒の板",
    summary: "道路の上にかかり、たくさんの電球を点けたり消したりして文字を作る板です。両端には国道の番号が出ます。",
    alarmLabel: "通行止・う回の表示",
    auxLabel: "工事・天気などの表示",
    blinkTitle: "注意灯（電光式には付かない）",
    hasBlinkLamp: false,
    paintTitle: "支えの色",
    paintBrown: "茶色",
    paintGray: "灰色",
    defaultPaint: "gray",
    specs: [
      ["外形", "幅8,000×高さ850mm"],
      ["文字", "13文字。1文字15×13個の電球、間隔30mm。両端は15×21個"],
      ["光", "1色の白熱電球。明るさは昼と夜の2段"],
      ["推定した所", "字形の一部、支えの形と色"],
    ],
    sources: [
      { label: "建設省通達「道路情報表示装置の規格について」（昭和47年）参考図-3", url: "https://www.mlit.go.jp/road/sign/kijyun/pdf/19720927hyoujisouchi.pdf" },
      { label: "実機の写真（光り方と支えの手本）" },
    ],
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
    buildGantryTruss("gen2");
    initBlocks();
  },

  updatePaint(isGray) {
    paintGantry("gen2", isGray);
  },

  describe(mode) {
    const tokens = GEN2_PRESETS[mode.id] || GEN2_PRESETS.off;
    const words = tokens.map((t) => (/^R\d+$/.test(t) ? `国道${t.slice(1)}号 ` : t)).join("");
    return describeText([words]);
  },

  render(mode, state) {
    const isNight = state.timeMode === "night";
    const tokens = GEN2_PRESETS[mode.id] || GEN2_PRESETS.off;
    blocks.forEach(({ lit, isRoute }, idx) => {
      const tok = tokens[idx] || " ";
      if (tok === " ") {
        lit.replaceChildren();
        return;
      }
      const key = `${tok}|${isRoute}|${isNight}`;
      if (!litCache.has(key)) litCache.set(key, buildLitBulbs(tok, isRoute, isNight));
      lit.replaceChildren(litCache.get(key).cloneNode(true));
    });
  },
};
