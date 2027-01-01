/**
 * 30年のあいだに足された設備と標識の絵。全部を1枚にまとめ、材質を1つで済ませる
 */

import * as THREE from "three";
import { GONA_700, NAARU_700 } from "../../../data/sign-outlines-3d.js";
import { fillSignText } from "../../canvas-text.js";
import { ROUTE_NUMBER } from "../../layout.js";
import { createAtlas } from "../../utils/atlas.js";
import { makePrng } from "../../utils/random.js";
import { weather } from "../weathering.js";
import { agePlate, drawRoundedRectPath } from "../equipment/sign-canvas.js";

const speckle = (ctx, w, h, seed, n, tones, size = 2) => {
  const rand = makePrng(seed);
  for (let i = 0; i < n; i++) {
    ctx.fillStyle = tones[(rand() * tones.length) | 0];
    ctx.fillRect(rand() * w, rand() * h, 1 + rand() * size, 1 + rand() * size);
  }
};

/** 吹付けた壁の地。上の縁と、窓や扉の下から雨だれが伸びる */
function drawWall(ctx, w, h, seed) {
  ctx.fillStyle = "#b9b4a2";
  ctx.fillRect(0, 0, w, h);
  speckle(ctx, w, h, seed, 9000, ["rgba(120,114,98,0.22)", "rgba(222,218,204,0.25)"]);
  const rand = makePrng(seed + 1);
  for (let i = 0; i < 60; i++) {
    const x = rand() * w;
    const len = h * (0.12 + rand() * rand() * 0.8);
    const g = ctx.createLinearGradient(0, 14, 0, 14 + len);
    g.addColorStop(0, `rgba(48,46,38,${0.10 + rand() * 0.34})`);
    g.addColorStop(1, "rgba(48,46,38,0)");
    ctx.fillStyle = g;
    ctx.fillRect(x, 14, 2 + rand() * 12, len);
  }
  ctx.fillStyle = "#8d8a7e"; // 笠木
  ctx.fillRect(0, 0, w, 15);
  ctx.fillStyle = "rgba(20,20,16,0.55)";
  ctx.fillRect(0, 15, w, 3);
  ctx.fillStyle = "#8a877c"; // 基礎の立ち上がり
  ctx.fillRect(0, h - 26, w, 26);
  const splash = ctx.createLinearGradient(0, h - 80, 0, h);
  splash.addColorStop(0, "rgba(62,58,38,0)");
  splash.addColorStop(1, "rgba(62,58,38,0.62)");
  ctx.fillStyle = splash;
  ctx.fillRect(0, h - 80, w, 80);
  ctx.strokeStyle = "rgba(50,46,38,0.55)"; // ひび
  ctx.lineWidth = 1.2;
  for (let i = 0; i < 5; i++) {
    let x = rand() * w;
    let y = 20 + rand() * 60;
    ctx.beginPath();
    ctx.moveTo(x, y);
    for (let k = 0; k < 9; k++) ctx.lineTo(x += (rand() - 0.5) * 22, y += 8 + rand() * 14);
    ctx.stroke();
  }
}

/** がらり。羽根の並んだ換気口 */
function drawLouver(ctx, x, y, w, h) {
  ctx.fillStyle = "#2b2c2a";
  ctx.fillRect(x, y, w, h);
  for (let k = 3; k < h - 3; k += 7) {
    ctx.fillStyle = "#8b9089";
    ctx.fillRect(x + 3, y + k, w - 6, 3);
    ctx.fillStyle = "#585c57";
    ctx.fillRect(x + 3, y + k + 3, w - 6, 1.5);
  }
  ctx.strokeStyle = "#777c75";
  ctx.lineWidth = 3;
  ctx.strokeRect(x + 1.5, y + 1.5, w - 3, h - 3);
}

function drawDoor(ctx, x, y, w, h, leaves) {
  ctx.fillStyle = "#56655c";
  ctx.fillRect(x - 5, y - 5, w + 10, h + 5);
  ctx.fillStyle = "#71857a";
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = "#35403a";
  ctx.lineWidth = 2;
  const leaf = w / leaves;
  for (let i = 0; i < leaves; i++) {
    ctx.strokeRect(x + i * leaf + 1, y + 1, leaf - 2, h - 2);
    ctx.fillStyle = "#c3c6c0"; // 取っ手
    ctx.fillRect(x + (i === 0 ? leaf - 14 : leaf + 8), y + h * 0.5, 6, 16);
  }
  const rand = makePrng(Math.round(x + w));
  for (let i = 0; i < 26; i++) { // 下の縁の錆
    ctx.fillStyle = `rgba(104,50,22,${0.25 + rand() * 0.5})`;
    ctx.fillRect(x + rand() * w, y + h - rand() * rand() * 44 - 3, 2 + rand() * 9, 2 + rand() * 8);
  }
}

function drawPlate(ctx, x, y, w, h, text, { back = "#ecebe2", ink = "#1d2124", size = h * 0.62 } = {}) {
  ctx.fillStyle = back;
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = ink;
  ctx.lineWidth = Math.max(1, h * 0.05);
  ctx.strokeRect(x + 2, y + 2, w - 4, h - 4);
  ctx.fillStyle = ink;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  fillSignText(ctx, GONA_700, size, text, x + w / 2, y + h / 2);
}

function drawHouseFront(ctx, w, h) {
  drawWall(ctx, w, h, 1981);
  // 左が電気室、右がポンプ室
  drawDoor(ctx, 74, 92, 170, 192, 2);
  drawDoor(ctx, 444, 106, 92, 178, 1);
  drawLouver(ctx, 280, 66, 118, 64);
  drawLouver(ctx, 280, 206, 118, 50);
  drawLouver(ctx, 566, 66, 52, 64);
  drawPlate(ctx, 124, 52, 72, 26, "電気室");
  drawPlate(ctx, 450, 68, 82, 24, "ポンプ室");
  drawPlate(ctx, 96, 138, 46, 34, "高電圧", { back: "#e8e4d6", ink: "#b02a22", size: 12 });
  drawPlate(ctx, 184, 138, 46, 34, "危険", { back: "#d9ae22", ink: "#1b1b1b", size: 17 });
  drawPlate(ctx, 552, 176, 66, 88, "", { back: "#e8e6dc", ink: "#4a4d4c" }); // 取扱いの注意書き
  ctx.fillStyle = "rgba(60,62,62,0.6)";
  for (let y = 190; y < 254; y += 7) ctx.fillRect(559, y, 30 + ((y * 7) % 23), 2);
  for (const [x, y, len] of [[280, 130, 60], [398, 130, 80], [566, 130, 40], [618, 130, 52], [74, 88, 0]]) { // 窓の角から垂れた錆
    const g = ctx.createLinearGradient(0, y, 0, y + len);
    g.addColorStop(0, "rgba(108,56,26,0.55)");
    g.addColorStop(1, "rgba(108,56,26,0)");
    ctx.fillStyle = g;
    ctx.fillRect(x - 4, y, 7, len);
  }
}

function drawHouseSide(ctx, w, h) {
  drawWall(ctx, w, h, 1982);
  drawLouver(ctx, 150, 58, 110, 78);
  ctx.fillStyle = "#3a3c3a"; // 発電機の排気の跡
  const soot = ctx.createRadialGradient(330, 62, 2, 330, 40, 62);
  soot.addColorStop(0, "rgba(16,15,13,0.85)");
  soot.addColorStop(1, "rgba(16,15,13,0)");
  ctx.fillStyle = soot;
  ctx.fillRect(260, 0, 140, 110);
}

function drawTank(ctx, w, h) {
  ctx.fillStyle = "#97968c";
  ctx.fillRect(0, 0, w, h);
  speckle(ctx, w, h, 1610, 5200, ["rgba(70,70,62,0.25)", "rgba(190,188,176,0.25)"]);
  const rand = makePrng(1611);
  for (let i = 0; i < 46; i++) {
    const g = ctx.createLinearGradient(0, 0, 0, h * (0.3 + rand() * 0.7));
    g.addColorStop(0, `rgba(34,36,26,${0.2 + rand() * 0.4})`);
    g.addColorStop(1, "rgba(34,36,26,0)");
    ctx.fillStyle = g;
    ctx.fillRect(rand() * w, 0, 3 + rand() * 12, h);
  }
  const moss = ctx.createLinearGradient(0, h * 0.5, 0, h);
  moss.addColorStop(0, "rgba(56,66,32,0)");
  moss.addColorStop(1, "rgba(56,66,32,0.7)");
  ctx.fillStyle = moss;
  ctx.fillRect(0, 0, w, h);
  drawPlate(ctx, w / 2 - 78, 22, 156, 38, "消火用水槽", { back: "#b7423a", ink: "#f0ece2", size: 25 });
}

/** ネットフェンス1枚（幅2.0m × 高さ1.8m） */
function drawFence(ctx, w, h) {
  ctx.strokeStyle = "#8f9692";
  ctx.lineWidth = 2;
  for (let i = -h; i < w; i += 11) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + h, h);
    ctx.moveTo(i + h, 0);
    ctx.lineTo(i, h);
    ctx.stroke();
  }
  ctx.fillStyle = "#7d8480";
  ctx.fillRect(0, 0, w, 6);
  ctx.fillRect(0, h - 6, w, 6);
  ctx.fillRect(0, 0, 4, h);
  ctx.fillRect(w - 4, 0, 4, h);
}

/** 国道番号（118）の板の形。上の辺と左右の辺がふくらんだ、逆さの三角 */
function routeShape(ctx, w, h, inset) {
  const x = (v) => w / 2 + (v - 0.5) * (w - inset * 2);
  const y = (v) => inset + v * (h - inset * 2);
  ctx.beginPath();
  ctx.moveTo(x(0.14), y(0.045));
  ctx.quadraticCurveTo(x(0.5), y(-0.045), x(0.86), y(0.045));
  ctx.quadraticCurveTo(x(1.03), y(0.1), x(0.985), y(0.27));
  ctx.quadraticCurveTo(x(0.88), y(0.66), x(0.63), y(0.93));
  ctx.quadraticCurveTo(x(0.5), y(1.07), x(0.37), y(0.93));
  ctx.quadraticCurveTo(x(0.12), y(0.66), x(0.015), y(0.27));
  ctx.quadraticCurveTo(x(-0.03), y(0.1), x(0.14), y(0.045));
  ctx.closePath();
}

export function drawRouteSign(ctx, w, h, number = ROUTE_NUMBER) {
  ctx.fillStyle = "#e9ebea";
  routeShape(ctx, w, h, 3);
  ctx.fill();
  ctx.fillStyle = "#234f92";
  routeShape(ctx, w, h, 11);
  ctx.fill();
  ctx.fillStyle = "#e9ebea";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  fillSignText(ctx, GONA_700, h * 0.17, "国 道", w / 2, h * 0.19);
  fillSignText(ctx, GONA_700, h * (number.length > 2 ? 0.36 : 0.43), number, w / 2, h * 0.49);
  fillSignText(ctx, GONA_700, h * 0.115, "ROUTE", w / 2, h * 0.785);
  agePlate(ctx, w, h, { seed: 118, fade: 0.2, grime: 0.45, rust: 0.1 });
}

/** 地点標の面。黄色の地に黒。上が起点からのkm、下が100mごとの番号 */
function drawKiloPost(km, hundred) {
  return (ctx, w, h) => {
    ctx.fillStyle = "#d9a91f";
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "#17181a";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    fillSignText(ctx, GONA_700, w * 0.62, km, w / 2, h * 0.14);
    ctx.fillRect(w * 0.12, h * 0.255, w * 0.76, h * 0.012);
    fillSignText(ctx, GONA_700, w * 0.62, hundred, w / 2, h * 0.36);
    ctx.fillRect(0, h * 0.52, w, h * 0.05);
    agePlate(ctx, w, h, { seed: 640 + Number(hundred), fade: 0.3, grime: 0.7, rust: 0.05 });
  };
}

/** 1972年の規格の、幕を手で巻く情報板（B型）の面。1,100mm四方 */
function drawOldBoard(ctx, w, h) {
  ctx.save();
  ctx.scale(w / 1100, h / 1100);
  ctx.fillStyle = "#96602f";
  ctx.fillRect(0, 0, 1100, 1100);
  ctx.strokeStyle = "rgba(40,24,12,0.5)";
  ctx.lineWidth = 8;
  ctx.strokeRect(14, 14, 1072, 1072);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#d9d5c4";
  ctx.fillRect(250, 66, 600, 168);
  ctx.fillStyle = "#22242a";
  fillSignText(ctx, NAARU_700, 138, "道路情報", 550, 150);
  [150, 890].forEach((x) => { // 橙の注意灯。消えている
    ctx.fillStyle = "#1a1512";
    ctx.fillRect(x - 14, 52, 88, 200);
    ctx.fillStyle = "#8a4a16";
    ctx.fillRect(x, 62, 60, 180);
    ctx.fillStyle = "rgba(255,214,150,0.22)";
    for (let y = 68; y < 240; y += 14) ctx.fillRect(x, y, 60, 5);
  });
  const rows = [["通行注意", "#a83a2c", 176], ["落石", "#2b2c2c", 176], ["３ｋｍ先", "#2b2c2c", 150]];
  rows.forEach(([text, ink, size], i) => {
    const y = 290 + i * 244;
    ctx.fillStyle = "#15120f";
    ctx.fillRect(90, y - 10, 920, 220);
    ctx.fillStyle = ["#cbc4a9", "#c6bd9d", "#cdc6ad"][i];
    ctx.fillRect(100, y, 900, 200);
    const shade = ctx.createLinearGradient(0, y, 0, y + 200);
    shade.addColorStop(0, "rgba(20,16,10,0.6)");
    shade.addColorStop(0.16, "rgba(20,16,10,0)");
    shade.addColorStop(1, "rgba(60,44,20,0.24)");
    ctx.fillStyle = ink;
    const step = text === "落石" ? 330 : 205;
    Array.from(text).forEach((ch, k, all) => fillSignText(ctx, NAARU_700, size, ch, 550 + (k - (all.length - 1) / 2) * step, y + 104));
    ctx.fillStyle = shade;
    ctx.fillRect(100, y, 900, 200);
  });
  ctx.fillStyle = "#3d2a1c";
  ctx.fillRect(350, 1014, 400, 56);
  ctx.fillStyle = "#cfc8b6";
  fillSignText(ctx, GONA_700, 32, "国見国道工事事務所", 550, 1042);
  ctx.restore();
  agePlate(ctx, w, h, { seed: 1972, fade: 0.34, grime: 0.9, rust: 1 });
}

function drawConcretePole(ctx, w, h) {
  ctx.fillStyle = "#9a9a92";
  ctx.fillRect(0, 0, w, h);
  speckle(ctx, w, h, 660, 5000, ["rgba(60,60,54,0.2)", "rgba(200,200,190,0.2)"]);
  const rand = makePrng(661);
  for (let i = 0; i < 22; i++) {
    const g = ctx.createLinearGradient(0, 0, 0, h * (0.3 + rand() * 0.7));
    g.addColorStop(0, `rgba(30,30,24,${0.15 + rand() * 0.3})`);
    g.addColorStop(1, "rgba(30,30,24,0)");
    ctx.fillStyle = g;
    ctx.fillRect(rand() * w, 0, 2 + rand() * 9, h);
  }
}

/** 鋳鉄のふた。消火の水を止める弁 */
function drawValveLid(ctx, w, h) {
  ctx.fillStyle = "#4a4641";
  ctx.beginPath();
  ctx.arc(w / 2, h / 2, w / 2 - 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#a9952f";
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.arc(w / 2, h / 2, w / 2 - 9, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = "#8d877b";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  fillSignText(ctx, GONA_700, w * 0.3, "消火", w / 2, h / 2);
}

function drawApron(ctx, w, h) {
  ctx.fillStyle = "#8b8980";
  ctx.fillRect(0, 0, w, h);
  speckle(ctx, w, h, 670, 7000, ["rgba(56,52,42,0.28)", "rgba(182,178,164,0.22)"]);
  ctx.strokeStyle = "rgba(40,38,30,0.7)";
  ctx.lineWidth = 2;
  ctx.strokeRect(0, 0, w, h);
  ctx.beginPath();
  ctx.moveTo(0, h / 2);
  ctx.lineTo(w, h / 2);
  ctx.stroke();
}

const CELLS = {
  houseFront: { at: [0, 0, 640, 310], draw: drawHouseFront },
  houseSide: { at: [648, 0, 420, 310], draw: drawHouseSide },
  oldBoard: { at: [1076, 0, 448, 448], draw: drawOldBoard },
  route: { at: [1532, 0, 300, 274], draw: (ctx, w, h) => drawRouteSign(ctx, w, h) },
  routeBack: { at: [1532, 456, 300, 274], draw: (ctx, w, h) => { ctx.fillStyle = "#8b8f8e"; routeShape(ctx, w, h, 3); ctx.fill(); } },
  kilo1: { at: [1840, 0, 64, 320], draw: drawKiloPost("14", "1") },
  kilo2: { at: [1912, 0, 64, 320], draw: drawKiloPost("14", "2") },
  kilo3: { at: [1984, 0, 64, 320], draw: drawKiloPost("14", "3") },
  danger: { at: [1532, 282, 140, 100], draw: (ctx, w, h) => drawPlate(ctx, 0, 0, w, h, "高電圧", { back: "#e9e5d8", ink: "#b02a22", size: 38 }) },
  keepOut: { at: [1680, 282, 152, 100], draw: (ctx, w, h) => drawPlate(ctx, 0, 0, w, h, "立入禁止", { back: "#e9e5d8", ink: "#b02a22", size: 32 }) },
  inlet: { at: [1532, 390, 200, 60], draw: (ctx, w, h) => { drawPlate(ctx, 0, 0, w, h, "送 水 口", { back: "#b4382f", ink: "#f1ede3", size: 38 }); agePlate(ctx, w, h, { seed: 680, fade: 0.3, grime: 0.6, rust: 0.4 }); } },
  tank: { at: [0, 318, 400, 130], draw: drawTank },
  roof: { at: [408, 318, 200, 130], draw: (ctx, w, h) => { ctx.fillStyle = "#55564f"; ctx.fillRect(0, 0, w, h); speckle(ctx, w, h, 690, 5000, ["rgba(30,32,24,0.3)", "rgba(120,118,104,0.25)", "rgba(70,80,44,0.3)"], 4); } },
  fence: { at: [616, 318, 256, 230], draw: drawFence },
  pole: { at: [0, 456, 128, 512], draw: drawConcretePole },
  apron: { at: [136, 456, 256, 256], draw: drawApron },
  valve: { at: [400, 456, 128, 128], draw: drawValveLid },
  guard: { at: [536, 456, 40, 400], draw: (ctx, w, h) => { ctx.fillStyle = "#d8ab24"; ctx.fillRect(0, 0, w, h); ctx.fillStyle = "#1b1b19"; for (let y = 20; y < h; y += 80) ctx.fillRect(0, y, w, 40); } },
};

const COLORS = {
  steel: "#83888a", dark: "#2c2c2b", white: "#cfcfc6", porcelain: "#c9cfd2", red: "#a5352d", brass: "#a98f4c",
  transformer: "#8f9a97", ochre: "#8a5a2e", ochreDark: "#4a3120", rubber: "#232322", rust: "#6a4028", concrete: "#96958b",
};

/** @returns {{ mat: THREE.Material, uv: Record<string, number[]> }} */
export function createAddedAtlas() {
  const { tex, uv } = createAtlas(2048, 1024, CELLS, COLORS);
  const mat = weather(new THREE.MeshStandardMaterial({ map: tex, roughness: 0.82, alphaTest: 0.35, side: THREE.DoubleSide }), "added");
  return { mat, uv };
}
