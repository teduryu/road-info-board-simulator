/**
 * 道の端。1970年の山の国道らしく、狭い路肩と側溝だけにし、歩道は坑口の近くにだけ残す
 *
 * 柵や標識、照明柱は、どちらの区間でも高さ SHOULDER_Y の面に立つ。
 */

import * as THREE from "three";
import { BORE, PORTAL_Z, ROAD_START_Z, WALK_END_Z } from "../layout.js";
import { createConcreteSlabPBR, createCurbBlockPBR } from "./surroundings-pbr.js";
import { CABLE_LINE, DISTURBED, createDisturbedSoilTexture } from "./board-works.js";
import { weather } from "./weathering.js";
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
  const walkMat = weather(new THREE.MeshStandardMaterial({ map: slab.map, normalMap: slab.normalMap, normalScale: new THREE.Vector2(0.75, 0.75), roughness: 0.88 }), "slab");
  const block = createCurbBlockPBR(Math.round(WALK_LEN / 0.605));
  const curbMat = weather(new THREE.MeshStandardMaterial({ map: block.map, normalMap: block.normalMap, normalScale: new THREE.Vector2(0.85, 0.85), roughness: 0.86 }), "slab");

  /** 縁石の角が欠けた深さ。0.2mごと */
  const chipAt = (z, side) => {
    const k = Math.sin(z * 3.71 + side * 2) + Math.sin(z * 8.3 + side) * 0.7 + Math.sin(z * 21.7) * 0.5;
    return Math.max(0, k - 1.05) * 0.055;
  };
  const addBox = (width, dx, side, mat, lift, rows) => {
    const geo = new THREE.BoxGeometry(width, SHOULDER_Y + lift, WALK_LEN, 1, 1, rows);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const toEnd = WALK_LEN / 2 - pos.getZ(i);
      if (pos.getY(i) <= 0) continue;
      const top = pos.getY(i);
      // 縁石だけ、端の RAMP の区間で路面まで下げる
      const k = dx < 4 ? Math.min(1, toEnd / RAMP) : 1;
      let y = (0.015 - (SHOULDER_Y + lift) / 2) * (1 - k) + top * k;
      const roadSide = pos.getX(i) * side < 0;
      if (dx < 4 && roadSide) {
        const chip = chipAt(pos.getZ(i), side) * k;
        y -= chip;
        pos.setX(i, pos.getX(i) + side * chip * 0.7);
      }
      pos.setY(i, y);
    }
    geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, mat);
    m.position.set(BORE.cx + side * dx, (SHOULDER_Y + lift) / 2, PORTAL_Z + WALK_LEN / 2);
    m.receiveShadow = true;
    g.add(m);
  };
  [-1, 1].forEach((side) => {
    addBox(1.56, 4.52, side, walkMat, 0, 24);
    addBox(0.18, 3.74, side, curbMat, 0.002, Math.round(WALK_LEN / 0.2));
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

/** 表示板の足元の、工事で荒れた土。路肩の形の一部をそのまま写して、少し上に重ねる */
function buildDisturbedSoil(shoulderGeo, width) {
  const src = shoulderGeo.attributes.position;
  const pos = [];
  const uv = [];
  const idx = [];
  const { z0, z1 } = DISTURBED;
  let rows = 0;
  for (let i = 0; i < src.count; i += width) {
    const z = src.getZ(i);
    if (z < z0 - 1.4 || z > z1 + 1.4) continue;
    for (let j = 0; j < width; j++) {
      pos.push(src.getX(i + j), src.getY(i + j) + 0.006, z);
      uv.push(j / (width - 1), 1 - (z - z0) / (z1 - z0));
    }
    if (rows++ === 0) continue;
    const a = (rows - 2) * width;
    for (let j = 0; j < width - 1; j++) idx.push(a + j, a + j + 1, a + j + width, a + j + 1, a + j + width + 1, a + j + width);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({
    map: createDisturbedSoilTexture(), transparent: true, depthWrite: false, roughness: 1, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
  }));
  mesh.name = "Disturbed_Soil";
  mesh.receiveShadow = true;
  return mesh;
}

/** 道の端に吹き寄せられた落ち葉と土くれ。1つの形にまとめる */
function buildLeafLitter() {
  const rand = makePrng(4409);
  const pos = [];
  const col = [];
  const idx = [];
  const tint = new THREE.Color();
  for (let k = 0; k < 950; k++) {
    const side = rand() < 0.5 ? -1 : 1;
    // 吹きだまり。数か所に固まり、残りは薄く散る
    const heap = rand() < 0.68;
    const base = PORTAL_Z + 2 + ((k * 7) % 23) * 9.4;
    const z = heap ? base + (rand() + rand() - 1) * 2.6 : PORTAL_Z + 1 + rand() * (ROAD_START_Z - PORTAL_Z - 20);
    if (side < 0 && z > DISTURBED.z0 && z < DISTURBED.z1) continue;
    const onWalk = z < WALK_END_Z;
    const d = onWalk ? 3.64 - rand() * rand() * 0.5 : 3.55 + rand() * rand() * 0.85;
    const y = onWalk || d < 4.0 ? 0.013 : 0.02 + Math.min(0.11, Math.max(0, d - 4.08) * 0.75);
    const x = BORE.cx + side * d;
    const r = 0.022 + rand() * 0.034;
    const a = rand() * Math.PI * 2;
    const [c, s] = [Math.cos(a) * r, Math.sin(a) * r];
    const lift = rand() * 0.016;
    const v = pos.length / 3;
    pos.push(x + c, y, z + s, x - s * 0.55, y + lift, z + c * 0.55, x - c, y + lift * 0.4, z - s, x + s * 0.55, y, z - c * 0.55);
    tint.setHSL(0.065 + rand() * 0.045, 0.34 + rand() * 0.2, 0.10 + rand() * 0.15);
    for (let i = 0; i < 4; i++) col.push(tint.r, tint.g, tint.b);
    idx.push(v, v + 2, v + 1, v, v + 3, v + 2);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, side: THREE.DoubleSide }));
  mesh.name = "Leaf_Litter";
  return mesh;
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
  const fresh = new THREE.Color(0x9a8d76); // 電線を埋め戻した砕石まじりの土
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
      if (side < 0 && z < 4 && Math.abs(d - CABLE_LINE) < 0.34) tint.lerp(fresh, 0.82);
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
  if (side < 0) g.add(buildDisturbedSoil(geo, profile.length));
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
  g.add(buildPortalWalks(), buildLeafLitter());
  [-1, 1].forEach((side) => g.add(buildEarthShoulder(side, sampleH, noise, { lid: lidMat, earth })));
  return g;
}
