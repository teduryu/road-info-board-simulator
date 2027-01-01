/**
 * 谷の向かいの集落と、道ばたに残る人の気配の絵。全部を1枚にまとめ、材質を1つで済ませる
 *
 * 家、田畑、看板の文句、空き缶は、どれも架空。特定の商品や地名は描かない
 */

import * as THREE from "three";
import { TEGAKI } from "../../../data/sign-outlines-3d.js";
import { fillSignText } from "../../canvas-text.js";
import { createAtlas } from "../../utils/atlas.js";
import { makePrng } from "../../utils/random.js";

const fill = (ctx, w, h, color) => {
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, w, h);
};

function speckle(ctx, w, h, seed, n, tones, size = 2) {
  const rand = makePrng(seed);
  for (let i = 0; i < n; i++) {
    ctx.fillStyle = tones[(rand() * tones.length) | 0];
    ctx.fillRect(rand() * w, rand() * h, 1 + rand() * size, 1 + rand() * size);
  }
}

/** 上から下へ垂れた汚れ */
function runs(ctx, w, h, seed, n, color, max = 0.6) {
  const rand = makePrng(seed);
  for (let i = 0; i < n; i++) {
    const y = rand() * h * 0.5;
    const len = h * (0.1 + rand() * max);
    const g = ctx.createLinearGradient(0, y, 0, y + len);
    g.addColorStop(0, color);
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.globalAlpha = 0.2 + rand() * 0.6;
    ctx.fillStyle = g;
    ctx.fillRect(rand() * w, y, 1 + rand() * 5, len);
  }
  ctx.globalAlpha = 1;
}

/** トタンをかぶせた大屋根。縦の継ぎ目と、塗り直しの差、さび */
function drawTin(base, seam, seed) {
  return (ctx, w, h) => {
    fill(ctx, w, h, base);
    const rand = makePrng(seed);
    for (let x = 0; x < w; x += 14) {
      ctx.fillStyle = `rgba(${rand() < 0.5 ? "0,0,0" : "255,240,220"},${rand() * 0.09})`;
      ctx.fillRect(x, 0, 14, h);
      ctx.fillStyle = seam;
      ctx.fillRect(x, 0, 2, h);
      ctx.fillStyle = "rgba(255,255,255,0.13)";
      ctx.fillRect(x + 2, 0, 1, h);
    }
    for (const y of [h * 0.34, h * 0.68]) {
      ctx.fillStyle = "rgba(20,14,10,0.35)";
      ctx.fillRect(0, y, w, 2);
    }
    runs(ctx, w, h, seed + 1, 70, "rgba(116,62,30,0.5)");
  };
}

/** 瓦屋根。横の列ごとの影と、縦の波 */
function drawTiles(ctx, w, h) {
  fill(ctx, w, h, "#5d6164");
  const rand = makePrng(61);
  for (let y = 0; y < h; y += 9) {
    for (let x = 0; x < w; x += 8) {
      const v = (78 + rand() * 30) | 0;
      ctx.fillStyle = `rgb(${v},${v + 3},${v + 5})`;
      ctx.fillRect(x, y, 7, 6);
      ctx.fillStyle = "rgba(190,196,200,0.28)";
      ctx.fillRect(x + 2, y, 2, 6);
    }
    ctx.fillStyle = "rgba(14,15,17,0.7)";
    ctx.fillRect(0, y + 6, w, 3);
  }
  ctx.fillStyle = "#6e7275";
  ctx.fillRect(0, 0, w, 7);
}

/** アルミの引き違い窓 */
function drawWindow(ctx, x, y, w, h, panes = 2, curtain = "#c9c3b2") {
  ctx.fillStyle = "#2c3338";
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = curtain;
  ctx.fillRect(x + w * 0.06, y + h * 0.06, w * 0.3, h * 0.9);
  const g = ctx.createLinearGradient(x, y, x + w, y + h);
  g.addColorStop(0, "rgba(178,198,210,0.55)");
  g.addColorStop(0.6, "rgba(90,106,112,0.35)");
  g.addColorStop(1, "rgba(150,166,160,0.45)");
  ctx.fillStyle = g;
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = "#a9acab";
  ctx.lineWidth = 2.4;
  ctx.strokeRect(x, y, w, h);
  for (let i = 1; i < panes; i++) {
    ctx.beginPath();
    ctx.moveTo(x + (w * i) / panes, y);
    ctx.lineTo(x + (w * i) / panes, y + h);
    ctx.stroke();
  }
}

/** 古い農家の正面。土壁と板、縁側のガラス戸 */
function drawFarmFront(ctx, w, h) {
  fill(ctx, w, h, "#b7a98a");
  speckle(ctx, w, h, 71, 2600, ["rgba(90,76,54,0.2)", "rgba(226,214,184,0.25)"]);
  ctx.fillStyle = "#57432f";
  for (let i = 0; i <= 8; i++) ctx.fillRect((w - 5) * (i / 8), 0, 5, h);
  ctx.fillRect(0, h * 0.18, w, 5);
  ctx.fillRect(0, h - 15, w, 15);
  [1, 2, 3, 4, 5].forEach((i) => drawWindow(ctx, w * (i / 8) + 6, h * 0.24, w / 8 - 7, h * 0.58, 2, i % 2 ? "#d8d2c0" : "#a8a08c"));
  ctx.fillStyle = "#33291f"; // 玄関の土間
  ctx.fillRect(w * (6 / 8) + 6, h * 0.24, w / 8 - 7, h * 0.7);
  ctx.fillStyle = "#6a5138";
  ctx.fillRect(w * (7 / 8) + 5, h * 0.24, w / 8 - 10, h * 0.7);
  runs(ctx, w, h, 72, 30, "rgba(60,48,34,0.5)");
}

/** 1980年ごろに建て替えた2階建て。吹付けの壁とアルミの窓 */
function drawHouseFront(ctx, w, h) {
  fill(ctx, w, h, "#d6cfbd");
  speckle(ctx, w, h, 73, 3000, ["rgba(120,110,90,0.16)", "rgba(245,240,226,0.3)"]);
  [[0.06, 0.1, 0.3], [0.44, 0.1, 0.22], [0.74, 0.12, 0.16], [0.06, 0.56, 0.32], [0.46, 0.56, 0.2]].forEach(([x, y, ww]) => {
    drawWindow(ctx, w * x, h * y, w * ww, h * (y > 0.5 ? 0.36 : 0.26), ww > 0.25 ? 4 : 2);
  });
  ctx.fillStyle = "#5b3a26"; // 玄関の引き戸
  ctx.fillRect(w * 0.76, h * 0.58, w * 0.15, h * 0.39);
  ctx.fillStyle = "rgba(200,206,200,0.55)";
  ctx.fillRect(w * 0.775, h * 0.6, w * 0.055, h * 0.33);
  ctx.fillRect(w * 0.84, h * 0.6, w * 0.055, h * 0.33);
  ctx.fillStyle = "#8d877a";
  ctx.fillRect(0, h * 0.965, w, h * 0.035);
  ctx.fillStyle = "#7f8688"; // ベランダの手すり
  ctx.fillRect(w * 0.04, h * 0.33, w * 0.66, 4);
  for (let x = 0.04; x < 0.7; x += 0.018) ctx.fillRect(w * x, h * 0.33, 1.6, h * 0.11);
  runs(ctx, w, h, 74, 36, "rgba(84,78,64,0.5)");
}

function drawPlain(base, seed) {
  return (ctx, w, h) => {
    fill(ctx, w, h, base);
    speckle(ctx, w, h, seed, 1400, ["rgba(70,62,48,0.2)", "rgba(240,232,210,0.2)"]);
    drawWindow(ctx, w * 0.36, h * 0.36, w * 0.28, h * 0.24);
    runs(ctx, w, h, seed + 1, 24, "rgba(70,62,48,0.5)");
  };
}

/** 波板の納屋 */
function drawShed(ctx, w, h) {
  fill(ctx, w, h, "#8b9299");
  for (let x = 0; x < w; x += 6) {
    ctx.fillStyle = "rgba(30,34,38,0.28)";
    ctx.fillRect(x, 0, 2, h);
  }
  runs(ctx, w, h, 75, 90, "rgba(138,72,32,0.75)", 0.9);
  ctx.fillStyle = "#2a2723";
  ctx.fillRect(w * 0.3, h * 0.2, w * 0.38, h * 0.8);
  ctx.fillStyle = "rgba(140,120,80,0.5)";
  ctx.fillRect(w * 0.34, h * 0.64, w * 0.2, h * 0.36);
}

/** 起こしたばかりの田。土の塊が列に並ぶ */
function drawTilled(ctx, w, h) {
  fill(ctx, w, h, "#6a5440");
  const rand = makePrng(76);
  for (let y = 0; y < h; y += 7) {
    ctx.fillStyle = "rgba(38,28,20,0.5)";
    ctx.fillRect(0, y, w, 2.5);
    for (let x = 0; x < w; x += 5) {
      ctx.fillStyle = `rgba(${rand() < 0.5 ? "150,122,92" : "60,46,34"},${0.15 + rand() * 0.3})`;
      ctx.fillRect(x + rand() * 4, y + rand() * 4, 2 + rand() * 4, 2 + rand() * 3);
    }
  }
  ctx.strokeStyle = "#7f8a4c"; // 草の生えたあぜ
  ctx.lineWidth = 9;
  ctx.strokeRect(0, 0, w, h);
}

/** 水を入れた田。空を映す */
function drawFlooded(ctx, w, h) {
  const g = ctx.createLinearGradient(0, 0, w, h);
  g.addColorStop(0, "#8599a6");
  g.addColorStop(0.5, "#6f828c");
  g.addColorStop(1, "#8fa1ac");
  fill(ctx, w, h, g);
  const rand = makePrng(78);
  for (let i = 0; i < 60; i++) {
    ctx.fillStyle = `rgba(86,72,52,${0.1 + rand() * 0.25})`;
    ctx.beginPath();
    ctx.ellipse(rand() * w, rand() * h, 3 + rand() * 20, 1 + rand() * 4, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = "#75834a";
  ctx.lineWidth = 9;
  ctx.strokeRect(0, 0, w, h);
}

/** 家のわきの畑。黒い覆いをした畝と、葉物の列 */
function drawGarden(ctx, w, h) {
  fill(ctx, w, h, "#74604a");
  const rand = makePrng(79);
  for (let r = 0; r < 9; r++) {
    const y = (r + 0.25) * (h / 9);
    const mulch = r % 4 === 1;
    ctx.fillStyle = mulch ? "#26282a" : "#5d4a37";
    ctx.fillRect(w * 0.03, y, w * 0.94, h / 18);
    if (r % 3 === 2) continue;
    for (let x = w * 0.05; x < w * 0.95; x += mulch ? 13 : 7) {
      ctx.fillStyle = r === 3 || r === 6 ? `rgb(${214 + rand() * 20},${196 + rand() * 16},62)` : `rgb(${84 + rand() * 40},${128 + rand() * 40},${56 + rand() * 20})`;
      ctx.beginPath();
      ctx.arc(x, y + h / 36, mulch ? 3.2 : 4.6, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawStones(ctx, w, h) {
  fill(ctx, w, h, "#4a473d");
  const rand = makePrng(80);
  for (let y = 0; y < h; y += 15) {
    for (let x = -10 + rand() * 10; x < w; ) {
      const sw = 14 + rand() * 20;
      const v = (104 + rand() * 50) | 0;
      ctx.fillStyle = `rgb(${v},${v - 3},${v - 14})`;
      ctx.beginPath();
      ctx.ellipse(x + sw / 2, y + 7 + rand() * 2, sw / 2 - 1, 6.5, (rand() - 0.5) * 0.25, 0, Math.PI * 2);
      ctx.fill();
      x += sw;
    }
  }
  speckle(ctx, w, h, 81, 260, ["rgba(104,120,66,0.6)", "rgba(56,60,40,0.5)"], 7);
}

/** ベニヤ板に、刷毛で書いた看板。文字は1行ずつ板の幅に合わせる */
function drawPaintedBoard(lines, seed) {
  return (ctx, w, h) => {
    fill(ctx, w, h, "#d9cfb4");
    const rand = makePrng(seed);
    for (let i = 0; i < 80; i++) {
      ctx.fillStyle = `rgba(112,88,54,${rand() * 0.16})`;
      ctx.fillRect(0, rand() * h, w, 1 + rand() * 2);
    }
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    lines.forEach(({ text, size, y, color }) => {
      ctx.fillStyle = color;
      ctx.save();
      ctx.translate(w / 2 + (rand() - 0.5) * 8, h * y);
      ctx.rotate((rand() - 0.5) * 0.05);
      fillSignText(ctx, TEGAKI, size, text, 0, 0);
      ctx.restore();
      // 塗料の垂れ
      for (let i = 0; i < 4; i++) ctx.fillRect(w * (0.2 + rand() * 0.6), h * y + size * 0.3, 1.6, size * (0.15 + rand() * 0.3));
    });
    runs(ctx, w, h, seed + 1, 40, "rgba(70,58,38,0.55)", 0.9);
    ctx.fillStyle = "#6b5a42";
    [[0.05, 0.05], [0.95, 0.05], [0.05, 0.95], [0.95, 0.95]].forEach(([x, y]) => {
      ctx.beginPath();
      ctx.arc(w * x, h * y, 3, 0, Math.PI * 2);
      ctx.fill();
    });
  };
}

/** 空き缶の胴。色だけの架空の柄 */
function drawCan(base, band, text) {
  return (ctx, w, h) => {
    fill(ctx, w, h, base);
    ctx.fillStyle = band;
    ctx.fillRect(0, h * 0.3, w, h * 0.34);
    ctx.fillStyle = text;
    ctx.beginPath();
    ctx.ellipse(w * 0.25, h * 0.47, w * 0.1, h * 0.12, 0, 0, Math.PI * 2);
    ctx.ellipse(w * 0.75, h * 0.47, w * 0.1, h * 0.12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#b9bdbf";
    ctx.fillRect(0, 0, w, h * 0.07);
    ctx.fillRect(0, h * 0.93, w, h * 0.07);
    runs(ctx, w, h, 83, 8, "rgba(112,62,30,0.8)");
  };
}

function drawCarp(base, dark) {
  return (ctx, w, h) => {
    fill(ctx, w, h, base);
    ctx.strokeStyle = dark;
    ctx.lineWidth = 2;
    for (let x = w * 0.28; x < w * 0.84; x += 12) {
      for (let y = -6 + ((x / 12) % 2) * 6; y < h; y += 12) {
        ctx.beginPath();
        ctx.arc(x, y + 6, 7, -Math.PI / 2, Math.PI / 2);
        ctx.stroke();
      }
    }
    ctx.fillStyle = "#f2eee2";
    ctx.fillRect(w * 0.04, 0, w * 0.16, h);
    ctx.fillStyle = "#16181a";
    ctx.beginPath();
    ctx.arc(w * 0.12, h * 0.3, h * 0.13, 0, Math.PI * 2);
    ctx.fill();
  };
}

const INK = "#1d1b1a";
const RED = "#a8281c";

export function createVillageAtlas() {
  const { tex, uv } = createAtlas(1024, 1024, {
    tinRed: { at: [0, 0, 256, 256], draw: drawTin("#8a4a38", "rgba(40,16,10,0.55)", 51) },
    tinBlue: { at: [256, 0, 256, 128], draw: drawTin("#4d6f88", "rgba(14,26,36,0.55)", 53) },
    tiles: { at: [512, 0, 256, 256], draw: drawTiles },
    farmFront: { at: [0, 256, 512, 128], draw: drawFarmFront },
    houseFront: { at: [0, 384, 384, 256], draw: drawHouseFront },
    houseSide: { at: [384, 384, 256, 192], draw: drawPlain("#d2cab6", 84) },
    farmSide: { at: [256, 128, 256, 128], draw: drawPlain("#a5906e", 86) },
    shed: { at: [512, 256, 256, 128], draw: drawShed },
    tilled: { at: [768, 0, 256, 256], draw: drawTilled },
    flooded: { at: [768, 256, 256, 256], draw: drawFlooded },
    garden: { at: [640, 512, 256, 160], draw: drawGarden },
    stones: { at: [0, 640, 512, 64], draw: drawStones },
    litter: {
      at: [0, 704, 360, 264],
      draw: drawPaintedBoard([
        { text: "ゴミを", size: 84, y: 0.22, color: INK },
        { text: "捨てるな", size: 82, y: 0.54, color: RED },
        { text: "自治会", size: 44, y: 0.84, color: INK },
      ], 87),
    },
    sansai: {
      at: [368, 704, 270, 264],
      draw: drawPaintedBoard([
        { text: "山菜", size: 78, y: 0.2, color: INK },
        { text: "とるな", size: 78, y: 0.52, color: RED },
        { text: "地主", size: 48, y: 0.83, color: INK },
      ], 89),
    },
    canRed: { at: [640, 704, 128, 64], draw: drawCan("#b2342a", "#e6e0d2", "#b2342a") },
    canBlue: { at: [768, 704, 128, 64], draw: drawCan("#2c5a8c", "#d8dcdc", "#c8a030") },
    canBrown: { at: [896, 704, 128, 64], draw: drawCan("#5a3c24", "#d6b46a", "#3a2414") },
    carpBlack: { at: [640, 776, 192, 64], draw: drawCarp("#3a3f48", "#d8d4c8") },
    carpRed: { at: [832, 776, 192, 64], draw: drawCarp("#c03c34", "#f0d8c8") },
    carpBlue: { at: [640, 844, 192, 64], draw: drawCarp("#3468a8", "#d4e0ec") },
    streamer: {
      at: [832, 844, 192, 64],
      draw: (ctx, w, h) => ["#c23a30", "#e8e2d0", "#d6a52c", "#3a7a4a", "#3060a0"].forEach((c, i) => {
        ctx.fillStyle = c;
        ctx.fillRect(0, (h * i) / 5, w, h / 5);
      }),
    },
  }, {
    wood: "#6b543c",
    woodGray: "#857c6e",
    metal: "#a9adae",
    galv: "#8d9192",
    white: "#e4e2da",
    cloth: "#b8c8d6",
    clothRed: "#b86a5c",
    vinyl: "#d8dedd",
    concrete: "#a09c90",
    bag: "#c6c8c2",
    bottle: "#b7ccc4",
    ridge: "#54585b",
  });
  const mat = new THREE.MeshStandardMaterial({ map: tex, color: 0xdedbd4, roughness: 0.86, metalness: 0, side: THREE.DoubleSide });
  return { mat, uv };
}
