/**
 * 第3世代 横型トンネル警報表示板（TIB）
 * 根拠資料: docs/boards/gen3-tib-horizontal.md
 * - 国土交通省「道路トンネル非常用設備 機器仕様書」（令和3年3月）＋実機写真13文字ドットトレース
 * - 上段「トンネル内」6×5固定LED、下段15×13ドット×4窓、点滅灯（80回/分）
 * - 点滅灯を白熱電球式としているのは初期型の実機に合わせたもの。今の仕様書（令和3年3月）は LED式
 */

import { describeLamp, describeText } from "../core/describe.js";
import { dimUnlitLamp } from "../core/night.js";
import { ledTone } from "../core/led-luminance.js";
import { addDomedBolt, addHexBolt, dotPath, el } from "../core/svg.js";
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

const LOWER = (() => {
  const w = 176;
  const h = 176 * (15 / 13);
  const cols = 13;
  const rows = 15;
  return { x0: 274 + 22, top: 282, w, h, gap: 28, cols, rows, cw: w / cols, ch: h / rows };
})();

/** 下段4窓の、点灯した粒だけを入れる <g>。地と格子は init で1度だけ作る */
let lowerLitLayers = [];
/** 文字・色・昼夜ごとに描いた点灯の粒。押すたびに作り直さない */
const lowerLitCache = new Map();

const lowerDotCenters = (bm, isLit) => {
  const out = [];
  for (let r = 0; r < LOWER.rows; r++) {
    for (let c = 0; c < LOWER.cols; c++) {
      if ((bm[r][c] === "#") === isLit) out.push([(c + 0.5) * LOWER.cw, (r + 0.5) * LOWER.ch]);
    }
  }
  return out;
};

function initLowerRowStructure() {
  const container = document.getElementById("lowerWindowsContainer");
  container.replaceChildren();
  const { x0, top, w, h, gap, cols, rows, cw, ch } = LOWER;
  const f = (n) => n.toFixed(2);
  const vLines = Array.from({ length: cols - 1 }, (_, i) => `M${f((i + 1) * cw)},0V${f(h)}`).join("");
  const hLines = (dy) => Array.from({ length: rows - 1 }, (_, i) => `M0,${f((i + 1) * ch + dy)}H${f(w)}`).join("");
  const unlit = lowerDotCenters(LOWER_GLYPHS[" "], false).map(([x, y]) => dotPath(x, y, +(cw * 0.16).toFixed(2))).join("");

  lowerLitLayers = [0, 1, 2, 3].map((idx) => {
    const wg = el("g", { id: `lower-window-${idx + 1}`, transform: `translate(${f(x0 + idx * (w + gap))},${top})` });
    const lit = el("g");
    wg.append(
      el("rect", { width: w, height: f(h), fill: "#0a0b0c" }),
      el("path", { d: unlit, fill: "#17191b" }),
      lit,
      el("path", { d: vLines, stroke: "#141517", "stroke-width": 2.0, fill: "none" }),
      el("path", { d: hLines(0), stroke: "#121315", "stroke-width": 2.2, fill: "none" }),
      el("path", { d: hLines(-0.9), stroke: "#35383c", "stroke-width": 0.65, fill: "none", opacity: 0.65 }),
      el("rect", { width: w, height: f(h), fill: "none", stroke: "#231c1e", "stroke-width": 2.8 }),
      el("path", { d: `M0,${f(h)}H${w}V0`, fill: "none", stroke: "#857a7d", "stroke-width": 1.0, opacity: 0.55 })
    );
    container.appendChild(wg);
    return lit;
  });
}

function buildLitDots(ch, colorMode, isNight) {
  const { cw, ch: rowH } = LOWER;
  const isRed = colorMode === "red";
  const tone = ledTone(colorMode, isNight);
  const g = el("g");
  const centers = lowerDotCenters(LOWER_GLYPHS[ch], true);
  const glow = { r: (cw * 0.46).toFixed(2), fill: isRed ? "url(#lowerGlowRed)" : "url(#lowerGlowAmber)", opacity: isNight ? 0.45 : 0.72 };
  centers.forEach(([x, y]) => g.appendChild(el("circle", { cx: x.toFixed(2), cy: y.toFixed(2), ...glow })));
  const dx = cw * 0.22;
  const dy = rowH * 0.13;
  const rl = cw * 0.135;
  // 1ドットは3素子。橙は赤素子2つと黄緑素子1つの混色
  const side = isRed ? tone.main : isNight ? "#b9b52a" : "#a8d826";
  const lenses = (ox, oy, r, fill) => {
    const rr = +r.toFixed(2);
    g.appendChild(el("path", { d: centers.map(([x, y]) => dotPath(x + ox, y + oy, rr)).join(""), fill }));
  };
  lenses(-dx, dy * 0.45, rl, tone.main);
  lenses(dx, dy * 0.45, rl, side);
  lenses(0, -dy, rl * 1.08, tone.main);
  lenses(0, 0, rl * 0.72, tone.core);
  return g;
}

function renderLowerRow(text4, colorMode, state) {
  const isNight = state.timeMode === "night";
  const chars = Array.from(text4.padEnd(4, " ")).slice(0, 4);
  lowerLitLayers.forEach((layer, idx) => {
    const ch = chars[idx];
    if (colorMode === "off" || ch === " " || !LOWER_GLYPHS[ch]) {
      layer.replaceChildren();
      return;
    }
    const key = `${ch}|${colorMode}|${isNight}`;
    if (!lowerLitCache.has(key)) lowerLitCache.set(key, buildLitDots(ch, colorMode, isNight));
    layer.replaceChildren(lowerLitCache.get(key).cloneNode(true));
  });
}

export const gen3TibHorizontalBoard = {
  id: "gen3",
  meta: {
    shortName: "第3世代・横型TIB",
    tabTag: "第3世代",
    tabTitle: "トンネル横型（TIB）",
    tabSub: "トンネルの手前で警報を出す板",
    summary: "トンネルの手前に立ち、中の事故や火災、作業を知らせる板です。警報のときは赤い文字と灯、音で車を止めます。",
    alarmLabel: "警報の表示（赤い文字）",
    auxLabel: "作業・注意の表示（橙の文字）",
    blinkTitle: "点滅灯（左が黄、右が赤 80回/分）",
    paintTitle: "箱と支柱の色",
    paintBrown: "茶色",
    paintGray: "標準の灰色",
    defaultPaint: "gray",
    blinkHalfPeriodMs: 375, // 80回/分
    supportsAltFrames: true,
    hasAlarmFlow: true,
    size: { w: 2100, h: 1100, color: "#4a4042" },
    docPath: "docs/boards/gen3-tib-horizontal.md",
    specs: [
      ["外形", "幅2,100×高さ1,100×奥行200mm"],
      ["上の段", "「トンネル内」の固定文字。1文字6×5粒"],
      ["下の段", "4文字。1文字15×13粒、間隔30mm"],
      ["点滅灯", "黄と赤。毎分80回。初期型に合わせた白熱電球（今の仕様書はLED）"],
      ["警報音", "警報のときだけ鳴り、5分以内に自動で止まる"],
      ["決めた値", "交互表示の間隔（1.5秒）、警報音の長さ（20秒）"],
    ],
    sources: [
      { label: "国土交通省「道路トンネル非常用設備 機器仕様書」（令和3年3月）", url: "https://www.mlit.go.jp/tec/it/denki/kikisiyou/touitusiyou_08tnhijouyouR0303.pdf" },
      { label: "名古屋電機工業の公表寸法、実機の写真（字形と形の手本）" },
    ],
  },

  describe: (mode, state) => `上の段は「トンネル内」${mode.color === "off" ? "が消えています。" : "。"}${describeText([mode.frames.map((t) => t.trim()).join("」と「")])}${describeLamp(mode.color === "red" ? "右の赤い点滅灯" : mode.color === "amber" ? "左の黄色い点滅灯" : "点滅灯", mode.color !== "off", state.blinkMode)}`,

  init() {
    // 上段「トンネル内」の仕切り板・ソケット・LEDクラスタを1度だけ構築
    initUpperRowStructure();
    initLowerRowStructure();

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
