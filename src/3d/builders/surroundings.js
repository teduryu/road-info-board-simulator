/**
 * 第3世代 横型TIB 周辺環境ビルダー（2車線の道路・道路付属設備・1970年の造りのトンネル坑口・山の地形）
 * - 3マップPBRアスファルト（わだち艶むら・ひび割れ・補修パッチ・骨材バンプ）＋街渠エプロン＋U字溝グレーチング
 * - equipment/ による国交省・道路協会準拠の道路付属設備・トンネル非常用設備・換気照明設備
 * - コンクリート坑門、タイルの腰壁、矢板工法の覆工（tunnel-surfaces.js）、坑口の板（portal-plates.js）、ケーブルラック
 * - surroundings-terrain.js による山の地形、もたれ式擁壁、左の法枠、右のモルタル吹付け、路肩、林
 */

import * as THREE from "three";
import { fillSignText } from "../canvas-text.js";
import {
  BORE,
  PORTAL_Z,
  ROAD_START_Z,
  WALK_END_Z,
  TUNNEL_LEN,
  TUNNEL_DEPTH,
  HYDRANT_PITCH,
  HYDRANT_FIRST,
  GUIDE_SIGN_PITCH,
  ROAD_LEN,
  ROAD_CENTER_Z,
  APPROACH_LEN,
  GUARDRAIL_RUNS,
  LAMP_BOARD,
  LAMP_PORTAL,
} from "../layout.js";
import { buildTerrainAndVegetation } from "./surroundings-terrain.js";
import {
  createSeamlessAsphaltPBR,
  buildRoadWearDecals,
  createWeatheredRoadLineTexture,
  createConcreteSlabPBR,
  createFormworkNormalMap,
  buildGroundContactAOs,
} from "./surroundings-pbr.js";
import { buildTunnelDepth } from "./tunnel-depth.js";
import { createTunnelLight } from "./tunnel-light.js";
import { LINING_PERIOD, PAVEMENT_PERIOD, buildDripChannels, createConcretePavementMap, createLiningPBR } from "./tunnel-surfaces.js";
import { buildPortalPlates } from "./portal-plates.js";
import { buildBoardWorks } from "./board-works.js";
import { buildInspectionMarks } from "./inspection-marks.js";
import { createOldMaterials, mapByWorldSize, weather } from "./weathering.js";
import { buildRoadSigns } from "./equipment/road-signs.js";
import {
  buildPortalPushButtonBox,
  buildTunnelHydrantCabinet,
  buildTunnelEmergencyPhone,
  buildTunnelExitGuideSign,
  buildJetFan,
  buildCableRackAndLighting,
  buildOldSwitchBox,
} from "./equipment/tunnel-equipment.js";
import {
  buildWBeamGuardrailRun,
  buildStreetLamp,
  buildPortalUpperDrainage,
  buildRockfallProtectionFence,
} from "./equipment/roadside.js";
import { buildPavementMarkings } from "./equipment/pavement-markings.js";
import { buildAddedWorks } from "./added/index.js";
import { buildVillage } from "./nature/village.js";
import { makePrng } from "../utils/random.js";

/** 型枠の模様1枚の実寸[m] */
const FORMWORK_SIZE = 7.2;

// 左外側線 -0.72m 〜 右外側線 +6.28m、車道幅7.0m
const { cx: ROAD_CX, rx: ARCH_RX, wallH: ARCH_WALL_H, ry: ARCH_RY } = BORE;

function createGratingTexture() {
  const w = 128;
  const h = 256;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#141618";
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = "#7a8086";
  ctx.fillRect(0, 0, 8, h);
  ctx.fillRect(w - 8, 0, 8, h);
  for (let y = 0; y < h; y += 14) {
    ctx.fillRect(6, y, w - 12, 6);
  }
  ctx.fillStyle = "#62686e";
  ctx.fillRect(w * 0.34, 0, 4, h);
  ctx.fillRect(w * 0.66, 0, 4, h);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** 坑門と擁壁の打放しコンクリート。1枚が実寸 FORMWORK_SIZE 四方（型枠は 1.8m × 0.9m）。汚れは weathering.js が付ける */
function createPortalConcreteTexture() {
  const w = 512;
  const h = 512;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");

  const img = ctx.createImageData(w, h);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    d[i] = 138; d[i + 1] = 140; d[i + 2] = 136; d[i + 3] = 255;
  }
  const rand = makePrng(7711);
  const af = 0.34, inv = 1 - af;
  for (let i = 0; i < 14000; i++) {
    const x0 = (rand() * w) | 0;
    const y0 = (rand() * h) | 0;
    const g = (110 + rand() * 48) | 0;
    for (let dy = 0; dy < 2; dy++) {
      const yy = y0 + dy;
      if (yy >= h) break;
      for (let dx = 0; dx < 2; dx++) {
        const xx = x0 + dx;
        if (xx >= w) break;
        const idx = (yy * w + xx) * 4;
        d[idx] = (g * af + d[idx] * inv) | 0;
        d[idx + 1] = (g * af + d[idx + 1] * inv) | 0;
        d[idx + 2] = ((g - 2) * af + d[idx + 2] * inv) | 0;
      }
    }
  }
  ctx.putImageData(img, 0, 0);

  ctx.strokeStyle = "rgba(44,46,44,0.30)";
  ctx.lineWidth = 1.1;
  for (let y = 0; y < h; y += 64) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }
  for (let x = 0; x < w; x += 128) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }
  ctx.fillStyle = "rgba(40,42,40,0.55)";
  for (let y = 32; y < h; y += 64) {
    for (let x = 32; x < w; x += 64) {
      ctx.beginPath();
      ctx.arc(x, y, 1.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function createTunnelTileTexture() {
  const w = 256;
  const h = 256;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");

  // 1970年代陶磁器タイル腰壁（30年経過によるわずかな黄ばみ・黒ずんだ目地）
  ctx.fillStyle = "#adafa6";
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = "rgba(42,40,36,0.56)";
  ctx.lineWidth = 1.6;
  for (let y = 0; y < h; y += 16) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }
  for (let x = 0; x < w; x += 32) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }

  // 2000年（ディーゼル排ガス規制前）特有の濃厚な下部煤汚れ・泥跳ねグラデーション
  const soot = ctx.createLinearGradient(0, h * 0.25, 0, h);
  soot.addColorStop(0, "rgba(22,20,18,0.0)");
  soot.addColorStop(0.55, "rgba(22,20,18,0.34)");
  soot.addColorStop(1, "rgba(18,16,14,0.76)");
  ctx.fillStyle = soot;
  ctx.fillRect(0, h * 0.25, w, h * 0.75);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.repeat.set(12, 1);
  return tex;
}

function createHazardStripeTexture(slopeDownTowardRight = true) {
  // 坑口障害物標示（ゼブラ反射板）：JIS安全色黄(#f0b800)＋黒の45度交互縞
  // 物理寸法 0.28m × 1.15m と同一比率（500 px/m）で描き、実空間で正確に45度・車道側下向き（ハの字）にする
  const w = 140;
  const h = 575;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");

  ctx.fillStyle = "#f0b800";
  ctx.fillRect(0, 0, w, h);

  // 縞幅 100mm（垂直ピッチ 100*sqrt(2) ≒ 71px × 2 = 142px）
  const bandY = 71;
  const pitchY = bandY * 2;
  ctx.fillStyle = "#141618";
  for (let y = -w - pitchY; y < h + w + pitchY; y += pitchY) {
    ctx.beginPath();
    if (slopeDownTowardRight) {
      // 左側壁：左上→右下（車道側へ下向き45度）
      ctx.moveTo(0, y);
      ctx.lineTo(w, y + w);
      ctx.lineTo(w, y + w + bandY);
      ctx.lineTo(0, y + bandY);
    } else {
      // 右側壁：右上→左下（車道側へ下向き45度）
      ctx.moveTo(0, y + w);
      ctx.lineTo(w, y);
      ctx.lineTo(w, y + bandY);
      ctx.lineTo(0, y + w + bandY);
    }
    ctx.closePath();
    ctx.fill();
  }

  // 外周の微細なアルミ額縁影
  ctx.strokeStyle = "rgba(20,22,24,0.35)";
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, w - 4, h - 4);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function getTunnelArchPoints(segments = 28) {
  const pts = [];
  pts.push(new THREE.Vector2(-ARCH_RX, 0));
  for (let i = 0; i <= segments; i++) {
    const theta = Math.PI - (i / segments) * Math.PI;
    const x = Math.cos(theta) * ARCH_RX;
    const y = ARCH_WALL_H + Math.sin(theta) * ARCH_RY;
    pts.push(new THREE.Vector2(x, y));
  }
  pts.push(new THREE.Vector2(ARCH_RX, 0));
  return pts;
}

export function buildSurroundings(newMats) {
  // 表示板と、その前の柵だけが新しい。ほかの設備は古びた材質で作る
  const mats = createOldMaterials(newMats);
  const root = new THREE.Group();
  root.name = "Road_And_Tunnel_Surroundings";

  const portalConcreteTex = createPortalConcreteTexture();
  const portalMat = weather(new THREE.MeshStandardMaterial({
    map: portalConcreteTex,
    normalMap: createFormworkNormalMap(),
    normalScale: new THREE.Vector2(0.38, 0.38),
    roughness: 0.88,
    metalness: 0.04,
  }), "concrete");
  const tunnelTileMat = new THREE.MeshStandardMaterial({
    map: createTunnelTileTexture(),
    roughness: 0.46,
    metalness: 0.08,
    side: THREE.DoubleSide,
  });
  const guardrailMat = new THREE.MeshStandardMaterial({
    color: 0xd8dce0,
    roughness: 0.40,
    metalness: 0.42,
  });
  const oldRailMat = weather(guardrailMat.clone(), "rail");
  // 日本の道路規格：左側路肩＝白色反射体、右側（対向側）＝橙色反射体
  const delinWhiteMat = new THREE.MeshStandardMaterial({
    color: 0xf2f6fa,
    emissive: 0x556068,
    emissiveIntensity: 0.30,
    roughness: 0.22,
    metalness: 0.18,
  });
  const delinAmberMat = new THREE.MeshStandardMaterial({
    color: 0xff9810,
    emissive: 0x663400,
    emissiveIntensity: 0.35,
    roughness: 0.22,
    metalness: 0.18,
  });

  // =========================================================================
  // 1. 対面2車線アプローチ道路（3マップPBRアスファルト＋街渠エプロン＋排水グレーチング）
  // =========================================================================
  const roadLen = ROAD_LEN;
  const roadCenterZ = ROAD_CENTER_Z;
  // 長い1枚板のままだと路面と区画線の奥行きの誤差がずれてちらつくので、同じ位置で刻む
  const roadSegs = Math.round(roadLen / 4);
  // 帯状のもの（路面、区画線、排水帯）を敷く。トンネルの奥へは、模様が続くように同じ材質を継ぎ足す
  const layStrip = (x, y, width, mat) => {
    const strip = new THREE.Mesh(new THREE.PlaneGeometry(width, roadLen, 1, roadSegs), mat);
    strip.position.set(x, y, roadCenterZ);
    strip.receiveShadow = true;
    const deepGeo = new THREE.PlaneGeometry(width, TUNNEL_DEPTH, 1, Math.round(TUNNEL_DEPTH / 4));
    const uv = deepGeo.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setY(i, 1 + uv.getY(i) * (TUNNEL_DEPTH / roadLen));
    const deep = new THREE.Mesh(deepGeo, mat);
    deep.position.set(x, y, PORTAL_Z - TUNNEL_LEN - TUNNEL_DEPTH / 2);
    [strip, deep].forEach((m) => {
      m.rotation.x = -Math.PI / 2;
      root.add(m);
    });
  };
  const asphaltMaps = createSeamlessAsphaltPBR(Math.round(roadLen / 6.55));
  const roadMat = weather(new THREE.MeshStandardMaterial({
    map: asphaltMaps.map,
    roughnessMap: asphaltMaps.roughnessMap,
    normalMap: asphaltMaps.normalMap,
    normalScale: new THREE.Vector2(0.85, 0.85),
    roughness: 0.92,
    metalness: 0.02,
  }), "asphalt");
  // アスファルトは坑口まで。坑内は、1970年のトンネルで多かったコンクリート舗装
  const layRoad = (mat, zNear, zFar, toV) => {
    const len = zNear - zFar;
    const geo = new THREE.PlaneGeometry(7.6, len, 1, Math.round(len / 4));
    const uv = geo.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setY(i, toV(uv.getY(i) * len));
    const mesh = new THREE.Mesh(geo, mat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(ROAD_CX, 0.002, (zNear + zFar) / 2);
    mesh.receiveShadow = true;
    root.add(mesh);
  };
  layRoad(roadMat, ROAD_START_Z, PORTAL_Z, (m) => m / roadLen);
  layRoad(
    new THREE.MeshStandardMaterial({ map: createConcretePavementMap(7.6), roughness: 0.9 }),
    PORTAL_Z, PORTAL_Z - TUNNEL_LEN - TUNNEL_DEPTH, (m) => m / PAVEMENT_PERIOD
  );
  root.add(buildRoadWearDecals(ROAD_CX, PORTAL_Z), buildGroundContactAOs(PORTAL_Z));

  // 左右コンクリート街渠エプロン（外側線と縁石の間の排水帯）
  const apronPBR = createConcreteSlabPBR(1, Math.round(roadLen / 2.05));
  const apronMat = weather(new THREE.MeshStandardMaterial({
    map: apronPBR.map,
    normalMap: apronPBR.normalMap,
    normalScale: new THREE.Vector2(0.7, 0.7),
    roughness: 0.86,
  }), "slab");
  [-0.84, 6.40].forEach((ax) => layStrip(ax, 0.004, 0.24, apronMat));

  // U字溝スチール製グレーチング排水枡（8m間隔・左右）
  const grateMat = weather(new THREE.MeshStandardMaterial({
    map: createGratingTexture(),
    roughness: 0.48,
    metalness: 0.65,
  }), "galvanized");
  const grateGeo = new THREE.PlaneGeometry(0.28, 0.88);
  for (let z = 58; z >= PORTAL_Z + 1.5; z -= 8.0) {
    // 歩道のない区間では、側溝の蓋の列に混ざる
    (z > WALK_END_Z ? [-1.13, 6.69] : [-0.84, 6.40]).forEach((gx) => {
      const gr = new THREE.Mesh(grateGeo, grateMat);
      gr.rotation.x = -Math.PI / 2;
      gr.position.set(gx, z > WALK_END_Z ? 0.012 : 0.006, z);
      root.add(gr);
    });
  }

  const walkPBR = createConcreteSlabPBR(1, Math.round(APPROACH_LEN / 2.08));
  const walkMat = weather(new THREE.MeshStandardMaterial({
    map: walkPBR.map,
    normalMap: walkPBR.normalMap,
    normalScale: new THREE.Vector2(0.75, 0.75),
    roughness: 0.88,
  }), "slab");

  // トンネル内部の左右監査廊（内空幅9.0mに厳密収容：幅0.76m・高さ0.22m）
  const inspectLen = TUNNEL_LEN + TUNNEL_DEPTH;
  const inspectGeo = new THREE.BoxGeometry(0.76, 0.22, inspectLen);
  const inspectUv = inspectGeo.attributes.uv;
  for (let i = 0; i < inspectUv.count; i++) inspectUv.setY(i, inspectUv.getY(i) * (inspectLen / APPROACH_LEN));
  const leftInspect = new THREE.Mesh(inspectGeo, walkMat);
  leftInspect.position.set(ROAD_CX - ARCH_RX + 0.38, 0.11, PORTAL_Z - inspectLen / 2);
  const rightInspect = new THREE.Mesh(inspectGeo, walkMat);
  rightInspect.position.set(ROAD_CX + ARCH_RX - 0.38, 0.11, PORTAL_Z - inspectLen / 2);
  root.add(leftInspect, rightInspect);

  // 区画線 103「車道外側線」（白実線150mm）＆ 規制標示 102「追越しのための右側部分はみ出し通行禁止」（黄実線150mm・JIS K 5665準拠）
  const whiteLineMat = weather(new THREE.MeshStandardMaterial({ map: createWeatheredRoadLineTexture("#dfe3e7", 8123, Math.round(roadLen / 4.68)), roughness: 0.84, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }), "line");
  [-0.72, 6.28].forEach((lx) => layStrip(lx, 0.005, 0.15, whiteLineMat));

  const centerLineMat = weather(new THREE.MeshStandardMaterial({ map: createWeatheredRoadLineTexture("#e89b14", 8231, Math.round(roadLen / 4.68)), roughness: 0.80, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }), "line");
  layStrip(ROAD_CX, 0.006, 0.15, centerLineMat);
  root.add(buildPavementMarkings(ROAD_CX, PORTAL_Z));
  root.add(buildBoardWorks());

  // 3D反射式道路鋲（キャッツアイ：アルミ鋳造台座＋両面アンバー反射レンズ・4m間隔）
  const studBaseGeo = new THREE.BoxGeometry(0.13, 0.022, 0.13);
  const studLensGeo = new THREE.BoxGeometry(0.095, 0.014, 0.142);
  const studLensMat = new THREE.MeshStandardMaterial({
    color: 0xffb830,
    emissive: 0xff8800,
    emissiveIntensity: 0.30,
    roughness: 0.20,
    metalness: 0.35,
  });
  const studZList = [];
  for (let z = 148; z > PORTAL_Z - TUNNEL_LEN - TUNNEL_DEPTH; z -= 4.0) studZList.push(z);
  const studBases = new THREE.InstancedMesh(studBaseGeo, mats.galvanized, studZList.length);
  const studLenses = new THREE.InstancedMesh(studLensGeo, studLensMat, studZList.length);
  const dummy = new THREE.Object3D();
  studZList.forEach((z, i) => {
    dummy.position.set(ROAD_CX, 0.013, z);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    studBases.setMatrixAt(i, dummy.matrix);
    dummy.position.set(ROAD_CX, 0.018, z);
    dummy.updateMatrix();
    studLenses.setMatrixAt(i, dummy.matrix);
  });
  studBases.instanceMatrix.needsUpdate = true;
  studLenses.instanceMatrix.needsUpdate = true;
  root.add(studBases, studLenses);

  // =========================================================================
  // 2. 実物仕様 道路付属設備（Gr-B-2Eガードレール・標識2基・TS8B-S照明灯2基）
  // =========================================================================
  GUARDRAIL_RUNS.forEach(({ x, z0, z1, face, step, delin, isNew }) => {
    const delinMat = delin === "amber" ? delinAmberMat : delinWhiteMat;
    const [beam, post] = isNew ? [guardrailMat, newMats.galvanized] : [oldRailMat, mats.galvanized];
    root.add(buildWBeamGuardrailRun(x, z0, z1, face, beam, post, delinMat, step, !isNew));
  });

  root.add(buildRoadSigns(mats));

  const streetLensMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.55, 0.55, 0.55), toneMapped: false });
  // 坑口の1本は、開通のころに主流だった水銀灯のまま。高圧ナトリウム灯が広まるのは1975年ごろから
  const mercuryLensMat = new THREE.MeshBasicMaterial({ toneMapped: false });
  const lampR = buildStreetLamp(LAMP_PORTAL.x, LAMP_PORTAL.z, -1, mats.galvanized, mats.darkMetal, mats.stainless, mercuryLensMat, 0xc4e2ff);
  const lampL = buildStreetLamp(LAMP_BOARD.x, LAMP_BOARD.z, 1, mats.galvanized, mats.darkMetal, mats.stainless, streetLensMat);
  root.add(lampR.group, lampL.group);

  // =========================================================================
  // 3. 2車線コンクリート・トンネル坑門（at z = PORTAL_Z）
  // =========================================================================
  const portalGroup = new THREE.Group();
  portalGroup.name = "Tunnel_Portal";
  portalGroup.position.set(ROAD_CX, 0, PORTAL_Z);

  const portalW = 15.6;
  const portalH = 8.9;
  const portalThick = 1.4;
  // 単一の門型外周輪郭で坑門壁を生成（holes による y=0 車道横断シルの発生を防止）
  const archPts = getTunnelArchPoints(32);
  const wallShape = new THREE.Shape();
  wallShape.moveTo(-portalW / 2, -0.25);
  wallShape.lineTo(-ARCH_RX, -0.25);
  for (let i = 0; i < archPts.length; i++) {
    wallShape.lineTo(archPts[i].x, archPts[i].y);
  }
  wallShape.lineTo(ARCH_RX, -0.25);
  wallShape.lineTo(portalW / 2, -0.25);
  wallShape.lineTo(portalW / 2, portalH);
  wallShape.lineTo(-portalW / 2, portalH);
  wallShape.closePath();

  const portalWallGeo = new THREE.ExtrudeGeometry(wallShape, {
    depth: portalThick,
    bevelEnabled: true,
    bevelThickness: 0.04,
    bevelSize: 0.04,
    bevelSegments: 2,
  });
  portalWallGeo.translate(0, 0, -portalThick);
  const portalWall = new THREE.Mesh(portalWallGeo, portalMat);
  portalWall.castShadow = true;
  portalWall.receiveShadow = true;
  portalGroup.add(portalWall);

  // 笠コンクリート（パラペットコーピング）＋アーチ縁取り化粧リング
  const coping = new THREE.Mesh(new THREE.BoxGeometry(portalW + 0.55, 0.36, portalThick + 0.50), portalMat);
  coping.position.set(0, portalH + 0.16, -portalThick / 2 + 0.06);
  coping.castShadow = true;
  coping.receiveShadow = true;
  portalGroup.add(coping);
  portalGroup.add(buildPortalUpperDrainage(portalW, portalH, portalThick, portalMat, mats));
  portalGroup.add(buildRockfallProtectionFence(portalW, portalH, mats));

  const ringShape = new THREE.Shape();
  const outerPts = [];
  for (let i = 0; i <= 32; i++) {
    const theta = Math.PI - (i / 32) * Math.PI;
    outerPts.push(new THREE.Vector2(Math.cos(theta) * (ARCH_RX + 0.34), ARCH_WALL_H + Math.sin(theta) * (ARCH_RY + 0.34)));
  }
  ringShape.moveTo(-(ARCH_RX + 0.34), 0);
  outerPts.forEach((p) => ringShape.lineTo(p.x, p.y));
  ringShape.lineTo(ARCH_RX + 0.34, 0);
  ringShape.lineTo(ARCH_RX, 0);
  for (let i = archPts.length - 1; i >= 0; i--) ringShape.lineTo(archPts[i].x, archPts[i].y);
  ringShape.closePath();
  const archRing = new THREE.Mesh(new THREE.ExtrudeGeometry(ringShape, { depth: 0.15, bevelEnabled: false }), portalMat);
  portalGroup.add(archRing);

  portalGroup.add(buildPortalPlates({ nameY: 7.62, plaqueX: -ARCH_RX - 0.78, plaqueY: 2.68 }));

  // 左右ゼブラ反射板（坑口障害物標示：車道側へ下向き45度の「ハの字」・アルミ枠付き）
  const hazardLeftMat = new THREE.MeshStandardMaterial({
    map: createHazardStripeTexture(true),
    roughness: 0.34,
    metalness: 0.16,
  });
  const hazardRightMat = new THREE.MeshStandardMaterial({
    map: createHazardStripeTexture(false),
    roughness: 0.34,
    metalness: 0.16,
  });
  [
    [-ARCH_RX - 0.18, hazardLeftMat],
    [ARCH_RX + 0.18, hazardRightMat],
  ].forEach(([hx, mat]) => {
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.32, 1.20, 0.035), mats.galvanized);
    frame.position.set(hx, 1.25, 0.15);
    const hz = new THREE.Mesh(new THREE.BoxGeometry(0.28, 1.15, 0.042), mat);
    hz.position.set(hx, 1.25, 0.16);
    portalGroup.add(frame, hz);
  });

  // 左坑口脇 押ボタン式通報装置（P）＋赤色位置表示灯
  const sosLampMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 0.22, 0.15), toneMapped: false });
  portalGroup.add(buildPortalPushButtonBox(-ARCH_RX - 0.72, 1.62, 0.10, mats, sosLampMat));

  // =========================================================================
  // 4. トンネル内部（覆工・打継目地・タイル腰壁・ジェットファン・非常用設備・照明）
  // =========================================================================
  const boreLen = TUNNEL_LEN + TUNNEL_DEPTH;
  const liningPts = getTunnelArchPoints(28);
  const liningPos = [];
  const liningUV = [];
  // 横は断面に沿った長さの割合、縦は奥行き
  const alongArch = [0];
  for (let i = 1; i < liningPts.length; i++) alongArch.push(alongArch[i - 1] + liningPts[i].distanceTo(liningPts[i - 1]));
  const archLen = alongArch.at(-1);
  const liningIdx = [];
  const segZ = 24;
  const liningZ0 = portalThick - 0.02; // 坑門の厚みの分は、坑門の内面が見える
  for (let iz = 0; iz <= segZ; iz++) {
    const depth = liningZ0 + (iz / segZ) * (boreLen - liningZ0);
    for (let ip = 0; ip < liningPts.length; ip++) {
      liningPos.push(liningPts[ip].x, liningPts[ip].y, -depth);
      liningUV.push(alongArch[ip] / archLen, depth / LINING_PERIOD);
    }
  }
  const stride = liningPts.length;
  for (let iz = 0; iz < segZ; iz++) {
    for (let ip = 0; ip < stride - 1; ip++) {
      const a = iz * stride + ip;
      const b = (iz + 1) * stride + ip;
      const c = (iz + 1) * stride + (ip + 1);
      const d = iz * stride + (ip + 1);
      liningIdx.push(a, b, d, b, c, d);
    }
  }
  const liningPBR = createLiningPBR(archLen, ARCH_WALL_H + 0.14); // 継ぎ目はタイルのすぐ上
  const tunnelLiningMat = new THREE.MeshStandardMaterial({
    map: liningPBR.map,
    normalMap: liningPBR.normalMap,
    normalScale: new THREE.Vector2(0.8, 0.8),
    roughness: 0.94,
    metalness: 0.02,
    side: THREE.DoubleSide,
  });
  const liningGeo = new THREE.BufferGeometry();
  liningGeo.setIndex(liningIdx);
  liningGeo.setAttribute("position", new THREE.Float32BufferAttribute(liningPos, 3));
  liningGeo.setAttribute("uv", new THREE.Float32BufferAttribute(liningUV, 2));
  liningGeo.computeVertexNormals();
  portalGroup.add(new THREE.Mesh(liningGeo, tunnelLiningMat));

  // 水のしみ出す継ぎ目にかぶせた樋
  portalGroup.add(buildDripChannels(liningPts, boreLen));

  portalGroup.add(buildInspectionMarks(liningPts));

  // 坑内左右の白色タイル腰壁（目地＆下部排ガス汚れ付き）
  const tileWallGeo = new THREE.PlaneGeometry(boreLen, ARCH_WALL_H - 0.22);
  const tileUv = tileWallGeo.attributes.uv;
  for (let i = 0; i < tileUv.count; i++) tileUv.setX(i, tileUv.getX(i) * (boreLen / TUNNEL_LEN));
  const leftTile = new THREE.Mesh(tileWallGeo, tunnelTileMat);
  leftTile.rotation.y = Math.PI / 2;
  leftTile.position.set(-ARCH_RX + 0.03, 0.22 + (ARCH_WALL_H - 0.22) / 2, -boreLen / 2);
  const rightTile = new THREE.Mesh(tileWallGeo, tunnelTileMat);
  rightTile.rotation.y = -Math.PI / 2;
  rightTile.position.set(ARCH_RX - 0.03, 0.22 + (ARCH_WALL_H - 0.22) / 2, -boreLen / 2);
  portalGroup.add(leftTile, rightTile);

  // 口径φ1,030mm×全長3.6m 大型ジェットファン2基（防振吊り金具＋落下防止ワイヤー付き）
  const fanCasingMat = weather(new THREE.MeshStandardMaterial({ color: 0x6d7378, roughness: 0.6, metalness: 0.4 }), "sooty");
  portalGroup.add(buildJetFan(-1.35, 5.45, -7.2, fanCasingMat, mats.darkMetal, mats.galvanized, mats.stainless));
  portalGroup.add(buildJetFan(1.35, 5.45, -7.2, fanCasingMat, mats.darkMetal, mats.galvanized, mats.stainless));

  // 坑内非常用設備（左壁：消火栓・消火器・押ボタン一体盤 / 右壁：非常電話＋国交省標準W1200×H400誘導表示板）
  for (let d = HYDRANT_FIRST; d < boreLen - 10; d += HYDRANT_PITCH) {
    portalGroup.add(buildTunnelHydrantCabinet(-ARCH_RX + 0.14, -d, mats, sosLampMat));
  }
  portalGroup.add(buildTunnelEmergencyPhone(ARCH_RX - 0.19, -12.5, mats));
  for (let d = GUIDE_SIGN_PITCH; d < boreLen - 10; d += GUIDE_SIGN_PITCH) {
    portalGroup.add(buildTunnelExitGuideSign(ARCH_RX - 0.08, 2.02, -d, `${d} m`, false, mats));
  }

  // ケーブルラック＋低圧ナトリウムランプ（SOX）トンネル照明灯具
  // 低圧ナトリウム特有の単色に近い深い橙光（589nm・約1800K）
  const sodiumMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(2.5, 0.92, 0.08),
    toneMapped: false,
  });
  // 30年のうちに暗くなった灯と、切れかけて赤みの残る灯、切れた灯
  const lampMats = {
    bright: sodiumMat,
    dim: new THREE.MeshBasicMaterial({ toneMapped: false }),
    dying: new THREE.MeshBasicMaterial({ toneMapped: false }),
    dead: weather(new THREE.MeshStandardMaterial({ color: 0x6e695e, roughness: 0.6 }), "sooty"),
  };
  buildCableRackAndLighting(portalGroup, TUNNEL_LEN, boreLen, mats, lampMats);
  portalGroup.add(buildTunnelDepth(lampMats));
  portalGroup.add(buildOldSwitchBox(ARCH_RX - 0.13, -4.4, mats));

  // ラジオの再放送に使う太いケーブル。案内の標識は、実例が見つからないので置いていない
  const radioY = 4.55;
  const radioX = -ARCH_RX * Math.sqrt(1 - ((radioY - ARCH_WALL_H) / ARCH_RY) ** 2) + 0.10;
  const radioCable = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, boreLen - 1.2, 8).rotateX(Math.PI / 2), mats.darkMetal);
  radioCable.position.set(radioX, radioY, -boreLen / 2);
  portalGroup.add(radioCable);
  const hangerGeo = new THREE.BoxGeometry(0.11, 0.022, 0.03);
  for (let z = -1.2; z > -TUNNEL_LEN; z -= 1.6) {
    const hanger = new THREE.Mesh(hangerGeo, mats.galvanized);
    hanger.position.set(radioX - 0.045, radioY, z);
    portalGroup.add(hanger);
  }

  // 坑口から外へ漏れる光。坑内の明るさは tunnel-light.js が決めるので、坑外だけを照らす
  const portalSpillLight = new THREE.PointLight(0xff8a18, 2.2, 15.0, 1.75);
  portalSpillLight.position.set(0, 4.6, 1.4);
  const portalSodiumLight = new THREE.PointLight(0xff7f0e, 12.0, 18.0, 1.7);
  portalSodiumLight.position.set(0, 5.2, -2.8);
  portalGroup.add(portalSpillLight, portalSodiumLight);

  root.add(portalGroup);

  const tunnelLight = createTunnelLight(THREE);
  tunnelLight.apply(root);

  // =========================================================================
  // 5. 山の地形、もたれ式擁壁、法枠とモルタル吹付け、路肩、林
  // =========================================================================
  const terrain = buildTerrainAndVegetation({
    roadCx: ROAD_CX,
    portalZ: PORTAL_Z,
    portalMat,
    mats,
  });
  const village = buildVillage(terrain.sampleH);
  root.add(terrain.group, village.group, buildAddedWorks(terrain.sampleH));
  mapByWorldSize(root, portalMat, FORMWORK_SIZE);

  // =========================================================================
  // 6. 昼夜連動更新
  // =========================================================================
  function setTimeMode(isNight) {
    // 低圧ナトリウムランプ（SOX）：昼間も入口緩和照明が深いオレンジで点灯、夜間は坑口外へ温かく漏れ出す
    tunnelLight.setTimeMode(isNight);
    village.setTimeMode(isNight);
    terrain.setTimeMode(isNight);
    portalSpillLight.intensity = isNight ? 9.5 : 2.2;
    portalSodiumLight.intensity = isNight ? 20.0 : 12.0;
    sodiumMat.color.setRGB(
      isNight ? 2.9 : 2.4,
      isNight ? 1.05 : 0.88,
      isNight ? 0.10 : 0.08
    );
    lampMats.dim.color.copy(sodiumMat.color).multiplyScalar(0.42);
    lampMats.dying.color.setRGB(0.62, 0.10, 0.03).multiplyScalar(isNight ? 1 : 0.85);
    studLensMat.emissiveIntensity = isNight ? 1.45 : 0.25;
    delinWhiteMat.emissiveIntensity = isNight ? 1.10 : 0.25;
    delinAmberMat.emissiveIntensity = isNight ? 1.15 : 0.25;
    // コブラヘッド型高圧ナトリウムランプ（HPS）：夜間は黄金オレンジ発光、昼間は乳白ガラスグローブ
    streetLensMat.color.setRGB(
      isNight ? 2.6 : 0.62,
      isNight ? 1.45 : 0.60,
      isNight ? 0.32 : 0.54
    );
    mercuryLensMat.color.setRGB(...(isNight ? [1.75, 2.25, 2.35] : [0.58, 0.61, 0.60]));
    lampR.light.intensity = isNight ? 17.0 : 0.0;
    lampL.light.intensity = isNight ? 15.0 : 0.0;
  }

  /** 坑口と坑内の赤色表示灯（通報があると点滅する） */
  function setAlarmLamps(on) {
    if (on) sosLampMat.color.setRGB(2.2, 0.22, 0.15);
    else sosLampMat.color.setRGB(0.16, 0.016, 0.012);
  }

  return { group: root, setTimeMode, setAlarmLamps };
}
