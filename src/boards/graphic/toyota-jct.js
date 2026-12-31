/**
 * 第3世代 図形情報板（NEXCO 豊田JCT 2km手前 実機再現）
 * 根拠資料: docs/boards/gen3-graphic.md
 */

import { ledTone } from "../../core/led-luminance.js";
import { createNightLayers } from "../../core/night.js";
import { el } from "../../core/svg.js";
import { appendCachedLedImage, stampSpecGlyph } from "../../core/led-matrix.js";
import { createLabels } from "./labels.js";

/**
 * モードA: 名古屋電機工業 豊田JCT 2km手前 実機写真（01-01-11.jpg）再現
 */
export function renderToyotaJct(mount, sc, blinkOn, isNight) {
  const { body: root, lit } = createNightLayers(mount, isNight);
  const { jp, en, run } = createLabels(root);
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

  const drawBadge = (x, y, w, h, jpText, enText, fsJp = 24, trackJp = 0.02) => {
    root.appendChild(el("rect", { x, y, width: w, height: h, rx: 1.8, fill: "#f6faf8" }));
    const green = "#087556";
    jp(x + w / 2, y + fsJp + 2, jpText, fsJp, { anchor: "middle", fill: green, letterSpacing: trackJp });
    en(x + w / 2, y + h - 4.5, enText, 10.5, { anchor: "middle", fill: green, width: Math.round(w - 10) });
  };
  drawBadge(362, 63, 114, 46, "新東名", "SHIN-TOMEI EXPWY", 25, 0.04);
  drawBadge(700, 63, 114, 46, "東 名", "TOMEI EXPWY", 25, 0.14);

  // 東京 Tokyo
  jp(590, 90, "東京", 27, { anchor: "middle", letterSpacing: 0.18 });
  en(590, 108, "Tokyo", 15.5, { anchor: "middle", letterSpacing: 0.03 });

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
    const tone = ledTone(colKey, isNight);
    lit.appendChild(el("path", { d, fill: "none", stroke: tone.main, "stroke-width": 8.4, "stroke-linejoin": "round", "stroke-linecap": "butt", filter: "url(#ledGlowSoft)" }));
    lit.appendChild(el("path", { d, fill: "none", stroke: tone.core, "stroke-width": 2.4, "stroke-linejoin": "round", "stroke-linecap": "butt", opacity: "0.55" }));
  };
  drawLedBand(shinLower, sc.t2 ? sc.t2[1] : sc.shintomei);
  drawLedBand(shinUpper, sc.t1 ? sc.t1[1] : sc.shintomei);
  drawLedBand(tomeiLower, sc.t4 ? sc.t4[1] : sc.tomei);
  drawLedBand(tomeiUpper, sc.t3 ? sc.t3[1] : sc.tomei);

  // LEDユニット継目ライン
  lit.appendChild(el("path", { d: shinPath, fill: "none", stroke: "rgba(0,0,0,0.22)", "stroke-width": 8.6, "stroke-dasharray": "1 11", "stroke-linejoin": "round" }));
  lit.appendChild(el("path", { d: tomeiPath, fill: "none", stroke: "rgba(0,0,0,0.22)", "stroke-width": 8.6, "stroke-dasharray": "1 11" }));

  if (sc.closure) {
    const red = ledTone("red", isNight).main;
    const blinkG = el("g", { id: "geomBlinkLayer", opacity: blinkOn ? "1" : "0" });
    blinkG.appendChild(el("circle", { cx: 514, cy: 240, r: 13, fill: "#181c20", stroke: red, "stroke-width": 2.2 }));
    blinkG.appendChild(el("line", { x1: 506, y1: 232, x2: 522, y2: 248, stroke: red, "stroke-width": 3.8, "stroke-linecap": "round" }));
    blinkG.appendChild(el("line", { x1: 522, y1: 232, x2: 506, y2: 248, stroke: red, "stroke-width": 3.8, "stroke-linecap": "round" }));
    lit.appendChild(blinkG);
  }
  root.appendChild(routeG);

  // 所要時間LED窓×4＋引出線（160×48ドット相当・右詰め縦長半角数字）
  const drawTimeBox = (x, y, jpMain, jpSuffix, enText, valTuple, leaderPts, fsJp = 21, condenseEn = false) => {
    run(x, y - 19, [["jp", jpMain, fsJp], ["en", jpSuffix, Math.round(fsJp * 0.78), 2]]);
    en(x, y - 4.5, enText, 12.2, { fill: "#f0faf6", ...(condenseEn ? { width: 128 } : {}) });
    root.appendChild(el("rect", { x, y, width: 112, height: 34, rx: 1.5, fill: "#1b1f23", stroke: "#075740", "stroke-width": 1.1 }));

    if (valTuple[0]) {
      const [text, colKey] = valTuple;
      const cKey = `geom_nx_${text}_${colKey}_${isNight}`;
      appendCachedLedImage(lit, cKey, x + 2, y + 2, 108, 30, 160, 48, 3, (ctx, px) => {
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
          stampSpecGlyph(ctx, s.fk, s.ch, curX, 2, px, colKey, isNight);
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

  drawBadge(362, 316, 118, 45, "東海環状", "TOKAI-KANJO EXPWY", 22, 0.02);
  drawBadge(684, 316, 134, 45, "伊勢湾岸道", "ISEWANGAN EXPWY", 21.5, 0.01);

  run(748, 392, [["jp", "四日市", 21], ["en", "Yokkaichi", 15, 4]], { anchor: "middle" });

  // 左下出口枠 [248] [2] 豊田東出口
  root.appendChild(el("rect", { x: 362, y: 406, width: 188, height: 50, rx: 2.5, fill: "none", stroke: "#ffffff", "stroke-width": 1.6 }));
  root.appendChild(el("polygon", { points: "371,414 396,414 396,430 383.5,442 371,430", fill: "#1358a8", stroke: "#ffffff", "stroke-width": 1.2 }));
  en(383.5, 428, "248", 9.5, { anchor: "middle" });
  root.appendChild(el("rect", { x: 402, y: 414, width: 19, height: 21, rx: 1.5, fill: "#ffffff" }));
  en(411.5, 430, "2", 15.5, { anchor: "middle", fill: "#087556" });
  run(426, 433, [["jp", "豊田東", 21], ["jp", "出口", 17, 1]]);
  en(426, 450, "Toyota-higashi EXIT", 11.5, { fill: "#f0faf6", width: 116 });

  run(582, 436, [["jp", "豊田", 25], ["en", "JCT.", 19, 2], ["en", "2", 26, 8], ["en", "km", 18, 1]]);
  en(582, 454, "Toyota JCT.", 13.5, { fill: "#f0faf6", letterSpacing: 0.02 });
}
