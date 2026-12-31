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

function makePrng(seedInit) {
  let s = seedInit;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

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

/**
 * 地形高さサンプラー
 * - 道路・歩道帯（z >= portalZ - 0.15, |x - roadCx| < 5.33）は確実に路面下 (-0.10m)
 * - 擁壁背面（|x - roadCx| = 6.08m）で確実に擁壁天端 (3.25m) へ密着し、そこから切土法面が立ち上がる
 * - トンネル坑門後方（z <= portalZ - 0.25）は坑門天端 (8.95m) 以上を厳密に確保
 */
function createHeightSampler(roadCx, portalZ) {
  return (x, z) => {
    const dx = Math.abs(x - roadCx);

    // 1. 道路・歩道帯（坑門前面より手前）は1mmもはみ出させない
    if (z >= portalZ - 0.15 && dx < 5.33) {
      return -0.10;
    }

    // 2. 擁壁裏の土盛り（dx: 5.33 -> 6.08 で 0 -> 3.25m）＋切土法面（1:1.35勾配）＋山体上昇
    const wallBacking = smoothstep(5.33, 6.08, dx) * 3.25;
    const slopeDist = Math.max(0, dx - 6.08);
    const cutSlope = wallBacking + Math.min(10.5, slopeDist * 0.72);
    const outerRise = Math.max(0, slopeDist - 12.0) * 0.34;

    // 3. トンネル坑門上部の山体立ち上がり（坑門面壁の厚み内部 z = portalZ-0.25..-1.35 で立ち上げ）
    const portalMask = smoothstep(portalZ - 0.20, portalZ - 1.35, z);
    const behindPortalDist = Math.max(0, portalZ - 1.2 - z);
    const portalCrown =
      portalMask *
      (9.05 +
        Math.min(11.5, behindPortalDist * 0.42) +
        Math.max(0, 1.0 - dx / 28.0) * 3.2);

    // 4. 自然起伏（擁壁直裏 dx < 6.4 ではノイズを抑え、擁壁裏の隙間や凹みを完全に防ぐ）
    const noiseMask =
      smoothstep(6.2, 8.8, dx) * (1.0 - portalMask) + portalMask * smoothstep(portalZ - 0.5, portalZ - 2.0, z);
    const macro = fbm(x * 0.042 + 3.1, z * 0.042 - 1.7, 5) * 4.0;
    const micro = fbm(x * 0.19 - 2.3, z * 0.19 + 4.9, 3) * 0.55;
    const ridgeNoise = (1.0 - Math.abs(fbm(x * 0.065 + 7.2, z * 0.065, 3))) * 2.1;

    const baseH = Math.max(cutSlope + outerRise, portalCrown);
    let h = baseH + (macro + micro + ridgeNoise) * noiseMask;

    // 擁壁背面（dx >= 6.08）は最低でも擁壁天端高（3.18m）を下回らないよう保証
    if (dx >= 6.08) {
      h = Math.max(h, 3.18 + Math.min(3.5, slopeDist * 0.35));
    }
    // トンネル坑門後方（トンネル内空保護）は最低 8.95m 確保
    if (z <= portalZ - 1.0 && dx < 5.6) {
      h = Math.max(h, 8.95);
    }
    return h;
  };
}

function createTerrainDetailTexture() {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#d8dad4";
  ctx.fillRect(0, 0, size, size);
  const rand = makePrng(6151);
  for (let i = 0; i < 9000; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const s = 1 + rand() * 3.0;
    const v = Math.floor(170 + rand() * 75);
    ctx.fillStyle = `rgb(${v},${v},${v - 3})`;
    ctx.fillRect(x, y, s, s);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(22, 22);
  return tex;
}

function createOrganicCrownGeometry(radius, height, isConifer, seedBase) {
  let geo;
  if (isConifer) {
    geo = new THREE.ConeGeometry(radius, height, 11, 4);
  } else {
    geo = new THREE.IcosahedronGeometry(radius, 2);
  }
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const vx = pos.getX(i);
    const vy = pos.getY(i);
    const vz = pos.getZ(i);
    const n = fbm(vx * 1.4 + seedBase, vz * 1.4 + vy * 0.9 - seedBase, 3);
    const scale = isConifer ? 1.0 + n * 0.28 : 1.0 + n * 0.22;
    pos.setXYZ(i, vx * scale, vy * (isConifer ? 1.0 : 0.88 + n * 0.14), vz * scale);
  }
  geo.computeVertexNormals();
  return geo;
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

  // 水抜きパイプ（1.8m間隔・千鳥2段）＋パイプ直下の白華・苔ストリークデカール
  const pipeGeo = new THREE.CylinderGeometry(0.036, 0.036, 0.08, 10).rotateZ(Math.PI / 2);
  const stainMat = new THREE.MeshBasicMaterial({
    map: createWeepHoleStainTexture(),
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
  });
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
 * 切土斜面に沿った実体3Dコンクリート法枠（擁壁背面端から開始してめり込みゼロ）
 */
function buildSlopeCribbing3D(roadCx, portalZ, sideSign, sampleH, concreteMat, steelMat) {
  const g = new THREE.Group();
  const zMin = portalZ + 0.4;
  const zMax = 16.0;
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

export function buildTerrainAndVegetation({ roadCx, portalZ, portalMat, mats }) {
  const root = new THREE.Group();
  root.name = "Mountain_Terrain_And_Vegetation";

  const sampleH = createHeightSampler(roadCx, portalZ);

  // =========================================================================
  // 1. 連続マルチオクターブfBm山岳・切土法面メッシュ（頂点カラー地質シェーディング）
  // =========================================================================
  const spanX = 96;
  const spanZ = 82;
  const segX = 96;
  const segZ = 76;
  const centerZ = portalZ - 4.0;

  const geo = new THREE.PlaneGeometry(spanX, spanZ, segX, segZ);
  geo.rotateX(-Math.PI / 2);
  geo.translate(roadCx, 0, centerZ);

  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    pos.setY(i, sampleH(x, z));
  }

  // 坑門前面と坑門天端の段差を斜めに横切る三角形を除外（トンネル開口部を100%クリア）
  const origIdx = geo.index;
  const cleanIdx = [];
  for (let i = 0; i < origIdx.count; i += 3) {
    const a = origIdx.getX(i);
    const b = origIdx.getX(i + 1);
    const c = origIdx.getX(i + 2);
    const ya = pos.getY(a), yb = pos.getY(b), yc = pos.getY(c);
    const maxDiff = Math.max(Math.abs(ya - yb), Math.abs(yb - yc), Math.abs(yc - ya));
    const minX = Math.min(Math.abs(pos.getX(a) - roadCx), Math.abs(pos.getX(b) - roadCx), Math.abs(pos.getX(c) - roadCx));
    if (maxDiff > 4.2 && minX < 5.6) continue;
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
    if (z > portalZ && dx > 5.8 && dx < 14.5) {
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
    const rMesh = new THREE.Mesh(rGeo, rMat);
    rMesh.position.set(roadCx, 0, portalZ + 4.0);
    return rMesh;
  };

  // 中景の山並み（深緑〜やや霞んだ針葉樹林帯）
  root.add(
    buildPanoramicMountainRing({
      radius: 58,
      baseY: -3.0,
      minH: 15.0,
      maxH: 30.0,
      segs: 96,
      seedOff: 1.8,
      baseColHex: 0x263524,
      peakColHex: 0x3b4e42,
    })
  );
  // 遠景の連山（レイリー散乱で青灰に霞む奥山）
  root.add(
    buildPanoramicMountainRing({
      radius: 86,
      baseY: -4.0,
      minH: 24.0,
      maxH: 46.0,
      segs: 96,
      seedOff: 5.4,
      baseColHex: 0x3e5258,
      peakColHex: 0x6c8294,
    })
  );

  // =========================================================================
  // 3. 左右もたれ式コンクリート擁壁（坑門面壁 z = portalZ へ隙間なく密着）＋実体3D法枠
  // =========================================================================
  root.add(buildRetainingWall(-2.52, -1, portalZ, 16.5, portalMat, mats.darkMetal, mats.galvanized));
  root.add(buildRetainingWall(8.08, 1, portalZ, 16.5, portalMat, mats.darkMetal, mats.galvanized));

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
  // 4. 多層有機シルエットの針葉樹（杉・ヒノキ）＆広葉樹＋路肩の低木タフト
  // =========================================================================
  const rand = makePrng(20269);
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x3f2e21, roughness: 0.96 });
  const coniferMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.88 });
  const broadMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85 });

  const coniferSpots = [];
  const broadSpots = [];

  for (let i = 0; i < 120; i++) {
    const tx = roadCx + (rand() - 0.5) * 68;
    const tz = portalZ - 24 + rand() * 44;
    const dx = Math.abs(tx - roadCx);

    if (tz > portalZ - 1.8 && dx < 12.8) continue;
    if (tz > portalZ - 3.0 && tz <= portalZ - 1.8 && dx < 6.8) continue;

    const ty = sampleH(tx, tz);
    if (ty < 4.5) continue;
    const sc = 0.78 + rand() * 0.75;
    if (rand() < 0.62) {
      coniferSpots.push({ x: tx, y: ty - 0.25, z: tz, sc, rot: rand() * Math.PI * 2 });
    } else {
      broadSpots.push({ x: tx, y: ty - 0.2, z: tz, sc, rot: rand() * Math.PI * 2 });
    }
  }

  const dummy = new THREE.Object3D();
  const cColor = new THREE.Color();

  if (coniferSpots.length > 0) {
    const cTrunkGeo = new THREE.CylinderGeometry(0.11, 0.24, 3.0, 7);
    const tierGeos = [
      createOrganicCrownGeometry(1.75, 2.7, true, 1.1),
      createOrganicCrownGeometry(1.42, 2.5, true, 2.7),
      createOrganicCrownGeometry(1.08, 2.2, true, 4.3),
      createOrganicCrownGeometry(0.72, 1.9, true, 6.1),
    ];
    const tierYs = [2.4, 3.7, 4.9, 5.9];

    const cTrunks = new THREE.InstancedMesh(cTrunkGeo, trunkMat, coniferSpots.length);
    cTrunks.castShadow = true;
    cTrunks.receiveShadow = true;
    const cTiers = tierGeos.map((tg) => {
      const m = new THREE.InstancedMesh(tg, coniferMat, coniferSpots.length);
      m.castShadow = true;
      m.receiveShadow = true;
      return m;
    });

    coniferSpots.forEach((t, i) => {
      dummy.position.set(t.x, t.y + 1.5 * t.sc, t.z);
      dummy.rotation.set(0, t.rot, 0);
      dummy.scale.setScalar(t.sc);
      dummy.updateMatrix();
      cTrunks.setMatrixAt(i, dummy.matrix);

      const hue = 0.30 + (rand() - 0.5) * 0.05;
      const sat = 0.34 + rand() * 0.16;
      const lit = 0.14 + rand() * 0.08;
      cColor.setHSL(hue, sat, lit);

      cTiers.forEach((mesh, ti) => {
        dummy.position.set(t.x, t.y + tierYs[ti] * t.sc, t.z);
        dummy.rotation.set(0, t.rot + ti * 1.1, 0);
        dummy.scale.setScalar(t.sc);
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
        mesh.setColorAt(i, cColor);
      });
    });
    cTrunks.instanceMatrix.needsUpdate = true;
    cTiers.forEach((m) => {
      m.instanceMatrix.needsUpdate = true;
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
    });
    root.add(cTrunks, ...cTiers);
  }

  if (broadSpots.length > 0) {
    const bTrunkGeo = new THREE.CylinderGeometry(0.13, 0.25, 2.5, 7);
    const bCrownGeo = createOrganicCrownGeometry(1.55, 1.55, false, 8.3);
    const bTrunks = new THREE.InstancedMesh(bTrunkGeo, trunkMat, broadSpots.length);
    bTrunks.castShadow = true;
    bTrunks.receiveShadow = true;
    const bCrowns = new THREE.InstancedMesh(bCrownGeo, broadMat, broadSpots.length * 3);
    bCrowns.castShadow = true;
    bCrowns.receiveShadow = true;
    const offsets = [
      [0, 3.3, 0, 1.05],
      [0.85, 2.75, 0.45, 0.78],
      [-0.78, 2.85, -0.42, 0.82],
    ];

    broadSpots.forEach((t, i) => {
      dummy.position.set(t.x, t.y + 1.25 * t.sc, t.z);
      dummy.rotation.set(0, t.rot, 0);
      dummy.scale.setScalar(t.sc);
      dummy.updateMatrix();
      bTrunks.setMatrixAt(i, dummy.matrix);

      const hue = 0.26 + (rand() - 0.5) * 0.09;
      const sat = 0.36 + rand() * 0.18;
      const lit = 0.18 + rand() * 0.10;
      cColor.setHSL(hue, sat, lit);

      offsets.forEach(([ox, oy, oz, os], oi) => {
        const cos = Math.cos(t.rot);
        const sin = Math.sin(t.rot);
        dummy.position.set(
          t.x + (ox * cos - oz * sin) * t.sc,
          t.y + oy * t.sc,
          t.z + (ox * sin + oz * cos) * t.sc
        );
        dummy.rotation.set(0, t.rot + oi * 1.4, 0);
        dummy.scale.setScalar(t.sc * os);
        dummy.updateMatrix();
        const idx = i * 3 + oi;
        bCrowns.setMatrixAt(idx, dummy.matrix);
        bCrowns.setColorAt(idx, cColor);
      });
    });
    bTrunks.instanceMatrix.needsUpdate = true;
    bCrowns.instanceMatrix.needsUpdate = true;
    if (bCrowns.instanceColor) bCrowns.instanceColor.needsUpdate = true;
    root.add(bTrunks, bCrowns);
  }

  // 路肩・擁壁裾・法面下端の低木＆雑草タフト（歩道と擁壁の付け根や法枠内に自然に配置）
  const shrubGeo = createOrganicCrownGeometry(0.38, 0.38, false, 13.7);
  const shrubMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.92 });
  const shrubSpots = [];
  for (let i = 0; i < 60; i++) {
    const side = rand() > 0.5 ? 1 : -1;
    const z = portalZ + 1.0 + rand() * 24.0;
    const onSlope = rand() > 0.35;
    let x, y;
    if (onSlope) {
      x = roadCx + side * (6.4 + rand() * 5.2);
      y = sampleH(x, z);
    } else {
      // 歩道の擁壁際（ガードレール外側）の雑草タフト
      x = side < 0 ? -2.35 + (rand() - 0.5) * 0.22 : 7.92 + (rand() - 0.5) * 0.22;
      if (side < 0 && Math.abs(z) < 1.5) continue;
      y = 0.14;
    }
    shrubSpots.push({ x, y, z, sc: 0.48 + rand() * 0.72, rot: rand() * Math.PI * 2 });
  }
  const shrubs = new THREE.InstancedMesh(shrubGeo, shrubMat, shrubSpots.length);
  shrubs.castShadow = true;
  shrubs.receiveShadow = true;
  shrubSpots.forEach((s, i) => {
    dummy.position.set(s.x, s.y + 0.12 * s.sc, s.z);
    dummy.rotation.set(0, s.rot, 0);
    dummy.scale.set(s.sc * 1.2, s.sc * 0.62, s.sc * 1.2);
    dummy.updateMatrix();
    shrubs.setMatrixAt(i, dummy.matrix);
    cColor.setHSL(0.27 + (rand() - 0.5) * 0.06, 0.34 + rand() * 0.15, 0.19 + rand() * 0.09);
    shrubs.setColorAt(i, cColor);
  });
  shrubs.instanceMatrix.needsUpdate = true;
  if (shrubs.instanceColor) shrubs.instanceColor.needsUpdate = true;
  root.add(shrubs);

  return { group: root };
}
