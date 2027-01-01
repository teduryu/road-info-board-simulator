/**
 * 道の端。1970年の山の国道らしく、狭い路肩と側溝だけにし、歩道は坑口の近くにだけ残す
 *
 * 柵や標識、照明柱は、どちらの区間でも高さ SHOULDER_Y の面に立つ。
 */

import * as THREE from "three";
import { BORE, PORTAL_Z, ROAD_START_Z, WALK_END_Z } from "../layout.js";
import { createConcreteSlabPBR, createCurbBlockPBR } from "./surroundings-pbr.js";
import { makePrng } from "../utils/random.js";

const SHOULDER_Y = 0.14;
const WALK_LEN = WALK_END_Z - PORTAL_Z;
/** 縁石を下げて、歩道のない区間へすり付ける長さ */
const RAMP = 1.6;

/** コンクリートの側溝の蓋（長さ50cm、両端に手掛けの切り欠き）。右端が壁や土の側 */
export function createGutterLidTexture() {
  const w = 96;
  const h = 160;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#7d7d76";
  ctx.fillRect(0, 0, w, h);
  const rand = makePrng(2207);
  for (let i = 0; i < 1400; i++) {
    const v = (96 + rand() * 50) | 0;
    ctx.fillStyle = `rgba(${v},${v},${v - 6},0.5)`;
    ctx.fillRect(rand() * w, rand() * h, 1 + rand() * 2, 1 + rand() * 2);
  }
  // 山側から寄った土の汚れ
  const dirt = ctx.createLinearGradient(w * 0.35, 0, w, 0);
  dirt.addColorStop(0, "rgba(58,50,36,0)");
  dirt.addColorStop(1, "rgba(58,50,36,0.55)");
  ctx.fillStyle = dirt;
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = "#23221e";
  ctx.fillRect(0, 0, w, 3); // 蓋の継ぎ目
  ctx.fillRect(0, 0, 3, h); // 側溝の縁
  ctx.fillRect(w - 3, 0, 3, h);
  ctx.fillRect(w * 0.32, 0, w * 0.36, 7); // 手掛け
  ctx.fillRect(w * 0.32, h - 5, w * 0.36, 5);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 4;
  return tex;
}

/** 側溝の蓋の列 */
export function buildGutterLids(x, y, width, zStart, zEnd, sideSign, mat) {
  const len = zEnd - zStart;
  const geo = new THREE.PlaneGeometry(width, len, 1, Math.max(1, Math.round(len / 4)));
  const uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, sideSign > 0 ? uv.getX(i) : 1 - uv.getX(i), uv.getY(i) * (len / 0.5));
  const lids = new THREE.Mesh(geo, mat);
  lids.rotation.x = -Math.PI / 2;
  lids.position.set(x, y, (zStart + zEnd) / 2);
  lids.receiveShadow = true;
  return lids;
}

/** 坑口の近くの歩道と縁石。道の側の端は、縁石を下げてすり付ける */
function buildPortalWalks() {
  const g = new THREE.Group();
  const slab = createConcreteSlabPBR(1, Math.round(WALK_LEN / 2.08));
  const walkMat = new THREE.MeshStandardMaterial({ map: slab.map, normalMap: slab.normalMap, normalScale: new THREE.Vector2(0.75, 0.75), roughness: 0.88 });
  const block = createCurbBlockPBR(Math.round(WALK_LEN / 0.605));
  const curbMat = new THREE.MeshStandardMaterial({ map: block.map, normalMap: block.normalMap, normalScale: new THREE.Vector2(0.85, 0.85), roughness: 0.86 });

  const addBox = (width, dx, side, mat, lift) => {
    const geo = new THREE.BoxGeometry(width, SHOULDER_Y + lift, WALK_LEN, 1, 1, 24);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const toEnd = WALK_LEN / 2 - pos.getZ(i);
      // 刻みの位置が傾斜の始まりと合うよう、端から2つ目の刻みを RAMP の位置へ寄せる
      if (toEnd > 0.01 && toEnd < WALK_LEN / 24 + 0.01) pos.setZ(i, WALK_LEN / 2 - RAMP);
      if (pos.getY(i) > 0 && toEnd < 0.01 && dx < 4) pos.setY(i, 0.015 - (SHOULDER_Y + lift) / 2);
    }
    geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, mat);
    m.position.set(BORE.cx + side * dx, (SHOULDER_Y + lift) / 2, PORTAL_Z + WALK_LEN / 2);
    m.receiveShadow = true;
    g.add(m);
  };
  [-1, 1].forEach((side) => {
    addBox(1.56, 4.52, side, walkMat, 0);
    addBox(0.18, 3.74, side, curbMat, 0.002);
  });
  return g;
}

function createGravelTexture() {
  const size = 256;
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const ctx = c.getContext("2d");
  const rand = makePrng(7321);
  ctx.fillStyle = "#b9b5aa";
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 5200; i++) {
    const v = (96 + rand() * 150) | 0;
    ctx.fillStyle = `rgba(${v},${v - 4},${v - 12},0.75)`;
    ctx.beginPath();
    ctx.ellipse(rand() * size, rand() * size, 0.8 + rand() * 3, 0.8 + rand() * 2.2, rand() * 3, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 4;
  return tex;
}

/** 歩道のない区間。排水帯の外に側溝の蓋、その外は砂利と土の路肩 */
function buildEarthShoulder(side, sampleH, noise, mats) {
  const g = new THREE.Group();
  const z0 = WALK_END_Z;
  const z1 = ROAD_START_Z;
  const GUTTER_IN = 3.73;
  const GUTTER_OUT = 4.09;
  g.add(buildGutterLids(BORE.cx + side * (GUTTER_IN + GUTTER_OUT) / 2, 0.008, GUTTER_OUT - GUTTER_IN, z0, z1, side, mats.lid));

  // 断面: 側溝の縁 → 柵の立つ平らな所 → 斜面の下へ潜る
  const profile = [[GUTTER_OUT - 0.01, 0.0], [4.24, 0.115], [4.62, SHOULDER_Y - 0.004], [5.05, SHOULDER_Y - 0.012], [5.45, 0.10], [5.86, null]];
  const gravel = new THREE.Color(0x8a8474);
  const soil = new THREE.Color(0x5b4f3c);
  const grass = new THREE.Color(0x45542f);
  const tint = new THREE.Color();
  const pos = [];
  const col = [];
  const uv = [];
  const idx = [];
  const STEP = 1.4;
  const n = Math.ceil((z1 - z0) / STEP);
  for (let i = 0; i <= n; i++) {
    const z = z0 + (i / n) * (z1 - z0);
    const nearWalk = i === 0;
    profile.forEach(([dx, y0], j) => {
      const wander = j > 0 && j < 5 ? noise(z * 0.5 + j * 9.1, side * 3.3 + j) * 0.07 : 0;
      const d = dx + (j === 1 ? wander * 1.6 : wander);
      const x = BORE.cx + side * d;
      const rough = j > 0 && j < 5 ? Math.max(-0.012, noise(z * 0.9, j * 5.3 + side) * 0.03 - 0.008) : 0;
      let y = y0 === null ? Math.min(0.06, sampleH(x, z)) - 0.06 : y0 + Math.min(0, rough);
      if (nearWalk && j > 0 && j < 5) y = SHOULDER_Y - 0.004; // 歩道の端の高さに合わせる
      pos.push(x, y, z);
      uv.push(x / 1.1, z / 1.1);
      // 車に近い側は砂利、外へ行くほど土と草
      const green = Math.min(1, Math.max(0, (j - 2.1) * 0.34 + noise(z * 0.33, j * 2.7 + side * 4) * 0.9));
      tint.copy(gravel).lerp(soil, Math.min(1, 0.25 + j * 0.16 + noise(z * 0.7, j) * 0.4)).lerp(grass, green * 0.8);
      col.push(tint.r, tint.g, tint.b);
    });
    if (i === n) continue;
    const W = profile.length;
    for (let j = 0; j < W - 1; j++) {
      const a = i * W + j;
      if (side > 0) idx.push(a, a + W, a + 1, a + 1, a + W, a + W + 1);
      else idx.push(a, a + 1, a + W, a + 1, a + W + 1, a + W);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, mats.earth);
  mesh.receiveShadow = true;
  g.add(mesh);
  return g;
}

/**
 * @param {(x: number, z: number) => number} sampleH 地形の高さ
 * @param {(x: number, y: number) => number} noise -1〜1 の滑らかな乱数
 * @param {THREE.Material} lidMat 側溝の蓋
 */
export function buildRoadShoulders(sampleH, noise, lidMat) {
  const g = new THREE.Group();
  g.name = "Road_Shoulders";
  const earth = new THREE.MeshStandardMaterial({ map: createGravelTexture(), vertexColors: true, roughness: 0.97 });
  g.add(buildPortalWalks());
  [-1, 1].forEach((side) => g.add(buildEarthShoulder(side, sampleH, noise, { lid: lidMat, earth })));
  return g;
}
