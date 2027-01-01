/**
 * 第3世代 横型TIB 周辺地形・切土法面・立体法枠・有機植生ビルダー
 * - 5オクターブfBmノイズによる連続山岳地形メッシュ（道路・坑門開口部・トンネル内空と完全非干渉）
 * - 擁壁天端（y=3.25m）へ確実に密着する切土法面立ち上げ＋傾斜角・標高ベースの頂点カラー地質シェーディング
 * - 実体3Dコンクリート法枠（擁壁背面外側から開始・縦横交差ビーム＋アンカー受圧板）
 * - 水抜きパイプ＆天端転落防止鋼管柵付きの台形もたれ式擁壁（坑門面壁へ隙間なく接合）
 * - 遠景連山シルエット・多層有機クラウン針葉樹＆広葉樹・路肩低木タフト
 */

import * as THREE from "three";
import { createTerrainRockNormalMap, createWeepHoleStainTexture, createConcreteSlabPBR } from "./surroundings-pbr.js";
import { buildPhotorealFoliage } from "./surroundings-foliage.js";
import { ROAD_START_Z, WALL_LEN, WALL_TAPER, wallHeightRatio } from "../layout.js";
import { makePrng } from "../utils/random.js";

function hash2(ix, iz) {
  const n = Math.sin(ix * 127.1 + iz * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

function valueNoise2D(x, z) {
  const ix = Math.floor(x);
  const iz = Math.floor(z);
  const fx = x - ix;
  const fz = z - iz;
  const ux = fx * fx * (3.0 - 2.0 * fx);
  const uz = fz * fz * (3.0 - 2.0 * fz);
  const a = hash2(ix, iz);
  const b = hash2(ix + 1, iz);
  const c = hash2(ix, iz + 1);
  const d = hash2(ix + 1, iz + 1);
  return a + (b - a) * ux + (c - a) * uz + (a - b - c + d) * ux * uz;
}

function fbm(x, z, octaves = 5) {
  let val = 0;
  let amp = 0.5;
  let freq = 1.0;
  for (let i = 0; i < octaves; i++) {
    val += amp * (valueNoise2D(x * freq, z * freq) * 2.0 - 1.0);
    freq *= 2.03;
    amp *= 0.5;
  }
  return val;
}

function smoothstep(edge0, edge1, x) {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

// 擁壁の裏で地面が立ち上がる範囲（道路の中心線からの距離）。擁壁の厚みの中に収める
const WALL_BACK_X0 = 5.72;
const WALL_BACK_X1 = 6.02;

/**
 * 地形高さサンプラー
 * - 道路・歩道帯（z >= portalZ - 0.15, |x - roadCx| < 5.33）は確実に路面下 (-0.10m)
 * - 擁壁の厚みの中（|x - roadCx| = 5.72〜6.02m）で擁壁天端 (3.25m) まで上がり、そこから切土法面が立ち上がる。擁壁の前には出ない
 * - トンネル坑門後方（z <= portalZ - 0.25）は坑門天端 (8.95m) 以上を厳密に確保
 * - 擁壁が終わる坑口の約40m手前から先は、左が山側の自然斜面、右が谷側の下り斜面
 */
function createHeightSampler(roadCx, portalZ) {
  const cutEnd = portalZ + WALL_LEN;

  // 擁壁のない区間（山側＝左は登り、谷側＝右は下って対岸で登り返す）
  const openHeight = (x, z) => {
    const side = x < roadCx ? -1 : 1;
    const d = Math.max(0, Math.abs(x - roadCx) - 5.45);
    const macro = fbm(x * 0.030 + 3.1, z * 0.030 - 1.7, 4);
    const micro = fbm(x * 0.19 - 2.3, z * 0.19 + 4.9, 3) * 0.45;
    const rough = smoothstep(0.4, 5.0, d);
    if (side < 0) {
      const slope = 0.42 + 0.22 * (fbm(z * 0.021 + 9.3, 0.7, 3) + 0.4);
      const h = d * slope * smoothstep(0, 2.2, d) + Math.max(0, d - 26) * 0.16;
      return -0.02 + h + (macro * 4.2 * smoothstep(3, 14, d) + micro) * rough;
    }
    const drop = -Math.min(7.0, d * 0.34) * smoothstep(0, 3.0, d);
    const farRise = Math.max(0, d - 34) * 0.42;
    return -0.02 + drop + farRise + (macro * 2.4 * smoothstep(4, 16, d) + micro * 0.7) * rough;
  };

  return (x, z) => {
    const dx = Math.abs(x - roadCx);

    // 0. 道路の起点側は、曲がって見えなくなる先の山裾で閉じる
    const startHill = smoothstep(ROAD_START_Z - 1.0, ROAD_START_Z + 26.0, z) * 9.0;
    // 道路から離れるほど長い距離をかけて移り、急な崖にしない
    const blendLen = WALL_TAPER * 1.9 + Math.max(0, dx - 9) * 1.5;
    const open = z > cutEnd ? smoothstep(cutEnd, cutEnd + blendLen, z) : 0;
    if (open >= 1 && dx >= 5.33) return Math.max(openHeight(x, z), startHill > 0 ? startHill - 0.3 : -99);
    if (z >= ROAD_START_Z) return startHill - 0.1;

    // 1. 道路・歩道帯（坑門前面より手前）は1mmもはみ出させない
    if (z >= portalZ - 0.15 && dx < 5.33) {
      return -0.10;
    }

    // 2. 擁壁裏の土盛り（dx: 5.72 -> 6.02 で 0 -> 3.25m）＋切土法面（1:1.35勾配）＋山体上昇
    const wallBacking = -0.1 + smoothstep(WALL_BACK_X0, WALL_BACK_X1, dx) * (3.25 * wallHeightRatio(z) + 0.1);
    const slopeDist = Math.max(0, dx - 6.08);
    const cutSlope = wallBacking + Math.min(10.5, slopeDist * 0.72);
    const outerRise = Math.max(0, slopeDist - 12.0) * 0.34;

    // 3. トンネル坑門上部の山体立ち上がり（坑門壁厚 z = portalZ-0.35..-1.25 で天端 y=8.95m へ密着接続し、奥へ緩やかに上昇）
    const portalMask = smoothstep(portalZ - 0.10, portalZ - 0.65, z);
    const behindPortalDist = Math.max(0, portalZ - 1.4 - z);
    const crownDome = Math.max(0, 1.0 - dx / 26.0) * smoothstep(0.0, 4.5, behindPortalDist) * 3.4;
    const portalCrown =
      portalMask *
      (8.98 +
        Math.min(12.0, behindPortalDist * 0.58) +
        crownDome);

    // 4. 自然起伏（擁壁直裏 dx < 6.4 および坑門直裏 z > portalZ - 2.2 ではノイズを抑え、隙間・段差を完全に防ぐ）
    const noiseMask =
      smoothstep(6.2, 8.8, dx) * (1.0 - portalMask) + portalMask * smoothstep(portalZ - 1.8, portalZ - 4.8, z);
    const macro = fbm(x * 0.042 + 3.1, z * 0.042 - 1.7, 5) * 4.0;
    const micro = fbm(x * 0.19 - 2.3, z * 0.19 + 4.9, 3) * 0.55;
    const ridgeNoise = (1.0 - Math.abs(fbm(x * 0.065 + 7.2, z * 0.065, 3))) * 2.1;

    const baseH = Math.max(cutSlope + outerRise, portalCrown);
    let h = baseH + (macro + micro + ridgeNoise) * noiseMask;

    // 擁壁背面（dx >= 6.08）は最低でも擁壁天端高（3.18m）を下回らないよう保証
    if (dx >= 6.08) {
      h = Math.max(h, 3.18 * wallHeightRatio(z) + Math.min(3.5, slopeDist * 0.35));
    }
    // トンネル坑門後方（トンネル内空保護）は最低 8.95m 確保
    if (z <= portalZ - 1.0 && dx < 5.6) {
      h = Math.max(h, 8.95);
    }
    return open > 0 ? h + (openHeight(x, z) - h) * open : h;
  };
}

function createTerrainDetailTexture() {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  const img = ctx.createImageData(size, size);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    d[i] = 216; d[i + 1] = 218; d[i + 2] = 212; d[i + 3] = 255;
  }
  const rand = makePrng(6151);
  for (let i = 0; i < 9000; i++) {
    const x0 = (rand() * size) | 0;
    const y0 = (rand() * size) | 0;
    const sz = (1 + rand() * 3.0) | 0;
    const v = (170 + rand() * 75) | 0;
    const y1 = Math.min(size, y0 + sz);
    const x1 = Math.min(size, x0 + sz);
    for (let y = y0; y < y1; y++) {
      for (let x = x0; x < x1; x++) {
        const idx = (y * size + x) * 4;
        d[idx] = v; d[idx + 1] = v; d[idx + 2] = v - 3;
      }
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(22, 22);
  return tex;
}

/**
 * 台形もたれ式コンクリート擁壁（常に正しいCCW巻き方向で法線正常・水抜きパイプ＋天端柵付き）
 */
function buildRetainingWall(xFront, sideSign, zStart, zEnd, portalMat, darkMat, galvMat) {
  const g = new THREE.Group();
  const len = Math.abs(zEnd - zStart);
  const zMid = (zStart + zEnd) / 2;

  // 常に正方向(+X側へ背面が広がる)CCWプロファイルで作成し、左側はY軸180度回転で法線反転を防止
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.lineTo(0.80, 0);
  shape.lineTo(0.80, 3.30);
  shape.lineTo(0.32, 3.30);
  shape.closePath();

  const wallGeo = new THREE.ExtrudeGeometry(shape, {
    depth: len,
    bevelEnabled: true,
    bevelThickness: 0.02,
    bevelSize: 0.02,
    bevelSegments: 2,
  });
  wallGeo.translate(0, 0, -len / 2);

  const wall = new THREE.Mesh(wallGeo, portalMat);
  wall.position.set(xFront, 0, zMid);
  if (sideSign < 0) wall.rotation.y = Math.PI;
  wall.castShadow = true;
  wall.receiveShadow = true;
  g.add(wall);

  // 端部: 高さを落としながら地山に擦り付ける
  const tailGeo = new THREE.ExtrudeGeometry(shape, { depth: WALL_TAPER, steps: 6, bevelEnabled: false });
  const tp = tailGeo.attributes.position;
  for (let i = 0; i < tp.count; i++) {
    const z = tp.getZ(i);
    const tz = sideSign < 0 ? WALL_TAPER - z : z;
    const k = wallHeightRatio(zEnd + tz);
    // 前面の勾配を保ったまま低くする
    const y = tp.getY(i) * k;
    const front = tp.getX(i) < 0.5 ? 0.32 * (y / 3.3) : tp.getX(i);
    tp.setXY(i, front, y);
  }
  tailGeo.computeVertexNormals();
  const tail = new THREE.Mesh(tailGeo, portalMat);
  tail.position.set(xFront, 0, sideSign < 0 ? zEnd + WALL_TAPER : zEnd);
  if (sideSign < 0) tail.rotation.y = Math.PI;
  tail.castShadow = true;
  tail.receiveShadow = true;
  g.add(tail);

  // 水抜きパイプ（1.8m間隔・千鳥2段）＋パイプ直下の白華・苔ストリークデカール
  const pipeGeo = new THREE.CylinderGeometry(0.036, 0.036, 0.08, 10).rotateZ(Math.PI / 2);
  if (!buildRetainingWall._stainMat) {
    buildRetainingWall._stainMat = new THREE.MeshBasicMaterial({
      map: createWeepHoleStainTexture(),
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    });
  }
  const stainMat = buildRetainingWall._stainMat;
  const wallSlopeTilt = Math.atan2(0.32, 3.30);
  const minZ = Math.min(zStart, zEnd);
  const maxZ = Math.max(zStart, zEnd);
  let k = 0;
  for (let z = minZ + 0.9; z <= maxZ - 0.6; z += 1.8) {
    const py = k % 2 === 0 ? 0.95 : 2.15;
    const faceX = xFront + (py / 3.30) * 0.32 * sideSign;
    const pipe = new THREE.Mesh(pipeGeo, darkMat);
    pipe.position.set(faceX - sideSign * 0.015, py, z);
    g.add(pipe);

    // 水抜き穴直下の縦汚れストリーク（擁壁の傾斜面 0.32/3.30 に沿わせて貼付）
    const stainH = py - 0.14;
    if (stainH > 0.25) {
      const midY = py - stainH / 2;
      const midX = xFront + (midY / 3.30) * 0.32 * sideSign - sideSign * 0.012;
      const stain = new THREE.Mesh(new THREE.PlaneGeometry(0.28, stainH), stainMat);
      stain.position.set(midX, midY, z);
      stain.rotation.order = "YXZ";
      stain.rotation.y = sideSign > 0 ? -Math.PI / 2 : Math.PI / 2;
      stain.rotation.x = -wallSlopeTilt;
      g.add(stain);
    }
    k++;
  }

  // 擁壁天端の転落防止鋼管柵（亜鉛メッキパイプ2段）
  const railX = xFront + 0.44 * sideSign;
  [3.75, 4.18].forEach((ry) => {
    const rail = new THREE.Mesh(
      new THREE.CylinderGeometry(0.022, 0.022, len, 8).rotateX(Math.PI / 2),
      galvMat
    );
    rail.position.set(railX, ry, zMid);
    g.add(rail);
  });
  const postGeo = new THREE.CylinderGeometry(0.024, 0.024, 0.98, 8);
  for (let z = minZ + 0.4; z <= maxZ - 0.2; z += 2.0) {
    const post = new THREE.Mesh(postGeo, galvMat);
    post.position.set(railX, 3.79, z);
    g.add(post);
  }

  return g;
}

/** 擁壁の足元の側溝。コンクリートの蓋（長さ50cm、両端に手掛けの切り欠き）が並ぶ */
function createGutterLidTexture() {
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
  // 壁ぎわにたまった土の汚れ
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

/**
 * 擁壁の足元。歩道の端に側溝の蓋を並べ、壁ぎわに薄く土をためる
 * @param {number} xFront 擁壁の前面の足元
 */
function buildWallFoot(xFront, sideSign, zStart, zEnd, mats) {
  const g = new THREE.Group();
  const len = zEnd - zStart;
  const WALK_Y = 0.14;

  const lidGeo = new THREE.PlaneGeometry(0.3, len);
  const uv = lidGeo.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, sideSign > 0 ? uv.getX(i) : 1 - uv.getX(i), uv.getY(i) * (len / 0.5));
  const lids = new THREE.Mesh(lidGeo, mats.lid);
  lids.rotation.x = -Math.PI / 2;
  lids.position.set(xFront - sideSign * 0.19, WALK_Y + 0.002, (zStart + zEnd) / 2);
  lids.receiveShadow = true;
  g.add(lids);

  // 土だまり: 幅と高さを不ぞろいにした、壁に寄りかかる低い土手
  const STEP = 0.35;
  const n = Math.round(len / STEP);
  const pos = [];
  const col = [];
  const idx = [];
  const soil = new THREE.Color(0x54493a);
  const moss = new THREE.Color(0x46512f);
  const c = new THREE.Color();
  for (let i = 0; i <= n; i++) {
    const z = zStart + (i / n) * len;
    const k = smoothstep(-0.32, 0.38, fbm(z * 0.45 + sideSign * 7.1, 2.3, 3));
    const fine = smoothstep(-0.4, 0.4, fbm(z * 1.3, sideSign * 3.7, 2));
    const width = 0.03 + 0.34 * k * (0.5 + 0.5 * fine);
    const height = 0.01 + 0.10 * k;
    // 壁側、中腹、歩道側
    [[0.04, height], [-width * 0.45, height * 0.62], [-width, -0.004]].forEach(([dx, dy], j) => {
      pos.push(xFront + sideSign * dx, WALK_Y + dy, z);
      c.copy(soil).lerp(moss, k * fine * (j === 1 ? 0.8 : 0.3)).multiplyScalar(0.85 + 0.3 * fine);
      col.push(c.r, c.g, c.b);
    });
    if (i === n) continue;
    const a = i * 3;
    [a, a + 1].forEach((v) => {
      if (sideSign > 0) idx.push(v, v + 1, v + 3, v + 1, v + 4, v + 3);
      else idx.push(v, v + 3, v + 1, v + 1, v + 3, v + 4);
    });
  }
  const soilGeo = new THREE.BufferGeometry();
  soilGeo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  soilGeo.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  soilGeo.setIndex(idx);
  soilGeo.computeVertexNormals();
  const soilMesh = new THREE.Mesh(soilGeo, mats.soil);
  soilMesh.receiveShadow = true;
  g.add(soilMesh);
  return g;
}

/**
 * 切土斜面に沿った実体3Dコンクリート法枠（擁壁背面端から開始してめり込みゼロ）
 */
function buildSlopeCribbing3D(roadCx, portalZ, sideSign, sampleH, concreteMat, steelMat) {
  const g = new THREE.Group();
  const zMin = portalZ + 0.4;
  const zMax = portalZ + WALL_LEN - 0.5;
  const zStep = 1.95;
  // 擁壁背面端 (roadCx ± 6.12) から斜面上部 (roadCx ± 14.2) へ登る
  const xStart = roadCx + sideSign * 6.15;
  const xEnd = roadCx + sideSign * 14.2;
  const xSteps = 4;

  const beamMatrices = [];
  const plateMatrices = [];
  const dummy = new THREE.Object3D();
  const pA = new THREE.Vector3();
  const pB = new THREE.Vector3();
  const dir = new THREE.Vector3();
  const up = new THREE.Vector3(0, 1, 0);

  const pushBeam = (a, b) => {
    dir.subVectors(b, a);
    const len = dir.length();
    if (len < 0.1) return;
    dummy.position.addVectors(a, b).multiplyScalar(0.5);
    dummy.quaternion.setFromUnitVectors(up, dir.clone().normalize());
    dummy.scale.set(1, len + 0.14, 1);
    dummy.updateMatrix();
    beamMatrices.push(dummy.matrix.clone());
  };

  const zVals = [];
  for (let z = zMin; z <= zMax + 0.01; z += zStep) zVals.push(z);
  const xVals = [];
  for (let ix = 0; ix <= xSteps; ix++) {
    xVals.push(xStart + (xEnd - xStart) * (ix / xSteps));
  }

  for (let iz = 0; iz < zVals.length; iz++) {
    const z = zVals[iz];
    for (let ix = 0; ix < xVals.length; ix++) {
      const x = xVals[ix];
      const y = sampleH(x, z) + 0.07;
      if (ix < xVals.length - 1) {
        const nx = xVals[ix + 1];
        const ny = sampleH(nx, z) + 0.07;
        pA.set(x, y, z);
        pB.set(nx, ny, z);
        pushBeam(pA, pB);
      }
      if (iz < zVals.length - 1) {
        const nz = zVals[iz + 1];
        const ny = sampleH(x, nz) + 0.07;
        pA.set(x, y, z);
        pB.set(x, ny, nz);
        pushBeam(pA, pB);
      }
      if (ix > 0 && ix < xVals.length - 1 && iz > 0 && iz < zVals.length - 1) {
        dummy.position.set(x, y + 0.08, z);
        dummy.quaternion.setFromEuler(new THREE.Euler(0, 0, sideSign * 0.62));
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        plateMatrices.push(dummy.matrix.clone());
      }
    }
  }

  const beamGeo = new THREE.BoxGeometry(0.24, 1.0, 0.24);
  const beamInst = new THREE.InstancedMesh(beamGeo, concreteMat, beamMatrices.length);
  beamInst.castShadow = true;
  beamInst.receiveShadow = true;
  beamMatrices.forEach((m, i) => beamInst.setMatrixAt(i, m));
  beamInst.instanceMatrix.needsUpdate = true;

  const plateGeo = new THREE.CylinderGeometry(0.11, 0.14, 0.07, 8);
  const plateInst = new THREE.InstancedMesh(plateGeo, steelMat, plateMatrices.length);
  plateMatrices.forEach((m, i) => plateInst.setMatrixAt(i, m));
  plateInst.instanceMatrix.needsUpdate = true;

  g.add(beamInst, plateInst);
  return g;
}

/** 地形と遠くの山並みは、坑口の奥でトンネルと同じ高さを横切る。トンネルの中に入った部分は描かない */
function cutTunnelOpening(material, roadCx, portalZ) {
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vWorldPos;")
      .replace("#include <project_vertex>", "#include <project_vertex>\nvWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;");
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vWorldPos;")
      .replace(
        "#include <clipping_planes_fragment>",
        `#include <clipping_planes_fragment>
        if (vWorldPos.z < ${(portalZ - 2).toFixed(1)} && abs(vWorldPos.x - ${roadCx.toFixed(2)}) < 4.5 && vWorldPos.y < 6.6) discard;`
      );
  };
}

export function buildTerrainAndVegetation({ roadCx, portalZ, portalMat, mats }) {
  const root = new THREE.Group();
  root.name = "Mountain_Terrain_And_Vegetation";

  const sampleH = createHeightSampler(roadCx, portalZ);

  // =========================================================================
  // 1. 連続マルチオクターブfBm山岳・切土法面メッシュ（頂点カラー地質シェーディング）
  // =========================================================================
  // 道路から近い所と坑口まわりは約1m、離れるほど粗い格子
  const halfX = [];
  for (let d = 0; d < 20; d += 1.0) {
    // 擁壁の厚みの中で段を付けられるよう、ここだけ格子を割る
    if (d === 6) halfX.push(WALL_BACK_X0, WALL_BACK_X1);
    else halfX.push(d);
  }
  for (let d = 20, step = 1.3; d < 170; d += step, step *= 1.13) halfX.push(d);
  const xs = [...halfX.slice(1).reverse().map((d) => -d), ...halfX];
  const zs = [];
  for (let z = portalZ - 45; z < portalZ - 5; z += 1.4) zs.push(z);
  for (let z = portalZ - 5; z < portalZ + WALL_LEN + WALL_TAPER * 2; z += 1.08) zs.push(z);
  for (let z = portalZ + WALL_LEN + WALL_TAPER * 2; z <= ROAD_START_Z + 60; z += 2.2) zs.push(z);
  const segX = xs.length - 1;
  const segZ = zs.length - 1;

  const geo = new THREE.PlaneGeometry(1, 1, segX, segZ);
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    const x = roadCx + xs[i % (segX + 1)];
    const z = zs[Math.floor(i / (segX + 1))];
    pos.setXYZ(i, x, sampleH(x, z), z);
    uv.setXY(i, x / 96, -z / 82);
  }

  // 坑門前面（z = portalZ）の開口部を斜めに塞ぐ三角形のみ除外し、坑門天端より奥（z <= portalZ - 0.75）は1枚も削らない
  const origIdx = geo.index;
  const cleanIdx = [];
  for (let i = 0; i < origIdx.count; i += 3) {
    const a = origIdx.getX(i);
    const b = origIdx.getX(i + 1);
    const c = origIdx.getX(i + 2);
    const ya = pos.getY(a), yb = pos.getY(b), yc = pos.getY(c);
    const maxZ = Math.max(pos.getZ(a), pos.getZ(b), pos.getZ(c));
    const maxDiff = Math.max(Math.abs(ya - yb), Math.abs(yb - yc), Math.abs(yc - ya));
    const minX = Math.min(Math.abs(pos.getX(a) - roadCx), Math.abs(pos.getX(b) - roadCx), Math.abs(pos.getX(c) - roadCx));
    if (maxZ > portalZ - 0.75 && maxDiff > 4.2 && minX < 5.8) continue;
    cleanIdx.push(a, b, c);
  }
  geo.setIndex(cleanIdx);
  geo.computeVertexNormals();

  const norm = geo.attributes.normal;
  const colors = new Float32Array(pos.count * 3);
  const colRock = new THREE.Color(0x5b5d58);
  const colEarth = new THREE.Color(0x4a4438);
  const colMoss = new THREE.Color(0x3a4d30);
  const colForest = new THREE.Color(0x283a24);
  const colHigh = new THREE.Color(0x21311e);
  const tmpC = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const ny = norm.getY(i);
    const nVar = fbm(x * 0.14 + 1.5, z * 0.14 - 2.2, 2) * 0.5 + 0.5;

    const steep = smoothstep(0.84, 0.52, ny);
    tmpC.copy(colForest).lerp(colMoss, nVar * 0.65);
    if (y > 12.0) tmpC.lerp(colHigh, smoothstep(12.0, 22.0, y) * 0.55);
    tmpC.lerp(colEarth, steep * 0.45);
    tmpC.lerp(colRock, smoothstep(0.68, 0.42, ny) * 0.72);

    const dx = Math.abs(x - roadCx);
    if (z > portalZ && dx > 5.4 && dx < 14.5) {
      tmpC.lerp(colMoss, 0.35);
    }

    colors[i * 3] = tmpC.r;
    colors[i * 3 + 1] = tmpC.g;
    colors[i * 3 + 2] = tmpC.b;
  }
  geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));

  const terrainMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    map: createTerrainDetailTexture(),
    normalMap: createTerrainRockNormalMap(),
    normalScale: new THREE.Vector2(1.15, 1.15),
    roughness: 0.94,
    metalness: 0.0,
  });
  cutTunnelOpening(terrainMat, roadCx, portalZ);
  const terrainMesh = new THREE.Mesh(geo, terrainMat);
  terrainMesh.castShadow = true;
  terrainMesh.receiveShadow = true;
  root.add(terrainMesh);

  // =========================================================================
  // 2. 全周360° 多層遠景連山リング（中景・遠景2層＋大気遠近法頂点カラー・道路谷部開口）
  // =========================================================================
  const buildPanoramicMountainRing = ({ radius, baseY, minH, maxH, segs, seedOff, baseColHex, peakColHex }) => {
    const rGeo = new THREE.CylinderGeometry(radius, radius * 1.04, 1.0, segs, 6, true);
    const rPos = rGeo.attributes.position;
    const rColors = new Float32Array(rPos.count * 3);
    const cBase = new THREE.Color(baseColHex);
    const cPeak = new THREE.Color(peakColHex);
    const cTmp = new THREE.Color();

    for (let i = 0; i < rPos.count; i++) {
      const vx = rPos.getX(i);
      const vy = rPos.getY(i); // -0.5 .. +0.5
      const vz = rPos.getZ(i);
      const tY = vy + 0.5; // 0 (bottom) .. 1 (ridge top)
      const angle = Math.atan2(vx, vz); // 0 = +Z (approach road valley), ±PI = -Z (behind tunnel)

      // 道路手前 (+Z 方向) は谷間として標高を下げ、トンネル奥・左右は高い山並みにする
      const valleyDip = 1.0 - 0.55 * Math.exp(-((angle * angle) / 0.24));
      const n1 = fbm(Math.cos(angle) * 2.1 + seedOff, Math.sin(angle) * 2.1 - seedOff, 4) * 0.5 + 0.5;
      const n2 = Math.sin(angle * 3.0 + seedOff) * 0.16 + Math.cos(angle * 7.0 - seedOff * 0.7) * 0.08;
      const ridgeH = (minH + (maxH - minH) * Math.max(0.05, Math.min(1.0, n1 + n2))) * valleyDip;

      // 半径方向にもわずかな稜線うねりを付与
      const radialJitter = 1.0 + (n1 - 0.5) * 0.10 * tY;
      rPos.setXYZ(i, vx * radialJitter, baseY + tY * ridgeH, vz * radialJitter);

      cTmp.copy(cBase).lerp(cPeak, Math.pow(tY, 0.75));
      rColors[i * 3] = cTmp.r;
      rColors[i * 3 + 1] = cTmp.g;
      rColors[i * 3 + 2] = cTmp.b;
    }
    rGeo.setAttribute("color", new THREE.BufferAttribute(rColors, 3));
    rGeo.computeVertexNormals();

    const rMat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.98,
      metalness: 0.0,
      side: THREE.BackSide,
    });
    cutTunnelOpening(rMat, roadCx, portalZ);
    const rMesh = new THREE.Mesh(rGeo, rMat);
    rMesh.position.set(roadCx, 0, (portalZ + ROAD_START_Z) / 2);
    return rMesh;
  };

  // 中景の山並み（深緑〜やや霞んだ針葉樹林帯）
  root.add(
    buildPanoramicMountainRing({
      radius: 215,
      baseY: -10.0,
      minH: 42.0,
      maxH: 84.0,
      segs: 96,
      seedOff: 1.8,
      baseColHex: 0x263524,
      peakColHex: 0x3b4e42,
    })
  );
  // 遠景の連山（レイリー散乱で青灰に霞む奥山）
  root.add(
    buildPanoramicMountainRing({
      radius: 300,
      baseY: -12.0,
      minH: 76.0,
      maxH: 146.0,
      segs: 96,
      seedOff: 5.4,
      baseColHex: 0x3e5258,
      peakColHex: 0x6c8294,
    })
  );

  // =========================================================================
  // 3. 左右もたれ式コンクリート擁壁（坑門面壁 z = portalZ へ隙間なく密着）＋実体3D法枠
  // =========================================================================
  root.add(buildRetainingWall(-2.52, -1, portalZ, portalZ + WALL_LEN, portalMat, mats.darkMetal, mats.galvanized));
  root.add(buildRetainingWall(8.08, 1, portalZ, portalZ + WALL_LEN, portalMat, mats.darkMetal, mats.galvanized));

  const footMats = {
    lid: new THREE.MeshStandardMaterial({ map: createGutterLidTexture(), roughness: 0.92, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }),
    soil: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1.0 }),
  };
  const wallEnd = portalZ + WALL_LEN + WALL_TAPER;
  root.add(buildWallFoot(-2.52, -1, portalZ + 0.05, wallEnd, footMats));
  root.add(buildWallFoot(8.08, 1, portalZ + 0.05, wallEnd, footMats));

  const cribPBR = createConcreteSlabPBR(1, 2);
  const cribMat = new THREE.MeshStandardMaterial({
    map: cribPBR.map,
    normalMap: cribPBR.normalMap,
    normalScale: new THREE.Vector2(0.8, 0.8),
    roughness: 0.90,
    metalness: 0.02,
  });
  root.add(buildSlopeCribbing3D(roadCx, portalZ, -1, sampleH, cribMat, mats.galvanized));
  root.add(buildSlopeCribbing3D(roadCx, portalZ, 1, sampleH, cribMat, mats.galvanized));

  // =========================================================================
  // 4. Phase C: アルファカット枝葉カード樹木（針葉樹・広葉樹）＋樹皮PBR＋放射状草束クラスター
  // =========================================================================
  root.add(buildPhotorealFoliage({ roadCx, portalZ, sampleH }));

  return { group: root };
}
