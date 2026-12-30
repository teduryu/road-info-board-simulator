/**
 * 第3世代 図形情報板（NEXCO 豊田JCT 2km手前 実機再現）
 * 根拠資料: docs/boards/gen3-graphic.md
 */

import { el } from "../../core/svg.js";
import { appendCachedLedImage, stampSpecGlyph } from "../../core/led-matrix.js";

const KODAN = "'KodanGothic','Hiragino Kaku Gothic ProN','Noto Sans JP','Yu Gothic',sans-serif";
const HW_EN = "'Arial Narrow','Helvetica Neue',Inter,sans-serif";

function bandColor(stateKey) {
  if (stateKey === "red") return "#ff3524";
  if (stateKey === "amber") return "#ff9b18";
  if (stateKey === "green") return "#3de06b";
  return "#24292e";
}

/**
 * モードA: 名古屋電機工業 豊田JCT 2km手前 実機写真（01-01-11.jpg）再現
 */
export function renderToyotaJct(root, sc, blinkOn) {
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
