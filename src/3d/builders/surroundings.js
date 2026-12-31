/**
 * 第3世代 横型TIB 周辺環境ビルダー（国道・自動車専用道路 2車線トンネル坑口アプローチ）
 * - 対面2車線アスファルト舗装（わだち艶むら＋外側白線＋中央オレンジ実線＋反射鋲キャッツアイ）
 * - 両側L型コンクリート縁石・管理用歩道・Wビームガードレール（支柱基礎と非干渉）・デリネーター
 * - 実寸NATM馬蹄形2車線コンクリートトンネル坑門（打放し目地・セパ穴・雨だれ・銘板「新国見トンネル」）
 * - 坑内覆工コンクリート・白色タイル腰壁・高圧ナトリウム灯（基本照明＋入口緩和照明）
 * - 坑口ゼブラ反射板・非常警報位置表示灯・左右コンクリート擁壁・吹付法枠法面・山肌・常緑樹
 */

import * as THREE from "three";
import { DIM } from "../constants.js";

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
 * わだち（タイヤ走行帯）の微細な色むら付きアスファルト舗装テクスチャ
 */
function createRoadAsphaltTexture() {
  const w = 512;
  const h = 512;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");

  ctx.fillStyle = "#313337";
  ctx.fillRect(0, 0, w, h);

  // 骨材粒状ノイズ
  const rand = makePrng(4099);
  for (let i = 0; i < 18000; i++) {
    const x = rand() * w;
    const y = rand() * h;
    const v = Math.floor(32 + rand() * 38);
    ctx.fillStyle = `rgb(${v},${v},${v + 2})`;
    ctx.fillRect(x, y, 1.4, 1.4);
  }

  // 2車線それぞれの左右タイヤ走行帯（わだちのわずかな暗み・研磨帯）
  [0.18, 0.34, 0.66, 0.82].forEach((u) => {
    const cx = u * w;
    const g = ctx.createLinearGradient(cx - 28, 0, cx + 28, 0);
    g.addColorStop(0.0, "rgba(18,19,21,0.0)");
    g.addColorStop(0.5, "rgba(18,19,21,0.22)");
    g.addColorStop(1.0, "rgba(18,19,21,0.0)");
    ctx.fillStyle = g;
    ctx.fillRect(cx - 28, 0, 56, h);
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 10);
  tex.anisotropy = 4;
  return tex;
}

/**
 * トンネル坑門 打放しコンクリートテクスチャ（型枠目地・セパ穴・雨だれ煤）
 */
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
  for (let i = 0; i < 12000; i++) {
    const x = rand() * w;
    const y = rand() * h;
    const g = Math.floor(112 + rand() * 44);
    ctx.fillStyle = `rgba(${g},${g},${g - 2},0.32)`;
    ctx.fillRect(x, y, 1.8, 1.8);
  }

  // 型枠パネル目地（水平・垂直）とPコン（セパレーター穴）
  ctx.strokeStyle = "rgba(48,50,48,0.38)";
  ctx.lineWidth = 1.5;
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
  ctx.fillStyle = "rgba(42,44,42,0.52)";
  for (let y = 32; y < h; y += 64) {
    for (let x = 32; x < w; x += 64) {
      ctx.beginPath();
      ctx.arc(x, y, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // 上部からの雨だれ・排ガス黒ずみ
  for (let i = 0; i < 90; i++) {
    const x = rand() * w;
    const len = 80 + rand() * 320;
    const sw = 2 + rand() * 10;
    const a = 0.05 + rand() * 0.16;
    const grad = ctx.createLinearGradient(x, 0, x, len);
    grad.addColorStop(0, `rgba(26,25,23,${a})`);
    grad.addColorStop(1, "rgba(26,25,23,0.0)");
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

/**
 * トンネル坑門銘板テクスチャ（「新国見トンネル  延長 1,240m」）
 */
function createTunnelNameplateTexture() {
  const w = 512;
  const h = 144;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");

  ctx.fillStyle = "#1c2026";
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = "#cfd4da";
  ctx.lineWidth = 6;
  ctx.strokeRect(8, 8, w - 16, h - 16);

  ctx.fillStyle = "#eef2f6";
  ctx.textAlign = "center";
  ctx.font = "bold 44px sans-serif";
  ctx.fillText("新 国 見 ト ン ネ ル", w / 2, 74);
  ctx.fillStyle = "#c4ccd6";
  ctx.font = "bold 24px monospace";
  ctx.fillText("延 長  1,240 m", w / 2, 114);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/**
 * 坑口ゼブラ反射板（黄黒斜線ハザードマーカー）
 */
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

/**
 * 吹付コンクリート法枠（のりわく）＋緑化法面テクスチャ
 */
function createSlopeCribTexture() {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");

  ctx.fillStyle = "#48583c";
  ctx.fillRect(0, 0, size, size);

  const rand = makePrng(3301);
  for (let i = 0; i < 4500; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = Math.floor(54 + rand() * 34);
    const g = Math.floor(72 + rand() * 44);
    const b = Math.floor(42 + rand() * 24);
    ctx.fillStyle = `rgb(${r},${g},${b})`;
    ctx.fillRect(x, y, 2, 2);
  }

  // 格子状コンクリート法枠
  ctx.strokeStyle = "#8f928d";
  ctx.lineWidth = 10;
  for (let i = 0; i <= size; i += 64) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, size);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(size, i);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(5, 3);
  return tex;
}

/**
 * トンネル馬蹄形アーチ輪郭ポイント列（左脚→アーチ→右脚）
 */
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

/**
 * Wビーム鋼製ガードレール区間ビルダー
 */
function buildGuardrailRun(xPos, zStart, zEnd, faceDir, railMat, postMat, delinMat) {
  const g = new THREE.Group();
  const len = Math.abs(zEnd - zStart);
  const zMid = (zStart + zEnd) / 2;

  // Wビーム主桁（上下2段リブ構造）
  const beamUpper = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.14, len), railMat);
  beamUpper.position.set(xPos + faceDir * 0.04, 0.69, zMid);
  beamUpper.castShadow = true;
  beamUpper.receiveShadow = true;
  const beamLower = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.14, len), railMat);
  beamLower.position.set(xPos + faceDir * 0.04, 0.51, zMid);
  beamLower.castShadow = true;
  beamLower.receiveShadow = true;
  const beamMid = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.08, len), railMat);
  beamMid.position.set(xPos + faceDir * 0.02, 0.60, zMid);
  g.add(beamUpper, beamLower, beamMid);

  // 2m間隔の鋼管支柱＋デリネーター（6m間隔）
  const postGeo = new THREE.CylinderGeometry(0.052, 0.052, 0.86, 12);
  const capGeo = new THREE.CylinderGeometry(0.056, 0.056, 0.015, 12);
  const delinGeo = new THREE.CylinderGeometry(0.042, 0.042, 0.018, 16).rotateX(Math.PI / 2);
  const minZ = Math.min(zStart, zEnd);
  const maxZ = Math.max(zStart, zEnd);
  let idx = 0;
  for (let z = minZ + 0.5; z <= maxZ - 0.3; z += 2.0) {
    const post = new THREE.Mesh(postGeo, postMat);
    post.position.set(xPos, 0.43, z);
    post.castShadow = true;
    const cap = new THREE.Mesh(capGeo, postMat);
    cap.position.set(xPos, 0.865, z);
    g.add(post, cap);

    if (idx % 3 === 0) {
      const delin = new THREE.Mesh(delinGeo, delinMat);
      delin.position.set(xPos + faceDir * 0.05, 0.90, z);
      g.add(delin);
    }
    idx++;
  }

  return g;
}

export function buildSurroundings(mats) {
  const root = new THREE.Group();
  root.name = "Road_And_Tunnel_Surroundings";

  const portalConcreteTex = createPortalConcreteTexture();
  const portalMat = new THREE.MeshStandardMaterial({
    map: portalConcreteTex,
    roughness: 0.90,
    metalness: 0.03,
  });
  const tunnelLiningMat = new THREE.MeshStandardMaterial({
    color: 0x26282c,
    roughness: 0.94,
    metalness: 0.02,
    side: THREE.DoubleSide,
  });
  const tunnelTileMat = new THREE.MeshStandardMaterial({
    color: 0x8e9290,
    roughness: 0.48,
    metalness: 0.08,
    side: THREE.DoubleSide,
  });
  const guardrailMat = new THREE.MeshStandardMaterial({
    color: 0xd8dce0,
    roughness: 0.42,
    metalness: 0.38,
  });
  const delinMat = new THREE.MeshStandardMaterial({
    color: 0xff9810,
    emissive: 0x663400,
    emissiveIntensity: 0.45,
    roughness: 0.25,
    metalness: 0.2,
  });
  const slopeMat = new THREE.MeshStandardMaterial({
    map: createSlopeCribTexture(),
    roughness: 0.94,
    metalness: 0.02,
  });
  const mountainMat = new THREE.MeshStandardMaterial({
    color: 0x2f3f2b,
    roughness: 0.96,
    metalness: 0.0,
  });

  // =========================================================================
  // 1. 対面2車線アプローチ道路＋トンネル内路面（z = +26m 〜 -39.5m）
  // =========================================================================
  const roadLen = 65.5;
  const roadCenterZ = (26.0 + (PORTAL_Z - TUNNEL_LEN)) / 2;
  const roadMat = new THREE.MeshStandardMaterial({
    map: createRoadAsphaltTexture(),
    roughness: 0.88,
    metalness: 0.05,
  });
  const carriageway = new THREE.Mesh(new THREE.PlaneGeometry(7.6, roadLen), roadMat);
  carriageway.rotation.x = -Math.PI / 2;
  carriageway.position.set(ROAD_CX, 0.002, roadCenterZ);
  carriageway.receiveShadow = true;
  root.add(carriageway);

  // 左右の管理用歩道・路肩コンクリート（左: x = -2.2..-0.96, 右: x = +6.52..+7.76）
  const walkMat = new THREE.MeshStandardMaterial({ color: 0x7e807d, roughness: 0.90 });
  const leftWalk = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.14, roadLen), walkMat);
  leftWalk.position.set(-1.58, 0.07, roadCenterZ);
  leftWalk.receiveShadow = true;
  const rightWalk = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.14, roadLen), walkMat);
  rightWalk.position.set(7.14, 0.07, roadCenterZ);
  rightWalk.receiveShadow = true;
  root.add(leftWalk, rightWalk);

  // 右側車道外側線（白実線 150mm）＆ 中央線（追越禁止オレンジ実線 150mm）
  const whiteLineMat = new THREE.MeshStandardMaterial({ color: 0xd8dce0, roughness: 0.82 });
  const rightEdgeLine = new THREE.Mesh(new THREE.PlaneGeometry(0.15, roadLen), whiteLineMat);
  rightEdgeLine.rotation.x = -Math.PI / 2;
  rightEdgeLine.position.set(6.28, 0.005, roadCenterZ);
  rightEdgeLine.receiveShadow = true;
  root.add(rightEdgeLine);

  const leftEdgeLineExt = new THREE.Mesh(new THREE.PlaneGeometry(0.15, roadLen), whiteLineMat);
  leftEdgeLineExt.rotation.x = -Math.PI / 2;
  leftEdgeLineExt.position.set(-0.72, 0.005, roadCenterZ);
  leftEdgeLineExt.receiveShadow = true;
  root.add(leftEdgeLineExt);

  const centerLineMat = new THREE.MeshStandardMaterial({ color: 0xd98a18, roughness: 0.78 });
  const centerLine = new THREE.Mesh(new THREE.PlaneGeometry(0.15, roadLen), centerLineMat);
  centerLine.rotation.x = -Math.PI / 2;
  centerLine.position.set(ROAD_CX, 0.006, roadCenterZ);
  centerLine.receiveShadow = true;
  root.add(centerLine);

  // 中央線沿いの道路鋲（キャッツアイ・4m間隔）
  const studMat = new THREE.MeshStandardMaterial({
    color: 0xffb830,
    emissive: 0xff8800,
    emissiveIntensity: 0.35,
    roughness: 0.25,
    metalness: 0.4,
  });
  const studGeo = new THREE.BoxGeometry(0.11, 0.022, 0.11);
  const studZList = [];
  for (let z = 20; z >= PORTAL_Z - TUNNEL_LEN + 4; z -= 4.0) studZList.push(z);
  const studInst = new THREE.InstancedMesh(studGeo, studMat, studZList.length);
  const dummy = new THREE.Object3D();
  studZList.forEach((z, i) => {
    dummy.position.set(ROAD_CX, 0.014, z);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    studInst.setMatrixAt(i, dummy.matrix);
  });
  studInst.instanceMatrix.needsUpdate = true;
  root.add(studInst);

  // 右側L型縁石
  const rightCurb = new THREE.Mesh(
    new THREE.BoxGeometry(0.18, 0.14, roadLen),
    new THREE.MeshStandardMaterial({ color: 0x929490, roughness: 0.88 })
  );
  rightCurb.position.set(6.52, 0.07, roadCenterZ);
  rightCurb.receiveShadow = true;
  root.add(rightCurb);

  // =========================================================================
  // 2. Wビーム鋼製ガードレール（左側はTIB基礎を挟んで前後2区間・右側は連続）
  // =========================================================================
  root.add(buildGuardrailRun(-1.82, 1.8, 22.0, 1, guardrailMat, mats.galvanized, delinMat));
  root.add(buildGuardrailRun(-1.82, -10.8, -1.8, 1, guardrailMat, mats.galvanized, delinMat));
  root.add(buildGuardrailRun(7.36, -10.8, 22.0, -1, guardrailMat, mats.galvanized, delinMat));

  // =========================================================================
  // 3. 実寸2車線コンクリート・トンネル坑門（ポータル at z = -11.5m）
  // =========================================================================
  const portalGroup = new THREE.Group();
  portalGroup.name = "Tunnel_Portal";
  portalGroup.position.set(ROAD_CX, 0, PORTAL_Z);

  // 坑門正面壁（馬蹄形アーチ開口をくり抜いた ExtrudeGeometry）
  const portalW = 15.6;
  const portalH = 8.9;
  const portalThick = 1.3;
  const wallShape = new THREE.Shape();
  wallShape.moveTo(-portalW / 2, 0);
  wallShape.lineTo(portalW / 2, 0);
  wallShape.lineTo(portalW / 2, portalH);
  wallShape.lineTo(-portalW / 2, portalH);
  wallShape.closePath();

  const archPts = getTunnelArchPoints(32);
  const archHole = new THREE.Path();
  archHole.moveTo(archPts[0].x, archPts[0].y);
  for (let i = 1; i < archPts.length; i++) {
    archHole.lineTo(archPts[i].x, archPts[i].y);
  }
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

  // 坑門上端 笠コンクリート（パラペットコーピング）
  const coping = new THREE.Mesh(new THREE.BoxGeometry(portalW + 0.5, 0.34, portalThick + 0.45), portalMat);
  coping.position.set(0, portalH + 0.14, -portalThick / 2 + 0.06);
  coping.castShadow = true;
  coping.receiveShadow = true;
  portalGroup.add(coping);

  // アーチ縁取りの化粧コンクリート枠（アーチリング）
  const ringShape = new THREE.Shape();
  const outerPts = [];
  for (let i = 0; i <= 32; i++) {
    const theta = Math.PI - (i / 32) * Math.PI;
    outerPts.push(new THREE.Vector2(Math.cos(theta) * (ARCH_RX + 0.32), ARCH_WALL_H + Math.sin(theta) * (ARCH_RY + 0.32)));
  }
  ringShape.moveTo(-(ARCH_RX + 0.32), 0);
  outerPts.forEach((p) => ringShape.lineTo(p.x, p.y));
  ringShape.lineTo(ARCH_RX + 0.32, 0);
  ringShape.lineTo(ARCH_RX, 0);
  for (let i = archPts.length - 1; i >= 0; i--) {
    ringShape.lineTo(archPts[i].x, archPts[i].y);
  }
  ringShape.closePath();
  const ringGeo = new THREE.ExtrudeGeometry(ringShape, { depth: 0.14, bevelEnabled: false });
  const archRing = new THREE.Mesh(ringGeo, portalMat);
  archRing.position.z = 0.0;
  portalGroup.add(archRing);

  // 坑門銘板（「新国見トンネル 延長 1,240m」）
  const nameplate = new THREE.Mesh(
    new THREE.BoxGeometry(3.2, 0.88, 0.09),
    new THREE.MeshStandardMaterial({
      map: createTunnelNameplateTexture(),
      roughness: 0.42,
      metalness: 0.25,
    })
  );
  nameplate.position.set(0, 7.62, 0.08);
  portalGroup.add(nameplate);

  // 坑口左右のゼブラ反射板（ハザードマーカー）
  const hazardMat = new THREE.MeshStandardMaterial({
    map: createHazardStripeTexture(),
    roughness: 0.35,
    metalness: 0.15,
  });
  [-ARCH_RX - 0.18, ARCH_RX + 0.18].forEach((hx) => {
    const hz = new THREE.Mesh(new THREE.BoxGeometry(0.28, 1.15, 0.04), hazardMat);
    hz.position.set(hx, 1.25, 0.16);
    portalGroup.add(hz);
  });

  // 左坑口脇の非常警報装置 赤色位置表示灯
  const sosBox = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.42, 0.14), mats.darkMetal);
  sosBox.position.set(-ARCH_RX - 0.65, 1.65, 0.08);
  const sosLightMat = new THREE.MeshBasicMaterial({ color: 0xff2418, toneMapped: false });
  const sosLamp = new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 10), sosLightMat);
  sosLamp.position.set(-ARCH_RX - 0.65, 2.02, 0.10);
  portalGroup.add(sosBox, sosLamp);

  // =========================================================================
  // 4. トンネル内部 覆工コンクリート・白色タイル腰壁・高圧ナトリウム照明
  // =========================================================================
  const liningPts = getTunnelArchPoints(28);
  const liningPos = [];
  const liningIdx = [];
  const segZ = 10;
  for (let iz = 0; iz <= segZ; iz++) {
    const z = -(iz / segZ) * TUNNEL_LEN;
    for (let ip = 0; ip < liningPts.length; ip++) {
      liningPos.push(liningPts[ip].x, liningPts[ip].y, z);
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
  liningGeo.computeVertexNormals();
  const liningMesh = new THREE.Mesh(liningGeo, tunnelLiningMat);
  portalGroup.add(liningMesh);

  // 坑内左右の白色タイル腰壁（反射率アップ・トンネルらしさの決め手）
  const tileWallGeo = new THREE.PlaneGeometry(TUNNEL_LEN, ARCH_WALL_H - 0.14);
  const leftTile = new THREE.Mesh(tileWallGeo, tunnelTileMat);
  leftTile.rotation.y = Math.PI / 2;
  leftTile.position.set(-ARCH_RX + 0.03, 0.14 + (ARCH_WALL_H - 0.14) / 2, -TUNNEL_LEN / 2);
  const rightTile = new THREE.Mesh(tileWallGeo, tunnelTileMat);
  rightTile.rotation.y = -Math.PI / 2;
  rightTile.position.set(ARCH_RX - 0.03, 0.14 + (ARCH_WALL_H - 0.14) / 2, -TUNNEL_LEN / 2);
  portalGroup.add(leftTile, rightTile);

  // トンネル最奥の暗闇エンドキャップ
  const backCap = new THREE.Mesh(
    new THREE.PlaneGeometry(ARCH_RX * 2.2, ARCH_WALL_H + ARCH_RY + 0.5),
    new THREE.MeshBasicMaterial({ color: 0x050608 })
  );
  backCap.position.set(0, (ARCH_WALL_H + ARCH_RY) / 2, -TUNNEL_LEN + 0.1);
  portalGroup.add(backCap);

  // 坑内高圧ナトリウム灯（入口付近は高密度な緩和照明、奥は4m間隔の基本照明）
  const fixtureBodyGeo = new THREE.BoxGeometry(0.28, 0.10, 1.05);
  const fixtureLensGeo = new THREE.PlaneGeometry(0.22, 0.94);
  const sodiumMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(2.2, 1.15, 0.25),
    toneMapped: false,
  });

  const lampZs = [-1.8, -4.2, -6.8, -10.2, -14.0, -18.2, -22.8, -26.5];
  lampZs.forEach((lz) => {
    [-2.45, 2.45].forEach((lx) => {
      const body = new THREE.Mesh(fixtureBodyGeo, mats.darkMetal);
      body.position.set(lx, 5.88, lz);
      body.rotation.z = lx < 0 ? 0.36 : -0.36;
      const lens = new THREE.Mesh(fixtureLensGeo, sodiumMat);
      lens.rotation.x = Math.PI / 2;
      lens.position.set(0, -0.055, 0);
      body.add(lens);
      portalGroup.add(body);
    });
  });

  // 入口付近の暖かいナトリウム灯ポイントライト（路面と腰壁を照らす）
  const portalSodiumLight = new THREE.PointLight(0xff9c30, 8.0, 16.0, 1.8);
  portalSodiumLight.position.set(0, 5.2, -2.5);
  const deepSodiumLight = new THREE.PointLight(0xff9426, 6.0, 18.0, 1.8);
  deepSodiumLight.position.set(0, 5.2, -12.5);
  portalGroup.add(portalSodiumLight, deepSodiumLight);

  root.add(portalGroup);

  // =========================================================================
  // 5. 左右擁壁・吹付コンクリート法面・トンネル上の山肌・常緑樹
  // =========================================================================
  // 左・右コンクリート擁壁（坑門手前へハの字に広がるウィングウォール）
  const leftWing = new THREE.Mesh(new THREE.BoxGeometry(0.65, 3.2, 12.0), portalMat);
  leftWing.position.set(-2.95, 1.6, PORTAL_Z + 5.6);
  leftWing.rotation.y = 0.14;
  leftWing.receiveShadow = true;
  const rightWing = new THREE.Mesh(new THREE.BoxGeometry(0.65, 3.2, 12.0), portalMat);
  rightWing.position.set(8.55, 1.6, PORTAL_Z + 5.6);
  rightWing.rotation.y = -0.14;
  rightWing.receiveShadow = true;
  root.add(leftWing, rightWing);

  // 左右の吹付法枠法面（切土斜面）
  const leftSlope = new THREE.Mesh(new THREE.PlaneGeometry(14, 34), slopeMat);
  leftSlope.rotation.x = -Math.PI / 2;
  leftSlope.rotation.y = 0.62;
  leftSlope.position.set(-8.6, 4.4, PORTAL_Z + 7.5);
  leftSlope.receiveShadow = true;

  const rightSlope = new THREE.Mesh(new THREE.PlaneGeometry(14, 34), slopeMat);
  rightSlope.rotation.x = -Math.PI / 2;
  rightSlope.rotation.y = -0.62;
  rightSlope.position.set(14.2, 4.4, PORTAL_Z + 7.5);
  rightSlope.receiveShadow = true;
  root.add(leftSlope, rightSlope);

  // トンネル上部と左右を覆う山塊（トンネル内空・道路空間と完全非干渉）
  const topRidgeGeo = new THREE.SphereGeometry(16, 26, 14, 0, Math.PI * 2, 0, Math.PI * 0.5);
  topRidgeGeo.scale(1.55, 0.48, 1.15);
  const topRidge = new THREE.Mesh(topRidgeGeo, mountainMat);
  topRidge.position.set(ROAD_CX, 8.65, PORTAL_Z - 14.5);
  topRidge.receiveShadow = true;

  const sideHillGeo = new THREE.SphereGeometry(14, 22, 14, 0, Math.PI * 2, 0, Math.PI * 0.5);
  sideHillGeo.scale(0.85, 0.78, 1.35);
  const leftHill = new THREE.Mesh(sideHillGeo, mountainMat);
  leftHill.position.set(ROAD_CX - 16.5, -0.2, PORTAL_Z - 12.0);
  const rightHill = new THREE.Mesh(sideHillGeo, mountainMat);
  rightHill.position.set(ROAD_CX + 16.5, -0.2, PORTAL_Z - 12.0);
  root.add(topRidge, leftHill, rightHill);

  // 常緑樹（杉・広葉樹）を坑門上部と法面上端に InstancedMesh 配置（視界を遮らない安全領域）
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x3b2c20, roughness: 0.95 });
  const foliageMat = new THREE.MeshStandardMaterial({ color: 0x264226, roughness: 0.90 });
  const trunkGeo = new THREE.CylinderGeometry(0.14, 0.22, 2.2, 7);
  const cone1Geo = new THREE.ConeGeometry(1.55, 3.8, 8);
  const cone2Geo = new THREE.ConeGeometry(1.15, 3.0, 8);

  const treeSpots = [];
  const tRand = makePrng(9127);
  // 坑門上部の尾根
  for (let i = 0; i < 16; i++) {
    const tx = ROAD_CX - 13.0 + (i / 15) * 26.0 + (tRand() - 0.5) * 1.4;
    const tz = PORTAL_Z - 3.2 - tRand() * 7.5;
    const ty = 9.2 + Math.cos(((tx - ROAD_CX) / 16) * Math.PI * 0.5) * 3.8 + tRand() * 1.2;
    treeSpots.push([tx, ty, tz, 0.85 + tRand() * 0.55]);
  }
  // 左右法面の上端
  for (let i = 0; i < 10; i++) {
    const tz = PORTAL_Z + 1.0 + i * 2.1;
    treeSpots.push([-10.5 - tRand() * 3.5, 6.2 + tRand() * 1.4, tz, 0.8 + tRand() * 0.45]);
    treeSpots.push([16.2 + tRand() * 3.5, 6.2 + tRand() * 1.4, tz, 0.8 + tRand() * 0.45]);
  }

  const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, treeSpots.length);
  const cones1 = new THREE.InstancedMesh(cone1Geo, foliageMat, treeSpots.length);
  const cones2 = new THREE.InstancedMesh(cone2Geo, foliageMat, treeSpots.length);
  treeSpots.forEach(([tx, ty, tz, sc], i) => {
    dummy.position.set(tx, ty + 1.0 * sc, tz);
    dummy.scale.set(sc, sc, sc);
    dummy.updateMatrix();
    trunks.setMatrixAt(i, dummy.matrix);

    dummy.position.set(tx, ty + 3.0 * sc, tz);
    dummy.updateMatrix();
    cones1.setMatrixAt(i, dummy.matrix);

    dummy.position.set(tx, ty + 4.7 * sc, tz);
    dummy.updateMatrix();
    cones2.setMatrixAt(i, dummy.matrix);
  });
  trunks.instanceMatrix.needsUpdate = true;
  cones1.instanceMatrix.needsUpdate = true;
  cones2.instanceMatrix.needsUpdate = true;
  root.add(trunks, cones1, cones2);

  // =========================================================================
  // 6. 昼夜連動更新
  // =========================================================================
  function setTimeMode(isNight) {
    portalSodiumLight.intensity = isNight ? 18.0 : 9.0;
    deepSodiumLight.intensity = isNight ? 14.0 : 7.0;
    sodiumMat.color.setRGB(
      isNight ? 2.6 : 2.1,
      isNight ? 1.35 : 1.10,
      isNight ? 0.30 : 0.24
    );
    studMat.emissiveIntensity = isNight ? 1.35 : 0.25;
    delinMat.emissiveIntensity = isNight ? 1.10 : 0.25;
  }

  return { group: root, setTimeMode };
}
