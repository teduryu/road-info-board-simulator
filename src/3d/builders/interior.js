/**
 * 扉の中（電源、制御部、表示の基板、遮断器、端子台、番号札の付いた電線、扉裏の結線図）
 *
 * 新品なので汚れはない。中の配置は写真がないため、2000年ごろの制御盤の一般的な造りからの推定
 */

import * as THREE from "three";
import { GONA_700 } from "../../data/sign-outlines-3d.js";
import { fillSignText } from "../canvas-text.js";
import { DIM } from "../constants.js";
import { createAtlas, createKit } from "../utils/atlas.js";
import { makePrng } from "../utils/random.js";

const text = (ctx, size, str, x, y, color = "#1c1f22", align = "center") => {
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = "middle";
  fillSignText(ctx, GONA_700, size, str, x, y);
};

/** LEDを光らせる基板の裏。16×の駆動用ICが並ぶ */
function drawDriverBoard(ctx, w, h) {
  ctx.fillStyle = "#17683f";
  ctx.fillRect(0, 0, w, h);
  const rand = makePrng(1513);
  ctx.strokeStyle = "rgba(96,178,120,0.55)";
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 120; i++) { // 配線の模様
    let x = Math.round(rand() * w / 8) * 8;
    let y = Math.round(rand() * h / 8) * 8;
    ctx.beginPath();
    ctx.moveTo(x, y);
    for (let k = 0; k < 4; k++) {
      if (rand() < 0.5) x += (rand() - 0.5) * 120;
      else y += (rand() - 0.5) * 120;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  for (let r = 0; r < 6; r++) {
    for (let c = 0; c < 5; c++) {
      const x = 42 + c * 70;
      const y = 84 + r * 56;
      ctx.fillStyle = "#c9ccce";
      for (let p = 0; p < 7; p++) {
        ctx.fillRect(x + 3 + p * 6, y - 4, 3, 26);
      }
      ctx.fillStyle = "#1b1b1d";
      ctx.fillRect(x, y, 46, 18);
      ctx.fillStyle = "#b5935c"; // 横に付く小さな部品
      ctx.fillRect(x + 50, y + 2, 5, 11);
      ctx.fillStyle = "rgba(230,240,232,0.8)";
      ctx.fillRect(x, y - 10, 15, 3);
    }
  }
  [[60, 30], [w - 60, 30]].forEach(([x, y]) => { // 電解コンデンサ
    ctx.fillStyle = "#20304e";
    ctx.beginPath();
    ctx.arc(x, y, 17, 0, 7);
    ctx.fill();
    ctx.fillStyle = "#b9bec4";
    ctx.beginPath();
    ctx.arc(x, y, 12, 0, 7);
    ctx.fill();
  });
  ctx.fillStyle = "#e9e6da"; // 平たい線の差込口
  ctx.fillRect(w / 2 - 74, 16, 148, 26);
  ctx.fillRect(w / 2 - 74, h - 42, 148, 26);
  ctx.fillStyle = "#3a3a38";
  for (let x = w / 2 - 66; x < w / 2 + 66; x += 8) {
    ctx.fillRect(x, 24, 3, 10);
    ctx.fillRect(x, h - 34, 3, 10);
  }
  ctx.fillStyle = "#d7d2b0";
  [[12, 12], [w - 12, 12], [12, h - 12], [w - 12, h - 12]].forEach(([x, y]) => { ctx.beginPath(); ctx.arc(x, y, 8, 0, 7); ctx.fill(); });
}

function drawPowerSupply(ctx, w, h) {
  ctx.fillStyle = "#b9bec2";
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = "#2b2e31"; // 放熱の穴
  for (let y = 14; y < h - 8; y += 11) for (let x = 12 + (y % 2 ? 5 : 0); x < w * 0.55; x += 11) { ctx.beginPath(); ctx.arc(x, y, 3.4, 0, 7); ctx.fill(); }
  ctx.fillStyle = "#eef0ee";
  ctx.fillRect(w * 0.6, 14, w * 0.36, h * 0.48);
  text(ctx, 24, "電源部", w * 0.78, 34);
  text(ctx, 13, "AC100V", w * 0.78, 58);
  text(ctx, 13, "DC5V 30A", w * 0.78, 76);
  ctx.fillStyle = "#1d2023";
  ctx.fillRect(w * 0.6, h * 0.64, w * 0.36, h * 0.28);
  ctx.fillStyle = "#c8a24a";
  for (let i = 0; i < 6; i++) ctx.fillRect(w * 0.615 + i * 17, h * 0.70, 10, 22);
}

function drawController(ctx, w, h) {
  ctx.fillStyle = "#d8d6cb";
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = "#8a8a82";
  ctx.lineWidth = 3;
  ctx.strokeRect(2, 2, w - 4, h - 4);
  text(ctx, 24, "制御部", 62, 26);
  ["#cf2a22", "#2f9a47", "#2f9a47", "#d79a1c", "#55524a", "#55524a"].forEach((c, i) => { // 状態の灯
    ctx.fillStyle = "#2a2a28";
    ctx.beginPath(); ctx.arc(128 + i * 32, 26, 9, 0, 7); ctx.fill();
    ctx.fillStyle = c;
    ctx.beginPath(); ctx.arc(128 + i * 32, 26, 6, 0, 7); ctx.fill();
  });
  for (let i = 0; i < 4; i++) { // 差込みの基板の面板
    const x = 12 + i * 76;
    ctx.fillStyle = "#b9bcb8";
    ctx.fillRect(x, 48, 70, h - 60);
    ctx.fillStyle = "#26282a";
    ctx.fillRect(x + 12, 62, 46, 20);
    ctx.fillRect(x + 20, 92, 30, h - 120);
    ctx.fillStyle = "#e6e3d6";
    ctx.fillRect(x + 10, h - 24, 50, 9);
  }
}

/** 端子台。番号の札と、ねじの列 */
function drawTerminals(ctx, w, h) {
  ctx.fillStyle = "#24272a";
  ctx.fillRect(0, 0, w, h);
  const n = 20;
  const step = h / n;
  for (let i = 0; i < n; i++) {
    const y = i * step;
    ctx.fillStyle = "#3a3e42";
    ctx.fillRect(4, y + 1.5, w - 8, step - 3);
    [0.26, 0.74].forEach((k) => {
      ctx.fillStyle = "#c3c6c8";
      ctx.beginPath(); ctx.arc(w * k, y + step / 2, step * 0.30, 0, 7); ctx.fill();
      ctx.fillStyle = "#44484b";
      ctx.fillRect(w * k - step * 0.24, y + step / 2 - 1, step * 0.48, 2);
    });
    ctx.fillStyle = "#eceade";
    ctx.fillRect(w * 0.42, y + 2, w * 0.16, step - 4);
    text(ctx, step * 0.6, String(i + 1), w / 2, y + step / 2);
  }
}

function drawBreakers(ctx, w, h) {
  ctx.fillStyle = "#cfd0ca";
  ctx.fillRect(0, 0, w, h);
  const n = 4;
  for (let i = 0; i < n; i++) {
    const y = 6 + i * ((h - 12) / n);
    const bh = (h - 12) / n - 5;
    ctx.fillStyle = "#26292b";
    ctx.fillRect(8, y, w - 16, bh);
    ctx.fillStyle = "#e4e2d6";
    ctx.fillRect(w * 0.42, y + bh * 0.24, w * 0.2, bh * 0.52);
    ctx.fillStyle = i ? "#3f4346" : "#b72a22";
    ctx.fillRect(w * 0.64, y + bh * 0.34, w * 0.12, bh * 0.32);
    text(ctx, 13, ["NP", "20A", "20A", "10A"][i], w * 0.24, y + bh / 2, "#e9e7dc");
  }
}

/** 扉の裏に貼った結線図 */
function drawWiringDiagram(ctx, w, h) {
  ctx.fillStyle = "#efece0";
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = "#33363a";
  ctx.lineWidth = 2;
  ctx.strokeRect(12, 12, w - 24, h - 24);
  text(ctx, 26, "結 線 図", w / 2, 38);
  ctx.lineWidth = 1.4;
  const box = (x, y, bw, bh, name) => {
    ctx.strokeRect(x, y, bw, bh);
    if (name) text(ctx, 13, name, x + bw / 2, y + bh / 2, "#33363a");
  };
  box(36, 70, 70, 40, "電源部");
  box(w - 110, 70, 74, 40, "制御部");
  box(36, 150, 34, h - 220, "");
  for (let i = 0; i < 12; i++) {
    const y = 160 + i * ((h - 244) / 12);
    text(ctx, 10, String(i + 1), 53, y + 5, "#33363a");
    ctx.beginPath();
    ctx.moveTo(70, y + 5);
    ctx.lineTo(110 + (i % 4) * 16, y + 5);
    ctx.lineTo(110 + (i % 4) * 16, 130 + (i % 3) * 8);
    ctx.lineTo(w - 90 + (i % 5) * 9, 130 + (i % 3) * 8);
    ctx.stroke();
  }
  for (let i = 0; i < 4; i++) {
    box(w - 100, 180 + i * 48, 62, 32, "表示");
    ctx.beginPath();
    ctx.moveTo(w - 124, 130);
    ctx.lineTo(w - 124, 196 + i * 48);
    ctx.lineTo(w - 100, 196 + i * 48);
    ctx.stroke();
  }
  ctx.strokeRect(w - 150, h - 58, 130, 38); // 図面の枠
  text(ctx, 12, "遠見信号電機株式会社", w - 85, h - 46, "#33363a");
  text(ctx, 12, "平成12年2月", w - 85, h - 30, "#33363a");
}

/** 溝の切られた配線ダクト */
function drawDuct(ctx, w, h) {
  ctx.fillStyle = "#b4b7b8";
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = "#4b4f52";
  for (let y = 4; y < h; y += 10) {
    ctx.fillRect(0, y, 9, 4);
    ctx.fillRect(w - 9, y, 9, 4);
  }
}

const CELLS = {
  board: { at: [0, 0, 400, 460], draw: drawDriverBoard },
  supply: { at: [408, 0, 300, 150], draw: drawPowerSupply },
  control: { at: [408, 158, 320, 150], draw: drawController },
  breakers: { at: [408, 316, 150, 150], draw: drawBreakers },
  terminals: { at: [736, 0, 100, 440], draw: drawTerminals },
  duct: { at: [844, 0, 60, 300], draw: drawDuct },
  diagram: { at: [0, 468, 360, 480], draw: drawWiringDiagram },
};
const COLORS = {
  plate: "#a9b0b3", metal: "#b9bec2", dark: "#26292b", lampBack: "#2b2c2e", tag: "#f1efe4",
  red: "#b52a22", white: "#dcdcd4", black: "#1d1d1f", blue: "#2b56a0", yellow: "#d8ad24", green: "#2f8a46", tie: "#101012",
};
const WIRES = ["red", "white", "black", "blue", "yellow", "green"];

let atlas = null;
function getMaterial() {
  if (!atlas) {
    const { tex, uv } = createAtlas(1024, 1024, CELLS, COLORS);
    atlas = { uv, mat: new THREE.MeshStandardMaterial({ map: tex, roughness: 0.62, metalness: 0.08, side: THREE.DoubleSide }) };
  }
  return atlas;
}

/** 内部の機器。裏（-Z）から見る */
export function buildInterior() {
  const { uv, mat } = getMaterial();
  const kit = createKit(uv);
  const { housingW, housingH, housingCenterY: cy, lowerWinTopY, lowerWinH, upperBoxCenterY: topY, lampY } = DIM;
  const midY = lowerWinTopY - lowerWinH / 2;

  kit.box(housingW - 0.06, housingH - 0.06, 0.01, 0, cy, -0.07, "plate");

  // 表示の窓ごとの基板。上の継ぎ目の下を、配線ダクトが横に通る
  const winX = [0, 1, 2, 3].map((i) => DIM.lowerFaceLeftX + DIM.lowerWinPadX + i * (DIM.lowerWinW + DIM.lowerWinGap) + DIM.lowerWinW / 2);
  const ductY = lowerWinTopY + 0.03;
  const rand = makePrng(3003);
  /** 番号札を両端に付けた線の束 */
  const loom = (points, n, spread, r = 0.0032) => {
    for (let i = 0; i < n; i++) {
      const off = (i - (n - 1) / 2) * spread;
      const wire = points.map(([x, y, z, along], k) => [x + (along === "y" ? 0 : off), y + (along === "y" ? off : 0), z + Math.sin(i * 2.4 + k) * 0.004]);
      kit.tube(wire, r, WIRES[(i + (rand() * 2 | 0)) % WIRES.length], 12, 5);
      [[0, 1], [wire.length - 1, wire.length - 2]].forEach(([a, b]) => {
        const p = new THREE.Vector3(...wire[a]).lerp(new THREE.Vector3(...wire[b]), 0.22);
        const q = new THREE.Vector3(...wire[a]).lerp(new THREE.Vector3(...wire[b]), 0.50);
        if (p.distanceTo(q) < 0.06) kit.rod(p.toArray(), q.toArray(), r * 1.5, "tag", 6);
      });
    }
  };
  winX.forEach((x) => {
    kit.box(0.34, 0.39, 0.008, x, midY, -0.094, "board", { nz: "board" });
    [[-0.155, 0.18], [0.155, 0.18], [-0.155, -0.18], [0.155, -0.18]].forEach(([dx, dy]) => kit.rod([x + dx, midY + dy, -0.075], [x + dx, midY + dy, -0.101], 0.006, "metal", 6));
    for (let k = 0; k < 7; k++) kit.box(0.10, 0.003, 0.020, x + 0.08, midY + 0.13 + k * 0.0075 - 0.02, -0.108, "dark"); // 放熱板
    // 平たい線が、上のダクトから基板へ下りる
    kit.box(0.062, 0.11, 0.002, x, midY + 0.215, -0.116, "white");
    loom([[x - 0.12, ductY - 0.01, -0.118], [x - 0.125, midY + 0.15, -0.126], [x - 0.13, midY + 0.05, -0.118], [x - 0.13, midY - 0.02, -0.102]], 4, 0.009);
  });
  kit.box(1.84, 0.042, 0.045, 0, ductY, -0.098, "duct", { nz: "duct" });
  [-0.5, 0.5].forEach((k) => kit.box(0.036, 0.40, 0.04, (winX[1] + winX[2]) / 2 + k * (winX[2] - winX[0]), midY, -0.096, "duct"));

  // 上の段: 電源2台と制御部、左右は点滅灯の裏
  kit.box(0.30, 0.16, 0.07, -0.34, topY + 0.02, -0.11, "metal", { nz: "supply" });
  kit.box(0.30, 0.16, 0.07, 0.0, topY + 0.02, -0.11, "metal", { nz: "supply" });
  kit.box(0.34, 0.16, 0.075, 0.37, topY + 0.02, -0.112, "metal", { nz: "control" });
  [-0.34, 0, 0.30, 0.42].forEach((x, i) => loom([[x - 0.05, topY - 0.05, -0.146], [x - 0.055, topY - 0.09, -0.150], [x - 0.05, ductY + 0.03, -0.132], [x - 0.05, ductY, -0.118]], i < 2 ? 4 : 6, 0.009));
  [DIM.lampYellowX, DIM.lampRedX].forEach((x) => {
    const cup = new THREE.CylinderGeometry(0.125, 0.085, 0.085, 20).rotateX(Math.PI / 2);
    cup.translate(x, lampY, -0.118);
    kit.add(cup, "lampBack");
    kit.rod([x, lampY, -0.16], [x, lampY, -0.182], 0.03, "white", 14);
    loom([[x, lampY - 0.01, -0.182], [x - Math.sign(x) * 0.07, lampY - 0.10, -0.172], [x - Math.sign(x) * 0.10, ductY + 0.02, -0.12]], 2, 0.009, 0.004);
  });

  // 両脇: 端子台（外から入る線）と遮断器
  const sideX = housingW / 2 - 0.085;
  kit.box(0.092, 0.44, 0.032, -sideX, midY + 0.0, -0.092, "dark", { nz: "terminals" });
  kit.box(0.092, 0.22, 0.05, sideX, midY + 0.10, -0.10, "dark", { nz: "breakers" });
  kit.box(0.092, 0.20, 0.032, sideX, midY - 0.13, -0.092, "dark", { nz: "terminals" });
  for (let i = 0; i < 10; i++) {
    const y = midY + 0.20 - i * 0.042;
    loom([[-sideX + 0.024, y, -0.110, "y"], [-sideX + 0.050, y + 0.004, -0.128, "y"], [-sideX + 0.066, y + 0.03, -0.120, "y"]], 2, 0.011, 0.0028);
  }
  // 端子台から上のダクトへ。結束バンドでまとめた太い束
  loom([[-sideX + 0.062, midY - 0.20, -0.126], [-sideX + 0.066, midY, -0.130], [-sideX + 0.07, midY + 0.18, -0.128], [-sideX + 0.13, ductY, -0.122]], 7, 0.0075);
  loom([[sideX - 0.062, midY - 0.20, -0.126], [sideX - 0.066, midY, -0.130], [sideX - 0.07, midY + 0.18, -0.128], [sideX - 0.13, ductY, -0.122]], 5, 0.0075);
  [-1, 1].forEach((s) => [-0.13, -0.02, 0.10].forEach((dy) => kit.box(0.058, 0.006, 0.016, s * (sideX - 0.066), midY + dy, -0.130, "tie")));

  const mesh = kit.build(mat, "Internal_Electronics_Mesh");
  mesh.receiveShadow = true;
  return mesh;
}

/** 扉の裏に貼る結線図と、書類を入れる受け。扉の内側の面（+Z）に付く */
export function buildDoorPapers() {
  const { uv, mat } = getMaterial();
  const kit = createKit(uv);
  kit.sheet(0.27, 0.36, 0, 0.16, 0.002, "diagram");
  kit.box(0.30, 0.20, 0.012, 0, -0.17, 0.008, "metal");
  kit.box(0.24, 0.05, 0.004, 0, -0.06, 0.008, "tag");
  const mesh = kit.build(mat, "Door_Papers");
  mesh.receiveShadow = true;
  return mesh;
}
