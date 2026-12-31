/**
 * 第3世代 高速道路・都市高速 3色LED図形情報板（ディスパッチャ & シナリオ定義）
 * 根拠資料: docs/boards/gen3-graphic.md
 * - 豊田JCT実機描画: src/boards/graphic/toyota-jct.js
 * - 首都高C1/C2描画: src/boards/graphic/shutoko.js
 */

import { buildTruss } from "../core/svg.js";
import { renderToyotaJct } from "./graphic/toyota-jct.js";
import { renderShutoko } from "./graphic/shutoko.js";

/** シナリオ別の路線状態・所要時間プリセット */
export const GEOM_SCENARIOS = {
  jiko:    { shintomei: "red",   tomei: "amber", link: "red",   t1: ["185分", "red"],   t2: ["65分", "amber"], t3: ["210分", "red"],   t4: ["55分", "amber"], closure: true,  shutoC1: "red",   shutoC2: "amber", shutoS1: "45分", shutoS2: "35分", shutoAcc: true },
  kasai:   { shintomei: "red",   tomei: "red",   link: "red",   t1: ["通行止", "red"],  t2: ["通行止", "red"], t3: ["220分", "red"],   t4: ["80分", "red"],   closure: true,  shutoC1: "red",   shutoC2: "red",   shutoS1: "60分", shutoS2: "50分", shutoAcc: true },
  shinnyu: { shintomei: "red",   tomei: "green", link: "amber", t1: ["通行止", "red"],  t2: ["通行止", "red"], t3: ["165分", "amber"], t4: ["45分", "green"], closure: true,  shutoC1: "red",   shutoC2: "green", shutoS1: "55分", shutoS2: "30分", shutoAcc: true },
  alt:     { shintomei: "amber", tomei: "red",   link: "amber", t1: ["150分", "amber"], t2: ["45分", "amber"], t3: ["195分", "red"],   t4: ["70分", "red"],   closure: false, shutoC1: "amber", shutoC2: "red",   shutoS1: "40分", shutoS2: "50分", shutoAcc: false },
  sagyo:   { shintomei: "amber", tomei: "green", link: "green", t1: ["150分", "amber"], t2: ["45分", "amber"], t3: ["170分", "red"],   t4: ["45分", "green"], closure: false, shutoC1: "amber", shutoC2: "green", shutoS1: "35分", shutoS2: "30分", shutoAcc: false },
  kata:    { shintomei: "amber", tomei: "amber", link: "green", t1: ["160分", "amber"], t2: ["50分", "amber"], t3: ["175分", "amber"], t4: ["50分", "amber"], closure: false, shutoC1: "amber", shutoC2: "amber", shutoS1: "40分", shutoS2: "38分", shutoAcc: false },
  koji:    { shintomei: "green", tomei: "amber", link: "green", t1: ["140分", "green"], t2: ["40分", "green"], t3: ["180分", "amber"], t4: ["55分", "amber"], closure: false, shutoC1: "green", shutoC2: "amber", shutoS1: "28分", shutoS2: "38分", shutoAcc: false },
  kosho:   { shintomei: "amber", tomei: "green", link: "green", t1: ["155分", "amber"], t2: ["50分", "amber"], t3: ["165分", "green"], t4: ["45分", "green"], closure: false, shutoC1: "red",   shutoC2: "green", shutoS1: "42分", shutoS2: "30分", shutoAcc: false },
  toketsu: { shintomei: "amber", tomei: "amber", link: "amber", t1: ["175分", "amber"], t2: ["60分", "amber"], t3: ["190分", "red"],   t4: ["65分", "amber"], closure: false, shutoC1: "amber", shutoC2: "amber", shutoS1: "45分", shutoS2: "40分", shutoAcc: false },
  teiden:  { shintomei: "green", tomei: "green", link: "green", t1: ["145分", "green"], t2: ["40分", "green"], t3: ["160分", "green"], t4: ["45分", "green"], closure: false, shutoC1: "green", shutoC2: "green", shutoS1: "25分", shutoS2: "28分", shutoAcc: false },
  off:     { shintomei: "off",   tomei: "off",   link: "off",   t1: ["", "off"],        t2: ["", "off"],       t3: ["", "off"],        t4: ["", "off"],       closure: false, shutoC1: "off",   shutoC2: "off",   shutoS1: "",     shutoS2: "",     shutoAcc: false },
};

/** ボタンの言葉（板に出る内容）。板の種類ごとに持つ */
const TOYOTA_LABELS = {
  jiko: "新東名 事故・両線渋滞",
  kasai: "新東名 通行止・東名 渋滞",
  shinnyu: "新東名 通行止・東名 混雑",
  alt: "東名 渋滞・新東名 混雑",
  sagyo: "東名の先が渋滞",
  kata: "両線とも混雑",
  koji: "東名 混雑",
  kosho: "新東名 混雑",
  toketsu: "両線混雑・東名の先は渋滞",
  teiden: "両線とも順調",
};
const SHUTOKO_LABELS = {
  jiko: "C1 事故渋滞・C2 混雑",
  kasai: "C1 事故渋滞・C2 渋滞",
  shinnyu: "C1 事故渋滞",
  alt: "C2 渋滞・C1 混雑",
  sagyo: "C1 混雑",
  kata: "C1・C2とも混雑（40分前後）",
  koji: "C2 混雑",
  kosho: "C1 渋滞",
  toketsu: "C1・C2とも混雑（45分前後）",
  teiden: "C1・C2とも順調",
};
const isShutokoBoard = (state) => state.variant === "shutoko";

export const gen3GraphicBoard = {
  id: "gen3-geom",
  meta: {
    shortName: "第3世代・図形情報板",
    tabTag: "第3世代",
    tabTitle: "高速・都市高速 図形",
    tabSub: "路線図の色で混み具合を示す",
    summary: "路線図の線を赤や橙に光らせて、どこが混んでいるかを見せる板です。所要時間も数字で出ます。",
    alarmLabel: "事故・渋滞の表示",
    auxLabel: "混雑・順調の表示",
    blinkTitle: "事故の×印",
    hasBlinkLamp: true,
    needsLedFonts: true,
    variantTitle: "板の種類",
    variants: [
      { id: "toyota", label: "豊田JCT", legacyPaint: "brown" },
      { id: "shutoko", label: "首都高 C1・C2", legacyPaint: "gray" },
    ],
    blinkHalfPeriodMs: 375,
    modeLabels: (state) => (isShutokoBoard(state) ? SHUTOKO_LABELS : TOYOTA_LABELS),
    size: { w: 7000, h: 6000, color: "#0a815f", note: "豊田JCT" },
    docPath: "docs/boards/gen3-graphic.md",
    specs: [
      ["外形", "豊田JCTの板は幅7,000×高さ6,000mm"],
      ["路線の線", "赤が渋滞、橙が混雑、緑が順調。首都高の順調は消灯"],
      ["所要時間", "豊田JCTは160×48粒の窓が4つ、首都高は280×84粒"],
      ["推定した所", "首都高の板の寸法、数字の値、×印の点滅の速さ"],
    ],
    sources: [
      { label: "名古屋電機工業「高速道路向け道路情報表示装置」（豊田JCTの実機の写真）", url: "https://www.nagoya-denki.co.jp/products/highway/" },
      { label: "首都高速道路「図形情報板」", url: "https://www.shutoko.jp/driving/convenience/geometry/" },
    ],
  },

  describe(mode, state) {
    const label = this.meta.modeLabels(state)[mode.id];
    const name = isShutokoBoard(state) ? "首都高 C1・C2の路線図" : "豊田ジャンクションの先の、新東名と東名の路線図";
    if (!label) return `${name}。光る部分は消えています。`;
    const sc = GEOM_SCENARIOS[mode.id];
    const times = isShutokoBoard(state)
      ? `空港中央まで、竹橋経由 ${sc.shutoS1}、大橋経由 ${sc.shutoS2}。`
      : `新東名は浜松いなさまで${sc.t2[0]}、御殿場まで${sc.t1[0]}。東名は三ヶ日まで${sc.t4[0]}、御殿場まで${sc.t3[0]}。`;
    return `${name}。${label}。${times}`;
  },

  init() {
    buildTruss("geomTrussContainer", "geomChordTop", "geomChordBot", 76, 1104, 330, 396, 14);
  },

  render(mode, state) {
    const root = document.getElementById("geomBoardRoot");
    root.innerHTML = "";
    const sc = GEOM_SCENARIOS[mode.id] || GEOM_SCENARIOS.sagyo;
    const isNight = state.timeMode === "night";
    const blinkOn = state.blinkMode === "solid" ? true : state.lampPhase;

    if (!isShutokoBoard(state)) {
      renderToyotaJct(root, sc, blinkOn, isNight);
    } else {
      renderShutoko(root, mode, sc, blinkOn, isNight);
    }
  },

  updateLamps(_mode, state) {
    const blinkLayer = document.getElementById("geomBlinkLayer");
    if (!blinkLayer) return;
    const blinkOn = state.blinkMode === "solid" ? true : state.lampPhase;
    blinkLayer.setAttribute("opacity", blinkOn ? "1" : "0");
  },
};
