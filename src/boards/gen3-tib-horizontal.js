/**
 * 第3世代 横型トンネル警報表示板（TIB）
 * 根拠資料: docs/boards/gen3-tib-horizontal.md
 * - 国土交通省「道路トンネル非常用設備 機器仕様書」（令和3年3月）＋実機写真13文字ドットトレース
 * - 上段「トンネル内」6×5固定LED、下段15×13ドット×4窓、点滅灯（80回/分）
 * - 点滅灯を白熱電球式としているのは初期型の実機に合わせたもの。今の仕様書（令和3年3月）は LED式
 */

import { dimUnlitLamp } from "../core/night.js";
import { ledTone } from "../core/led-luminance.js";
import { el, addDomedBolt, addHexBolt } from "../core/svg.js";
import { UPPER_GLYPHS, LOWER_GLYPHS } from "../data/glyphs-15x13.js";

const UPPER_LAYOUT = (() => {
  const uiX = 454;
  const uiY = 136;
  const uiW = 472;
  const uiH = 90;
  const divW = 23;
  const charBoxW = (uiW - divW * 4) / 5;
  const pitchX = (charBoxW - 10) / 5;
  const pitchY = (uiH - 10) / 6;
  const dotSize = Math.min(pitchX, pitchY) * 0.94;
  return { uiX, uiY, uiW, uiH, divW, charBoxW, pitchX, pitchY, dotSize, chars: ["ト", "ン", "ネ", "ル", "内"] };
})();

/** 上段固定LEDセルのDOM参照（initで1度だけ構築し、render時は属性のみ更新） */
let upperCellBgs = [];
let upperDivPlates = [];
let upperDotClusters = [];

function initUpperRowStructure() {
  const platesG = document.getElementById("upperDividerPlates");
  const dotsG = document.getElementById("upperLedDots");
  platesG.innerHTML = "";
  dotsG.innerHTML = "";
  upperCellBgs = [];
  upperDivPlates = [];
  upperDotClusters = [];

  const { uiX, uiY, uiH, divW, charBoxW, pitchX, pitchY, dotSize, chars } = UPPER_LAYOUT;
  const half = dotSize / 2;
  const rLed = dotSize * 0.145;
  const ringR = dotSize * 0.255;

  const coords = [[0, 0]];
  for (let k = 0; k < 6; k++) {
    const ang = (k * 60 + 30) * Math.PI / 180;
    coords.push([ringR * Math.cos(ang), ringR * Math.sin(ang)]);
  }

  chars.forEach((ch, i) => {
    const cx0 = uiX + i * (charBoxW + divW);
    const bgRect = el("rect", {
      x: (cx0 + 1).toFixed(1), y: (uiY + 1).toFixed(1),
      width: (charBoxW - 2).toFixed(1), height: (uiH - 2).toFixed(1),
      fill: "#534a4d",
    });
    platesG.appendChild(bgRect);
    upperCellBgs.push(bgRect);

    if (i < 4) {
      const dx0 = cx0 + charBoxW;
      const divRect = el("rect", {
        x: (dx0 + 1).toFixed(1), y: (uiY + 2).toFixed(1),
        width: (divW - 2).toFixed(1), height: (uiH - 4).toFixed(1),
        fill: "url(#dividerPlateBrown)", stroke: "#262022", "stroke-width": 1.3,
      });
      platesG.appendChild(divRect);
      upperDivPlates.push(divRect);
    }

    const bm = UPPER_GLYPHS[ch];
    const gx0 = cx0 + (charBoxW - pitchX * 5) / 2;
    const gy0 = uiY + (uiH - pitchY * 6) / 2;

    for (let r = 0; r < 6; r++) {
      for (let c = 0; c < 5; c++) {
        if (bm[r][c] !== "#") continue;
        const dx = gx0 + (c + 0.5) * pitchX;
        const dy = gy0 + (r + 0.5) * pitchY;
        const g = el("g", { transform: `translate(${dx.toFixed(2)},${dy.toFixed(2)})` });

        // 静的ソケット影＋枠
        g.appendChild(el("rect", { x: (-half + 1).toFixed(2), y: (-half + 1.8).toFixed(2), width: dotSize.toFixed(2), height: dotSize.toFixed(2), rx: 1.6, fill: "#171112", opacity: 0.72 }));
        const outerSock = el("rect", { x: (-half).toFixed(2), y: (-half).toFixed(2), width: dotSize.toFixed(2), height: dotSize.toFixed(2), rx: 1.6, fill: "#252122", stroke: "#1a1312", "stroke-width": 0.8 });
        const innerSock = el("rect", { x: (-half + 1.2).toFixed(2), y: (-half + 1.2).toFixed(2), width: (dotSize - 2.4).toFixed(2), height: (dotSize - 2.4).toFixed(2), rx: 1.0, fill: "#1c191a" });
        const glowCircle = el("circle", { cx: 0, cy: 0, r: (dotSize * 0.56).toFixed(2), fill: "url(#upperGlowAmber)", opacity: "0" });
        g.appendChild(outerSock);
        g.appendChild(innerSock);
        g.appendChild(glowCircle);

        const outerLeds = [];
        const innerLeds = [];
        for (const [lx, ly] of coords) {
          const o = el("circle", { cx: lx.toFixed(2), cy: ly.toFixed(2), r: rLed.toFixed(2), fill: "#383032" });
          const n = el("circle", { cx: lx.toFixed(2), cy: ly.toFixed(2), r: (rLed * 0.62).toFixed(2), fill: "#ffca66", opacity: "0" });
          g.appendChild(o);
          g.appendChild(n);
          outerLeds.push(o);
          innerLeds.push(n);
        }
        const coreLed = el("circle", { cx: 0, cy: 0, r: (rLed * 0.95).toFixed(2), fill: "#fff6d6", opacity: "0" });
        g.appendChild(coreLed);

        dotsG.appendChild(g);
        upperDotClusters.push({ outerSock, innerSock, glowCircle, outerLeds, innerLeds, coreLed });
      }
    }
  });
}

function updateUpperRowPaint(isGray) {
  const plateFill = isGray ? "url(#dividerPlateGray)" : "url(#dividerPlateBrown)";
  const cellBg = isGray ? "#1d1e20" : "#534a4d";
  upperCellBgs.forEach((n) => n.setAttribute("fill", cellBg));
  upperDivPlates.forEach((n) => n.setAttribute("fill", plateFill));
}

function updateUpperRowLights(colorMode, state) {
  const isLit = colorMode !== "off";
  const isRed = colorMode === "red";
  const tone = ledTone(isRed ? "red" : "amber", state.timeMode === "night");
  const ledOuter = isLit ? tone.main : "#383032";
  const ledInner = tone.main;
  const ledCore  = tone.core;
  const glowUrl  = isRed ? "url(#upperGlowRed)" : "url(#upperGlowAmber)";
  const glowOp   = isLit ? String(state.timeMode === "night" ? 0.42 : 0.68) : "0";
  const outerSockFill = isLit ? "#3a231c" : "#252122";
  const innerSockFill = isLit ? "#291610" : "#1c191a";

  for (let i = 0; i < upperDotClusters.length; i++) {
    const c = upperDotClusters[i];
    c.outerSock.setAttribute("fill", outerSockFill);
    c.innerSock.setAttribute("fill", innerSockFill);
    c.glowCircle.setAttribute("fill", glowUrl);
    c.glowCircle.setAttribute("opacity", glowOp);
    for (let j = 0; j < c.outerLeds.length; j++) {
      c.outerLeds[j].setAttribute("fill", ledOuter);
      c.innerLeds[j].setAttribute("fill", ledInner);
      c.innerLeds[j].setAttribute("opacity", isLit ? "1" : "0");
    }
    c.coreLed.setAttribute("fill", ledCore);
    c.coreLed.setAttribute("opacity", isLit ? "0.92" : "0");
  }
}

function renderLowerRow(text4, colorMode, state) {
  const container = document.getElementById("lowerWindowsContainer");
  container.innerHTML = "";

  const fx = 274;
  const lwTop = 282;
  const lwPadX = 22;
  const lwGap = 28;
  const lwW = 176;
  const lwH = 176 * (15 / 13);
  const cols = 13;
  const rows = 15;
  const cw = lwW / cols;
  const ch = lwH / rows;

  const isRed = colorMode === "red";
  const isOff = colorMode === "off";
  const glowUrl = isRed ? "url(#lowerGlowRed)" : "url(#lowerGlowAmber)";
  const isNight = state.timeMode === "night";
  const tone = ledTone(isRed ? "red" : "amber", isNight);
  const glowOp  = isNight ? 0.45 : 0.72;

  const chars = Array.from(text4.padEnd(4, " ")).slice(0, 4);

  chars.forEach((charKey, idx) => {
    const wx = fx + lwPadX + idx * (lwW + lwGap);
    const bm = LOWER_GLYPHS[charKey] || LOWER_GLYPHS[" "];
    const wg = el("g", { id: `lower-window-${idx + 1}` });
    wg.appendChild(el("rect", { x: wx.toFixed(2), y: lwTop.toFixed(2), width: lwW.toFixed(2), height: lwH.toFixed(2), fill: "#0a0b0c" }));

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const cx = wx + (c + 0.5) * cw;
        const cy = lwTop + (r + 0.5) * ch;
        const lit = !isOff && bm[r][c] === "#";
        if (lit) {
          wg.appendChild(el("circle", { cx: cx.toFixed(2), cy: cy.toFixed(2), r: (cw * 0.46).toFixed(2), fill: glowUrl, opacity: glowOp }));
          const dx = cw * 0.22;
          const dy = ch * 0.13;
          const rl = cw * 0.135;
          // 1ドットは3素子。橙は赤素子2つと黄緑素子1つの混色
          const side = isRed ? tone.main : isNight ? "#b9b52a" : "#a8d826";
          const lens = (x, y, r, fill) => wg.appendChild(el("circle", { cx: x.toFixed(2), cy: y.toFixed(2), r: r.toFixed(2), fill }));
          lens(cx - dx, cy + dy * 0.45, rl, tone.main);
          lens(cx + dx, cy + dy * 0.45, rl, side);
          lens(cx, cy - dy, rl * 1.08, tone.main);
          lens(cx, cy, rl * 0.72, tone.core);
        } else {
          wg.appendChild(el("circle", { cx: cx.toFixed(2), cy: cy.toFixed(2), r: (cw * 0.16).toFixed(2), fill: "#17191b" }));
        }
      }
    }

    const vLines = [];
    const hLines = [];
    const hHl = [];
    for (let c = 1; c < cols; c++) vLines.push(`M${(wx + c * cw).toFixed(2)},${lwTop.toFixed(2)}V${(lwTop + lwH).toFixed(2)}`);
    for (let r = 1; r < rows; r++) {
      hLines.push(`M${wx.toFixed(2)},${(lwTop + r * ch).toFixed(2)}H${(wx + lwW).toFixed(2)}`);
      hHl.push(`M${wx.toFixed(2)},${(lwTop + r * ch - 0.9).toFixed(2)}H${(wx + lwW).toFixed(2)}`);
    }
    wg.appendChild(el("path", { d: vLines.join(" "), stroke: "#141517", "stroke-width": 2.0, fill: "none" }));
    wg.appendChild(el("path", { d: hLines.join(" "), stroke: "#121315", "stroke-width": 2.2, fill: "none" }));
    wg.appendChild(el("path", { d: hHl.join(" "), stroke: "#35383c", "stroke-width": 0.65, fill: "none", opacity: 0.65 }));
    wg.appendChild(el("rect", { x: wx.toFixed(2), y: lwTop.toFixed(2), width: lwW.toFixed(2), height: lwH.toFixed(2), fill: "none", stroke: "#231c1e", "stroke-width": 2.8 }));
    wg.appendChild(el("path", { d: `M${wx.toFixed(2)},${(lwTop + lwH).toFixed(2)}H${(wx + lwW).toFixed(2)}V${lwTop.toFixed(2)}`, fill: "none", stroke: "#857a7d", "stroke-width": 1.0, opacity: 0.55 }));

    container.appendChild(wg);
  });
}

export const gen3TibHorizontalBoard = {
  id: "gen3",
  meta: {
    shortName: "第3世代・横型TIB",
    tabTag: "第3世代・TIB",
    tabTitle: "横型トンネル警報表示板",
    tabSub: "実機写真トレース ／ 上段6×5固定LED・下段15×13格子4窓・白熱点滅灯",
    subtitle: "第3世代初期型・横型トンネル警報表示板（実機13文字ドットトレース：上段6×5固定LED／下段15×13格子4窓／白熱電球式点滅灯。今の仕様書ではLED式）",
    alarmLabel: "警報表示（赤色LED・右 赤ランプ点滅）",
    auxLabel: "補助表示（橙色LED・左 黄ランプ点滅）",
    blinkTitle: "点滅灯（国交省規格 80回/分）",
    paintBrown: "景観ブラウン",
    paintGray: "標準N7.0",
    blinkHalfPeriodMs: 375, // 80回/分
    supportsAltFrames: true,
    hasAlarmFlow: true,
    size: { w: 2100, h: 1100, color: "#4a4042" },
    docPath: "docs/boards/gen3-tib-horizontal.md",
  },

  init() {
    // 上段「トンネル内」の仕切り板・ソケット・LEDクラスタを1度だけ構築
    initUpperRowStructure();

    // 黄色点滅灯レンズの縦プリズムリブ
    const ribsG = document.getElementById("yellowRibs");
    const paths = [];
    for (let x = 352 - 59.5; x < 352 + 59.5; x += 3.2) {
      paths.push(`M${x.toFixed(1)},127V249`);
    }
    ribsG.appendChild(el("path", { d: paths.join(" "), stroke: "#4a2600", "stroke-width": 0.95, opacity: 0.24, fill: "none" }));
    ribsG.appendChild(el("path", { d: paths.join(" "), transform: "translate(1.2,0)", stroke: "#fff0b8", "stroke-width": 0.55, opacity: 0.14, fill: "none" }));

    // フランジ六角ボルト・筐体丸頭ボルト
    const fb = document.getElementById("flangeBolts");
    [109.5, 560.4].forEach((armY) => {
      [-36, 36].forEach((dy) => addHexBolt(fb, -95, armY + dy, 5));
      [-260, -150].forEach((x) => [-18, 18].forEach((dy) => addHexBolt(fb, x, armY + dy, 5)));
    });

    const ubBolts = document.getElementById("upperBoxBolts");
    [458, 690, 922].forEach((x) => addDomedBolt(ubBolts, x, 239, 4.3));

    const lpBolts = document.getElementById("lowerPanelBolts");
    [292, 486, 690, 894, 1088].forEach((x) => addDomedBolt(lpBolts, x, 272, 4.4));
    [292, 1088].forEach((x) => addDomedBolt(lpBolts, x, 506, 4.4));
  },

  updatePaint(isGray) {
    document.getElementById("mastRect").setAttribute("fill", isGray ? "url(#mastGradGray)" : "url(#mastGradBrown)");
    document.getElementById("armUpper").setAttribute("fill", isGray ? "url(#armGradGray)" : "url(#armGradBrown)");
    document.getElementById("armLower").setAttribute("fill", isGray ? "url(#armGradGray)" : "url(#armGradBrown)");
    document.getElementById("armLowerCap").setAttribute("fill", isGray ? "#9a9da0" : "#4f4547");
    document.querySelectorAll("#rig-gen3 .tib-steel").forEach((n) => n.setAttribute("fill", isGray ? "#9da0a3" : "#403739"));
    document.getElementById("housingFaceRect").setAttribute("fill", isGray ? "url(#housingFaceGray)" : "url(#housingFaceBrown)");
    document.getElementById("upperBoxRect").setAttribute("fill", isGray ? "url(#upperBoxFaceGray)" : "url(#upperBoxFaceBrown)");
    document.getElementById("housingShell").setAttribute("fill", isGray ? "#adadad" : "#453b3d");
    document.getElementById("visorTop").setAttribute("fill", isGray ? "#131416" : "url(#visorInner)");
    document.getElementById("visorSideL").setAttribute("fill", isGray ? "#18191b" : "#2a2325");
    document.getElementById("visorSideR").setAttribute("fill", isGray ? "#131415" : "#221c1e");
    updateUpperRowPaint(isGray);
  },

  render(mode, state) {
    const frameText = mode.frames[state.frameIdx % mode.frames.length];
    updateUpperRowLights(mode.color, state);
    renderLowerRow(frameText, mode.color, state);
  },

  renderFrame(mode, state) {
    const frameText = mode.frames[state.frameIdx % mode.frames.length];
    renderLowerRow(frameText, mode.color, state);
  },

  updateLamps(mode, state) {
    const activeOn = state.blinkMode === "solid" ? true : state.lampPhase;
    const yellowLit = mode.color === "amber" && activeOn;
    const redLit = mode.color === "red" && activeOn;
    document.getElementById("lampYellowGlass").setAttribute("fill", yellowLit ? "url(#grad-lamp-yellow-lit)" : "url(#grad-lamp-yellow-off)");
    document.getElementById("yellowFilament").setAttribute("opacity", yellowLit ? "1" : "0");
    document.getElementById("lampRedGlass").setAttribute("fill", redLit ? "url(#grad-lamp-red-lit)" : "url(#grad-lamp-red-off)");
    document.getElementById("redFilament").setAttribute("opacity", redLit ? "1" : "0");
    const isNight = state.timeMode === "night";
    dimUnlitLamp("lamp-yellow", isNight, yellowLit);
    dimUnlitLamp("lamp-red", isNight, redLit);
  },
};
