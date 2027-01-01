/**
 * 1999年の点検の跡
 *
 * 1999年（平成11年）に、全国の道路トンネルで覆工の緊急点検があった。ハンマーでたたいて浮きを探し、
 * 怪しい所を囲んで番号を書き、浮いた所は落として、危ない所はモルタルで埋めた。印の書き方と位置は推定。
 */

import * as THREE from "three";
import { FUDE } from "../../data/sign-outlines-3d.js";
import { fillSignText } from "../canvas-text.js";
import { makePrng } from "../utils/random.js";

const S = 1024;
const CELL = 256;
/** 絵の1マスの実寸[m] */
const MARK_SIZE = 1.3;
const SPAN = 10.5; // 覆工の継ぎ目の間隔（tunnel-surfaces.js）

const CHALK = "rgba(238,236,226,0.86)";
const SPRAY = "rgba(236,214,120,0.86)";

/** マスの中に描くもの。(0,0)-(256,256)。上が天井の側 */
function drawCells(ctx, rand) {
  const cell = (i, draw) => {
    ctx.save();
    ctx.beginPath();
    ctx.rect((i % 4) * CELL + 2, Math.floor(i / 4) * CELL + 2, CELL - 4, CELL - 4);
    ctx.clip();
    ctx.translate((i % 4) * CELL, Math.floor(i / 4) * CELL);
    draw();
    ctx.restore();
  };
  const text = (size, str, x, y, color = CHALK) => {
    ctx.fillStyle = color;
    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
    fillSignText(ctx, FUDE, size, str, x, y);
  };
  /** 手で描いた、ゆがんだ輪 */
  const loop = (cx, cy, rx, ry, color, lw, turns = 1.12) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = lw;
    ctx.beginPath();
    const ph = rand() * 6;
    for (let a = 0; a <= Math.PI * 2 * turns; a += 0.14) {
      const k = 1 + 0.07 * Math.sin(a * 2 + ph) + 0.05 * Math.sin(a * 3.3);
      const [x, y] = [cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k];
      if (a) ctx.lineTo(x, y);
      else ctx.moveTo(x, y);
    }
    ctx.stroke();
  };
  const hatch = (x, y, w, h, color) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.4;
    for (let d = 14; d < w + h; d += 20) {
      ctx.beginPath();
      ctx.moveTo(x + Math.min(d, w), y + Math.max(0, d - w));
      ctx.lineTo(x + Math.max(0, d - h), y + Math.min(d, h));
      ctx.stroke();
    }
  };
  /** 浮いたコンクリートを落とした、浅くて荒い窪み */
  const chisel = (cx, cy, r) => {
    const edge = Array.from({ length: 22 }, (_, i) => {
      const a = (i / 22) * Math.PI * 2;
      const q = r * (0.72 + rand() * 0.5);
      return [cx + Math.cos(a) * q * 1.25, cy + Math.sin(a) * q * 0.85];
    });
    ctx.save();
    ctx.beginPath();
    edge.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.closePath();
    ctx.fillStyle = "rgba(168,160,142,0.95)"; // 割れた面は煤がなく明るい
    ctx.fill();
    ctx.clip();
    for (let i = 0; i < 520; i++) {
      const v = (86 + rand() * 130) | 0;
      ctx.fillStyle = `rgba(${v},${v - 6},${v - 20},0.7)`;
      ctx.beginPath();
      ctx.ellipse(cx + (rand() - 0.5) * r * 3, cy + (rand() - 0.5) * r * 2.2, 1.5 + rand() * 6, 1.5 + rand() * 4, rand() * 3, 0, 6.3);
      ctx.fill();
    }
    ctx.restore();
    // 上の縁は影になる
    ctx.strokeStyle = "rgba(18,16,13,0.85)";
    ctx.lineWidth = 4;
    ctx.beginPath();
    edge.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.closePath();
    ctx.stroke();
  };
  /** 埋めたばかりのモルタル。まわりの煤けた壁より明るく、こての跡がある */
  const mortar = (x, y, w, h) => {
    ctx.fillStyle = "rgba(188,186,176,0.97)";
    ctx.beginPath();
    ctx.moveTo(x, y + 4);
    ctx.lineTo(x + w * 0.5, y);
    ctx.lineTo(x + w, y + 6);
    ctx.lineTo(x + w - 4, y + h);
    ctx.lineTo(x + 5, y + h - 5);
    ctx.closePath();
    ctx.fill();
    ctx.save();
    ctx.clip();
    for (let i = 0; i < 34; i++) {
      ctx.strokeStyle = `rgba(${rand() < 0.5 ? "150,148,138" : "214,212,203"},0.4)`;
      ctx.lineWidth = 2 + rand() * 6;
      ctx.beginPath();
      ctx.arc(x + rand() * w, y + h * (1 + rand()), h * (0.5 + rand()), Math.PI * 1.2, Math.PI * 1.8);
      ctx.stroke();
    }
    ctx.restore();
  };

  cell(0, () => { loop(104, 132, 74, 58, CHALK, 5); text(50, "浮き", 66, 148); text(38, "3-1", 176, 74); });
  cell(1, () => { loop(128, 140, 92, 52, SPRAY, 7); hatch(72, 108, 112, 66, SPRAY); text(38, "0.4×0.6", 52, 62); });
  cell(2, () => {
    // ひびに沿ってなぞった線と、幅を測った所の印
    ctx.strokeStyle = CHALK;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    const pts = Array.from({ length: 12 }, (_, i) => [18 + i * 20, 168 - i * 5 + (rand() - 0.5) * 22]);
    pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.stroke();
    pts.filter((_, i) => i % 4 === 1).forEach(([x, y]) => { ctx.beginPath(); ctx.moveTo(x - 3, y - 20); ctx.lineTo(x + 3, y + 20); ctx.stroke(); });
    text(42, "C-7", 30, 86);
    text(34, "0.5", 168, 84);
  });
  cell(3, () => {
    text(54, "漏水", 62, 96);
    ctx.strokeStyle = CHALK;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(118, 116); ctx.lineTo(120, 206); ctx.moveTo(96, 180); ctx.lineTo(120, 208); ctx.lineTo(146, 180);
    ctx.stroke();
  });
  cell(4, () => chisel(128, 132, 76));
  cell(5, () => { loop(128, 136, 100, 78, SPRAY, 6); chisel(128, 138, 54); text(36, "4-2", 34, 48); });
  cell(6, () => mortar(38, 62, 180, 128));
  cell(7, () => { mortar(62, 84, 136, 104); text(38, "H11", 88, 62); });
  // 下の半分は、継ぎ目ごとの番号（256×128 が8つ）と、外した設備の跡
  for (let i = 0; i < 8; i++) {
    ctx.save();
    ctx.translate((i % 4) * CELL, 512 + Math.floor(i / 4) * 128);
    ctx.fillStyle = "rgba(206,203,190,0.72)";
    ctx.fillRect(52, 26, 152, 78); // 白く塗った下地
    text(62, `S-${i + 1}`, 66, 88, "rgba(24,22,20,0.9)");
    ctx.restore();
  }
  ctx.save();
  ctx.translate(0, 768);
  ctx.fillStyle = "rgba(206,206,194,0.5)"; // 箱に隠れて汚れなかったタイル
  ctx.fillRect(56, 30, 144, 190);
  ctx.strokeStyle = "rgba(26,23,19,0.6)";
  ctx.lineWidth = 3;
  ctx.strokeRect(56, 30, 144, 190);
  [[72, 46], [184, 46], [72, 204], [184, 204]].forEach(([x, y]) => {
    const g = ctx.createLinearGradient(0, y, 0, y + 50);
    g.addColorStop(0, "rgba(92,44,20,0.75)");
    g.addColorStop(1, "rgba(92,44,20,0)");
    ctx.fillStyle = g;
    ctx.fillRect(x - 4, y, 8, 50);
    ctx.fillStyle = "#14110e";
    ctx.beginPath();
    ctx.arc(x, y, 6, 0, 6.3);
    ctx.fill();
  });
  ctx.restore();
}

function createMarksTexture() {
  const c = document.createElement("canvas");
  c.width = S;
  c.height = S;
  const ctx = c.getContext("2d");
  const rand = makePrng(1999);
  drawCells(ctx, rand);
  // チョークのかすれ
  ctx.globalCompositeOperation = "destination-out";
  for (let i = 0; i < 9000; i++) {
    ctx.fillStyle = `rgba(0,0,0,${(rand() * 0.5).toFixed(2)})`;
    ctx.fillRect(rand() * S, rand() * S, 1 + rand() * 2, 1 + rand() * 2);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

// [絵の番号, 壁の側, 足元から断面に沿った長さの中心, 坑口からの奥行き, 大きさの倍率]
const MARKS = [
  [0, -1, 3.7, 5.6, 1], [2, 1, 4.3, 4.7, 1], [6, -1, 4.9, 13.4, 1.1], [1, 1, 3.5, 9.2, 0.95],
  [4, 1, 4.6, 15.2, 0.9], [3, -1, 3.3, 18.2, 0.9], [7, 1, 3.6, 19.3, 1], [5, -1, 4.4, 23.0, 1.1],
  [2, -1, 5.4, 9.6, 1.1], [0, 1, 5.3, 24.4, 1], [1, -1, 3.4, 28.6, 1], [6, 1, 4.1, 31.6, 1.2],
  [3, 1, 3.2, 36.4, 0.9], [7, -1, 3.9, 38.2, 1], [4, -1, 4.8, 45.0, 1], [0, 1, 3.6, 48.0, 1],
  [5, 1, 4.5, 58.0, 1.1], [1, -1, 3.8, 62.5, 1], [6, -1, 4.2, 74.0, 1.2], [0, -1, 3.5, 88.0, 1],
];

/**
 * @param {THREE.Vector2[]} archPts 坑内の断面（左の足元から右の足元まで）。覆工と同じ点を渡す
 * @returns {THREE.Mesh} 坑口の中心を原点とした形
 */
export function buildInspectionMarks(archPts) {
  const along = [0];
  for (let i = 1; i < archPts.length; i++) along.push(along[i - 1] + archPts[i].distanceTo(archPts[i - 1]));
  const pointAt = (s) => {
    const i = Math.min(along.length - 2, along.findLastIndex((a) => a <= s));
    return archPts[i].clone().lerp(archPts[i + 1], (s - along[i]) / (along[i + 1] - along[i]));
  };

  const pos = [];
  const uv = [];
  const idx = [];
  /** 壁に沿って曲げた四角。[u0, v0, u1, v1] は絵の中の左上と右下（px） */
  const patch = (side, s, depth, w, h, [u0, v0, u1, v1], inset) => {
    const ROWS = 6;
    const base = pos.length / 3;
    for (let r = 0; r <= ROWS; r++) {
      const k = r / ROWS;
      const p = pointAt(s - h / 2 + k * h);
      const inward = new THREE.Vector2(-p.x, p.y > 2.3 ? 2.3 - p.y : 0).normalize().multiplyScalar(inset);
      // 左の壁は奥が右手、右の壁は手前が右手になる
      [-1, 1].forEach((e) => {
        pos.push(-side * (p.x + inward.x), p.y + inward.y, -(depth - side * e * w / 2));
        uv.push((e < 0 ? u0 : u1) / S, 1 - (v1 + (v0 - v1) * k) / S);
      });
      if (r === ROWS) break;
      const a = base + r * 2;
      idx.push(a, a + 1, a + 2, a + 2, a + 1, a + 3);
    }
  };

  MARKS.forEach(([cell, side, s, depth, scale]) => {
    const [cx, cy] = [(cell % 4) * CELL, Math.floor(cell / 4) * CELL];
    const size = MARK_SIZE * scale;
    patch(side, s, depth, size, size, [cx, cy, cx + CELL, cy + CELL], 0.014);
  });
  for (let i = 0; i < 8; i++) {
    const [cx, cy] = [(i % 4) * CELL, 512 + Math.floor(i / 4) * 128];
    [-1, 1].forEach((side) => patch(side, 2.85, i * SPAN + 1.6, 0.92, 0.46, [cx, cy, cx + CELL, cy + 128], 0.014));
  }
  // タイルの壁に残る、開通のときの通報箱を外した跡
  [[-1, 5.2], [1, 20.8]].forEach(([side, depth]) => patch(side, 1.32, depth, 0.62, 0.62, [0, 768, 256, 1024], 0.045));

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({
    map: createMarksTexture(), transparent: true, depthWrite: false, roughness: 0.95, polygonOffset: true, polygonOffsetFactor: -2, side: THREE.DoubleSide,
  }));
  mesh.name = "Inspection_Marks_1999";
  return mesh;
}
