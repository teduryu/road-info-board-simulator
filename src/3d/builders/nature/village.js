/**
 * 人の気配。谷の向かいの家と田畑、こいのぼり、手書きの看板、路肩の空き缶
 *
 * 4月下旬の山里なので、田は起こしたばかりか水を入れたところで、庭にはこいのぼりが立つ。
 * 建物の形と置き場所、看板の文句はどれも推定で、実在の場所ではない
 */

import * as THREE from "three";
import { TERRACES } from "../../layout.js";
import { createKit } from "../../utils/atlas.js";
import { makePrng } from "../../utils/random.js";
import { createVillageAtlas } from "./village-atlas.js";

const V = (x, y, z) => new THREE.Vector3(x, y, z);

/** 4つの角から板を作る。角は左下、右下、右上、左上の順 */
function quad(kit, a, b, c, d, name) {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute([a, b, c, d].flatMap((p) => p.toArray()), 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2));
  geo.setIndex([0, 1, 2, 0, 2, 3]);
  geo.computeVertexNormals();
  kit.add(geo, name);
}

/**
 * 棟が Z の向きの建物。壁、切妻か寄棟の屋根
 * @param {{ x: number, y: number, z: number, w: number, len: number, wall: number, rise: number, eave: number, hip?: number, base?: number, cells: { roof: string, front: string, side: string } }} o
 */
function addHouse(kit, { x, y, z, w, len, wall, rise, eave, hip = 0, base = 0, cells }) {
  const y0 = y + base;
  kit.box(w, wall, len, x, y0 + wall / 2, z, cells.side, { nx: cells.front, px: cells.front });
  const ex = w / 2 + eave;
  const ez = len / 2 + eave * 0.8;
  const ye = y0 + wall - 0.12;
  const yr = ye + rise;
  const zr = ez - hip;
  // 道路側（-X）と、その裏
  quad(kit, V(x - ex, ye, z - ez), V(x - ex, ye, z + ez), V(x, yr, z + zr), V(x, yr, z - zr), cells.roof);
  quad(kit, V(x + ex, ye, z + ez), V(x + ex, ye, z - ez), V(x, yr, z - zr), V(x, yr, z + zr), cells.roof);
  [-1, 1].forEach((s) => {
    if (hip > 0) quad(kit, V(x - s * ex * -1, ye, z + s * ez), V(x - s * ex, ye, z + s * ez), V(x, yr, z + s * zr), V(x, yr, z + s * zr), cells.roof);
    else quad(kit, V(x - w / 2, y0 + wall, z + s * len / 2), V(x + w / 2, y0 + wall, z + s * len / 2), V(x, yr - 0.1, z + (s * len) / 2), V(x, yr - 0.1, z + (s * len) / 2), cells.side);
  });
  kit.box(0.42, 0.3, zr * 2 + 0.2, x, yr + 0.02, z, "ridge");
}

function addAntenna(kit, x, y, z) {
  kit.rod([x, y, z], [x, y + 2.6, z], 0.03, "metal", 6);
  kit.rod([x - 0.9, y + 2.4, z], [x + 0.9, y + 2.4, z], 0.02, "metal", 5);
  for (let i = 0; i < 7; i++) kit.rod([x - 0.85 + i * 0.28, y + 2.4, z - 0.42 + i * 0.03], [x - 0.85 + i * 0.28, y + 2.4, z + 0.42 - i * 0.03], 0.012, "metal", 4);
}

function addFields(kit) {
  const field = ({ x0, x1, z0, z1, y }, cells) => {
    const n = cells.length;
    const d = (z1 - z0) / n;
    cells.forEach((cell, i) => kit.lid(x1 - x0 - 0.5, d - 0.5, (x0 + x1) / 2, y + 0.07, z0 + d * (i + 0.5), cell));
  };
  field(TERRACES.upperField, ["tilled", "flooded", "tilled"]);
  field(TERRACES.lowerField, ["flooded", "tilled"]);
  // 段の縁の石垣
  const wall = (x, z0, z1, top, h) => {
    const n = Math.max(1, Math.round((z1 - z0) / 9));
    const d = (z1 - z0) / n;
    for (let i = 0; i < n; i++) kit.box(0.7, h, d, x, top - h / 2 + 0.05, z0 + d * (i + 0.5), "stones");
  };
  const { house, upperField, lowerField } = TERRACES;
  wall(house.x0 - 0.2, house.z0, house.z1, house.y, 2.3);
  wall(upperField.x0 - 0.2, upperField.z0, upperField.z1, upperField.y, 1.8);
  wall(lowerField.x0 - 0.2, lowerField.z0, lowerField.z1, lowerField.y, 1.9);
}

function addHomes(kit) {
  const y = TERRACES.house.y + 0.02;
  // 茅ぶきにトタンをかぶせた古い農家
  addHouse(kit, {
    x: 41.5, y, z: -20.5, w: 8.2, len: 13.5, wall: 2.7, rise: 4.6, eave: 1.1, hip: 3.6, base: 0.35,
    cells: { roof: "tinRed", front: "farmFront", side: "farmSide" },
  });
  // 建て替えた2階建ての瓦屋根
  addHouse(kit, {
    x: 41.0, y, z: -2.8, w: 7.2, len: 9.2, wall: 5.5, rise: 1.7, eave: 0.7, base: 0.3,
    cells: { roof: "tiles", front: "houseFront", side: "houseSide" },
  });
  // 波板の納屋
  addHouse(kit, {
    x: 46.3, y, z: -11.2, w: 4.6, len: 5.6, wall: 2.5, rise: 1.0, eave: 0.35,
    cells: { roof: "tinBlue", front: "shed", side: "shed" },
  });
  addAntenna(kit, 41.0, y + 7.2, -5.4);
  addAntenna(kit, 41.5, y + 7.3, -17.2);

  // 庭先の畑、ビニールハウス、物干し
  kit.lid(5.2, 8.5, 33.4, y + 0.04, -13.2, "garden");
  const arch = new THREE.CylinderGeometry(1.7, 1.7, 9, 14, 1, true, Math.PI / 2, Math.PI).rotateX(Math.PI / 2);
  arch.translate(33.6, y, -25.2);
  kit.add(arch, "vinyl");
  for (let i = 0; i <= 6; i++) {
    const rib = new THREE.TorusGeometry(1.71, 0.022, 4, 14, Math.PI);
    rib.translate(33.6, y, -29.7 + i * 1.5);
    kit.add(rib, "metal");
  }
  [-1.6, 1.6].forEach((dz) => kit.post(0.03, 0.03, 1.9, 35.6, y, 2.2 + dz, "metal", 6));
  kit.rod([35.6, y + 1.85, 0.4], [35.6, y + 1.85, 4.0], 0.02, "metal", 5);
  [["white", 0.9, 0.9], ["cloth", 1.9, 0.7], ["clothRed", 2.5, 0.6], ["white", 3.3, 1.1]].forEach(([c, z, h]) => {
    kit.sheet(0.55, h, 35.6, y + 1.84 - h / 2, z, c, -Math.PI / 2, 0.03);
  });
}

/** こいのぼりの竿と車。幕は昼だけ揚げるので、別の形にする */
const POLE = { x: 34.4, z: -5.6, h: 10.5 };

function addCarpPole(kit) {
  const y = TERRACES.house.y;
  kit.post(0.045, 0.075, POLE.h, POLE.x, y, POLE.z, "woodGray", 8);
  kit.box(0.5, 0.5, 0.05, POLE.x, y + POLE.h + 0.1, POLE.z, "metal", {}, 0.6);
}

/** 風に少しだけふくらんで、斜めに垂れたこい */
function addCarps(kit) {
  const y = TERRACES.house.y + POLE.h;
  [["streamer", 0.55, 3.4, 0.5], ["carpBlack", 1.6, 3.9, 0.72], ["carpRed", 2.9, 3.1, 0.56], ["carpBlue", 3.9, 2.4, 0.44]].forEach(([cell, drop, len, dia], i) => {
    const SEG = 8;
    const SIDES = 7;
    const pos = [];
    const uv = [];
    const idx = [];
    for (let s = 0; s <= SEG; s++) {
      const t = s / SEG;
      const r = (dia / 2) * (0.75 + 0.45 * Math.sin(Math.PI * Math.min(1, t * 1.25)) - 0.35 * t);
      const cy = y - drop - t * t * len * (0.34 + i * 0.05) + Math.sin(t * 5 + i) * 0.05;
      const cz = POLE.z + 0.15 + t * len * 0.9;
      for (let k = 0; k <= SIDES; k++) {
        const a = (k / SIDES) * Math.PI * 2;
        pos.push(POLE.x + Math.cos(a) * r * 0.55, cy + Math.sin(a) * r, cz);
        uv.push(t, Math.abs((k / SIDES) * 2 - 1));
        if (s < SEG && k < SIDES) {
          const q = s * (SIDES + 1) + k;
          idx.push(q, q + 1, q + SIDES + 1, q + 1, q + SIDES + 2, q + SIDES + 1);
        }
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    kit.add(geo, cell);
  });
}

/** 杭に打ちつけた手書きの看板 */
function addHandPainted(kit, sampleH) {
  const board = (cell, x, z, w, h, clear, turn) => {
    const y = sampleH(x, z);
    const c = Math.cos(turn);
    const s = Math.sin(turn);
    kit.box(w, h, 0.012, x, y + clear + h / 2, z, "woodGray", { pz: cell }, turn);
    [-0.34, 0.34].forEach((k) => {
      kit.box(0.045, clear + h * 0.9 + 0.4, 0.035, x + k * w * c - 0.024 * s, y + (clear + h * 0.9 - 0.4) / 2, z - k * w * s - 0.024 * c, "wood", {}, turn);
    });
  };
  board("litter", 8.55, 21.0, 0.91, 0.667, 1.0, -0.16);
  board("sansai", -4.9, -15.5, 0.62, 0.606, 0.5, 0.42);
  board("litter", -4.0, 84.0, 0.91, 0.667, 0.75, 0.2);
}

/** 路肩の空き缶と、袋、ペットボトル */
function addLitter(kit) {
  const rand = makePrng(2000);
  const can = (x, y, z, cell, r, len) => {
    const a = rand() * Math.PI;
    const d = [Math.cos(a) * len * 0.5, Math.sin(a) * len * 0.5];
    kit.rod([x - d[0], y + r, z - d[1]], [x + d[0], y + r, z + d[1]], r, cell, 10);
    kit.rod([x - d[0] * 1.02, y + r, z - d[1] * 1.02], [x + d[0] * 1.02, y + r, z + d[1] * 1.02], r * 0.84, "metal", 10);
  };
  [
    [-1.46, 44.3, "canBrown"], [-1.62, 43.7, "canRed"], [-1.55, 12.2, "canBlue"], [7.02, 33.8, "canRed"], [7.12, 34.3, "canBrown"],
    [-1.50, -18.9, "canBrown"], [7.05, 2.6, "canBlue"], [-1.58, 71.4, "canRed"], [7.08, 88.1, "canBrown"], [-1.5, -31.0, "canRed"],
  ].forEach(([x, z, cell]) => can(x, 0.125, z, cell, cell === "canBrown" ? 0.026 : 0.033, cell === "canBrown" ? 0.105 : 0.122));
  can(-1.44, 0.125, 11.5, "bottle", 0.033, 0.21);
  can(7.1, 0.125, 60.2, "bottle", 0.033, 0.21);
  // 丸まったレジ袋
  [[-1.6, 42.9], [7.15, 33.2]].forEach(([x, z]) => {
    const geo = new THREE.IcosahedronGeometry(0.11, 1);
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const k = 0.8 + 0.5 * Math.abs(Math.sin(p.getX(i) * 61 + p.getY(i) * 47 + p.getZ(i) * 53));
      p.setXYZ(i, p.getX(i) * k, Math.max(-0.07, p.getY(i) * k * 0.7), p.getZ(i) * k);
    }
    geo.computeVertexNormals();
    geo.translate(x, 0.195, z);
    kit.add(geo, "bag");
  });
}

/**
 * @param {(x: number, z: number) => number} sampleH 地形の高さ
 * @returns {{ group: THREE.Group, setTimeMode: (isNight: boolean) => void }}
 */
export function buildVillage(sampleH) {
  const g = new THREE.Group();
  g.name = "Village_And_Traces";
  const { mat, uv } = createVillageAtlas();
  const kit = createKit(uv);
  addFields(kit);
  addHomes(kit);
  addCarpPole(kit);
  addHandPainted(kit, sampleH);
  addLitter(kit);
  const works = kit.build(mat, "Village_Mesh");
  works.castShadow = true;
  works.receiveShadow = true;

  addCarps(kit);
  const carps = kit.build(mat, "Carp_Streamers");

  // 夜は家の窓に明かりがつく
  const y = TERRACES.house.y;
  const pane = (x, py, z, h, w) => new THREE.PlaneGeometry(w, h).rotateY(-Math.PI / 2).translate(x, y + py, z).toNonIndexed();
  const lit = [
    pane(41.5 - 4.13, 1.72, -23.0, 1.5, 1.5), pane(41.5 - 4.13, 1.72, -21.3, 1.5, 1.5),
    pane(41.0 - 3.63, 1.75, -5.4, 1.7, 2.7), pane(41.0 - 3.63, 4.55, -3.0, 1.2, 1.9),
  ];
  const pos = lit.flatMap((p) => [...p.attributes.position.array]);
  const winGeo = new THREE.BufferGeometry();
  winGeo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  const windows = new THREE.Mesh(winGeo, new THREE.MeshBasicMaterial({ color: new THREE.Color(0.62, 0.34, 0.11), toneMapped: false, side: THREE.DoubleSide }));
  windows.name = "Lit_Windows";
  windows.visible = false;

  g.add(works, carps, windows);
  return {
    group: g,
    setTimeMode(isNight) {
      carps.visible = !isNight;
      windows.visible = isNight;
    },
  };
}
