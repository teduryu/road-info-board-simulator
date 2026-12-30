/**
 * 第3世代 高速道路・都市高速 3色LED図形情報板
 * 根拠資料: docs/boards/gen3-graphic.md
 * - 豊田JCT 2km手前実機（名古屋電機工業 W7,000×H6,000×D1,000mm・160×48ドット時間窓・連続発光路線帯）
 * - 首都高速道路 C1/C2公式図形情報板（上段280×84ドット文字窓＋下段全路線網・区間分割渋滞）
 */

import { el, buildTruss } from "../core/svg.js";
import { appendCachedLedImage, stampSpecGlyph } from "../core/led-matrix.js";

const KODAN = "'KodanGothic','Hiragino Kaku Gothic ProN','Noto Sans JP','Yu Gothic',sans-serif";
const HW_EN = "'Arial Narrow','Helvetica Neue',Inter,sans-serif";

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

function bandColor(stateKey) {
  if (stateKey === "red") return "#ff3524";
  if (stateKey === "amber") return "#ff9b18";
  if (stateKey === "green") return "#3de06b";
  return "#24292e";
}

/**
 * モードA: 名古屋電機工業 豊田JCT 2km手前 実機写真（01-01-11.jpg）再現
 */
function renderToyotaJct(root, sc, blinkOn) {
  // 盤面 W7,000×H6,000 → 490×420px (x=345..835, y=54..474)
  root.appendChild(el("rect", { x: 343, y: 52, width: 494, height: 424, rx: 12, fill: "#054f3a", stroke: "#033829", "stroke-width": 1.4 }));
  root.appendChild(el("rect", { x: 345, y: 54, width: 490, height: 420, rx: 10, fill: "url(#geomGreenGrad)", stroke: "#28a682", "stroke-width": 1.0 }));
  [194, 334].forEach((sy) => {
    root.appendChild(el("line", { x1: 347, y1: sy, x2: 833, y2: sy, stroke: "rgba(0,0,0,0.14)", "stroke-width": 1 }));
    root.appendChild(el("line", { x1: 347, y1: sy + 1, x2: 833, y2: sy + 1, stroke: "rgba(255,255,255,0.08)", "stroke-width": 0.8 }));
  });

  // 下端突出 現在地赤三角マーカー
  root.appendChild(el("rect", { x: 566, y: 474, width: 48, height: 46, rx: 3, fill: "#0a815f", stroke: "#054f3a", "stroke-width": 1.4 }));
  root.appendChild(el("polygon", { points: "590,481 609,513 571,513", fill: "#e02424", stroke: "#ffffff", "stroke-width": 1.8, "stroke-linejoin": "round" }));

  const drawBadge = (x, y, w, h, jp, en, fsJp = 24, trackJp = "0.02em") => {
    root.appendChild(el("rect", { x, y, width: w, height: h, rx: 1.8, fill: "#f6faf8" }));
    const t1 = el("text", {
      x: x + w / 2, y: y + fsJp + 2,
      "text-anchor": "middle", fill: "#087556",
      "font-family": KODAN, "font-weight": "400", "font-size": fsJp,
      "letter-spacing": trackJp,
    });
    t1.textContent = jp;
    root.appendChild(t1);
    const t2 = el("text", {
      x: x + w / 2, y: y + h - 4.5,
      "text-anchor": "middle", fill: "#087556",
      "font-family": HW_EN, "font-weight": "700", "font-size": 10.5,
      textLength: Math.round(w - 10), lengthAdjust: "spacingAndGlyphs",
    });
    t2.textContent = en;
    root.appendChild(t2);
  };
  drawBadge(362, 63, 114, 46, "新東名", "SHIN-TOMEI EXPWY", 25, "0.04em");
  drawBadge(700, 63, 114, 46, "東 名", "TOMEI EXPWY", 25, "0.14em");

  // 東京 Tokyo
  const tk1 = el("text", { x: 590, y: 90, "text-anchor": "middle", fill: "#ffffff", "font-family": KODAN, "font-weight": "400", "font-size": 27, "letter-spacing": "0.18em" });
  tk1.textContent = "東京";
  root.appendChild(tk1);
  const tk2 = el("text", { x: 590, y: 108, "text-anchor": "middle", fill: "#ffffff", "font-family": HW_EN, "font-weight": "700", "font-size": 15.5, "letter-spacing": "0.03em" });
  tk2.textContent = "Tokyo";
  root.appendChild(tk2);

  // 中央路線帯＋連絡路
  const routeG = el("g", {});
  routeG.appendChild(el("polygon", { points: "590,113 609,143 571,143", fill: "#ffffff" }));
  routeG.appendChild(el("polygon", { points: "476,346 502,330 502,362", fill: "#ffffff" }));
  routeG.appendChild(el("path", { d: "M500,346 L542,346", stroke: "#ffffff", "stroke-width": 12, fill: "none" }));
  routeG.appendChild(el("path", { d: "M542,346 L504,384", stroke: "#ffffff", "stroke-width": 10, fill: "none" }));
  routeG.appendChild(el("polygon", { points: "492,396 516,388 500,372", fill: "#ffffff" }));
  routeG.appendChild(el("path", { d: "M588,386 C558,386 558,342 590,342 L652,342", stroke: "#ffffff", "stroke-width": 13, fill: "none" }));
  routeG.appendChild(el("polygon", { points: "676,342 648,324 648,360", fill: "#ffffff" }));

  // 新東名⇔東名 連絡矢印
  routeG.appendChild(el("polygon", { points: "586,192 566,184 566,200", fill: "#ffffff" }));
  routeG.appendChild(el("rect", { x: 528, y: 187, width: 42, height: 10, fill: "#ffffff" }));
  routeG.appendChild(el("polygon", { points: "524,212 544,204 544,220", fill: "#ffffff" }));
  routeG.appendChild(el("rect", { x: 540, y: 207, width: 44, height: 10, fill: "#ffffff" }));
  routeG.appendChild(el("polygon", { points: "586,258 566,250 566,266", fill: "#ffffff" }));
  routeG.appendChild(el("rect", { x: 528, y: 253, width: 42, height: 10, fill: "#ffffff" }));
  routeG.appendChild(el("polygon", { points: "524,278 544,270 544,286", fill: "#ffffff" }));
  routeG.appendChild(el("rect", { x: 540, y: 273, width: 44, height: 10, fill: "#ffffff" }));

  const shinPath = "M590,404 L590,372 Q590,350 560,350 L534,350 Q514,350 514,330 L514,174 Q514,154 536,154 L590,154";
  const tomeiPath = "M590,404 L590,142";
  routeG.appendChild(el("path", { d: shinPath, fill: "none", stroke: "#ffffff", "stroke-width": 16, "stroke-linejoin": "round" }));
  routeG.appendChild(el("path", { d: tomeiPath, fill: "none", stroke: "#ffffff", "stroke-width": 16 }));
  routeG.appendChild(el("path", { d: shinPath, fill: "none", stroke: "#181c20", "stroke-width": 11, "stroke-linejoin": "round" }));
  routeG.appendChild(el("path", { d: tomeiPath, fill: "none", stroke: "#181c20", "stroke-width": 11 }));

  // 連続発光3色LED路線帯（区間分割）
  const shinLower = "M590,404 L590,372 Q590,350 560,350 L534,350 Q514,350 514,330 L514,242";
  const shinUpper = "M514,238 L514,174 Q514,154 536,154 L586,154";
  const tomeiLower = "M590,404 L590,262";
  const tomeiUpper = "M590,258 L590,144";
  const drawLedBand = (d, colKey) => {
    if (!colKey || colKey === "off") return;
    const cMain = bandColor(colKey);
    const cCore = colKey === "red" ? "#ffc4ba" : colKey === "green" ? "#c8ffd8" : "#ffebb0";
    routeG.appendChild(el("path", { d, fill: "none", stroke: cMain, "stroke-width": 8.4, "stroke-linejoin": "round", "stroke-linecap": "butt", filter: "url(#ledGlowSoft)" }));
    routeG.appendChild(el("path", { d, fill: "none", stroke: cCore, "stroke-width": 2.4, "stroke-linejoin": "round", "stroke-linecap": "butt", opacity: "0.55" }));
  };
  drawLedBand(shinLower, sc.t2 ? sc.t2[1] : sc.shintomei);
  drawLedBand(shinUpper, sc.t1 ? sc.t1[1] : sc.shintomei);
  drawLedBand(tomeiLower, sc.t4 ? sc.t4[1] : sc.tomei);
  drawLedBand(tomeiUpper, sc.t3 ? sc.t3[1] : sc.tomei);

  // LEDユニット継目ライン
  routeG.appendChild(el("path", { d: shinPath, fill: "none", stroke: "rgba(0,0,0,0.22)", "stroke-width": 8.6, "stroke-dasharray": "1 11", "stroke-linejoin": "round" }));
  routeG.appendChild(el("path", { d: tomeiPath, fill: "none", stroke: "rgba(0,0,0,0.22)", "stroke-width": 8.6, "stroke-dasharray": "1 11" }));

  if (sc.closure) {
    const blinkG = el("g", { id: "geomBlinkLayer", opacity: blinkOn ? "1" : "0" });
    blinkG.appendChild(el("circle", { cx: 514, cy: 240, r: 13, fill: "#181c20", stroke: "#ff3524", "stroke-width": 2.2 }));
    blinkG.appendChild(el("line", { x1: 506, y1: 232, x2: 522, y2: 248, stroke: "#ff3524", "stroke-width": 3.8, "stroke-linecap": "round" }));
    blinkG.appendChild(el("line", { x1: 522, y1: 232, x2: 506, y2: 248, stroke: "#ff3524", "stroke-width": 3.8, "stroke-linecap": "round" }));
    routeG.appendChild(blinkG);
  }
  root.appendChild(routeG);

  // 所要時間LED窓×4＋引出線（160×48ドット相当・右詰め縦長半角数字）
  const drawTimeBox = (x, y, jpMain, jpSuffix, en, valTuple, leaderPts, fsJp = 21, condenseEn = false) => {
    const tJp = el("text", { x, y: y - 19, fill: "#ffffff", "font-family": KODAN, "font-weight": "400", "font-size": fsJp });
    const spMain = el("tspan", {});
    spMain.textContent = jpMain;
    tJp.appendChild(spMain);
    if (jpSuffix) {
      const spSuf = el("tspan", { "font-family": HW_EN, "font-weight": "700", "font-size": Math.round(fsJp * 0.78), dx: "2" });
      spSuf.textContent = jpSuffix;
      tJp.appendChild(spSuf);
    }
    root.appendChild(tJp);
    const enAttrs = { x, y: y - 4.5, fill: "#f0faf6", "font-family": HW_EN, "font-weight": "700", "font-size": 12.2 };
    if (condenseEn) {
      enAttrs.textLength = 128;
      enAttrs.lengthAdjust = "spacingAndGlyphs";
    }
    const tEn = el("text", enAttrs);
    tEn.textContent = en;
    root.appendChild(tEn);
    root.appendChild(el("rect", { x, y, width: 112, height: 34, rx: 1.5, fill: "#1b1f23", stroke: "#075740", "stroke-width": 1.1 }));

    if (valTuple[0]) {
      const [text, colKey] = valTuple;
      const cKey = `geom_nx_${text}_${colKey}`;
      appendCachedLedImage(root, cKey, x + 2, y + 2, 108, 30, 160, 48, 3, (ctx, px) => {
        const chars = Array.from(text);
        const isKanjiOnly = chars.every((ch) => ch !== "分" && !/[0-9]/.test(ch));
        const specs = chars.map((ch) => {
          if (/[0-9]/.test(ch)) return { fk: "nx_dig", w: 24, ch };
          if (ch === "分") return { fk: "nx_fun", w: 36, ch };
          return { fk: "nx_kji", w: 39, ch };
        });
        const gap = isKanjiOnly ? 9 : 7;
        const totalW = specs.reduce((a, s) => a + s.w, 0) + Math.max(0, specs.length - 1) * gap;
        let curX = isKanjiOnly ? Math.round((160 - totalW) / 2) : (160 - 10 - totalW);
        specs.forEach((s) => {
          stampSpecGlyph(ctx, s.fk, s.ch, curX, 2, px, colKey);
          curX += s.w + gap;
        });
      });
    }

    const ptsStr = leaderPts.map((p) => p.join(",")).join(" ");
    root.appendChild(el("polyline", { points: ptsStr, fill: "none", stroke: "#ffffff", "stroke-width": 1.3 }));
    const endPt = leaderPts[leaderPts.length - 1];
    root.appendChild(el("circle", { cx: endPt[0], cy: endPt[1], r: 2.3, fill: "#ffffff" }));
  };
  drawTimeBox(362, 152, "御殿場", "JCT.", "Gotenba JCT.", sc.t1, [[474, 168], [515, 146], [579, 146]], 22, false);
  drawTimeBox(362, 240, "浜松いなさ", "JCT.", "Hamamatsu-Inasa JCT.", sc.t2, [[474, 256], [508, 240]], 20.5, true);
  drawTimeBox(702, 158, "御殿場", "JCT.", "Gotenba JCT.", sc.t3, [[702, 174], [600, 147]], 22, false);
  drawTimeBox(702, 248, "三ヶ日", "JCT.", "Mikkabi JCT.", sc.t4, [[702, 264], [599, 264]], 22, false);

  drawBadge(362, 316, 118, 45, "東海環状", "TOKAI-KANJO EXPWY", 22, "0.02em");
  drawBadge(684, 316, 134, 45, "伊勢湾岸道", "ISEWANGAN EXPWY", 21.5, "0.01em");

  const yk = el("text", { x: 748, y: 392, "text-anchor": "middle", fill: "#ffffff", "font-family": KODAN, "font-weight": "400", "font-size": 21 });
  const ykJp = el("tspan", {}); ykJp.textContent = "四日市"; yk.appendChild(ykJp);
  const ykEn = el("tspan", { "font-family": HW_EN, "font-weight": "700", "font-size": 15, dx: "4" }); ykEn.textContent = "Yokkaichi"; yk.appendChild(ykEn);
  root.appendChild(yk);

  // 左下出口枠 [248] [2] 豊田東出口
  root.appendChild(el("rect", { x: 362, y: 406, width: 188, height: 50, rx: 2.5, fill: "none", stroke: "#ffffff", "stroke-width": 1.6 }));
  root.appendChild(el("polygon", { points: "371,414 396,414 396,430 383.5,442 371,430", fill: "#1358a8", stroke: "#ffffff", "stroke-width": 1.2 }));
  const r248 = el("text", { x: 383.5, y: 428, "text-anchor": "middle", fill: "#ffffff", "font-family": HW_EN, "font-weight": "700", "font-size": 9.5 });
  r248.textContent = "248";
  root.appendChild(r248);
  root.appendChild(el("rect", { x: 402, y: 414, width: 19, height: 21, rx: 1.5, fill: "#ffffff" }));
  const ic2 = el("text", { x: 411.5, y: 430, "text-anchor": "middle", fill: "#087556", "font-family": HW_EN, "font-weight": "700", "font-size": 15.5 });
  ic2.textContent = "2";
  root.appendChild(ic2);
  const ex1 = el("text", { x: 426, y: 433, fill: "#ffffff", "font-family": KODAN, "font-weight": "400", "font-size": 21 });
  const exMain = el("tspan", {}); exMain.textContent = "豊田東"; ex1.appendChild(exMain);
  const exSub = el("tspan", { "font-size": 17, dx: "1" }); exSub.textContent = "出口"; ex1.appendChild(exSub);
  root.appendChild(ex1);
  const ex2 = el("text", { x: 426, y: 450, fill: "#f0faf6", "font-family": HW_EN, "font-weight": "700", "font-size": 11.5, textLength: 116, lengthAdjust: "spacingAndGlyphs" });
  ex2.textContent = "Toyota-higashi EXIT";
  root.appendChild(ex2);

  // 右下 豊田JCT. 2km
  const tj1 = el("text", { x: 582, y: 436, fill: "#ffffff", "font-family": KODAN, "font-weight": "400", "font-size": 25 });
  const tjName = el("tspan", {}); tjName.textContent = "豊田"; tj1.appendChild(tjName);
  const tjJct = el("tspan", { "font-family": HW_EN, "font-weight": "700", "font-size": 19, dx: "2" }); tjJct.textContent = "JCT."; tj1.appendChild(tjJct);
  const tjNum = el("tspan", { "font-family": HW_EN, "font-weight": "700", "font-size": 26, dx: "8" }); tjNum.textContent = "2"; tj1.appendChild(tjNum);
  const tjKm = el("tspan", { "font-family": HW_EN, "font-weight": "700", "font-size": 18, dx: "1" }); tjKm.textContent = "km"; tj1.appendChild(tjKm);
  root.appendChild(tj1);
  const tj2 = el("text", { x: 582, y: 454, fill: "#f0faf6", "font-family": HW_EN, "font-weight": "700", "font-size": 13.5, "letter-spacing": "0.02em" });
  tj2.textContent = "Toyota JCT.";
  root.appendChild(tj2);
}

/**
 * モードB: 首都高速道路公式 図形情報板（C1/C2 全路線網・区間分割渋滞）再現
 */
function renderShutoko(root, mode, sc, blinkOn) {
  // 上段 3色LED所要時間表示部 (280×84ドット相当)
  root.appendChild(el("rect", { x: 370, y: 42, width: 440, height: 146, rx: 6, fill: "#383c42", stroke: "#181a1d", "stroke-width": 1.6 }));
  root.appendChild(el("rect", { x: 380, y: 52, width: 420, height: 126, rx: 2, fill: "url(#ledDotGrid4)" }));
  if (sc.shutoS1) {
    const sKey = `geom_sh_${mode.id}`;
    appendCachedLedImage(root, sKey, 380, 52, 420, 126, 280, 84, 3, (ctx, px) => {
      const lines = [
        [["空港中央 まで", "amber"]],
        [["↖ ", "amber"], ["⑤ ", "green"], ["竹橋経由 ", "amber"], [sc.shutoS1, sc.shutoC1 === "red" ? "red" : "amber"], [sc.shutoC1 === "red" ? " ▲" : "", "red"]],
        [["C2 ", "green"], ["大橋経由 ", "amber"], [`${sc.shutoS2} `, sc.shutoC2 === "red" ? "red" : "amber"], ["↗", "amber"]],
      ];
      lines.forEach((segs, rowIdx) => {
        const rowY = 2 + rowIdx * 28;
        const items = [];
        segs.forEach(([str, col]) => {
          for (const ch of Array.from(str)) items.push([ch, col]);
        });
        const gap = 3;
        const widthOf = (ch) => {
          if (ch === " " || ch === "　") return 10;
          return /[0-9Ckm]/.test(ch) ? 13 : 21;
        };
        const totalW = items.reduce((a, [ch], idx) => a + widthOf(ch) + (idx > 0 ? gap : 0), 0);
        let curX = Math.round((280 - totalW) / 2);
        items.forEach(([ch, col]) => {
          if (ch === " " || ch === "　") {
            curX += 10 + gap;
          } else {
            const fk = /[0-9Ckm]/.test(ch) ? "sh_dig" : "sh_kji";
            stampSpecGlyph(ctx, fk, ch, curX, rowY, px, col);
            curX += widthOf(ch) + gap;
          }
        });
      });
    });
  }

  // 下段 緑地路線図板（B, C2, C1, 5, 6, 9, 11, 1, 3, 7, 4, S1 全路線網）
  root.appendChild(el("rect", { x: 370, y: 196, width: 440, height: 302, rx: 6, fill: "url(#geomGreenGrad)", stroke: "#d9ece4", "stroke-width": 2 }));

  const pathBayshore = "M438,238 C495,244 550,242 608,224 L658,208 L688,208";
  const pathC2Left   = "M492,242 L492,318 C492,388 532,424 584,424";
  const pathC2Right  = "M584,424 C644,424 686,386 686,312 C686,274 674,242 652,212";
  const pathC1       = "M584,380 C544,380 540,308 584,308 C628,308 628,380 584,380 Z";
  const pathRoute5   = "M584,458 L584,380";
  const pathRoute6   = "M446,328 L492,314 L548,304";
  const pathRoute9   = "M548,304 L548,240";
  const pathRoute11  = "M604,312 L604,226";
  const pathRoute1   = "M624,332 L658,314 L658,214";
  const pathRoute3   = "M624,332 L686,318 L724,312";
  const pathStub7    = "M492,282 L456,282";
  const pathStubS1   = "M522,402 L498,424";
  const pathStub4    = "M668,384 L702,400";

  const allRoads = [
    pathBayshore, pathC2Left, pathC2Right, pathC1, pathRoute5,
    pathRoute6, pathRoute9, pathRoute11, pathRoute1, pathRoute3,
    pathStub7, pathStubS1, pathStub4,
  ];
  allRoads.forEach((d) => {
    root.appendChild(el("path", { d, fill: "none", stroke: "#ffffff", "stroke-width": 13.5, "stroke-linejoin": "round", "stroke-linecap": "butt" }));
  });
  allRoads.forEach((d) => {
    root.appendChild(el("path", { d, fill: "none", stroke: "#181c20", "stroke-width": 9.5, "stroke-linejoin": "round", "stroke-linecap": "butt" }));
  });

  // 末端方向矢印（東関東道・空港中央・東名）
  root.appendChild(el("polygon", { points: "422,237 444,226 442,249", fill: "#ffffff" }));
  root.appendChild(el("polygon", { points: "702,202 678,197 686,219", fill: "#ffffff" }));
  root.appendChild(el("polygon", { points: "740,310 718,300 721,323", fill: "#ffffff" }));

  // 区間分割LED渋滞・混雑帯（実機どおり順調区間は消灯黒、混雑は橙、渋滞は赤）
  const drawShutoSeg = (d, colKey) => {
    if (!colKey || colKey === "off" || colKey === "green") return;
    const cMain = colKey === "red" ? "#ff2c1c" : "#ffaa14";
    const cCore = colKey === "red" ? "#ffc8be" : "#fff0b5";
    root.appendChild(el("path", { d, fill: "none", stroke: cMain, "stroke-width": 7.6, "stroke-linejoin": "round", "stroke-linecap": "butt", filter: "url(#ledGlowSoft)" }));
    root.appendChild(el("path", { d, fill: "none", stroke: cCore, "stroke-width": 2.0, "stroke-linejoin": "round", "stroke-linecap": "butt", opacity: "0.45" }));
  };
  const segR5Lower  = "M584,454 L584,412";
  const segR5Upper  = "M584,412 L584,380";
  const segC1SouthE = "M584,380 C618,380 626,356 624,332";
  const segC1North  = "M584,380 C544,380 540,308 584,308 C610,308 622,320 624,332";
  const segC2Ohashi = "M584,424 C644,424 686,386 686,312";
  const segBayEast  = "M492,242 C522,242 544,240 564,236";

  if (sc.shutoC1 === "red") {
    drawShutoSeg(segR5Lower, "amber");
    drawShutoSeg(segR5Upper, "red");
    drawShutoSeg(segC1SouthE, "red");
  } else if (sc.shutoC1 === "amber") {
    drawShutoSeg(segR5Lower, "amber");
    drawShutoSeg(segR5Upper, "amber");
    drawShutoSeg(segC1SouthE, "amber");
  }
  if (sc.shutoC2 === "red") {
    drawShutoSeg(segC2Ohashi, "red");
    drawShutoSeg(segBayEast, "amber");
  } else if (sc.shutoC2 === "amber") {
    drawShutoSeg(segC2Ohashi, "amber");
  }
  if (mode.id === "kasai") {
    drawShutoSeg(segC1North, "red");
  }

  // 事故×マーカー
  if (sc.shutoAcc) {
    const blinkG = el("g", { id: "geomBlinkLayer", opacity: blinkOn ? "1" : "0" });
    const drawX = (cx, cy, s = 5.5) => {
      blinkG.appendChild(el("line", { x1: cx - s, y1: cy - s, x2: cx + s, y2: cy + s, stroke: "#ff2a1c", "stroke-width": 3.0, "stroke-linecap": "round" }));
      blinkG.appendChild(el("line", { x1: cx + s, y1: cy - s, x2: cx - s, y2: cy + s, stroke: "#ff2a1c", "stroke-width": 3.0, "stroke-linecap": "round" }));
    };
    drawX(624, 336, 5.5);
    drawX(512, 241, 4.2);
    root.appendChild(blinkG);
  }

  // 進行方向小矢印
  const addMiniArrow = (x1, y1, x2, y2) => {
    const ang = Math.atan2(y2 - y1, x2 - x1);
    root.appendChild(el("line", { x1, y1, x2, y2, stroke: "#ffffff", "stroke-width": 1.6 }));
    const ax1 = x2 - 5.5 * Math.cos(ang - 0.55);
    const ay1 = y2 - 5.5 * Math.sin(ang - 0.55);
    const ax2 = x2 - 5.5 * Math.cos(ang + 0.55);
    const ay2 = y2 - 5.5 * Math.sin(ang + 0.55);
    root.appendChild(el("polygon", { points: `${x2},${y2} ${ax1.toFixed(1)},${ay1.toFixed(1)} ${ax2.toFixed(1)},${ay2.toFixed(1)}`, fill: "#ffffff" }));
  };
  addMiniArrow(562, 286, 588, 280);
  addMiniArrow(632, 300, 650, 294);
  addMiniArrow(678, 250, 688, 272);

  // 首都高路線番号マーク（五角形／丸形）
  const addPentagonShield = (cx, cy, label, bg = "#ffffff", fg = "#087556", stroke = "#087556") => {
    const pts = `${cx - 11},${cy - 10} ${cx + 11},${cy - 10} ${cx + 11},${cy + 3} ${cx},${cy + 12} ${cx - 11},${cy + 3}`;
    root.appendChild(el("polygon", { points: pts, fill: bg, stroke, "stroke-width": 1.4, "stroke-linejoin": "round" }));
    const t = el("text", { x: cx, y: cy + 3.5, "text-anchor": "middle", fill: fg, "font-family": HW_EN, "font-weight": "700", "font-size": label.length > 1 ? 10.5 : 12 });
    t.textContent = label;
    root.appendChild(t);
  };
  const addCircleShield = (cx, cy, label) => {
    root.appendChild(el("circle", { cx, cy, r: 14, fill: "#0a815f", stroke: "#ffffff", "stroke-width": 1.8 }));
    const t = el("text", { x: cx, y: cy + 4.5, "text-anchor": "middle", fill: "#ffffff", "font-family": HW_EN, "font-weight": "700", "font-size": 12 });
    t.textContent = label;
    root.appendChild(t);
  };

  addCircleShield(584, 344, "C1");
  addCircleShield(634, 390, "C2");
  addPentagonShield(522, 278, "9",  "#0a815f", "#ffffff", "#ffffff");
  addPentagonShield(630, 260, "11", "#0a815f", "#ffffff", "#ffffff");
  addPentagonShield(410, 246, "B");
  addPentagonShield(706, 206, "B");
  addPentagonShield(754, 310, "3");
  addPentagonShield(440, 282, "7",  "#0a815f", "#ffffff", "#ffffff");
  addPentagonShield(432, 332, "6",  "#0a815f", "#ffffff", "#ffffff");
  addPentagonShield(484, 434, "S1", "#0a815f", "#ffffff", "#ffffff");
  addPentagonShield(718, 404, "4",  "#0a815f", "#ffffff", "#ffffff");

  const addTxt = (x, y, s, fs = 15, col = "#ffffff") => {
    const t = el("text", { x, y, "text-anchor": "middle", fill: col, "font-family": KODAN, "font-weight": "400", "font-size": fs });
    t.textContent = s;
    root.appendChild(t);
  };
  addTxt(434, 220, "東関東道", 14.5);
  addTxt(756, 226, "空港中央", 14.5);
  addTxt(754, 340, "東名", 15);

  // 左下 首都高シンボルマーク
  root.appendChild(el("rect", { x: 382, y: 462, width: 28, height: 28, rx: 2, fill: "#ffffff" }));
  root.appendChild(el("path", { d: "M396,466 L387,486 M396,466 L405,486 M386,481 Q396,474 406,481", fill: "none", stroke: "#0e6e8c", "stroke-width": 2.4, "stroke-linecap": "round" }));

  // 下部中央「現在地」＋右側白上向き矢印
  root.appendChild(el("rect", { x: 540, y: 462, width: 88, height: 28, rx: 2, fill: "#ffffff" }));
  addTxt(584, 483, "現在地", 19, "#d91c1c");
  root.appendChild(el("polygon", { points: "646,459 660,474 652,474 652,490 640,490 640,474 632,474", fill: "#ffffff" }));
  root.appendChild(el("polygon", { points: "656,460 668,476 661,476 661,490 651,490 651,476 644,476", fill: "#ffffff" }));
}

export const gen3GraphicBoard = {
  id: "gen3-geom",
  meta: {
    shortName: "第3世代・3色図形板",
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
