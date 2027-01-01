/**
 * 4月下旬の木と草。手前の木は幹と枝を立体で、奥の木は1本の絵を交差させた板で作る
 *
 * 葉と草は、幹を除いて1枚の絵（foliage-atlas.js）と1つの材質を使う。影を落とす手前と、落とさない奥の2つにまとめて描く
 */

import * as THREE from "three";
import { BORE, PORTAL_Z, ROAD_START_Z, WALK_END_Z, WALL_LEN } from "../../layout.js";
import { heightCanvasToNormalTexture } from "../surroundings-pbr.js";
import { DISTURBED } from "../board-works.js";
import { makePrng } from "../../utils/random.js";
import { createFoliageAtlas, createFoliageMaterial } from "./foliage-atlas.js";
import { inTerrace, inVillage, inYard, landCover } from "./land-cover.js";

const CX = BORE.cx;
/** 手前の木として立体で作る範囲。林の縁からの列の数にして2列ほど */
const NEAR_D = 17.6;

/** 杉と雑木の樹皮。縦に裂けた皮と、苔や地衣類の斑点 */
function createBarkPBR() {
  const w = 256;
  const h = 256;
  const alb = document.createElement("canvas");
  alb.width = w;
  alb.height = h;
  const actx = alb.getContext("2d");

  const hgt = document.createElement("canvas");
  hgt.width = w;
  hgt.height = h;
  const hctx = hgt.getContext("2d");

  actx.fillStyle = "#5a4636";
  actx.fillRect(0, 0, w, h);
  hctx.fillStyle = "rgb(128,128,128)";
  hctx.fillRect(0, 0, w, h);

  const rand = makePrng(3109);
  // 杉・ヒノキ特有の縦裂け樹皮筋
  for (let i = 0; i < 160; i++) {
    const x = rand() * w;
    const bw = 2 + rand() * 7;
    const dark = rand() > 0.45;
    actx.fillStyle = dark ? "rgba(40,29,21,0.5)" : "rgba(128,104,82,0.42)";
    actx.fillRect(x, 0, bw, h);
    const hv = dark ? 68 : 190;
    hctx.fillStyle = `rgb(${hv},${hv},${hv})`;
    hctx.fillRect(x, 0, bw, h);
  }
  // わずかな苔・地衣類の斑点
  for (let i = 0; i < 90; i++) {
    const x = rand() * w;
    const y = rand() * h;
    const r = 2 + rand() * 6;
    actx.fillStyle = "rgba(112,122,96,0.30)";
    actx.beginPath();
    actx.arc(x, y, r, 0, Math.PI * 2);
    actx.fill();
  }

  const map = new THREE.CanvasTexture(alb);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(2, 3);

  const normalMap = heightCanvasToNormalTexture(hgt, 2.6, 2, 3);
  return { map, normalMap };
}

/** 絵を貼った板を足していき、最後に1つの形にまとめる */
function createCards(uv) {
  const pos = [];
  const nor = [];
  const tex = [];
  const col = [];
  const idx = [];
  const n = new THREE.Vector3();

  return {
    /**
     * @param {THREE.Vector3} base 下の辺の中央
     * @param {THREE.Vector3} right 横の向き（長さ1）
     * @param {THREE.Vector3} up 縦の向き（長さ1）
     * @param {(side: number, top: number, out: THREE.Vector3) => void} normalAt 角ごとの、光の当たる向き
     */
    add(base, right, up, w, h, cell, tint, low, normalAt, flip) {
      const [u0, v0, u1, v1] = uv[cell];
      const first = pos.length / 3;
      for (let k = 0; k < 4; k++) {
        const side = k % 2 ? 1 : -1;
        const top = k > 1 ? 1 : 0;
        pos.push(
          base.x + right.x * side * w * 0.5 + up.x * top * h,
          base.y + right.y * side * w * 0.5 + up.y * top * h,
          base.z + right.z * side * w * 0.5 + up.z * top * h
        );
        normalAt(side, top, n);
        n.normalize();
        nor.push(n.x, n.y, n.z);
        tex.push((side > 0) !== flip ? u1 : u0, top ? v1 : v0);
        const shade = top ? 1 : low;
        col.push(tint.r * shade, tint.g * shade, tint.b * shade);
      }
      idx.push(first, first + 1, first + 2, first + 1, first + 3, first + 2);
    },
    build(mat, name, shadows) {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
      geo.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
      geo.setAttribute("uv", new THREE.Float32BufferAttribute(tex, 2));
      geo.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
      geo.setIndex(idx);
      const mesh = new THREE.Mesh(geo, mat);
      mesh.name = name;
      mesh.castShadow = shadows;
      mesh.receiveShadow = shadows;
      return mesh;
    },
  };
}

const UP = new THREE.Vector3(0, 1, 0);
const base = new THREE.Vector3();
const right = new THREE.Vector3();
const up = new THREE.Vector3();
const tint = new THREE.Color();

/** 1本の木、または1株の草を、縦に交差させた板で立てる */
function standing(cards, s, cell, w, h, planes, low = 1, upward = 0.75) {
  for (let i = 0; i < planes; i++) {
    const a = s.rot + (i * Math.PI) / planes;
    right.set(Math.cos(a), 0, Math.sin(a));
    cards.add(base.set(s.x, s.y, s.z), right, UP, w, h, cell, tint, low, (side, top, n) => {
      n.copy(right).multiplyScalar(side * (1 - upward * 0.6)).addScaledVector(UP, upward * (0.55 + 0.45 * top));
    }, (i + Math.floor(s.rot * 7)) % 2 === 0);
  }
}

/** 中心から外へ突き出す枝。付け根が幹の側 */
function bough(cards, s, y, angle, pitch, len, w, cell, shade) {
  const c = Math.cos(angle);
  const d = Math.sin(angle);
  up.set(c * Math.cos(pitch), Math.sin(pitch), d * Math.cos(pitch));
  right.set(-d, 0, c);
  const keep = tint.clone();
  tint.multiplyScalar(shade);
  cards.add(base.set(s.x + c * 0.1, y, s.z + d * 0.1), right, up, w, len, cell, tint, 0.62, (side, top, n) => {
    n.set(c * 0.55 * top, 0.85, d * 0.55 * top).addScaledVector(right, side * 0.2);
  }, angle > 3);
  tint.copy(keep);
}

const CEDARS = ["cedarA", "cedarB", "cedarC"];

function cedarTint(rand) {
  const k = 0.84 + rand() * 0.3;
  const warm = rand() * 0.10;
  tint.setRGB(k * (1 + warm), k, k * (1 - warm));
}

function addNearCedar(cards, trunks, s, rand) {
  const h = 16.9 * s.sc; // 林の縁の木も、高さはそろっている
  trunks.push({ ...s, r: 0.115 * s.sc, h: h * 0.9 });
  cedarTint(rand);
  // 林の縁の木は、日が当たるので下のほうまで枝が残る
  const cell = s.edge ? "cedarB" : CEDARS[(rand() * 3) | 0];
  standing(cards, { ...s, y: s.y }, cell, h / 3, h, 3, 0.85, 0.6);
  const from = s.edge ? 0.40 : 0.50;
  const N = s.edge ? 20 : 12;
  for (let i = 0; i < N; i++) {
    const t = i / (N - 1);
    const y = s.y + h * (from + (0.93 - from) * t);
    const len = h * (0.125 - 0.082 * t) * (0.85 + rand() * 0.3);
    bough(cards, s, y, s.rot + i * 2.4, 0.18 + 0.5 * t, len, len * 0.95, "bough", 0.78 + 0.3 * t);
  }
}

const WOODS = [
  { far: "freshA", near: "leaves", p: 0.44 },
  { far: "freshB", near: "buds", p: 0.76 },
  { far: "bronze", near: "buds", p: 0.86, warm: true },
  { far: "cedarC", near: "bough", p: 0.945 },
  { far: "cherry", near: "blossom", p: 1.0 },
];
const pickWood = (r) => WOODS.find((w) => r < w.p);

function woodTint(rand) {
  const k = 0.84 + rand() * 0.3;
  tint.setRGB(k * (0.94 + rand() * 0.14), k, k * (0.86 + rand() * 0.18));
}

/** 手前の雑木。絵の木に、葉のかたまりの板を足して厚みを出す */
function addNearWood(cards, trunks, s, kind, rand) {
  if (kind.far === "cedarC") return addNearCedar(cards, trunks, { ...s, sc: s.sc * 0.62, edge: true }, rand);
  const h = 9.6 * s.sc;
  trunks.push({ ...s, r: 0.13 * s.sc, h: h * 0.42, tilt: 0.06 });
  if (kind.near === "blossom") tint.setRGB(1.04, 1.02, 1.03);
  else woodTint(rand);
  if (kind.warm) tint.setRGB(tint.r * 1.08, tint.g * 0.96, tint.b * 0.92);
  standing(cards, s, kind.far, h * 1.02, h, 3, 0.85);
  for (let i = 0; i < 11; i++) {
    const a = s.rot + i * 2.4;
    const t = (i + 0.5) / 11;
    const r = h * 0.30 * Math.sqrt(t) * (0.8 + rand() * 0.4);
    const size = h * (0.26 + rand() * 0.1);
    const y = s.y + h * (0.52 + 0.34 * (1 - t * t) + (rand() - 0.5) * 0.1);
    const c = { x: s.x + Math.cos(a) * r, y: y - size * 0.5, z: s.z + Math.sin(a) * r, rot: a + 0.8 };
    standing(cards, c, kind.near, size, size, 2, 0.8);
  }
  return undefined;
}

/** 幹。手前の木だけ */
function buildTrunks(spots, rand) {
  const bark = createBarkPBR();
  const mat = new THREE.MeshStandardMaterial({
    map: bark.map, normalMap: bark.normalMap, normalScale: new THREE.Vector2(1.2, 1.2), roughness: 0.94,
  });
  const geo = new THREE.LatheGeometry([[1.5, 0], [1.08, 0.04], [0.86, 0.45], [0.3, 1]].map(([r, y]) => new THREE.Vector2(r, y)), 7);
  const mesh = new THREE.InstancedMesh(geo, mat, spots.length);
  mesh.name = "Trunks";
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  const o = new THREE.Object3D();
  spots.forEach((s, i) => {
    o.position.set(s.x, s.y - 0.1, s.z);
    o.rotation.set((rand() - 0.5) * (s.tilt ?? 0.02), s.rot, (rand() - 0.5) * (s.tilt ?? 0.02));
    o.scale.set(s.r, s.h, s.r);
    o.updateMatrix();
    mesh.setMatrixAt(i, o.matrix);
  });
  mesh.instanceMatrix.needsUpdate = true;
  return mesh;
}

/**
 * 木を立てる場所。杉は列をそろえ、雑木はばらばらに
 * @returns {{ x: number, y: number, z: number, d: number, rot: number, sc: number, kind: string }[]}
 */
function placeTrees(sampleH, rand) {
  const spots = [];
  const push = (x, z, kind, sc) => {
    spots.push({ x, y: sampleH(x, z) - 0.3, z, d: Math.abs(x - CX), rot: rand() * Math.PI * 2, sc, kind });
  };
  const fill = (x0, x1, z0, z1, step, jitter) => {
    for (let x = x0; x < x1; x += step) {
      for (let z = z0; z < z1; z += step) {
        const jx = x + (rand() - 0.5) * step * jitter;
        const jz = z + (rand() - 0.5) * step * jitter;
        const kind = landCover(jx, jz);
        if (kind === "grass") continue;
        if (kind === "cut") {
          // 植えて数年の苗木。列の間に、伐ったときの枝が残る
          for (const [dx, dz] of [[0, 0], [step / 2, 0], [0, step / 2], [step / 2, step / 2]]) {
            if (rand() < 0.8) push(x + dx, z + dz, "sapling", 0.7 + rand() * 0.6);
          }
        } else if (kind === "cedar") {
          if (rand() < 0.07) continue; // 間伐の跡
          push(x + (rand() - 0.5) * 0.7, z + (rand() - 0.5) * 0.7, "cedar", 0.9 + rand() * 0.18);
        } else if (rand() < 0.62) {
          push(x + (rand() - 0.5) * step * 0.9, z + (rand() - 0.5) * step * 0.9, "wood", 0.68 + rand() * 0.62);
        }
      }
    }
  };
  // 道路の近くは実際の混み具合（1haに約1,500本）、奥は見える分だけに間引く
  const zEnd = ROAD_START_Z + 40;
  const zPortal = PORTAL_Z + WALL_LEN + 8;
  fill(CX - 27, CX - 11, zPortal, zEnd, 2.6, 0.4);
  fill(CX - 64, CX - 27, zPortal, zEnd, 3.9, 0.4);
  fill(CX + 13, CX + 27, zPortal, zEnd, 2.6, 0.4);
  fill(CX + 27, CX + 50, zPortal, zEnd, 3.9, 0.4);
  fill(CX + 50, CX + 122, PORTAL_Z - 30, zEnd, 5.4, 0.5);
  fill(CX - 50, CX - 14, PORTAL_Z - 42, zPortal, 3.3, 0.4);
  fill(CX - 14, CX + 14, PORTAL_Z - 42, PORTAL_Z - 3, 3.3, 0.5);
  fill(CX + 14, CX + 50, PORTAL_Z - 42, zPortal, 3.3, 0.4);
  // 道路の起点側を閉じる林
  fill(CX - 11, CX + 13, ROAD_START_Z + 9, zEnd, 2.9, 0.4);
  return spots;
}

/** 道から見える所の山桜。[x, z, 大きさ] */
const CHERRIES = [[-12.6, -95.0, 0.82], [-13.2, -34.0, 1.02], [-10.4, -12.5, 0.72], [25.5, -73.0, 0.9], [27.6, -35.5, 0.95], [-7.0, -110.0, 0.85]];

/** 草と下草の場所 */
function placeGrass(sampleH, rand) {
  const out = [];
  const push = (x, y, z, cell, size) => out.push({ x, y: y - 0.03, z, cell, size, rot: rand() * Math.PI * 2 });
  const grassCell = (dry) => (rand() < dry ? "grassDry" : rand() < 0.75 ? "grassNew" : "sprout");
  const inWorks = (side, z) => side < 0 && z > DISTURBED.z0 && z < DISTURBED.z1;

  // 法枠の中と、擁壁のきわ
  for (let i = 0; i < 190; i++) {
    const side = rand() > 0.5 ? 1 : -1;
    const z = PORTAL_Z + 0.8 + rand() * 24.5;
    const onSlope = rand() > 0.3;
    if (onSlope && side > 0 && rand() < 0.86) continue; // 右はモルタル吹付け。割れ目の草だけ
    if (onSlope) {
      const x = CX + side * (6.4 + rand() * 7.6);
      push(x, sampleH(x, z), z, grassCell(0.55), 0.5 + rand() * 0.5);
    } else {
      push((side < 0 ? -2.36 : 7.92) + (rand() - 0.5) * 0.18, 0.14, z, grassCell(0.3), 0.28 + rand() * 0.3);
    }
  }
  // 斜面の裾。去年の枯れ草の間から、新しい草が伸びる
  for (let i = 0; i < 1100; i++) {
    const side = rand() < 0.55 ? -1 : 1;
    const z = PORTAL_Z + 40 + Math.pow(rand(), 0.9) * 150;
    const d = 5.55 + Math.pow(rand(), 1.3) * (side < 0 ? 6.5 : 13);
    const x = CX + side * d;
    if ((d < 8 && inWorks(side, z)) || inYard(x, z, 0.4) || inTerrace(x, z, 0.5)) continue;
    push(x, sampleH(x, z), z, grassCell(0.62), 0.34 + rand() * 0.55);
  }
  // 擁壁の終わりから坑口の脇の斜面
  for (let i = 0; i < 360; i++) {
    const side = rand() < 0.35 ? -1 : 1;
    const z = PORTAL_Z + (side < 0 ? 29 : 3) + rand() * (side < 0 ? 16 : 42);
    const d = (z < PORTAL_Z + WALL_LEN + 2 ? 14.6 : 7.4) + Math.pow(rand(), 1.1) * 13;
    const x = CX + side * d;
    if (landCover(x, z) !== "grass" || inYard(x, z, 0.5)) continue;
    push(x, sampleH(x, z), z, rand() < 0.16 ? "susuki" : grassCell(0.66), 0.45 + rand() * 0.6);
  }
  // 枯れすすき。日の当たる谷側の縁と、山側の裾に株で残る
  for (let i = 0; i < 120; i++) {
    const side = rand() < 0.4 ? -1 : 1;
    const z = PORTAL_Z + 44 + rand() * 205;
    const d = side < 0 ? 7.2 + rand() * 3.6 : 6.1 + Math.pow(rand(), 1.5) * 9;
    const x = CX + side * d;
    if ((side < 0 && z > DISTURBED.z0 - 2 && z < 30) || inYard(x, z, 1) || inTerrace(x, z, 1)) continue;
    push(x, sampleH(x, z), z, "susuki", 1.1 + rand() * 0.75);
  }
  // 歩道のない区間の路肩。柵の外側に寄って生える
  for (let i = 0; i < 300; i++) {
    const side = rand() < 0.5 ? -1 : 1;
    const z = WALK_END_Z + 1 + rand() * (ROAD_START_Z - WALK_END_Z - 4);
    if (inWorks(side, z)) continue;
    push(CX + side * (4.85 + Math.pow(rand(), 0.8) * 0.65), 0.12, z, grassCell(0.4), 0.16 + rand() * 0.24);
  }
  // 林の縁の低木と山吹、林の中のしだ
  for (let i = 0; i < 560; i++) {
    const side = rand() < 0.62 ? -1 : 1;
    const z = PORTAL_Z + 38 + rand() * 210;
    const d = (side < 0 ? 10.6 : 13.6) + Math.pow(rand(), 1.4) * 9;
    const x = CX + side * d;
    if (inYard(x, z, 1.5) || inVillage(x, z)) continue;
    const kind = landCover(x, z);
    const edge = d < (side < 0 ? 12.4 : 15.6);
    if (kind === "cedar" && !edge) push(x, sampleH(x, z), z, "fern", 0.5 + rand() * 0.4);
    else if (edge && rand() < 0.11) push(x, sampleH(x, z), z, "yamabuki", 1.0 + rand() * 0.5);
    else if (rand() < 0.45) push(x, sampleH(x, z), z, "shrub", 0.9 + rand() * 1.3);
    else push(x, sampleH(x, z), z, rand() < 0.5 ? "fern" : "sprout", 0.45 + rand() * 0.4);
  }
  return out;
}

/** @param {(x: number, z: number) => number} sampleH 地形の高さ */
export function buildFoliage(sampleH) {
  const g = new THREE.Group();
  g.name = "Spring_Foliage";
  const { tex, uv } = createFoliageAtlas();
  const mat = createFoliageMaterial(tex);
  const near = createCards(uv);
  const far = createCards(uv);
  const trunks = [];
  const rand = makePrng(20000425);

  CHERRIES.forEach(([x, z, sc]) => {
    addNearWood(near, trunks, { x, y: sampleH(x, z) - 0.25, z, rot: rand() * 6, sc }, WOODS.at(-1), rand);
  });
  const nearCherry = (s) => CHERRIES.some(([x, z]) => Math.hypot(s.x - x, s.z - z) < 4.2);

  // 手前から順に並べておくと、奥の木の隠れた所を描かずに済む
  placeTrees(sampleH, rand).sort((a, b) => a.d - b.d).forEach((s) => {
    if (nearCherry(s)) return;
    const atPortal = s.z < PORTAL_Z + 38;
    const isNear = atPortal ? s.z > PORTAL_Z - 12 && s.d < 22 : s.d < NEAR_D;
    if (s.kind === "sapling") {
      tint.setRGB(1.1, 1.15, 0.95);
      standing(far, { ...s, y: s.y + 0.25 }, "cedarB", 0.75 * s.sc, 1.7 * s.sc, 2, 0.8, 0.8);
      return;
    }
    if (s.kind === "cedar") {
      s.edge = !atPortal && s.d < 14.5;
      if (isNear) return void addNearCedar(near, trunks, s, rand);
      cedarTint(rand);
      const h = 16.9 * s.sc;
      standing(far, s, CEDARS[(rand() * 3) | 0], h / 3 * 1.12, h, s.d > 50 ? 2 : 3, 0.8, 0.6);
      return;
    }
    const kind = pickWood(rand());
    if (isNear) return void addNearWood(near, trunks, s, kind, rand);
    woodTint(rand);
    const h = (kind.far === "cedarC" ? 12 : 9.6) * s.sc;
    standing(far, s, kind.far, kind.far === "cedarC" ? h / 3 : h * 1.05, h, s.d > 50 ? 2 : 3, 0.85);
  });

  placeGrass(sampleH, rand).forEach((s) => {
    const k = 0.84 + rand() * 0.3;
    tint.setRGB(k * (0.96 + rand() * 0.1), k, k * (0.9 + rand() * 0.14));
    const wide = s.cell === "yamabuki" || s.cell === "shrub" ? 1.25 : s.cell === "fern" ? 1.5 : 1.05;
    standing(near, s, s.cell, s.size * wide, s.size, 3, 0.7, 0.95);
  });

  g.add(buildTrunks(trunks, rand), near.build(mat, "Foliage_Near", true), far.build(mat, "Foliage_Far", false));
  return g;
}
