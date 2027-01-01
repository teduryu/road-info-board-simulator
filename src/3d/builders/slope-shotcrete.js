/**
 * 坑口の右の切土斜面のモルタル吹付け（1970年の開通のときの姿）
 *
 * 地形と同じ格子の上に薄く重ねるので、斜面のでこぼこにそのまま沿う。上と端の縁は、絵の透明な所で不ぞろいに切る。
 */

import * as THREE from "three";
import { makePrng } from "../utils/random.js";

const SPAN_Z = 15; // 模様が一回りする長さ
const SPAN_UP = 10; // 斜面に沿った長さ
const LIFT = 0.07;

function createMortarTexture() {
  const S = 1024;
  const c = document.createElement("canvas");
  c.width = S;
  c.height = S;
  const ctx = c.getContext("2d");
  const rand = makePrng(7015);
  // 横が道の方向、縦が斜面（上の端が斜面の上）
  const M = S / SPAN_UP;

  ctx.fillStyle = "#86837a";
  ctx.fillRect(0, 0, S, S);
  const wrapX = (draw) => [-S, 0, S].forEach((dx) => {
    ctx.save();
    ctx.translate(dx, 0);
    draw();
    ctx.restore();
  });
  const blob = (x, y, r, rgb, a) => wrapX(() => {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(${rgb},${a})`);
    g.addColorStop(1, `rgba(${rgb},0)`);
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  });
  for (let i = 0; i < 260; i++) blob(rand() * S, rand() * S, 20 + rand() * 90, rand() < 0.55 ? "52,49,42" : "164,160,148", 0.06 + rand() * 0.12);
  for (let i = 0; i < 24000; i++) {
    const v = 74 + rand() * 92;
    ctx.fillStyle = `rgba(${v | 0},${(v - 3) | 0},${(v - 11) | 0},0.34)`;
    ctx.fillRect(rand() * S, rand() * S, 1 + rand() * 3, 1 + rand() * 3);
  }

  // 上から流れた黒い筋
  for (let i = 0; i < 150; i++) {
    const x = rand() * S;
    const y0 = rand() * S * 0.5;
    const len = S * (0.2 + rand() * 0.6);
    const w = 3 + rand() * 20;
    const a = 0.06 + rand() * 0.2;
    const g = ctx.createLinearGradient(0, y0, 0, y0 + len);
    g.addColorStop(0, "rgba(26,25,20,0)");
    g.addColorStop(0.15, `rgba(26,25,20,${a})`);
    g.addColorStop(1, "rgba(26,25,20,0)");
    ctx.fillStyle = g;
    ctx.fillRect(x - w / 2, y0, w, len);
  }
  // 日陰と割れ目の苔
  for (let i = 0; i < 46; i++) blob(rand() * S, S * (0.35 + rand() * 0.65), 12 + rand() * 46, "62,74,42", 0.10 + rand() * 0.18);

  // ひび割れ。枝分かれし、古いものは白くにじむ
  const crack = (x, y, ang, len, lw, white) => {
    const pts = [[x, y]];
    let a = ang;
    for (let d = 0; d < len; d += 9) {
      a += (rand() - 0.5) * 0.7;
      a += (ang - a) * 0.15;
      x += Math.cos(a) * 9;
      y += Math.sin(a) * 9;
      pts.push([x, y]);
      if (lw > 1.2 && rand() < 0.07) crack(x, y, a + (rand() < 0.5 ? -1 : 1) * (0.5 + rand() * 0.6), len * 0.3, lw * 0.6, false);
    }
    const line = (style, width, dx = 0) => {
      ctx.strokeStyle = style;
      ctx.lineWidth = width;
      ctx.beginPath();
      pts.forEach(([px, py], i) => (i ? ctx.lineTo(px + dx, py) : ctx.moveTo(px + dx, py)));
      ctx.stroke();
    };
    wrapX(() => {
      if (white) line("rgba(196,192,178,0.42)", lw + 6, 0);
      line("rgba(24,22,17,0.85)", lw);
    });
  };
  for (let i = 0; i < 9; i++) crack(rand() * S, S * (0.1 + rand() * 0.5), rand() < 0.5 ? 0.1 : 1.35, 260 + rand() * 380, 1.4 + rand() * 1.4, rand() < 0.5);

  // 剥がれて地山の見える所
  for (const [u, v, r] of [[0.28, 0.24, 30], [0.79, 0.44, 22]]) {
    wrapX(() => {
      ctx.beginPath();
      for (let k = 0; k < 14; k++) {
        const t = (k / 14) * Math.PI * 2;
        const q = r * (0.65 + 0.5 * Math.abs(Math.sin(k * 2.7)));
        ctx.lineTo(u * S + Math.cos(t) * q * 1.3, v * S + Math.sin(t) * q);
      }
      ctx.closePath();
      ctx.fillStyle = "#4a4132";
      ctx.fill();
      ctx.strokeStyle = "rgba(20,18,14,0.8)";
      ctx.lineWidth = 2.5;
      ctx.stroke();
    });
  }

  // 水抜き穴と、その下の染み。約2.2mおきの千鳥
  const cols = 7;
  for (let row = 0; row < 3; row++) {
    for (let k = 0; k < cols; k++) {
      const x = ((k + (row % 2) * 0.5 + 0.25) / cols) * S;
      const y = (2.6 + row * 2.4) * M;
      const g = ctx.createLinearGradient(0, y, 0, y + 1.5 * M);
      g.addColorStop(0, "rgba(30,28,18,0.6)");
      g.addColorStop(1, "rgba(30,34,18,0)");
      ctx.fillStyle = g;
      ctx.fillRect(x - 4, y, 8, 1.5 * M);
      ctx.fillStyle = "#14130f";
      ctx.beginPath();
      ctx.ellipse(x, y, 3.6, 4.6, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // 上の縁は、土をかぶって不ぞろいに終わる
  ctx.globalCompositeOperation = "destination-out";
  ctx.beginPath();
  ctx.moveTo(-2, -2);
  for (let x = 0; x <= S; x += 8) {
    const t = (x / S) * Math.PI * 2;
    ctx.lineTo(x, 70 + 26 * Math.sin(t * 2 + 1) + 16 * Math.sin(t * 5) + 9 * Math.sin(t * 13 + 2));
  }
  ctx.lineTo(S + 2, -2);
  ctx.closePath();
  ctx.fill();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.anisotropy = 8;
  return tex;
}

/**
 * @param {number[]} xs 地形の格子の、道路の中心線からの距離
 * @param {number[]} zs 地形の格子の奥行き
 * @param {number} wallEnd 擁壁の高さが下がり始める所
 */
export function buildShotcreteSlope({ xs, zs, roadCx, portalZ, wallEnd, sampleH }) {
  const colsX = xs.filter((d) => d > 6.0 && d < 15.5);
  const rowsZ = zs.filter((z) => z > portalZ - 1 && z < wallEnd - 0.5);
  const pos = [];
  const uv = [];
  const idx = [];
  rowsZ.forEach((z, iz) => {
    // 道の側の端は、斜面の低い方へ絞る
    const endLift = Math.max(0, z - (wallEnd - 8)) * 1.25;
    colsX.forEach((d) => {
      const y = sampleH(roadCx + d, z);
      pos.push(roadCx + d - 0.02, y + LIFT, z);
      uv.push(z / SPAN_Z, ((d - colsX[0]) * 1.28 + endLift) / SPAN_UP);
    });
    if (iz === rowsZ.length - 1) return;
    for (let ix = 0; ix < colsX.length - 1; ix++) {
      const a = iz * colsX.length + ix;
      const b = a + colsX.length;
      // 地形（PlaneGeometry）と同じ向きの対角線で割る
      idx.push(a, b, a + 1, b, b + 1, a + 1);
    }
  });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  const map = createMortarTexture();
  const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 1.2, alphaTest: 0.5, roughness: 0.96 }));
  mesh.name = "Shotcrete_Slope_1970";
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}
