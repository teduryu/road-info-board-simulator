/**
 * 第3世代 横型TIB 周辺環境ビルダー（超精細 2車線アプローチ道路・道路付属設備・NATMトンネル坑口・山岳地形）
 * - 3マップPBRアスファルト（わだち艶むら・ひび割れ・補修パッチ・骨材バンプ）＋街渠エプロン＋U字溝グレーチング
 * - surroundings-equipment.js による国交省・道路協会準拠の道路付属設備・トンネル非常用設備・換気照明設備
 * - 実寸NATM馬蹄形コンクリート坑門・タイル目地腰壁・覆工打継目地・監査歩廊手すり・ケーブルラック
 * - surroundings-terrain.js による連続fBm山岳地形・実体3D法枠・もたれ式擁壁・多層有機樹木群
 */

import * as THREE from "three";
import { buildTerrainAndVegetation } from "./surroundings-terrain.js";
import {
  createSeamlessAsphaltPBR,
  buildRoadWearDecals,
  createWeatheredRoadLineTexture,
  createConcreteSlabPBR,
  createCurbBlockPBR,
  createFormworkNormalMap,
  createTunnelLiningPBR,
  buildGroundContactAOs,
} from "./surroundings-pbr.js";
import {
  buildWBeamGuardrailRun,
  buildRoadSigns,
  buildStreetLamp,
  buildLocalControlCabinet,
  buildPortalPushButtonBox,
  buildTunnelHydrantCabinet,
  buildTunnelEmergencyPhone,
  buildTunnelExitGuideSign,
  buildJetFan,
  buildTunnelGalleryAndLighting,
  buildPortalUpperDrainage,
  buildRockfallProtectionFence,
  buildRoadDecelerationMarkings,
} from "./surroundings-equipment.js";

const ROAD_CX = 2.78;     // 中央線X（左外側線 -0.72m 〜 右外側線 +6.28m、車道幅7.0m）
const PORTAL_Z = -11.5;   // トンネル坑門前面Z
const TUNNEL_LEN = 28.0;  // 坑内奥行（-11.5m 〜 -39.5m）
const ARCH_RX = 4.50;     // トンネル内空半幅（全幅9.0m）
const ARCH_WALL_H = 2.30; // 側壁立上がり高さ
const ARCH_RY = 4.30;     // アーチ半径Y（頂部高さ 6.60m）

function makePrng(seedInit) {
  let s = seedInit;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

/**
 * 3マップ PBR アスファルト舗装（Albedo / Roughness / Bump：わだち艶むら・クラック・補修パッチ）
 */
function createRoadAsphaltMaps() {
  const w = 512;
  const h = 512;

  const albCanvas = document.createElement("canvas");
  albCanvas.width = w;
  albCanvas.height = h;
  const actx = albCanvas.getContext("2d");

  const roughCanvas = document.createElement("canvas");
  roughCanvas.width = w;
  roughCanvas.height = h;
  const rctx = roughCanvas.getContext("2d");

  const bumpCanvas = document.createElement("canvas");
  bumpCanvas.width = w;
  bumpCanvas.height = h;
  const bctx = bumpCanvas.getContext("2d");

  actx.fillStyle = "#313337";
  actx.fillRect(0, 0, w, h);
  rctx.fillStyle = "rgb(225,225,225)";
  rctx.fillRect(0, 0, w, h);
  bctx.fillStyle = "rgb(128,128,128)";
  bctx.fillRect(0, 0, w, h);

  const rand = makePrng(4099);
  for (let i = 0; i < 24000; i++) {
    const x = rand() * w;
    const y = rand() * h;
    const v = Math.floor(30 + rand() * 42);
    actx.fillStyle = `rgb(${v},${v},${v + 2})`;
    actx.fillRect(x, y, 1.4, 1.4);

    const bv = Math.floor(92 + rand() * 72);
    bctx.fillStyle = `rgb(${bv},${bv},${bv})`;
    bctx.fillRect(x, y, 1.5, 1.5);
  }

  // タイヤ走行帯（わだち）：暗く研磨されてラフネス低下
  [0.18, 0.34, 0.66, 0.82].forEach((u) => {
    const cx = u * w;
    const ag = actx.createLinearGradient(cx - 32, 0, cx + 32, 0);
    ag.addColorStop(0.0, "rgba(18,19,21,0.0)");
    ag.addColorStop(0.5, "rgba(16,17,19,0.28)");
    ag.addColorStop(1.0, "rgba(18,19,21,0.0)");
    actx.fillStyle = ag;
    actx.fillRect(cx - 32, 0, 64, h);

    const rg = rctx.createLinearGradient(cx - 30, 0, cx + 30, 0);
    rg.addColorStop(0.0, "rgba(155,155,155,0.0)");
    rg.addColorStop(0.5, "rgba(148,148,148,0.68)");
    rg.addColorStop(1.0, "rgba(155,155,155,0.0)");
    rctx.fillStyle = rg;
    rctx.fillRect(cx - 30, 0, 60, h);
  });

  // 舗装補修パッチ
  actx.fillStyle = "rgba(22,23,26,0.45)";
  actx.fillRect(w * 0.14, h * 0.28, w * 0.22, h * 0.16);
  actx.strokeStyle = "rgba(12,13,15,0.65)";
  actx.lineWidth = 2;
  actx.strokeRect(w * 0.14, h * 0.28, w * 0.22, h * 0.16);

  // 微細な路面ひび割れ（クラック）
  actx.strokeStyle = "rgba(15,16,18,0.55)";
  bctx.strokeStyle = "rgb(45,45,45)";
  actx.lineWidth = 1.1;
  bctx.lineWidth = 1.3;
  for (let c = 0; c < 6; c++) {
    let cx = rand() * w;
    let cy = rand() * h;
    actx.beginPath();
    bctx.beginPath();
    actx.moveTo(cx, cy);
    bctx.moveTo(cx, cy);
    for (let s = 0; s < 14; s++) {
      cx += (rand() - 0.5) * 26;
      cy += 10 + rand() * 16;
      actx.lineTo(cx, cy);
      bctx.lineTo(cx, cy);
    }
    actx.stroke();
    bctx.stroke();
  }

  const wrap = (c, isColor) => {
    const t = new THREE.CanvasTexture(c);
    if (isColor) t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(1, 10);
    t.anisotropy = 4;
    return t;
  };
  return {
    map: wrap(albCanvas, true),
    roughnessMap: wrap(roughCanvas, false),
    bumpMap: wrap(bumpCanvas, false),
  };
}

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

function createPortalConcreteTexture() {
  const w = 512;
  const h = 512;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");

  ctx.fillStyle = "#8a8c88";
  ctx.fillRect(0, 0, w, h);

  const rand = makePrng(7711);
  for (let i = 0; i < 14000; i++) {
    const x = rand() * w;
    const y = rand() * h;
    const g = Math.floor(110 + rand() * 48);
    ctx.fillStyle = `rgba(${g},${g},${g - 2},0.34)`;
    ctx.fillRect(x, y, 1.8, 1.8);
  }

  ctx.strokeStyle = "rgba(44,46,44,0.42)";
  ctx.lineWidth = 1.6;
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
      ctx.arc(x, y, 2.3, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  for (let i = 0; i < 95; i++) {
    const x = rand() * w;
    const len = 80 + rand() * 340;
    const sw = 2 + rand() * 10;
    const a = 0.05 + rand() * 0.17;
    const grad = ctx.createLinearGradient(x, 0, x, len);
    grad.addColorStop(0, `rgba(24,23,21,${a})`);
    grad.addColorStop(1, "rgba(24,23,21,0.0)");
    ctx.fillStyle = grad;
    ctx.fillRect(x - sw / 2, 0, sw, len);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 1.5);
  return tex;
}

function createTunnelTileTexture() {
  const w = 256;
  const h = 256;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");

  ctx.fillStyle = "#b4b8b4";
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = "rgba(65,68,66,0.42)";
  ctx.lineWidth = 1.5;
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

  const soot = ctx.createLinearGradient(0, h * 0.45, 0, h);
  soot.addColorStop(0, "rgba(26,25,24,0.0)");
  soot.addColorStop(1, "rgba(24,23,22,0.58)");
  ctx.fillStyle = soot;
  ctx.fillRect(0, h * 0.45, w, h * 0.55);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.repeat.set(12, 1);
  return tex;
}

function createTunnelNameplateTexture() {
  const w = 512;
  const h = 152;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");

  // 鋳造ブロンズ暗色地＋二重縁取り
  ctx.fillStyle = "#1b2025";
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = "#cfd4da";
  ctx.lineWidth = 6;
  ctx.strokeRect(8, 8, w - 16, h - 16);
  ctx.strokeStyle = "#8a929a";
  ctx.lineWidth = 2;
  ctx.strokeRect(16, 16, w - 32, h - 32);

  ctx.fillStyle = "#eef2f6";
  ctx.textAlign = "center";
  ctx.font = "bold 42px sans-serif";
  ctx.fillText("新 国 見 ト ン ネ ル", w / 2, 70);
  ctx.fillStyle = "#c8d0d8";
  ctx.font = "bold 22px monospace";
  ctx.fillText("延 長  1,240 m   ／   2021年3月竣工", w / 2, 114);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function createHazardStripeTexture() {
  const w = 128;
  const h = 256;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");

  ctx.fillStyle = "#e6b818";
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = "#181a1d";
  for (let y = -w; y < h + w; y += 44) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y + w * 0.75);
    ctx.lineTo(w, y + w * 0.75 + 22);
    ctx.lineTo(0, y + 22);
    ctx.closePath();
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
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

export function buildSurroundings(mats) {
  const root = new THREE.Group();
  root.name = "Road_And_Tunnel_Surroundings";

  const portalConcreteTex = createPortalConcreteTexture();
  const portalMat = new THREE.MeshStandardMaterial({
    map: portalConcreteTex,
    normalMap: createFormworkNormalMap(),
    normalScale: new THREE.Vector2(0.85, 0.85),
    roughness: 0.88,
    metalness: 0.04,
  });
  const tunnelLiningPBR = createTunnelLiningPBR();
  const tunnelLiningMat = new THREE.MeshStandardMaterial({
    map: tunnelLiningPBR.map,
    normalMap: tunnelLiningPBR.normalMap,
    normalScale: new THREE.Vector2(0.9, 0.9),
    roughness: 0.94,
    metalness: 0.02,
    side: THREE.DoubleSide,
  });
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
  const roadLen = 65.5;
  const roadCenterZ = (26.0 + (PORTAL_Z - TUNNEL_LEN)) / 2;
  const asphaltMaps = createSeamlessAsphaltPBR();
  const roadMat = new THREE.MeshStandardMaterial({
    map: asphaltMaps.map,
    roughnessMap: asphaltMaps.roughnessMap,
    normalMap: asphaltMaps.normalMap,
    normalScale: new THREE.Vector2(0.85, 0.85),
    roughness: 0.92,
    metalness: 0.06,
  });
  const carriageway = new THREE.Mesh(new THREE.PlaneGeometry(7.6, roadLen), roadMat);
  carriageway.rotation.x = -Math.PI / 2;
  carriageway.position.set(ROAD_CX, 0.002, roadCenterZ);
  carriageway.receiveShadow = true;
  root.add(carriageway, buildRoadWearDecals(ROAD_CX, PORTAL_Z), buildGroundContactAOs(PORTAL_Z));

  // 左右コンクリート街渠エプロン（外側線と縁石の間の排水帯）
  const apronPBR = createConcreteSlabPBR(1, 32);
  const apronMat = new THREE.MeshStandardMaterial({
    map: apronPBR.map,
    normalMap: apronPBR.normalMap,
    normalScale: new THREE.Vector2(0.7, 0.7),
    roughness: 0.86,
  });
  [-0.84, 6.40].forEach((ax) => {
    const apron = new THREE.Mesh(new THREE.PlaneGeometry(0.24, roadLen), apronMat);
    apron.rotation.x = -Math.PI / 2;
    apron.position.set(ax, 0.004, roadCenterZ);
    apron.receiveShadow = true;
    root.add(apron);
  });

  // U字溝スチール製グレーチング排水枡（8m間隔・左右）
  const grateMat = new THREE.MeshStandardMaterial({
    map: createGratingTexture(),
    roughness: 0.48,
    metalness: 0.65,
  });
  const grateGeo = new THREE.PlaneGeometry(0.28, 0.88);
  for (let z = 18; z >= PORTAL_Z + 1.5; z -= 8.0) {
    [-0.84, 6.40].forEach((gx) => {
      const gr = new THREE.Mesh(grateGeo, grateMat);
      gr.rotation.x = -Math.PI / 2;
      gr.position.set(gx, 0.006, z);
      root.add(gr);
    });
  }

  // 左右の管理用歩道・路肩コンクリート（アプローチ区間のみ）
  const approachLen = 26.0 - PORTAL_Z;
  const approachCz = (26.0 + PORTAL_Z) / 2;
  const walkPBR = createConcreteSlabPBR(1, 18);
  const walkMat = new THREE.MeshStandardMaterial({
    map: walkPBR.map,
    normalMap: walkPBR.normalMap,
    normalScale: new THREE.Vector2(0.75, 0.75),
    roughness: 0.88,
  });
  const leftWalk = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.14, approachLen), walkMat);
  leftWalk.position.set(-1.74, 0.07, approachCz);
  leftWalk.receiveShadow = true;
  const rightWalk = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.14, approachLen), walkMat);
  rightWalk.position.set(7.30, 0.07, approachCz);
  rightWalk.receiveShadow = true;
  root.add(leftWalk, rightWalk);

  // トンネル内部の左右監査廊（内空幅9.0mに厳密収容：幅0.76m・高さ0.22m）
  const inspectGeo = new THREE.BoxGeometry(0.76, 0.22, TUNNEL_LEN);
  const leftInspect = new THREE.Mesh(inspectGeo, walkMat);
  leftInspect.position.set(ROAD_CX - ARCH_RX + 0.38, 0.11, PORTAL_Z - TUNNEL_LEN / 2);
  const rightInspect = new THREE.Mesh(inspectGeo, walkMat);
  rightInspect.position.set(ROAD_CX + ARCH_RX - 0.38, 0.11, PORTAL_Z - TUNNEL_LEN / 2);
  root.add(leftInspect, rightInspect);

  // 外側白線（150mm）＆ 追越禁止オレンジ中央実線（150mm）
  const whiteLineMat = new THREE.MeshStandardMaterial({ map: createWeatheredRoadLineTexture("#d8dce0", 8123), roughness: 0.84 });
  [-0.72, 6.28].forEach((lx) => {
    const line = new THREE.Mesh(new THREE.PlaneGeometry(0.15, roadLen), whiteLineMat);
    line.rotation.x = -Math.PI / 2;
    line.position.set(lx, 0.005, roadCenterZ);
    line.receiveShadow = true;
    root.add(line);
  });

  const centerLineMat = new THREE.MeshStandardMaterial({ map: createWeatheredRoadLineTexture("#da8b18", 8231), roughness: 0.80 });
  const centerLine = new THREE.Mesh(new THREE.PlaneGeometry(0.15, roadLen), centerLineMat);
  centerLine.rotation.x = -Math.PI / 2;
  centerLine.position.set(ROAD_CX, 0.006, roadCenterZ);
  centerLine.receiveShadow = true;
  root.add(centerLine);
  root.add(buildRoadDecelerationMarkings(ROAD_CX, PORTAL_Z));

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
  for (let z = 20; z >= PORTAL_Z - TUNNEL_LEN + 4; z -= 4.0) studZList.push(z);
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

  // 右側L型縁石
  const curbPBR = createCurbBlockPBR(62);
  const rightCurb = new THREE.Mesh(
    new THREE.BoxGeometry(0.18, 0.14, approachLen),
    new THREE.MeshStandardMaterial({
      map: curbPBR.map,
      normalMap: curbPBR.normalMap,
      normalScale: new THREE.Vector2(0.85, 0.85),
      roughness: 0.86,
    })
  );
  rightCurb.position.set(6.52, 0.07, approachCz);
  rightCurb.receiveShadow = true;
  root.add(rightCurb);

  // =========================================================================
  // 2. 実物仕様 道路付属設備（Gr-B-2Eガードレール・標識2基・路側制御盤・TS8B-S照明灯2基）
  // =========================================================================
  root.add(buildWBeamGuardrailRun(-1.84, 1.8, 22.0, 1, guardrailMat, mats.galvanized, delinWhiteMat));
  root.add(buildWBeamGuardrailRun(-1.84, -10.8, -1.8, 1, guardrailMat, mats.galvanized, delinWhiteMat));
  root.add(buildWBeamGuardrailRun(7.38, -10.8, 22.0, -1, guardrailMat, mats.galvanized, delinAmberMat));

  root.add(buildRoadSigns(mats));
  root.add(buildLocalControlCabinet(mats));

  const streetLensMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.55, 0.55, 0.55), toneMapped: false });
  const lampR = buildStreetLamp(7.10, 4.8, -1, mats.galvanized, mats.darkMetal, mats.stainless, streetLensMat);
  const lampL = buildStreetLamp(-1.55, 14.5, 1, mats.galvanized, mats.darkMetal, mats.stainless, streetLensMat);
  root.add(lampR.group, lampL.group);

  // =========================================================================
  // 3. 実寸NATM 2車線コンクリート・トンネル坑門（at z = -11.5m）
  // =========================================================================
  const portalGroup = new THREE.Group();
  portalGroup.name = "Tunnel_Portal";
  portalGroup.position.set(ROAD_CX, 0, PORTAL_Z);

  const portalW = 15.6;
  const portalH = 8.9;
  const portalThick = 1.4;
  const wallShape = new THREE.Shape();
  wallShape.moveTo(-portalW / 2, 0);
  wallShape.lineTo(portalW / 2, 0);
  wallShape.lineTo(portalW / 2, portalH);
  wallShape.lineTo(-portalW / 2, portalH);
  wallShape.closePath();

  const archPts = getTunnelArchPoints(32);
  const archHole = new THREE.Path();
  archHole.moveTo(archPts[0].x, archPts[0].y);
  for (let i = 1; i < archPts.length; i++) archHole.lineTo(archPts[i].x, archPts[i].y);
  archHole.closePath();
  wallShape.holes.push(archHole);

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

  // 坑門銘板（「新国見トンネル 延長 1,240m / 2021年3月竣工」＋四隅ステンレスボルト）
  const nameplate = new THREE.Mesh(
    new THREE.BoxGeometry(3.2, 0.92, 0.09),
    new THREE.MeshStandardMaterial({
      map: createTunnelNameplateTexture(),
      roughness: 0.40,
      metalness: 0.28,
    })
  );
  nameplate.position.set(0, 7.62, 0.08);
  portalGroup.add(nameplate);
  const npBoltGeo = new THREE.CylinderGeometry(0.022, 0.022, 0.03, 6).rotateX(Math.PI / 2);
  [[-1.46, 0.34], [1.46, 0.34], [-1.46, -0.34], [1.46, -0.34]].forEach(([bx, by]) => {
    const nb = new THREE.Mesh(npBoltGeo, mats.stainless);
    nb.position.set(bx, 7.62 + by, 0.13);
    portalGroup.add(nb);
  });

  // 左右ゼブラ反射板（坑口視線誘導板・アルミ枠付き）
  const hazardMat = new THREE.MeshStandardMaterial({
    map: createHazardStripeTexture(),
    roughness: 0.34,
    metalness: 0.16,
  });
  [-ARCH_RX - 0.18, ARCH_RX + 0.18].forEach((hx) => {
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.32, 1.20, 0.035), mats.galvanized);
    frame.position.set(hx, 1.25, 0.15);
    const hz = new THREE.Mesh(new THREE.BoxGeometry(0.28, 1.15, 0.042), hazardMat);
    hz.position.set(hx, 1.25, 0.16);
    portalGroup.add(frame, hz);
  });

  // 左坑口脇 押ボタン式通報装置（P）＋赤色位置表示灯
  const sosLampMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 0.22, 0.15), toneMapped: false });
  portalGroup.add(buildPortalPushButtonBox(-ARCH_RX - 0.72, 1.62, 0.10, mats, sosLampMat));

  // =========================================================================
  // 4. トンネル内部（覆工・打継目地・タイル腰壁・ジェットファン・非常用設備・照明）
  // =========================================================================
  const liningPts = getTunnelArchPoints(28);
  const liningPos = [];
  const liningUV = [];
  const liningIdx = [];
  const segZ = 10;
  for (let iz = 0; iz <= segZ; iz++) {
    const z = -(iz / segZ) * TUNNEL_LEN;
    for (let ip = 0; ip < liningPts.length; ip++) {
      liningPos.push(liningPts[ip].x, liningPts[ip].y, z);
      liningUV.push(ip / (liningPts.length - 1), iz / segZ);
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
  const liningGeo = new THREE.BufferGeometry();
  liningGeo.setIndex(liningIdx);
  liningGeo.setAttribute("position", new THREE.Float32BufferAttribute(liningPos, 3));
  liningGeo.setAttribute("uv", new THREE.Float32BufferAttribute(liningUV, 2));
  liningGeo.computeVertexNormals();
  portalGroup.add(new THREE.Mesh(liningGeo, tunnelLiningMat));

  // 覆工コンクリート打継目地（セントル1スパン10.5mピッチ）
  const jointMat = new THREE.MeshStandardMaterial({ color: 0x16181a, roughness: 0.95 });
  [-10.5, -21.0].forEach((jz) => {
    const jointCurvePts = liningPts.map((p) => new THREE.Vector3(p.x * 0.994, p.y * 0.996, jz));
    const jCurve = new THREE.CatmullRomCurve3(jointCurvePts);
    portalGroup.add(new THREE.Mesh(new THREE.TubeGeometry(jCurve, 32, 0.024, 6, false), jointMat));
  });

  // 坑内左右の白色タイル腰壁（目地＆下部排ガス汚れ付き）
  const tileWallGeo = new THREE.PlaneGeometry(TUNNEL_LEN, ARCH_WALL_H - 0.22);
  const leftTile = new THREE.Mesh(tileWallGeo, tunnelTileMat);
  leftTile.rotation.y = Math.PI / 2;
  leftTile.position.set(-ARCH_RX + 0.03, 0.22 + (ARCH_WALL_H - 0.22) / 2, -TUNNEL_LEN / 2);
  const rightTile = new THREE.Mesh(tileWallGeo, tunnelTileMat);
  rightTile.rotation.y = -Math.PI / 2;
  rightTile.position.set(ARCH_RX - 0.03, 0.22 + (ARCH_WALL_H - 0.22) / 2, -TUNNEL_LEN / 2);
  portalGroup.add(leftTile, rightTile);

  // トンネル最奥の暗闇エンドキャップ
  const backCap = new THREE.Mesh(
    new THREE.PlaneGeometry(ARCH_RX * 2.2, ARCH_WALL_H + ARCH_RY + 0.5),
    new THREE.MeshBasicMaterial({ color: 0x050608 })
  );
  backCap.position.set(0, (ARCH_WALL_H + ARCH_RY) / 2, -TUNNEL_LEN + 0.1);
  portalGroup.add(backCap);

  // 口径φ1,030mm×全長3.6m 大型ジェットファン2基（防振吊り金具＋落下防止ワイヤー付き）
  const fanCasingMat = new THREE.MeshStandardMaterial({ color: 0x4e545c, roughness: 0.45, metalness: 0.65 });
  portalGroup.add(buildJetFan(-1.35, 5.45, -7.2, fanCasingMat, mats.darkMetal, mats.galvanized, mats.stainless));
  portalGroup.add(buildJetFan(1.35, 5.45, -7.2, fanCasingMat, mats.darkMetal, mats.galvanized, mats.stainless));

  // 坑内非常用設備（左壁：消火栓・消火器・押ボタン一体盤 / 右壁：非常電話＋国交省標準W1200×H400誘導表示板）
  portalGroup.add(buildTunnelHydrantCabinet(-ARCH_RX + 0.14, -8.5, mats, sosLampMat));
  portalGroup.add(buildTunnelHydrantCabinet(-ARCH_RX + 0.14, -20.5, mats, sosLampMat));
  portalGroup.add(buildTunnelEmergencyPhone(ARCH_RX - 0.19, -12.5, mats));
  portalGroup.add(buildTunnelExitGuideSign(ARCH_RX - 0.08, 2.02, -9.8, "10 m", false, mats));
  portalGroup.add(buildTunnelExitGuideSign(ARCH_RX - 0.08, 2.02, -21.8, "22 m", false, mats));

  // 監査歩廊手すり＋ケーブルラック＋ブラケット付きトンネル照明灯具
  const sodiumMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(2.2, 1.15, 0.25),
    toneMapped: false,
  });
  buildTunnelGalleryAndLighting(portalGroup, ARCH_RX, TUNNEL_LEN, mats, sodiumMat);

  const portalSpillLight = new THREE.PointLight(0xffa43c, 0.0, 14.0, 1.8);
  portalSpillLight.position.set(0, 4.6, 1.6);
  const portalSodiumLight = new THREE.PointLight(0xff9c30, 9.0, 17.0, 1.8);
  portalSodiumLight.position.set(0, 5.2, -2.8);
  const midSodiumLight = new THREE.PointLight(0xff9426, 7.5, 17.0, 1.8);
  midSodiumLight.position.set(0, 5.2, -11.5);
  const deepSodiumLight = new THREE.PointLight(0xff8e20, 6.5, 17.0, 1.8);
  deepSodiumLight.position.set(0, 5.2, -21.0);
  portalGroup.add(portalSpillLight, portalSodiumLight, midSodiumLight, deepSodiumLight);

  root.add(portalGroup);

  // =========================================================================
  // 5. 連続fBm山岳地形・立体3D法枠・もたれ式擁壁・多層有機樹木群
  // =========================================================================
  const terrain = buildTerrainAndVegetation({
    roadCx: ROAD_CX,
    portalZ: PORTAL_Z,
    portalMat,
    mats,
  });
  root.add(terrain.group);

  // =========================================================================
  // 6. 昼夜連動更新
  // =========================================================================
  function setTimeMode(isNight) {
    portalSpillLight.intensity = isNight ? 7.5 : 0.0;
    portalSodiumLight.intensity = isNight ? 18.0 : 9.0;
    midSodiumLight.intensity = isNight ? 15.0 : 7.5;
    deepSodiumLight.intensity = isNight ? 13.0 : 6.5;
    sodiumMat.color.setRGB(
      isNight ? 2.6 : 2.1,
      isNight ? 1.35 : 1.10,
      isNight ? 0.30 : 0.24
    );
    studLensMat.emissiveIntensity = isNight ? 1.45 : 0.25;
    delinWhiteMat.emissiveIntensity = isNight ? 1.10 : 0.25;
    delinAmberMat.emissiveIntensity = isNight ? 1.15 : 0.25;
    streetLensMat.color.setRGB(
      isNight ? 2.4 : 0.55,
      isNight ? 1.85 : 0.55,
      isNight ? 1.10 : 0.55
    );
    lampR.light.intensity = isNight ? 14.0 : 0.0;
    lampL.light.intensity = isNight ? 12.0 : 0.0;
  }

  return { group: root, setTimeMode };
}
