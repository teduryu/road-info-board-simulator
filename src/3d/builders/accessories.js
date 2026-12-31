/**
 * 第3世代 横型TIB 付属設備（警報音スピーカー・支柱取付の機側操作盤・背面の点検用足場）
 *
 * 根拠と推定:
 * - スピーカー: 国交省仕様書 5-2「警報音発生装置をその外部に設ける」。位置（右側面の外）は星和電機・広津産業の設置写真
 * - 機側操作盤: 名古屋電機工業の公表寸法 W550×H1,600×D500mm。形（支柱共架・遮熱側板・凹み取っ手・吊りボルト）と
 *   向き（扉はトンネル側）は星和電機の設置写真
 * - 足場: 支柱と筐体の間の手すりと、筐体下の受け材は設置写真。背面側の床と手すりの形は写真に写らないため推定
 */

import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { DIM } from "../constants.js";
import { GONA_700 } from "../../data/sign-outlines-3d.js";
import { fillSignText } from "../canvas-text.js";

function addMesh(parent, geo, mat, x, y, z, shadow = true) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.castShadow = shadow;
  m.receiveShadow = shadow;
  parent.add(m);
  return m;
}

/** 2点を結ぶ丸パイプ */
function addPipe(parent, a, b, r, mat, segments = 14) {
  const va = new THREE.Vector3(...a);
  const vb = new THREE.Vector3(...b);
  const dir = vb.clone().sub(va);
  const geo = new THREE.CylinderGeometry(r, r, dir.length(), segments);
  const m = new THREE.Mesh(geo, mat);
  m.position.copy(va).add(vb).multiplyScalar(0.5);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  m.castShadow = true;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}

// ============================================================================
// 1. 警報音スピーカー（折返しホーン型）
// ============================================================================
function buildAlarmSpeaker(mats) {
  const group = new THREE.Group();
  group.name = "Alarm_Speaker";
  const y = DIM.housingCenterY + 0.14;
  const x = DIM.housingRightX + 0.19;

  // 側面の座板と取付アーム
  addMesh(group, new THREE.BoxGeometry(0.010, 0.14, 0.10), mats.flange, DIM.housingRightX + 0.005, y, -0.10);
  addPipe(group, [DIM.housingRightX, y, -0.10], [x, y, -0.10], 0.014, mats.galvanized);

  const horn = new THREE.Group();
  horn.position.set(x, y, -0.02);
  horn.rotation.x = 0.10; // わずかに下向き
  // 開口（前方 +Z）へ広がるホーン
  const bell = new THREE.LatheGeometry(
    [
      [0.030, 0.0], [0.034, 0.04], [0.045, 0.08], [0.066, 0.115], [0.098, 0.14], [0.106, 0.144], [0.106, 0.148],
    ].map(([r, d]) => new THREE.Vector2(r, d)),
    36
  ).rotateX(Math.PI / 2);
  addMesh(horn, bell, mats.speakerGrey, 0, 0, 0);
  // 折返しホーンの中央反射筒
  const inner = new THREE.LatheGeometry(
    [[0.0, 0.132], [0.026, 0.130], [0.036, 0.118], [0.028, 0.05], [0.022, 0.0]].map(([r, d]) => new THREE.Vector2(r, d)),
    24
  ).rotateX(Math.PI / 2);
  addMesh(horn, inner, mats.speakerGrey, 0, 0, 0);
  // 背面の駆動部とU字金具
  addMesh(horn, new THREE.CylinderGeometry(0.052, 0.048, 0.10, 24).rotateX(Math.PI / 2), mats.speakerGrey, 0, 0, -0.05);
  addMesh(horn, new THREE.CylinderGeometry(0.054, 0.054, 0.012, 24).rotateX(Math.PI / 2), mats.darkMetal, 0, 0, -0.004);
  addMesh(horn, new THREE.TorusGeometry(0.062, 0.005, 8, 20, Math.PI).rotateX(Math.PI / 2), mats.stainless, 0, 0, -0.03);
  group.add(horn);

  // 引込ケーブル
  const cable = new THREE.CatmullRomCurve3([
    new THREE.Vector3(x, y - 0.03, -0.12),
    new THREE.Vector3(x - 0.05, y - 0.11, -0.12),
    new THREE.Vector3(DIM.housingRightX + 0.05, y - 0.13, -0.11),
    new THREE.Vector3(DIM.housingRightX, y - 0.10, -0.10),
  ]);
  addMesh(group, new THREE.TubeGeometry(cable, 24, 0.006, 8, false), mats.rubber, 0, 0, 0);
  return group;
}

// ============================================================================
// 2. 機側操作盤（支柱取付・屋外形）
// ============================================================================
function createPanelNameplateTexture() {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 144;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#eef0f0";
  ctx.fillRect(0, 0, 512, 144);
  ctx.strokeStyle = "#1a1c1e";
  ctx.lineWidth = 4;
  ctx.strokeRect(6, 6, 500, 132);
  ctx.fillStyle = "#15171a";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  fillSignText(ctx, GONA_700, 58, "機 側 操 作 盤", 256, 56);
  fillSignText(ctx, GONA_700, 26, "建設省 関東地方建設局", 256, 112);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function buildControlPanel(mats) {
  const group = new THREE.Group();
  group.name = "Local_Control_Panel";
  const w = 0.55;
  const h = 1.6;
  const d = 0.5;
  const { mastX, mastR, mastZ, mastBaseY, sheetT: t } = DIM;
  const bottom = mastBaseY + 0.22;
  const cy = bottom + h / 2;
  const cz = mastZ - mastR - 0.03 - d / 2;
  const doorZ = cz - d / 2;

  // 盤本体
  addMesh(group, new RoundedBoxGeometry(w, h, d, 2, DIM.bendR), mats.shell, mastX, cy, cz);
  // 屋根（四方へ少し張り出す）
  addMesh(group, new THREE.BoxGeometry(w + 0.05, 0.014, d + 0.05), mats.shell, mastX, bottom + h + 0.007, cz);
  // 遮熱側板（本体から浮かせて留める薄板）
  [-1, 1].forEach((sx) => {
    addMesh(group, new THREE.BoxGeometry(t, h - 0.14, d - 0.03), mats.shell, mastX + sx * (w / 2 + 0.022), cy + 0.02, cz);
    [-0.6, 0, 0.6].forEach((dy) => {
      addMesh(group, new THREE.BoxGeometry(0.022, 0.03, 0.03), mats.flange, mastX + sx * (w / 2 + 0.011), cy + dy, cz, false);
    });
  });

  // 扉（トンネル側）: 目地・凹み取っ手・銘板
  addMesh(group, new THREE.BoxGeometry(w - 0.02, h - 0.03, t), mats.rearDoor, mastX, cy, doorZ - 0.004);
  addMesh(group, new RoundedBoxGeometry(0.15, 0.15, 0.004, 2, 0.0015), mats.visorInner, mastX + w / 2 - 0.13, cy - 0.02, doorZ - 0.0065, false);
  addMesh(group, new RoundedBoxGeometry(0.026, 0.12, 0.018, 2, 0.004), mats.stainless, mastX + w / 2 - 0.10, cy - 0.03, doorZ - 0.017);
  const plate = addMesh(
    group,
    new THREE.PlaneGeometry(0.34, 0.096),
    new THREE.MeshStandardMaterial({ map: createPanelNameplateTexture(), roughness: 0.4, metalness: 0.0 }),
    mastX, bottom + h - 0.13, doorZ - 0.0062, false
  );
  plate.rotation.y = Math.PI;
  [[-1, 1], [1, 1], [-1, -1], [1, -1]].forEach(([sx, sy]) => {
    addMesh(group, new THREE.CylinderGeometry(0.007, 0.007, 0.005, 12).rotateX(Math.PI / 2), mats.stainless,
      mastX + sx * (w / 2 - 0.05), cy + sy * (h / 2 - 0.06), doorZ - 0.007, false);
  });

  // 吊りボルト
  [-1, 1].forEach((sx) => {
    addMesh(group, new THREE.TorusGeometry(0.022, 0.006, 10, 20), mats.galvanized, mastX + sx * (w / 2 - 0.06), bottom + h + 0.04, cz);
  });

  // 支柱への取付バンド2か所
  [0.45, h - 0.35].forEach((dy) => {
    addMesh(group, new THREE.CylinderGeometry(mastR + 0.006, mastR + 0.006, 0.06, 40, 1, false), mats.flange, mastX, bottom + dy, mastZ);
    addMesh(group, new THREE.BoxGeometry(0.24, 0.06, 0.07), mats.flange, mastX, bottom + dy, mastZ - mastR - 0.005);
  });

  // 盤の下へ下りる電線管3本
  [-0.09, 0, 0.09].forEach((dx) => {
    addPipe(group, [mastX + dx, 0.12, cz], [mastX + dx, bottom, cz], 0.027, mats.conduit, 16);
  });

  // 盤から上の腕へ上がる電線管（支柱の道路と反対側に沿わせ、サドルで留める）
  const px = mastX - mastR - 0.030;
  const topY = DIM.armLowerY - DIM.armR - 0.10;
  addPipe(group, [px, bottom + h - 0.25, mastZ], [px, topY, mastZ], 0.021, mats.galvanized, 14);
  addPipe(group, [px, bottom + h - 0.25, mastZ], [px, bottom + h - 0.25, cz + d / 2 - 0.02], 0.021, mats.galvanized, 14);
  addMesh(group, new THREE.SphereGeometry(0.022, 14, 10), mats.galvanized, px, bottom + h - 0.25, mastZ);
  addPipe(group, [px, topY, mastZ], [mastX - mastR * 0.9, topY + 0.05, mastZ], 0.021, mats.galvanized, 14);
  addMesh(group, new THREE.SphereGeometry(0.022, 14, 10), mats.galvanized, px, topY, mastZ);
  for (let y = 2.4; y < topY - 0.1; y += 0.65) {
    addMesh(group, new THREE.BoxGeometry(0.05, 0.022, 0.056), mats.stainless, px + 0.008, y, mastZ);
  }
  return group;
}

// ============================================================================
// 3. 点検用足場（支柱〜筐体の間と筐体背面）
// ============================================================================
function createExpandedMetalMaterial(repeatX, repeatY) {
  const s = 128;
  const c = document.createElement("canvas");
  c.width = s;
  c.height = s;
  const ctx = c.getContext("2d");
  ctx.clearRect(0, 0, s, s);
  ctx.strokeStyle = "#a9afb4";
  ctx.lineWidth = 13;
  // 菱形の網目（辺の中点どうしを結ぶので、並べても継ぎ目が合う）
  ctx.beginPath();
  ctx.moveTo(0, s / 2);
  ctx.lineTo(s / 2, 0);
  ctx.lineTo(s, s / 2);
  ctx.lineTo(s / 2, s);
  ctx.closePath();
  ctx.stroke();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 8;
  return new THREE.MeshStandardMaterial({
    map: tex,
    alphaTest: 0.4,
    side: THREE.DoubleSide,
    roughness: 0.5,
    metalness: 0.6,
  });
}

function buildServiceWalkway(mats) {
  const group = new THREE.Group();
  group.name = "Service_Walkway";
  const { mastX, mastR, mastZ, housingLeftX, housingRightX, housingD, armLowerY, armR } = DIM;

  const deckY = armLowerY + armR + 0.022;
  const gapX0 = mastX + mastR + 0.05; // 支柱のすぐ右
  const gapX1 = housingLeftX - 0.06; // 筐体の縦枠の手前
  const frontZ = mastZ + 0.20;
  const rearNearZ = -housingD - 0.05;
  const rearFarZ = -housingD - 0.67;
  const frame = 0.04;

  const deck = (x0, x1, z0, z1) => {
    const w = x1 - x0;
    const l = z1 - z0;
    const cx = (x0 + x1) / 2;
    const cz = (z0 + z1) / 2;
    const net = new THREE.Mesh(new THREE.PlaneGeometry(w, l), createExpandedMetalMaterial(w / 0.07, l / 0.05));
    net.rotation.x = -Math.PI / 2;
    net.position.set(cx, deckY, cz);
    net.castShadow = true;
    net.receiveShadow = true;
    group.add(net);
    // 外周の山形鋼
    addMesh(group, new THREE.BoxGeometry(w, frame, 0.005), mats.arm, cx, deckY - frame / 2 + 0.004, z0);
    addMesh(group, new THREE.BoxGeometry(w, frame, 0.005), mats.arm, cx, deckY - frame / 2 + 0.004, z1);
    addMesh(group, new THREE.BoxGeometry(0.005, frame, l), mats.arm, x0, deckY - frame / 2 + 0.004, cz);
    addMesh(group, new THREE.BoxGeometry(0.005, frame, l), mats.arm, x1, deckY - frame / 2 + 0.004, cz);
  };
  // 支柱と筐体の間（前後に通す）＋筐体背面
  deck(gapX0, gapX1, rearFarZ, frontZ);
  deck(gapX1, housingRightX, rearFarZ, rearNearZ);

  // 受け材: 下の腕に載る横材と斜めの控え
  [gapX0 + 0.12, gapX1 - 0.12, -0.45, 0.28, housingRightX - 0.08].forEach((x, i) => {
    const zFront = i < 2 ? frontZ : mastZ;
    const zLen = zFront - rearFarZ;
    addMesh(group, new THREE.BoxGeometry(0.045, 0.045, zLen), mats.arm, x, deckY - frame - 0.004, rearFarZ + zLen / 2);
    addPipe(group, [x, armLowerY - armR * 0.6, mastZ - armR * 0.7], [x, deckY - frame - 0.02, rearFarZ + 0.16], 0.014, mats.arm);
  });

  // 手すり（上段・中段）
  const r = 0.017;
  const top = deckY + 1.0;
  const mid = deckY + 0.52;
  const rail = (a, b) => {
    addPipe(group, [a[0], top, a[1]], [b[0], top, b[1]], r, mats.arm);
    addPipe(group, [a[0], mid, a[1]], [b[0], mid, b[1]], r * 0.8, mats.arm);
  };
  const post = (x, z) => {
    addPipe(group, [x, deckY - 0.03, z], [x, top, z], r, mats.arm);
    addMesh(group, new THREE.SphereGeometry(r * 1.02, 12, 8), mats.arm, x, top, z);
  };
  const gL = gapX0 + 0.02;
  const gR = gapX1 - 0.02;
  const rR = housingRightX - 0.02;
  const zF = frontZ - 0.02;
  const zR = rearFarZ + 0.02;
  // 前側（支柱と筐体の間）
  post(gL, zF); post(gR, zF); rail([gL, zF], [gR, zF]);
  // 左側（支柱の後ろ側だけ。支柱の脇は支柱が塞ぐ）
  post(gL, zR); post(gL, mastZ - 0.18); rail([gL, zR], [gL, mastZ - 0.18]);
  // 背面
  [-0.62, 0.22].forEach((x) => post(x, zR));
  post(rR, zR); rail([gL, zR], [rR, zR]);
  // 右端
  post(rR, rearNearZ - 0.03); rail([rR, zR], [rR, rearNearZ - 0.03]);

  return group;
}

export function buildAccessories(mats) {
  const group = new THREE.Group();
  group.name = "TIB_Accessories";
  group.add(buildAlarmSpeaker(mats), buildControlPanel(mats), buildServiceWalkway(mats));
  return { group };
}
