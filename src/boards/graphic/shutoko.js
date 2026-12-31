/**
 * 第3世代 図形情報板（首都高速道路 C1/C2公式 全路線網・区間分割渋滞再現）
 * 根拠資料: docs/boards/gen3-graphic.md
 */

import { ledTone } from "../../core/led-luminance.js";
import { createNightLayers } from "../../core/night.js";
import { el } from "../../core/svg.js";
import { appendCachedLedImage, stampSpecGlyph } from "../../core/led-matrix.js";

const KODAN = "'KodanGothic','Hiragino Kaku Gothic ProN','Noto Sans JP','Yu Gothic',sans-serif";
const HW_EN = "'Arial Narrow','Helvetica Neue',Inter,sans-serif";

/**
 * モードB: 首都高速道路公式 図形情報板（C1/C2 全路線網・区間分割渋滞）再現
 */
export function renderShutoko(mount, mode, sc, blinkOn, isNight) {
  const { body: root, lit } = createNightLayers(mount, isNight);
  // 上段 3色LED所要時間表示部 (280×84ドット相当)
  root.appendChild(el("rect", { x: 370, y: 42, width: 440, height: 146, rx: 6, fill: "#383c42", stroke: "#181a1d", "stroke-width": 1.6 }));
  root.appendChild(el("rect", { x: 380, y: 52, width: 420, height: 126, rx: 2, fill: "url(#ledDotGrid4)" }));
  if (sc.shutoS1) {
    const sKey = `geom_sh_${mode.id}_${isNight}`;
    appendCachedLedImage(lit, sKey, 380, 52, 420, 126, 280, 84, 3, (ctx, px) => {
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
            stampSpecGlyph(ctx, fk, ch, curX, rowY, px, col, isNight);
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
    const tone = ledTone(colKey, isNight);
    lit.appendChild(el("path", { d, fill: "none", stroke: tone.main, "stroke-width": 7.6, "stroke-linejoin": "round", "stroke-linecap": "butt", filter: "url(#ledGlowSoft)" }));
    lit.appendChild(el("path", { d, fill: "none", stroke: tone.core, "stroke-width": 2.0, "stroke-linejoin": "round", "stroke-linecap": "butt", opacity: "0.45" }));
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
    const red = ledTone("red", isNight).main;
    const blinkG = el("g", { id: "geomBlinkLayer", opacity: blinkOn ? "1" : "0" });
    const drawX = (cx, cy, s = 5.5) => {
      blinkG.appendChild(el("line", { x1: cx - s, y1: cy - s, x2: cx + s, y2: cy + s, stroke: red, "stroke-width": 3.0, "stroke-linecap": "round" }));
      blinkG.appendChild(el("line", { x1: cx + s, y1: cy - s, x2: cx - s, y2: cy + s, stroke: red, "stroke-width": 3.0, "stroke-linecap": "round" }));
    };
    drawX(624, 336, 5.5);
    drawX(512, 241, 4.2);
    lit.appendChild(blinkG);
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
