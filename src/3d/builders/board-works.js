/**
 * 表示板を取り付けた工事の跡（2000年3月）
 *
 * 30年たった道の中で、表示板の足元と電線を通した所だけが新しい。道路を横切る切り跡、電線の点検口のふた、
 * 歩道を切って埋め戻した帯、基礎のまわりの掘り返した土を作る。位置と大きさは推定。
 */

import * as THREE from "three";
import { BORE, PORTAL_Z, WALK_END_Z } from "../layout.js";
import { makePrng } from "../utils/random.js";

/** 道路を横切って電線を埋めた所 */
const CROSSING_Z = 0.62;
/** 表示板から坑口まで電線を埋めた所の、道路の中心からの距離 */
export const CABLE_LINE = 4.86;
/** 掘り返した土が残る範囲（表示板のある側だけ） */
export const DISTURBED = { z0: -6.6, z1: 6.0 };

const S = 1024;
/** 1枚の絵の中の場所 [x, y, 幅, 高さ] */
const CELL = {
  crossing: [0, 0, 1024, 128],
  cover: [0, 132, 256, 256],
  strip: [260, 132, 96, 768],
};

function createWorksTexture() {
  const c = document.createElement("canvas");
  c.width = S;
  c.height = S;
  const ctx = c.getContext("2d");
  const rand = makePrng(2000);
  const speckle = ([x, y, w, h], n, lo, hi, a) => {
    for (let i = 0; i < n; i++) {
      const v = (lo + rand() * (hi - lo)) | 0;
      ctx.fillStyle = `rgba(${v},${v},${v - 2},${a})`;
      ctx.fillRect(x + rand() * (w - 2), y + rand() * (h - 2), 1 + rand() * 1.6, 1 + rand() * 1.6);
    }
  };

  // 切って埋め直した舗装。真新しい黒いアスファルトと、まっすぐな切り口、塗り直した線
  {
    const [x, y, w, h] = CELL.crossing;
    ctx.fillStyle = "#1b1b1d";
    ctx.fillRect(x, y, w, h);
    speckle(CELL.crossing, 9000, 14, 52, 0.7);
    ctx.fillStyle = "#08080a";
    ctx.fillRect(x, y, w, 7); // 切り口に塗った目地材
    ctx.fillRect(x, y + h - 7, w, 7);
    const X = (m) => x + ((m - CROSSING_X0) / (CROSSING_X1 - CROSSING_X0)) * w;
    const line = (at, color) => {
      ctx.fillStyle = color;
      ctx.fillRect(X(at - 0.075), y + 2, X(0.15) - X(0), h - 4);
    };
    ctx.fillStyle = "#c4c3bd"; // 打ち直した街渠
    ctx.fillRect(x, y, X(-0.80) - x, h);
    line(-0.72, "#f2f4f5");
    line(6.28, "#f2f4f5");
    line(BORE.cx, "#f0a416");
  }

  // 点検口。新しいコンクリートの枠に、めっきの光る縞鋼板のふた
  {
    const [x, y, w, h] = CELL.cover;
    ctx.fillStyle = "#cfcec8";
    ctx.fillRect(x, y, w, h);
    speckle(CELL.cover, 2600, 176, 226, 0.5);
    ctx.fillStyle = "#33373a";
    ctx.fillRect(x + 32, y + 32, w - 64, h - 64);
    ctx.fillStyle = "#aeb6bc";
    ctx.fillRect(x + 37, y + 37, w - 74, h - 74);
    ctx.lineWidth = 3;
    for (let j = 0; j < 15; j++) {
      for (let i = 0; i < 15; i++) {
        const px = x + 47 + i * 11.6;
        const py = y + 47 + j * 11.6;
        const d = (i + j) % 2 ? 3.4 : -3.4;
        ctx.strokeStyle = "#dfe5e9";
        ctx.beginPath();
        ctx.moveTo(px - 3.4, py - d);
        ctx.lineTo(px + 3.4, py + d);
        ctx.stroke();
      }
    }
    ctx.fillStyle = "#4a5054";
    [[56, 128], [200, 128]].forEach(([dx, dy]) => ctx.fillRect(x + dx - 8, y + dy - 4, 16, 8)); // 手掛け
  }

  // 歩道を切って電線を埋め、コンクリートで戻した帯
  {
    const [x, y, w, h] = CELL.strip;
    ctx.fillStyle = "#b3b2ab";
    ctx.fillRect(x, y, w, h);
    speckle(CELL.strip, 5200, 146, 200, 0.45);
    ctx.fillStyle = "#5c5b55";
    ctx.fillRect(x, y, 3, h);
    ctx.fillRect(x + w - 3, y, 3, h);
    ctx.fillRect(x, y, w, 3);
    for (let i = 0; i < 90; i++) { // こての跡
      ctx.fillStyle = `rgba(${rand() < 0.5 ? "150,149,142" : "224,223,217"},0.22)`;
      ctx.fillRect(x + 4, y + rand() * h, w - 8, 1 + rand() * 3);
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

const CROSSING_X0 = -0.96;
const CROSSING_X1 = 6.52;

/** 舗装と歩道の上の新しい所。1枚の絵と1つの形にまとめて描く */
export function buildBoardWorks() {
  const pos = [];
  const uv = [];
  const idx = [];
  /** 上から見た四角。x0 が絵の左、z1（手前）が絵の下 */
  const quad = ([cx, cy, cw, ch], x0, x1, z0, z1, y) => {
    const a = pos.length / 3;
    pos.push(x0, y, z0, x1, y, z0, x1, y, z1, x0, y, z1);
    const [u0, u1, v0, v1] = [cx / S, (cx + cw) / S, 1 - cy / S, 1 - (cy + ch) / S];
    uv.push(u0, v0, u1, v0, u1, v1, u0, v1);
    idx.push(a, a + 3, a + 1, a + 1, a + 3, a + 2);
  };

  quad(CELL.crossing, CROSSING_X0, CROSSING_X1, CROSSING_Z - 0.36, CROSSING_Z + 0.36, 0.0095);
  const lineX = BORE.cx - CABLE_LINE;
  [-3.4, -33, WALK_END_Z + 1.2, PORTAL_Z + 1.3].forEach((z) => {
    quad(CELL.cover, lineX - 0.42, lineX + 0.42, z - 0.42, z + 0.42, 0.158);
  });
  for (let z = PORTAL_Z + 1.8; z < WALK_END_Z - 2; z += 4) {
    quad(CELL.strip, lineX - 0.19, lineX + 0.19, z, Math.min(z + 4, WALK_END_Z - 1.7), 0.1435);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({
    map: createWorksTexture(), roughness: 0.82, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -4,
  }));
  mesh.name = "Board_Works";
  mesh.receiveShadow = true;
  return mesh;
}

/** 基礎のまわりの、掘り返して踏み固めた土。横が道の側から外へ、縦が道の方向 */
export function createDisturbedSoilTexture() {
  const W = 256;
  const H = 1536;
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const ctx = c.getContext("2d");
  const rand = makePrng(316);
  const mid = H * 0.5;

  const blob = (x, y, rx, ry, rgb, a) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(rx, ry);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
    g.addColorStop(0, `rgba(${rgb},${a})`);
    g.addColorStop(0.55, `rgba(${rgb},${a * 0.72})`);
    g.addColorStop(1, `rgba(${rgb},0)`);
    ctx.fillStyle = g;
    ctx.fillRect(-1, -1, 2, 2);
    ctx.restore();
  };
  for (let i = 0; i < 120; i++) {
    const k = (rand() + rand() + rand()) / 3 - 0.5;
    blob(W * (0.25 + rand() * 0.8), mid + k * H * 1.15, 40 + rand() * 60, 60 + rand() * 120, rand() < 0.6 ? "118,97,70" : "92,75,53", 0.55);
  }
  // 土くれと、敷いた砕石
  for (let i = 0; i < 5200; i++) {
    const k = (rand() + rand()) / 2 - 0.5;
    const y = mid + k * H * 0.86;
    const stone = Math.abs(y - mid) < H * 0.13 && rand() < 0.7;
    const v = stone ? 168 + rand() * 70 : 74 + rand() * 90;
    ctx.fillStyle = stone ? `rgba(${v | 0},${v | 0},${(v - 6) | 0},0.9)` : `rgba(${v | 0},${(v * 0.82) | 0},${(v * 0.58) | 0},0.55)`;
    const r = stone ? 1.4 + rand() * 3 : 1 + rand() * 2.4;
    ctx.fillRect(rand() * W, y, r, r);
  }
  // 車のわだちと、靴の跡
  for (const x of [W * 0.30, W * 0.62]) {
    for (let y = H * 0.14; y < H * 0.86; y += 9) {
      const edge = Math.min(1, Math.min(y - H * 0.14, H * 0.86 - y) / 160) * (0.35 + 0.65 * rand());
      const px = x + Math.sin(y * 0.006) * 9;
      ctx.fillStyle = `rgba(50,40,27,${0.20 * edge})`;
      ctx.fillRect(px - 2, y, 34, 9);
      ctx.fillStyle = `rgba(46,36,24,${0.26 * edge})`;
      ctx.fillRect(px + rand() * 4, y + 1, 12, 4);
      ctx.fillRect(px + 17 + rand() * 4, y + 5, 12, 4);
    }
  }
  for (let i = 0; i < 90; i++) {
    const y = mid + (rand() - 0.5) * H * 0.5;
    ctx.save();
    ctx.translate(rand() * W, y);
    ctx.rotate(rand() * 6.28);
    ctx.fillStyle = "rgba(60,46,30,0.45)";
    ctx.beginPath();
    ctx.ellipse(0, 0, 6, 15, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  // こぼれて固まったコンクリート
  for (let i = 0; i < 26; i++) blob(rand() * W, mid + (rand() - 0.5) * H * 0.2, 3 + rand() * 9, 3 + rand() * 9, "214,212,204", 0.9);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}
