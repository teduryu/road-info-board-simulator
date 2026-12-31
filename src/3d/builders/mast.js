/**
 * 第3世代 横型TIB 片持式鋼管支柱・上下の腕・フランジ継手・筐体受け金具・実体蛇腹電線管・基礎
 * - 支柱を貫く短管にフランジで腕を継ぐ。下の腕は筐体の下を右端まで通り、受け金具で筐体を載せる
 * - 上の腕は筐体左側面の縦枠で止まり、縦枠が上下の腕をつなぐ
 * - 溶接ビード、平座金・ばね座金・ねじ山付きフランジ六角ボルト
 * - 頂点変調による実体蛇腹プリカチューブ＋ステンレスサドルバンド
 * - 支柱下部の視線誘導反射帯・管理番号銘板ステッカー
 */

import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { DIM } from "../constants.js";
import { GONA_700 } from "../../data/sign-outlines-3d.js";
import { fillSignText } from "../canvas-text.js";

function createGussetGeometry(lengthX, heightY, thickZ) {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.lineTo(lengthX, 0);
  shape.lineTo(0, heightY);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: thickZ,
    bevelEnabled: true,
    bevelThickness: 0.0015,
    bevelSize: 0.0015,
    bevelSegments: 2,
  });
  geo.translate(0, 0, -thickZ / 2);
  return geo;
}

/**
 * 曲線に沿って断面半径を周期的に波打たせた実体蛇腹（プリカチューブ）ジオメトリを生成
 */
function createCorrugatedTubeGeometry(curve, tubularSegments, baseRadius, radialSegments, waveCount, waveAmp) {
  const frames = curve.computeFrenetFrames(tubularSegments, false);
  const positions = [];
  const normals = [];
  const uvs = [];
  const indices = [];

  const P = new THREE.Vector3();
  const N = new THREE.Vector3();
  const B = new THREE.Vector3();
  const vertex = new THREE.Vector3();
  const normal = new THREE.Vector3();

  for (let i = 0; i <= tubularSegments; i++) {
    const u = i / tubularSegments;
    curve.getPointAt(u, P);
    N.copy(frames.normals[i]);
    B.copy(frames.binormals[i]);

    // 両端5%はグランド挿入用に滑らかに減衰
    const endFade = Math.min(1, Math.min(u, 1 - u) * 18);
    const r = baseRadius + Math.sin(u * waveCount * Math.PI * 2) * waveAmp * endFade;

    for (let j = 0; j <= radialSegments; j++) {
      const v = (j / radialSegments) * Math.PI * 2;
      const sin = Math.sin(v);
      const cos = -Math.cos(v);

      normal.x = cos * N.x + sin * B.x;
      normal.y = cos * N.y + sin * B.y;
      normal.z = cos * N.z + sin * B.z;
      normal.normalize();

      vertex.x = P.x + r * normal.x;
      vertex.y = P.y + r * normal.y;
      vertex.z = P.z + r * normal.z;

      positions.push(vertex.x, vertex.y, vertex.z);
      normals.push(normal.x, normal.y, normal.z);
      uvs.push(j / radialSegments, u);
    }
  }

  for (let i = 0; i < tubularSegments; i++) {
    for (let j = 0; j < radialSegments; j++) {
      const a = (radialSegments + 1) * i + j;
      const b = (radialSegments + 1) * (i + 1) + j;
      const c = (radialSegments + 1) * (i + 1) + (j + 1);
      const d = (radialSegments + 1) * i + (j + 1);
      indices.push(a, b, d);
      indices.push(b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setIndex(indices);
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute("normal", new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geo.computeVertexNormals();
  return geo;
}

/**
 * 平座金・ばね座金・突き出たねじ山付き フランジ締結用六角ボルト・ナット
 */
function buildHexBoltAndNut(mat, threadMat, shaftLen = 0.068, headR = 0.011) {
  const g = new THREE.Group();
  const headGeo = new THREE.CylinderGeometry(headR, headR, 0.009, 6).rotateZ(Math.PI / 2);
  const washerGeo = new THREE.CylinderGeometry(headR * 1.28, headR * 1.28, 0.0028, 16).rotateZ(Math.PI / 2);
  const springGeo = new THREE.TorusGeometry(headR * 0.85, 0.0018, 8, 16).rotateY(Math.PI / 2);
  const shaftGeo = new THREE.CylinderGeometry(headR * 0.50, headR * 0.50, shaftLen + 0.016, 12).rotateZ(Math.PI / 2);

  const headL = new THREE.Mesh(headGeo, mat);
  headL.position.x = -shaftLen / 2;
  const washerL = new THREE.Mesh(washerGeo, mat);
  washerL.position.x = -shaftLen / 2 + 0.006;

  const headRMesh = new THREE.Mesh(headGeo, mat);
  headRMesh.position.x = shaftLen / 2;
  const washerR = new THREE.Mesh(washerGeo, mat);
  washerR.position.x = shaftLen / 2 - 0.006;
  const springR = new THREE.Mesh(springGeo, mat);
  springR.position.x = shaftLen / 2 - 0.003;

  const shaft = new THREE.Mesh(shaftGeo, threadMat || mat);
  shaft.position.x = 0.004; // ナット側からわずかにねじ軸が突き出る

  g.add(headL, washerL, headRMesh, washerR, springR, shaft);
  return g;
}

/**
 * 支柱管理番号ステッカー（国道事務所管理銘板風）
 */
function createMastLabelTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#e8ecee";
  ctx.fillRect(0, 0, 256, 128);
  ctx.strokeStyle = "#1b2430";
  ctx.lineWidth = 6;
  ctx.strokeRect(5, 5, 246, 118);
  ctx.fillStyle = "#183668";
  ctx.fillRect(8, 8, 240, 34);
  ctx.fillStyle = "#ffffff";
  ctx.textAlign = "center";
  fillSignText(ctx, GONA_700, 20, "建設省 関東地方建設局", 128, 32);
  ctx.fillStyle = "#11161d";
  fillSignText(ctx, GONA_700, 30, "TIB-03-A", 128, 80);
  fillSignText(ctx, GONA_700, 16, "KP 14.2  H12.3設置", 128, 108);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * 腕1本（支柱貫通短管＋フランジ継手＋鋼管）。endX まで伸ばす
 */
function buildArm({ y, endX, mats, chips }) {
  const group = new THREE.Group();
  const { mastX, mastR, mastZ, armR: r } = DIM;

  const pipe = (x0, x1, radius, mat) => {
    const m = new THREE.Mesh(
      new THREE.CylinderGeometry(radius, radius, x1 - x0, 28).rotateZ(Math.PI / 2),
      mat
    );
    m.position.set((x0 + x1) / 2, y, mastZ);
    m.castShadow = true;
    m.receiveShadow = true;
    group.add(m);
    return m;
  };
  const weldAt = (x, radius) => {
    const w = new THREE.Mesh(new THREE.TorusGeometry(radius, 0.005, 8, 28).rotateY(Math.PI / 2), mats.weldBead);
    w.position.set(x, y, mastZ);
    group.add(w);
  };

  // 支柱を貫く短管（反対側に少し突き出し、蓋で塞ぐ）
  const stubLeft = mastX - mastR - 0.07;
  const plateT = 0.018;
  const flangeX = mastX + mastR + 0.13; // 継手の合わせ面
  pipe(stubLeft, flangeX - plateT, r * 1.04, mats.flange);
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.1, r * 1.1, 0.012, 28).rotateZ(Math.PI / 2), mats.flange);
  cap.position.set(stubLeft - 0.006, y, mastZ);
  cap.castShadow = true;
  group.add(cap);
  weldAt(mastX + mastR + 0.002, r * 1.06);
  weldAt(mastX - mastR - 0.002, r * 1.06);

  // 丸フランジ2枚＋ボルト6本
  const flangeR = r * 1.85;
  const flangeGeo = new THREE.CylinderGeometry(flangeR, flangeR, plateT, 36).rotateZ(Math.PI / 2);
  [flangeX - plateT / 2 - 0.0012, flangeX + plateT / 2 + 0.0012].forEach((fx) => {
    const f = new THREE.Mesh(flangeGeo, mats.flange);
    f.position.set(fx, y, mastZ);
    f.castShadow = true;
    f.receiveShadow = true;
    group.add(f);
  });
  weldAt(flangeX - plateT - 0.003, r * 1.08);
  weldAt(flangeX + plateT + 0.003, r * 1.04);
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * Math.PI * 2 + Math.PI / 6;
    const bolt = buildHexBoltAndNut(mats.stainless, mats.stainlessThreaded, 0.056, 0.012);
    bolt.position.set(flangeX, y + Math.cos(a) * r * 1.48, mastZ + Math.sin(a) * r * 1.48);
    group.add(bolt);
  }

  // フランジの補強リブ（支柱側・上下）
  [1, -1].forEach((sy) => {
    const rib = new THREE.Mesh(createGussetGeometry(0.075, r * 0.7, 0.010), mats.flange);
    rib.scale.set(-1, sy, 1);
    rib.position.set(flangeX - plateT, y + sy * r * 1.0, mastZ);
    rib.castShadow = true;
    group.add(rib);
  });

  // 継手下の錆汁
  const rust = new THREE.Mesh(new THREE.PlaneGeometry(0.024, 0.062), mats.rustStreak);
  rust.position.set(flangeX + plateT + 0.02, y - r * 0.2, mastZ + r + 0.0012);
  group.add(rust);

  // 腕本体
  pipe(flangeX + plateT, endX, r, mats.arm);

  // 塗装の剥離パッチ（亜鉛メッキ下地の露出）
  chips.forEach(([t, scaleX, rot]) => {
    const geo = new THREE.CylinderGeometry(r + 0.0012, r + 0.0012, 0.068, 16, 1, true, -0.45, 1.15).rotateZ(Math.PI / 2);
    const chip = new THREE.Mesh(geo, mats.paintChip);
    chip.scale.x = scaleX;
    chip.rotation.x = rot;
    chip.position.set(flangeX + (DIM.housingLeftX - flangeX) * t, y, mastZ);
    group.add(chip);
  });

  return group;
}

/**
 * 筐体を腕に固定する金具（左側面の縦枠・下面の受け金具とUボルト）
 */
function buildHousingMounts(mats) {
  const group = new THREE.Group();
  const { housingLeftX, housingRightX, housingBottomY, mastZ, armR: r, armUpperY, armLowerY } = DIM;

  // 左側面の縦枠（上の腕の端板を兼ねる溝形鋼）
  const postX = housingLeftX - 0.03;
  const postTop = armUpperY + r * 1.5;
  const postBottom = armLowerY + r * 0.6;
  const post = new THREE.Mesh(new THREE.BoxGeometry(0.05, postTop - postBottom, 0.10), mats.arm);
  post.position.set(postX, (postTop + postBottom) / 2, mastZ);
  post.castShadow = true;
  post.receiveShadow = true;
  group.add(post);
  const boltGeo = new THREE.CylinderGeometry(0.010, 0.010, 0.014, 6).rotateZ(Math.PI / 2);
  for (let k = 0; k < 4; k++) {
    const by = postBottom + 0.16 + (k * (postTop - postBottom - 0.26)) / 3;
    [-0.03, 0.03].forEach((dz) => {
      const b = new THREE.Mesh(boltGeo, mats.stainless);
      b.position.set(postX - 0.032, by, mastZ + dz);
      group.add(b);
    });
  }

  // 下面の受け金具4か所（座板＋Uボルト）
  const uGeo = new THREE.TorusGeometry(r + 0.006, 0.006, 8, 24, Math.PI).rotateX(Math.PI).rotateY(Math.PI / 2);
  const legGeo = new THREE.CylinderGeometry(0.006, 0.006, r + 0.004, 10);
  [-0.82, -0.28, 0.28, 0.82].forEach((x) => {
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.012, 0.17), mats.flange);
    seat.position.set(x, housingBottomY - 0.006, mastZ);
    seat.castShadow = true;
    group.add(seat);
    [-0.03, 0.03].forEach((dx) => {
      const u = new THREE.Mesh(uGeo, mats.stainless);
      u.position.set(x + dx, armLowerY, mastZ);
      group.add(u);
      [-1, 1].forEach((sz) => {
        const leg = new THREE.Mesh(legGeo, mats.stainless);
        leg.position.set(x + dx, armLowerY + r / 2, mastZ + sz * (r + 0.006));
        group.add(leg);
      });
    });
  });

  // 下の腕の右端の蓋
  const endCap = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.06, r * 1.06, 0.010, 28).rotateZ(Math.PI / 2), mats.flange);
  endCap.position.set(housingRightX + 0.005, armLowerY, mastZ);
  endCap.castShadow = true;
  group.add(endCap);
  return group;
}

export function buildMastAndConduits(mats) {
  const root = new THREE.Group();
  root.name = "TIB_Mast_And_Arms";

  const { mastX, mastR, mastZ, mastTopY, mastBaseY, armUpperY, armLowerY, armR, housingLeftX, housingRightX } = DIM;

  // 1. 垂直鋼管支柱
  const mastH = mastTopY - mastBaseY;
  const mast = new THREE.Mesh(
    new THREE.CylinderGeometry(mastR, mastR, mastH, 48),
    mats.mast
  );
  mast.position.set(mastX, mastBaseY + mastH / 2, mastZ);
  mast.castShadow = true;
  mast.receiveShadow = true;
  root.add(mast);

  // 支柱頂部レインキャップ
  const cap = new THREE.Mesh(
    new THREE.CylinderGeometry(mastR * 1.05, mastR * 1.05, 0.018, 48),
    mats.flange
  );
  cap.position.set(mastX, mastTopY + 0.011, mastZ);
  cap.castShadow = true;
  root.add(cap);

  // 上部補強カラーバンド
  const topBand = new THREE.Mesh(
    new THREE.CylinderGeometry(mastR * 1.04, mastR * 1.04, 0.032, 48),
    mats.flange
  );
  topBand.position.set(mastX, mastTopY - 0.07, mastZ);
  root.add(topBand);

  // 支柱下部 視線誘導反射帯（黄／黒・または白反射シート）＋管理番号銘板
  const reflectBandMat = new THREE.MeshStandardMaterial({
    color: 0xe8b820,
    roughness: 0.25,
    metalness: 0.35,
  });
  const reflectBand = new THREE.Mesh(
    new THREE.CylinderGeometry(mastR * 1.055, mastR * 1.058, 0.075, 32, 1, true),
    reflectBandMat
  );
  reflectBand.position.set(mastX, 1.38, mastZ);
  root.add(reflectBand);

  const labelMat = new THREE.MeshStandardMaterial({
    map: createMastLabelTexture(),
    roughness: 0.38,
    metalness: 0.22,
  });
  const mastLabel = new THREE.Mesh(
    new THREE.CylinderGeometry(mastR * 1.045, mastR * 1.048, 0.085, 24, 1, true, -0.55, 1.1),
    labelMat
  );
  mastLabel.position.set(mastX, 1.56, mastZ);
  root.add(mastLabel);

  // 2. コンクリート基礎・アンカーベースプレート・補強リブ・溶接ビード
  const pedestal = new THREE.Mesh(
    new RoundedBoxGeometry(0.86, mastBaseY, 0.86, 3, 0.012),
    mats.concrete
  );
  pedestal.position.set(mastX, mastBaseY / 2, mastZ);
  pedestal.castShadow = true;
  pedestal.receiveShadow = true;
  root.add(pedestal);

  const basePlate = new THREE.Mesh(
    new RoundedBoxGeometry(0.58, 0.028, 0.58, 2, 0.003),
    mats.flange
  );
  basePlate.position.set(mastX, mastBaseY + 0.014, mastZ);
  basePlate.castShadow = true;
  root.add(basePlate);

  // ベース支柱根元の溶接ビード
  const baseWeld = new THREE.Mesh(
    new THREE.TorusGeometry(mastR * 1.07, 0.0065, 8, 32).rotateX(Math.PI / 2),
    mats.weldBead
  );
  baseWeld.position.set(mastX, mastBaseY + 0.030, mastZ);
  root.add(baseWeld);

  // アンカーボルト（平座金＋ダブルナット＋ねじ軸）
  const anchorGeo = new THREE.CylinderGeometry(0.014, 0.014, 0.014, 6);
  const anchorWasherGeo = new THREE.CylinderGeometry(0.020, 0.020, 0.004, 16);
  const anchorShaftGeo = new THREE.CylinderGeometry(0.009, 0.009, 0.068, 12);
  [
    [0.235, 0.235],
    [0.235, -0.235],
    [-0.235, 0.235],
    [-0.235, -0.235],
  ].forEach(([dx, dz]) => {
    const ag = new THREE.Group();
    ag.position.set(mastX + dx, mastBaseY + 0.028, mastZ + dz);
    const w = new THREE.Mesh(anchorWasherGeo, mats.stainless);
    w.position.y = 0.002;
    const n1 = new THREE.Mesh(anchorGeo, mats.stainless);
    n1.position.y = 0.011;
    const n2 = new THREE.Mesh(anchorGeo, mats.stainless);
    n2.position.y = 0.026;
    const s = new THREE.Mesh(anchorShaftGeo, mats.stainlessThreaded);
    s.position.y = 0.022;
    ag.add(w, n1, n2, s);
    root.add(ag);
  });

  const baseRibWeldGeo = new THREE.CylinderGeometry(0.0045, 0.0045, 0.116, 8).rotateZ(Math.PI / 2);
  for (let k = 0; k < 4; k++) {
    const ang = (k * Math.PI) / 2;
    const ribGroup = new THREE.Group();
    ribGroup.position.set(
      mastX + Math.cos(ang) * (mastR * 0.96),
      mastBaseY + 0.026,
      mastZ - Math.sin(ang) * (mastR * 0.96)
    );
    ribGroup.rotation.y = ang;
    const rib = new THREE.Mesh(createGussetGeometry(0.12, 0.20, 0.014), mats.flange);
    ribGroup.add(rib);
    [-0.0085, 0.0085].forEach((sz) => {
      const rw = new THREE.Mesh(baseRibWeldGeo, mats.weldBead);
      rw.position.set(0.060, 0.003, sz);
      ribGroup.add(rw);
    });
    root.add(ribGroup);
  }

  // 支柱下部 端子点検蓋（ハンドホール＋ビス4本）
  const handhole = new THREE.Mesh(new RoundedBoxGeometry(0.088, 0.185, 0.018, 2, 0.003), mats.flange);
  handhole.position.set(mastX, 1.05, mastZ + mastR * 1.02);
  root.add(handhole);

  // 3. 上下の腕と筐体の固定金具
  root.add(buildArm({ y: armUpperY, endX: housingLeftX - 0.05, mats, chips: [[0.35, 1, 0], [0.7, 0.75, 0.65]] }));
  root.add(buildArm({ y: armLowerY, endX: housingRightX, mats, chips: [[0.45, 1, 0.2]] }));
  root.add(buildHousingMounts(mats));

  // 4. 実体蛇腹 防水フレキシブル電線管（プリカチューブ）2本: 上の腕の引出口 → 筐体左側面
  const saddleGeo = new THREE.CylinderGeometry(0.016, 0.016, 0.014, 16);
  const glandHexGeo = new THREE.CylinderGeometry(0.018, 0.018, 0.014, 6).rotateZ(Math.PI / 2);
  const glandBootGeo = new THREE.CylinderGeometry(0.013, 0.016, 0.018, 14).rotateZ(Math.PI / 2);
  [
    { x0: -0.20, dropY: 0.30, z: 0.075, r: 0.0125, waves: 34, segs: 120 },
    { x0: -0.27, dropY: 0.40, z: 0.082, r: 0.0100, waves: 38, segs: 120 },
  ].forEach(({ x0, dropY, z, r, waves, segs }) => {
    const sx = housingLeftX + x0;
    const sy = armUpperY - armR;
    const ey = armUpperY - dropY;
    const ez = mastZ + z;
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(sx, sy, mastZ + 0.01),
      new THREE.Vector3(sx - 0.015, sy - dropY * 0.45, mastZ + z * 0.6),
      new THREE.Vector3(sx + 0.07, ey - 0.03, ez),
      new THREE.Vector3(housingLeftX - 0.012, ey, ez),
    ]);
    const tube = new THREE.Mesh(createCorrugatedTubeGeometry(curve, segs, r, 12, waves, r * 0.145), mats.conduit);
    tube.castShadow = true;
    root.add(tube);
    const saddle = new THREE.Mesh(saddleGeo, mats.stainless);
    saddle.position.set(sx, sy - 0.004, mastZ + 0.01);
    const hex = new THREE.Mesh(glandHexGeo, mats.darkMetal);
    hex.position.set(housingLeftX - 0.007, ey, ez);
    const boot = new THREE.Mesh(glandBootGeo, mats.rubber);
    boot.position.set(housingLeftX - 0.020, ey, ez);
    root.add(saddle, hex, boot);
  });

  return { group: root };
}
