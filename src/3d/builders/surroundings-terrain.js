/**
 * 第3世代 横型TIB 周辺地形・切土法面・立体法枠・有機植生ビルダー
 * - 5オクターブfBmノイズによる連続山岳地形メッシュ（道路・トンネル内空と完全非干渉）
 * - 傾斜角・標高に応じた頂点カラー地質シェーディング（露岩・苔・落葉・深緑林帯）
 * - 実体3Dコンクリート法枠（縦横交差ビーム＋アンカープレート）＆左右ウィング擁壁（水抜きパイプ・転落防止柵付）
 * - 遠景連山シルエット・多層クラウン針葉樹＆広葉樹・路肩雑草タフト
 */

import * as THREE from "three";

function makePrng(seedInit) {
  let s = seedInit;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

// 決定論的2Dバリューノイズ + 5オクターブfBm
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
 * 地形高さを算出（道路帯・トンネル内空・坑門前面は厳密にクリア）
 */
function createHeightSampler(roadCx, portalZ) {
  return (x, z) => {
    const dx = Math.abs(x - roadCx);

    // 1. 左右の切土法面からの立ち上がり（道路端 |dx| = 5.4m から 1:1.1 勾配）
    const sideDist = Math.max(0, dx - 5.35);
    const cutSlope = Math.min(11.5, sideDist * 0.78);
    const outerRise = Math.max(0, sideDist - 12.0) * 0.36;

    // 2. トンネル坑門上部の山体立ち上がり（z <= portalZ - 0.3 から坑門天端 8.95m へ）
    const portalMask = smoothstep(portalZ + 0.15, portalZ - 1.35, z);
    const behindPortalDist = Math.max(0, portalZ - 1.2 - z);
    const portalCrown =
      portalMask *
      (9.05 +
        Math.min(11.5, behindPortalDist * 0.42) +
        Math.max(0, 1.0 - dx / 28.0) * 3.2);

    // 3. 道路アプローチ空間マスク（坑門手前かつ道路帯ではノイズも完全にゼロ）
    const roadClearMask =
      smoothstep(5.15, 6.4, dx) * (1.0 - portalMask) + portalMask;

    // 4. 5オクターブ自然起伏（尾根筋・谷筋・細かい岩の凹凸）
    const macro = fbm(x * 0.042 + 3.1, z * 0.042 - 1.7, 5) * 4.4;
    const micro = fbm(x * 0.19 - 2.3, z * 0.19 + 4.9, 3) * 0.65;
    const ridgeNoise = (1.0 - Math.abs(fbm(x * 0.065 + 7.2, z * 0.065, 3))) * 2.2;

    const baseH = Math.max(cutSlope + outerRise, portalCrown);
    let h = baseH + (macro + micro + ridgeNoise) * roadClearMask;

    // 道路・歩道帯（坑門より手前）は路面下に確実に沈める
    if (z > portalZ + 0.15 && dx < 5.3) {
      return -0.10;
    }
    // トンネル坑門の直上（トンネル内空保護：z <= portalZ - 1.0 かつ |dx| < 5.2 は最低 8.95m 確保）
    if (z <= portalZ - 1.0 && dx < 5.2) {
      h = Math.max(h, 8.95);
    }
    return h;
  };
}

/**
 * 岩肌・苔・土砂ディテール用プロシージャルバンプ＆アルベドテクスチャ
 */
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

/**
 * 頂点揺らぎ付き有機クラウンジオメトリ（針葉樹の枝張り・広葉樹の丸み）
 */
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
 * 擁壁の水抜きパイプ付き・もたれ式コンクリート擁壁と天端転落防止柵
 */
function buildRetainingWall(xBase, sideSign, zStart, zEnd, portalMat, darkMat, galvMat) {
  const g = new THREE.Group();
  const len = Math.abs(zEnd - zStart);
  const zMid = (zStart + zEnd) / 2;

  // 台形断面のもたれ式コンクリート擁壁（下部厚0.75m → 上部厚0.42m、高さ3.3m）
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.lineTo(0.75 * sideSign, 0);
  shape.lineTo(0.75 * sideSign, 3.3);
  shape.lineTo(0.32 * sideSign, 3.3);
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
  wall.position.set(xBase, 0, zMid);
  wall.castShadow = true;
  wall.receiveShadow = true;
  g.add(wall);

  // 水抜きパイプ（塩ビ管暗穴・1.8m間隔・上下2段千鳥）
  const pipeGeo = new THREE.CylinderGeometry(0.036, 0.036, 0.08, 10).rotateZ(Math.PI / 2);
  const minZ = Math.min(zStart, zEnd);
  const maxZ = Math.max(zStart, zEnd);
  let k = 0;
  for (let z = minZ + 0.9; z <= maxZ - 0.6; z += 1.8) {
    const py = k % 2 === 0 ? 0.95 : 2.15;
    const faceX = xBase + (py / 3.3) * 0.32 * sideSign;
    const pipe = new THREE.Mesh(pipeGeo, darkMat);
    pipe.position.set(faceX - sideSign * 0.02, py, z);
    g.add(pipe);
    k++;
  }

  // 擁壁天端の転落防止鋼管柵（亜鉛メッキパイプ2段）
  const railX = xBase + 0.45 * sideSign;
  [3.75, 4.18].forEach((ry) => {
    const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, len, 8).rotateX(Math.PI / 2), galvMat);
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
 * 切土斜面に沿った実体3Dコンクリート法枠（縦横格子ビーム＋交点アンカープレート）
 */
function buildSlopeCribbing3D(roadCx, portalZ, sideSign, sampleH, concreteMat, steelMat) {
  const g = new THREE.Group();
  const zMin = portalZ + 0.8;
  const zMax = 16.0;
  const zStep = 1.9;
  const xStart = roadCx + sideSign * 5.85;
  const xEnd = roadCx + sideSign * 13.5;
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

  // 縦枠（斜面登り方向）＋交点アンカープレート
  for (let iz = 0; iz < zVals.length; iz++) {
    const z = zVals[iz];
    for (let ix = 0; ix < xVals.length; ix++) {
      const x = xVals[ix];
      const y = sampleH(x, z) + 0.06;
      if (ix < xVals.length - 1) {
        const nx = xVals[ix + 1];
        const ny = sampleH(nx, z) + 0.06;
        pA.set(x, y, z);
        pB.set(nx, ny, z);
        pushBeam(pA, pB);
      }
      if (iz < zVals.length - 1) {
        const nz = zVals[iz + 1];
        const ny = sampleH(x, nz) + 0.06;
        pA.set(x, y, z);
        pB.set(x, ny, nz);
        pushBeam(pA, pB);
      }
      // 交点のアンカープレート（法面アンカー受圧板）
      if (ix > 0 && ix < xVals.length - 1 && iz > 0 && iz < zVals.length - 1) {
        dummy.position.set(x, y + 0.08, z);
        dummy.quaternion.setFromEuler(new THREE.Euler(0, 0, sideSign * 0.64));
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
  // 坑門前面と坑門天端の段差を斜めに横切る三角形（トンネル開口部を塞ぐ幕）を除外
  const origIdx = geo.index;
  const cleanIdx = [];
  for (let i = 0; i < origIdx.count; i += 3) {
    const a = origIdx.getX(i);
    const b = origIdx.getX(i + 1);
    const c = origIdx.getX(i + 2);
    const ya = pos.getY(a), yb = pos.getY(b), yc = pos.getY(c);
    const maxDiff = Math.max(Math.abs(ya - yb), Math.abs(yb - yc), Math.abs(yc - ya));
    const minX = Math.min(Math.abs(pos.getX(a) - roadCx), Math.abs(pos.getX(b) - roadCx), Math.abs(pos.getX(c) - roadCx));
    if (maxDiff > 4.5 && minX < 5.4) continue;
    cleanIdx.push(a, b, c);
  }
  geo.setIndex(cleanIdx);
  geo.computeVertexNormals();

  // 標高・法線傾斜角・道路距離から岩肌／苔／草地／針葉樹林床を自然に塗り分け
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
    const ny = norm.getY(i); // 1.0=水平, 0.0=垂直崖
    const nVar = fbm(x * 0.14 + 1.5, z * 0.14 - 2.2, 2) * 0.5 + 0.5;

    // 急斜面ほど露岩・土砂が増える
    const steep = smoothstep(0.84, 0.52, ny);
    tmpC.copy(colForest).lerp(colMoss, nVar * 0.65);
    if (y > 12.0) tmpC.lerp(colHigh, smoothstep(12.0, 22.0, y) * 0.55);
    tmpC.lerp(colEarth, steep * 0.45);
    tmpC.lerp(colRock, smoothstep(0.68, 0.42, ny) * 0.72);

    // 切土法面（法枠の背後）はやや緑化吹付＋モルタル寄り
    const dx = Math.abs(x - roadCx);
    if (z > portalZ && dx > 5.3 && dx < 14.2) {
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
    roughness: 0.95,
    metalness: 0.0,
  });
  const terrainMesh = new THREE.Mesh(geo, terrainMat);
  terrainMesh.receiveShadow = true;
  root.add(terrainMesh);

  // =========================================================================
  // 2. 遠景連山シルエット（地平線の不自然な切り口を隠す奥行きレイヤー）
  // =========================================================================
  const ridgeMat = new THREE.MeshStandardMaterial({
    color: 0x3b4d44,
    roughness: 0.98,
    metalness: 0.0,
  });
  const ridgeGeo = new THREE.PlaneGeometry(170, 34, 64, 6);
  const rPos = ridgeGeo.attributes.position;
  for (let i = 0; i < rPos.count; i++) {
    const rx = rPos.getX(i);
    const ry = rPos.getY(i);
    if (ry > 0) {
      const profile =
        12.0 +
        Math.sin(rx * 0.045) * 6.5 +
        Math.cos(rx * 0.11 + 1.2) * 3.8 +
        fbm(rx * 0.08, 2.4, 3) * 5.2;
      rPos.setY(i, (ry / 17.0) * Math.max(4.0, profile));
    } else {
      rPos.setY(i, -2.0);
    }
  }
  ridgeGeo.computeVertexNormals();
  const farRidge = new THREE.Mesh(ridgeGeo, ridgeMat);
  farRidge.position.set(roadCx, 6.0, portalZ - 48.0);
  root.add(farRidge);

  // =========================================================================
  // 3. 左右もたれ式コンクリート擁壁（水抜きパイプ・転落防止柵付）＋実体3D法枠
  // =========================================================================
  root.add(buildRetainingWall(-2.55, -1, portalZ + 0.4, 16.5, portalMat, mats.darkMetal, mats.galvanized));
  root.add(buildRetainingWall(8.12, 1, portalZ + 0.4, 16.5, portalMat, mats.darkMetal, mats.galvanized));

  const cribMat = new THREE.MeshStandardMaterial({ color: 0x949691, roughness: 0.92, metalness: 0.02 });
  root.add(buildSlopeCribbing3D(roadCx, portalZ, -1, sampleH, cribMat, mats.galvanized));
  root.add(buildSlopeCribbing3D(roadCx, portalZ, 1, sampleH, cribMat, mats.galvanized));

  // =========================================================================
  // 4. 多層有機シルエットの針葉樹（杉・ヒノキ）＆広葉樹＋路肩の雑草タフト
  // =========================================================================
  const rand = makePrng(20269);
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x3f2e21, roughness: 0.96 });
  const coniferMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.88 });
  const broadMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85 });

  const coniferSpots = [];
  const broadSpots = [];

  // 山肌・尾根・法面上部へ自然分布（道路帯と坑門前面は厳密に除外）
  for (let i = 0; i < 110; i++) {
    const tx = roadCx + (rand() - 0.5) * 68;
    const tz = portalZ - 24 + rand() * 44;
    const dx = Math.abs(tx - roadCx);

    // 道路・坑門前面・法枠直上（低所）を除外
    if (tz > portalZ - 1.8 && dx < 11.8) continue;
    if (tz > portalZ - 3.0 && tz <= portalZ - 1.8 && dx < 6.5) continue;

    const ty = sampleH(tx, tz);
    if (ty < 3.2) continue;
    const sc = 0.78 + rand() * 0.75;
    if (rand() < 0.62) {
      coniferSpots.push({ x: tx, y: ty - 0.25, z: tz, sc, rot: rand() * Math.PI * 2 });
    } else {
      broadSpots.push({ x: tx, y: ty - 0.2, z: tz, sc, rot: rand() * Math.PI * 2 });
    }
  }

  const dummy = new THREE.Object3D();
  const cColor = new THREE.Color();

  // 針葉樹（テーパー幹＋4段有機クラウン）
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
    const cTiers = tierGeos.map((tg) => new THREE.InstancedMesh(tg, coniferMat, coniferSpots.length));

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

  // 広葉樹（幹＋3クラスタ合成樹冠）
  if (broadSpots.length > 0) {
    const bTrunkGeo = new THREE.CylinderGeometry(0.13, 0.25, 2.5, 7);
    const bCrownGeo = createOrganicCrownGeometry(1.55, 1.55, false, 8.3);
    const bTrunks = new THREE.InstancedMesh(bTrunkGeo, trunkMat, broadSpots.length);
    const bCrowns = new THREE.InstancedMesh(bCrownGeo, broadMat, broadSpots.length * 3);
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

  // 路肩・擁壁裾・法面下端の低木＆雑草タフト
  const shrubGeo = createOrganicCrownGeometry(0.42, 0.42, false, 13.7);
  const shrubMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.92 });
  const shrubSpots = [];
  for (let i = 0; i < 65; i++) {
    const side = rand() > 0.5 ? 1 : -1;
    const z = portalZ + 1.0 + rand() * 24.0;
    const x = side < 0 ? -2.25 - rand() * 1.8 : 7.85 + rand() * 1.8;
    // TIB支柱基礎付近は控えめに
    if (side < 0 && Math.abs(z) < 1.3 && x > -2.4) continue;
    const y = Math.max(0.14, sampleH(x, z));
    shrubSpots.push({ x, y, z, sc: 0.55 + rand() * 0.85, rot: rand() * Math.PI * 2 });
  }
  const shrubs = new THREE.InstancedMesh(shrubGeo, shrubMat, shrubSpots.length);
  shrubSpots.forEach((s, i) => {
    dummy.position.set(s.x, s.y + 0.14 * s.sc, s.z);
    dummy.rotation.set(0, s.rot, 0);
    dummy.scale.set(s.sc * 1.2, s.sc * 0.65, s.sc * 1.2);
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
