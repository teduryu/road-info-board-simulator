/**
 * 第3世代 横型TIB 周辺地形・切土法面・立体法枠・有機植生ビルダー
 * - 5オクターブfBmノイズによる連続山岳地形メッシュ（道路・坑門開口部・トンネル内空と完全非干渉）
 * - 擁壁天端（y=3.25m）へ確実に密着する切土法面立ち上げ＋傾斜角・標高ベースの頂点カラー地質シェーディング
 * - 実体3Dコンクリート法枠（左の斜面だけ。後年の補強）。右の斜面は slope-shotcrete.js のモルタル吹付け、道の端は road-shoulder.js
 * - 水抜きパイプ＆天端転落防止鋼管柵付きの台形もたれ式擁壁（坑門面壁へ隙間なく接合）
 * - 遠くの山、木と草、地面の覆われ方は nature/（2000年4月下旬の姿）
 */

import * as THREE from "three";
import { createTerrainRockNormalMap, createWeepHoleStainTexture, createConcreteSlabPBR } from "./surroundings-pbr.js";
import { buildFarMountains } from "./nature/far-mountains.js";
import { buildFoliage } from "./nature/foliage.js";
import { landCover } from "./nature/land-cover.js";
import { buildGutterLids, buildRoadShoulders, createGutterLidTexture } from "./road-shoulder.js";
import { buildShotcreteSlope } from "./slope-shotcrete.js";
import { DISTURBED } from "./board-works.js";
import { weather } from "./weathering.js";
import { ROAD_START_Z, TERRACES, WALL_LEN, WALL_TAPER, YARD, wallHeightRatio } from "../layout.js";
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

  const natural = (x, z) => {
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

  return (x, z) => {
    let h = natural(x, z);
    for (const t of Object.values(TERRACES)) h += (t.y - h) * terraceMask(t, x, z);
    const k = yardMask(x, z);
    return k > 0 ? h + (YARD.y - h) * k : h;
  };
}

/** 集落の、段々にならした所の中で 1。縁は石垣なので、すぐ 0 になる */
function terraceMask(t, x, z) {
  const out = Math.hypot(Math.max(0, t.x0 - x, x - t.x1), Math.max(0, t.z0 - z, z - t.z1));
  return 1 - smoothstep(0.1, 2.6, out);
}

/** 電気室の敷地の中で 1。まわりへ盛土の斜面で下りて 0 になる */
function yardMask(x, z) {
  if (x < YARD.x0) return 0;
  const out = Math.hypot(Math.max(0, x - YARD.x1), Math.max(0, YARD.z0 - z, z - YARD.z1));
  return 1 - smoothstep(0.2, 5.0, out);
}

/** 地面の細かな模様。落ち葉、枯れ枝、寝た草の細い筋 */
function createTerrainDetailTexture() {
  const size = 512;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "rgb(205,202,196)";
  ctx.fillRect(0, 0, size, size);
  const rand = makePrng(6151);
  ctx.lineCap = "round";
  for (let i = 0; i < 9000; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const a = rand() * Math.PI;
    const len = 3 + rand() * 11;
    const v = (120 + rand() * 135) | 0;
    ctx.strokeStyle = `rgba(${v},${v - 3},${v - 10},0.55)`;
    ctx.lineWidth = 0.8 + rand() * 1.8;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(24, 24);
  tex.anisotropy = 4;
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

/**
 * 擁壁の足元。歩道の端に側溝の蓋を並べ、壁ぎわに薄く土をためる
 * @param {number} xFront 擁壁の前面の足元
 */
function buildWallFoot(xFront, sideSign, zStart, zEnd, mats) {
  const g = new THREE.Group();
  const len = zEnd - zStart;
  const WALK_Y = 0.14;

  g.add(buildGutterLids(xFront - sideSign * 0.19, WALK_Y + 0.002, 0.3, zStart, zEnd, sideSign, mats.lid));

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
function cutTunnelOpening(material, roadCx, portalZ, { upwardNormal = false } = {}) {
  material.onBeforeCompile = (shader) => {
    // 木の頭の絵を貼った山は、板の裏表で明るさを変えない
    if (upwardNormal) {
      shader.fragmentShader = shader.fragmentShader.replace("#include <normal_fragment_begin>", "#include <normal_fragment_begin>\nnormal = normalize(vNormal);");
    }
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
  const colRock = new THREE.Color(0x6b6a62);
  const colLitter = new THREE.Color(0x5a452e); // 杉の枯れ枝と落ち葉
  const colLeaves = new THREE.Color(0x705c3e); // 雑木の落ち葉
  const colUnder = new THREE.Color(0x56692f); // 林の中の下草
  const colSlash = new THREE.Color(0x8a7455); // 伐採の跡。土と、残した枝
  const colStraw = new THREE.Color(0x94825a); // 去年の枯れ草
  const colGrass = new THREE.Color(0x6f7b3e); // 伸び始めた草
  const colCanopy = new THREE.Color(0x3c5030); // 遠くの斜面。木の頭が続いて見える
  const colDug = new THREE.Color(0x5f4f39);
  const colYard = new THREE.Color(0x77736a);
  const tmpC = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const ny = norm.getY(i);
    const nVar = fbm(x * 0.14 + 1.5, z * 0.14 - 2.2, 2) * 0.5 + 0.5;
    const patch = smoothstep(-0.25, 0.3, fbm(x * 0.31 - 4.2, z * 0.31 + 8.8, 3));
    const dx = Math.abs(x - roadCx);

    const cover = landCover(x, z);
    if (cover === "grass") tmpC.copy(colStraw).lerp(colGrass, 0.06 + 0.60 * patch);
    else if (cover === "cut") tmpC.copy(colSlash).lerp(colStraw, 0.55 * patch).lerp(colUnder, 0.25 * nVar);
    else tmpC.copy(cover === "cedar" ? colLitter : colLeaves).lerp(colUnder, (cover === "cedar" ? 0.5 : 0.6) * patch * nVar * 1.5);
    tmpC.multiplyScalar(0.82 + nVar * 0.3);
    if (cover === "cedar" || cover === "wood") tmpC.lerp(colCanopy, smoothstep(58, 72, dx));
    tmpC.lerp(colRock, smoothstep(0.62, 0.40, ny) * 0.6);

    // 電気室の敷地に敷いた砕石
    const yard = yardMask(x, z);
    if (yard > 0.9) tmpC.lerp(colYard, 0.72 + nVar * 0.2);

    // 表示板の工事で掘り返し、踏み荒らした斜面の裾
    if (x < roadCx && dx < 9) {
      const reach = 1 - Math.max(0, Math.max(DISTURBED.z0 - z, z - DISTURBED.z1)) / 2.2;
      tmpC.lerp(colDug, 0.85 * smoothstep(0, 1, reach) * smoothstep(8.4, 6.4, dx + nVar * 0.8));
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
    normalScale: new THREE.Vector2(0.38, 0.38),
    roughness: 0.96,
    metalness: 0.0,
  });
  cutTunnelOpening(terrainMat, roadCx, portalZ);
  const terrainMesh = new THREE.Mesh(geo, terrainMat);
  terrainMesh.castShadow = true;
  terrainMesh.receiveShadow = true;
  root.add(terrainMesh);

  // =========================================================================
  // 2. 遠くの山並み
  // =========================================================================
  const mountains = buildFarMountains((x, z) => fbm(x, z, 4), (mat, opt) => cutTunnelOpening(mat, roadCx, portalZ, opt));
  root.add(mountains.group);

  // =========================================================================
  // 3. 左右もたれ式コンクリート擁壁（坑門面壁 z = portalZ へ隙間なく密着）、路肩、斜面
  // =========================================================================
  root.add(buildRetainingWall(-2.52, -1, portalZ, portalZ + WALL_LEN, portalMat, mats.darkMetal, mats.galvanized));
  root.add(buildRetainingWall(8.08, 1, portalZ, portalZ + WALL_LEN, portalMat, mats.darkMetal, mats.galvanized));

  const footMats = {
    lid: weather(new THREE.MeshStandardMaterial({ map: createGutterLidTexture(), roughness: 0.92, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }), "slab"),
    soil: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1.0 }),
  };
  const wallEnd = portalZ + WALL_LEN + WALL_TAPER;
  root.add(buildWallFoot(-2.52, -1, portalZ + 0.05, wallEnd, footMats));
  root.add(buildWallFoot(8.08, 1, portalZ + 0.05, wallEnd, footMats));

  root.add(buildRoadShoulders(sampleH, (x, y) => fbm(x, y, 3), footMats.lid));

  const cribPBR = createConcreteSlabPBR(1, 2);
  const cribMat = new THREE.MeshStandardMaterial({
    map: cribPBR.map,
    normalMap: cribPBR.normalMap,
    normalScale: new THREE.Vector2(0.8, 0.8),
    roughness: 0.90,
    metalness: 0.02,
  });
  root.add(buildSlopeCribbing3D(roadCx, portalZ, -1, sampleH, cribMat, mats.galvanized));
  // 格子枠（現場吹付法枠）の初施工は1975年。1970年の姿はモルタル吹付けで、左だけを後年に格子枠で補強した
  root.add(buildShotcreteSlope({ xs, zs, roadCx, portalZ, wallEnd: portalZ + WALL_LEN, sampleH }));

  // =========================================================================
  // 4. 木と草
  // =========================================================================
  root.add(buildFoliage(sampleH));

  return { group: root, sampleH, setTimeMode: mountains.setTimeMode };
}
