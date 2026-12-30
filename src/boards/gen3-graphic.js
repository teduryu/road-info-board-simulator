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
  alt:     { shintomei: "amber", tomei: "red",   link: "amber", t1: ["150分", "amber"], t2: ["45分", "amber"], t3: ["195分", "red"],   t4: ["70分", "red"],   closure: false, shutoC1: "red",   shutoC2: "amber", shutoS1: "45分", shutoS2: "35分", shutoAcc: true },
  sagyo:   { shintomei: "amber", tomei: "green", link: "green", t1: ["150分", "amber"], t2: ["45分", "amber"], t3: ["170分", "red"],   t4: ["45分", "green"], closure: false, shutoC1: "amber", shutoC2: "green", shutoS1: "35分", shutoS2: "30分", shutoAcc: false },
  kata:    { shintomei: "amber", tomei: "amber", link: "green", t1: ["160分", "amber"], t2: ["50分", "amber"], t3: ["175分", "amber"], t4: ["50分", "amber"], closure: false, shutoC1: "amber", shutoC2: "amber", shutoS1: "40分", shutoS2: "38分", shutoAcc: false },
  koji:    { shintomei: "green", tomei: "amber", link: "green", t1: ["140分", "green"], t2: ["40分", "green"], t3: ["180分", "amber"], t4: ["55分", "amber"], closure: false, shutoC1: "amber", shutoC2: "green", shutoS1: "38分", shutoS2: "28分", shutoAcc: false },
  kosho:   { shintomei: "amber", tomei: "green", link: "green", t1: ["155分", "amber"], t2: ["50分", "amber"], t3: ["165分", "green"], t4: ["45分", "green"], closure: false, shutoC1: "red",   shutoC2: "green", shutoS1: "42分", shutoS2: "30分", shutoAcc: false },
  toketsu: { shintomei: "amber", tomei: "amber", link: "amber", t1: ["175分", "amber"], t2: ["60分", "amber"], t3: ["190分", "red"],   t4: ["65分", "amber"], closure: false, shutoC1: "amber", shutoC2: "amber", shutoS1: "45分", shutoS2: "40分", shutoAcc: false },
  teiden:  { shintomei: "green", tomei: "green", link: "green", t1: ["145分", "green"], t2: ["40分", "green"], t3: ["160分", "green"], t4: ["45分", "green"], closure: false, shutoC1: "green", shutoC2: "green", shutoS1: "25分", shutoS2: "28分", shutoAcc: false },
  off:     { shintomei: "off",   tomei: "off",   link: "off",   t1: ["", "off"],        t2: ["", "off"],       t3: ["", "off"],        t4: ["", "off"],       closure: false, shutoC1: "off",   shutoC2: "off",   shutoS1: "",     shutoS2: "",     shutoAcc: false },
};

export const gen3GraphicBoard = {
  id: "gen3-geom",
  meta: {
    shortName: "第3世代・3色図形板",
    tabTag: "第3世代・図形",
    tabTitle: "高速・都市高速 3色LED図形情報板",
    tabSub: "名古屋電機 豊田JCT実機 ＆ 首都高C1/C2公式 ／ W7000×H6000・路線帯＋所要時間",
    subtitle: "第3世代・高速/都市高速 3色LED図形情報板（名古屋電機 W7,000×H6,000 豊田JCT実機 ＆ 首都高C1/C2公式：路線帯赤橙緑＋所要時間LED）",
    alarmLabel: "渋滞・通行止シナリオ（路線帯赤・通行止×・所要時間赤）",
    auxLabel: "混雑・工事・順調シナリオ（路線帯橙/緑・迂回比較）",
    blinkTitle: "事故/通行止× 点滅表示",
    hasBlinkLamp: true,
    paintTitle: "表示形式・路線仕様",
    paintBrown: "豊田JCT実機",
    paintGray: "首都高C1/C2",
    blinkHalfPeriodMs: 375,
    docPath: "docs/boards/gen3-graphic.md",
  },

  init() {
    buildTruss("geomTrussContainer", "geomChordTop", "geomChordBot", 76, 1104, 330, 396, 14);
  },

  render(mode, state) {
    const root = document.getElementById("geomBoardRoot");
    root.innerHTML = "";
    const sc = GEOM_SCENARIOS[mode.id] || GEOM_SCENARIOS.sagyo;
    const isShutoko = state.paintMode === "gray";
    const blinkOn = state.blinkMode === "solid" ? true : state.lampPhase;

    if (!isShutoko) {
      renderToyotaJct(root, sc, blinkOn);
    } else {
      renderShutoko(root, mode, sc, blinkOn);
    }
  },

  updateLamps(_mode, state) {
    const blinkLayer = document.getElementById("geomBlinkLayer");
    if (!blinkLayer) return;
    const blinkOn = state.blinkMode === "solid" ? true : state.lampPhase;
    blinkLayer.setAttribute("opacity", blinkOn ? "1" : "0");
  },
};
