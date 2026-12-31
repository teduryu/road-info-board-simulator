/**
 * 第3世代 横型TIB 片持式鋼管支柱・上下水平アーム・フランジ継手・ガセットプレート・実体蛇腹電線管・基礎
 * - 溶接ビード、平座金・ばね座金・ねじ山付きフランジ六角ボルト
 * - 頂点変調による実体蛇腹プリカチューブ＋ステンレスサドルバンド
 * - 支柱下部の視線誘導反射帯・管理番号銘板ステッカー
 */

import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { DIM, SIGN_FONTS, svgToX, svgToY } from "../constants.js";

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
  ctx.font = `700 20px ${SIGN_FONTS.gona}`;
  ctx.textAlign = "center";
  ctx.fillText("建設省 関東地方建設局", 128, 32);
  ctx.fillStyle = "#11161d";
  ctx.font = `700 30px ${SIGN_FONTS.specMono}`;
  ctx.fillText("TIB-03-A", 128, 80);
  ctx.font = `700 16px ${SIGN_FONTS.specMono}`;
  ctx.fillText("KP 14.2  H12.3設置", 128, 108);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildArmAssembly({ y, radius, mats, addChips }) {
  const group = new THREE.Group();
  const { mastX, mastR, housingW, housingD } = DIM;
  const armZ = -housingD * 0.5;
  const housingLeftX = -housingW / 2;

  const mastFlangeX = mastX + mastR + 0.018;
  const plateThick = 0.018;
  const plateH = radius * 3.6;
  const plateD = radius * 3.0;

  // フランジ板（R面取り付き）
  const flangeL = new THREE.Mesh(
    new RoundedBoxGeometry(plateThick, plateH, plateD, 2, 0.0025),
    mats.flange
  );
  flangeL.position.set(mastFlangeX, y, armZ);
  flangeL.castShadow = true;
  group.add(flangeL);

  const flangeR = new THREE.Mesh(
    new RoundedBoxGeometry(plateThick, plateH, plateD, 2, 0.0025),
    mats.flange
  );
  flangeR.position.set(mastFlangeX + plateThick + 0.003, y, armZ);
  flangeR.castShadow = true;
  group.add(flangeR);

  // 支柱〜左フランジ間のスタブ管＋溶接ビード
  const stubLen = mastFlangeX - mastX;
  const stub = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 1.05, radius * 1.05, stubLen, 24).rotateZ(Math.PI / 2),
    mats.flange
  );
  stub.position.set(mastX + stubLen / 2, y, armZ);
  group.add(stub);

  const weldRingGeo = new THREE.TorusGeometry(radius * 1.08, 0.005, 8, 24).rotateY(Math.PI / 2);
  const weldL = new THREE.Mesh(weldRingGeo, mats.weldBead);
  weldL.position.set(mastFlangeX - plateThick / 2 - 0.002, y, armZ);
  group.add(weldL);

  // フランジ締結用 六角ボルト・座金・ナット 4本
  const boltX = mastFlangeX + plateThick / 2 + 0.0015;
  const byOff = plateH * 0.36;
  const bzOff = plateD * 0.32;
  [
    [byOff, bzOff],
    [byOff, -bzOff],
    [-byOff, bzOff],
    [-byOff, -bzOff],
  ].forEach(([dy, dz]) => {
    const bolt = buildHexBoltAndNut(mats.stainless, mats.stainlessThreaded, 0.056, 0.010);
    bolt.position.set(boltX, y + dy, armZ + dz);
    group.add(bolt);
  });

  // 支柱側の上下三角補強ガセットプレート
  const gussetUp = new THREE.Mesh(createGussetGeometry(0.088, 0.044, 0.014), mats.flange);
  gussetUp.scale.x = -1;
  gussetUp.position.set(mastFlangeX - plateThick / 2, y + radius * 0.85, armZ);
  group.add(gussetUp);

  const gussetDn = new THREE.Mesh(createGussetGeometry(0.088, 0.044, 0.014), mats.flange);
  gussetDn.scale.set(-1, -1, 1);
  gussetDn.position.set(mastFlangeX - plateThick / 2, y - radius * 0.85, armZ);
  group.add(gussetDn);

  // ガセットプレート直線接合辺のすみ肉溶接ビード（フランジ側垂直辺＋管側水平辺）
  const vWeldGeo = new THREE.CylinderGeometry(0.0042, 0.0042, 0.044, 8);
  const hWeldGeo = new THREE.CylinderGeometry(0.0042, 0.0042, 0.072, 8).rotateZ(Math.PI / 2);
  [1, -1].forEach((sy) => {
    [-0.0085, 0.0085].forEach((sz) => {
      const vw = new THREE.Mesh(vWeldGeo, mats.weldBead);
      vw.position.set(mastFlangeX - plateThick / 2 - 0.002, y + sy * (radius * 0.85 + 0.022), armZ + sz);
      const hw = new THREE.Mesh(hWeldGeo, mats.weldBead);
      hw.position.set(mastFlangeX - plateThick / 2 - 0.038, y + sy * (radius * 0.85 + 0.002), armZ + sz);
      group.add(vw, hw);
    });
  });

  // フランジ前面ボルト下の錆汁デカール
  const fRustGeo = new THREE.PlaneGeometry(0.022, 0.062);
  [byOff, -byOff].forEach((dy) => {
    const fr = new THREE.Mesh(fRustGeo, mats.rustStreak);
    fr.position.set(mastFlangeX + plateThick + 0.003, y + dy - 0.028, armZ + plateD / 2 + 0.0012);
    group.add(fr);
  });

  // 右フランジ〜水平アームへのテーパー溶接カラー＋溶接ビード
  const coneLen = 0.072;
  const cone = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 1.02, radius * 1.38, coneLen, 24).rotateZ(-Math.PI / 2),
    mats.flange
  );
  cone.position.set(mastFlangeX + plateThick * 1.5 + coneLen / 2, y, armZ);
  group.add(cone);

  const weldR = new THREE.Mesh(
    new THREE.TorusGeometry(radius * 1.39, 0.005, 8, 24).rotateY(Math.PI / 2),
    mats.weldBead
  );
  weldR.position.set(mastFlangeX + plateThick * 1.5 + 0.003, y, armZ);
  group.add(weldR);

  // 水平アーム主鋼管
  const armStartX = mastFlangeX + plateThick * 1.5 + 0.02;
  const armLen = housingLeftX - armStartX + 0.01;
  const armPipe = new THREE.Mesh(
    new THREE.CylinderGeometry(radius, radius, armLen, 28).rotateZ(Math.PI / 2),
    mats.arm
  );
  armPipe.position.set(armStartX + armLen / 2, y, armZ);
  armPipe.castShadow = true;
  armPipe.receiveShadow = true;
  group.add(armPipe);

  // 景観ブラウン塗装の経年剥離（亜鉛メッキ下地露出パッチ）
  if (addChips) {
    const chipGeo = new THREE.CylinderGeometry(
      radius + 0.0012,
      radius + 0.0012,
      0.068,
      16,
      1,
      true,
      -0.45,
      1.15
    );
    chipGeo.rotateZ(Math.PI / 2);
    const chip1 = new THREE.Mesh(chipGeo, mats.paintChip);
    chip1.position.set(armStartX + armLen * 0.36, y, armZ);
    const chip2 = new THREE.Mesh(chipGeo, mats.paintChip);
    chip2.scale.set(0.75, 1, 1);
    chip2.rotation.x = 0.65;
    chip2.position.set(armStartX + armLen * 0.62, y, armZ);
    group.add(chip1, chip2);
  }

  // 筐体左側面への重荷重取付フランジ座＋4本ボルト
  const sideFlange = new THREE.Mesh(
    new RoundedBoxGeometry(0.016, radius * 3.1, radius * 2.9, 2, 0.002),
    mats.flange
  );
  sideFlange.position.set(housingLeftX - 0.008, y, armZ);
  group.add(sideFlange);

  const sideBoltGeo = new THREE.CylinderGeometry(0.008, 0.008, 0.016, 6).rotateZ(Math.PI / 2);
  [
    [radius * 1.08, radius * 0.96],
    [radius * 1.08, -radius * 0.96],
    [-radius * 1.08, radius * 0.96],
    [-radius * 1.08, -radius * 0.96],
  ].forEach(([dy, dz]) => {
    const sb = new THREE.Mesh(sideBoltGeo, mats.stainless);
    sb.position.set(housingLeftX - 0.018, y + dy, armZ + dz);
    group.add(sb);
  });

  return group;
}

export function buildMastAndConduits(mats) {
  const root = new THREE.Group();
  root.name = "TIB_Mast_And_Arms";

  const { mastX, mastR, mastTopY, mastBaseY, armUpperY, armUpperR, armLowerY, armLowerR, housingW, housingD } = DIM;
  const mastZ = -housingD * 0.5;

  // 1. 垂直鋼管支柱
  const mastH = mastTopY - mastBaseY;
  const mast = new THREE.Mesh(
    new THREE.CylinderGeometry(mastR, mastR * 1.06, mastH, 36),
    mats.mast
  );
  mast.position.set(mastX, mastBaseY + mastH / 2, mastZ);
  mast.castShadow = true;
  mast.receiveShadow = true;
  root.add(mast);

  // 支柱頂部レインキャップ
  const cap = new THREE.Mesh(
    new THREE.CylinderGeometry(mastR * 1.08, mastR * 1.08, 0.022, 36),
    mats.flange
  );
  cap.position.set(mastX, mastTopY + 0.011, mastZ);
  cap.castShadow = true;
  root.add(cap);

  // 上部補強カラーバンド
  const topBand = new THREE.Mesh(
    new THREE.CylinderGeometry(mastR * 1.11, mastR * 1.11, 0.032, 36),
    mats.flange
  );
  topBand.position.set(mastX, svgToY(74), mastZ);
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
    new RoundedBoxGeometry(0.60, mastBaseY, 0.60, 3, 0.012),
    mats.concrete
  );
  pedestal.position.set(mastX, mastBaseY / 2, mastZ);
  pedestal.castShadow = true;
  pedestal.receiveShadow = true;
  root.add(pedestal);

  const basePlate = new THREE.Mesh(
    new RoundedBoxGeometry(0.40, 0.028, 0.40, 2, 0.003),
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
    [0.145, 0.145],
    [0.145, -0.145],
    [-0.145, 0.145],
    [-0.145, -0.145],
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

  const baseRibWeldGeo = new THREE.CylinderGeometry(0.0045, 0.0045, 0.092, 8).rotateZ(Math.PI / 2);
  for (let k = 0; k < 4; k++) {
    const ang = (k * Math.PI) / 2;
    const ribGroup = new THREE.Group();
    ribGroup.position.set(
      mastX + Math.cos(ang) * (mastR * 0.96),
      mastBaseY + 0.026,
      mastZ - Math.sin(ang) * (mastR * 0.96)
    );
    ribGroup.rotation.y = ang;
    const rib = new THREE.Mesh(createGussetGeometry(0.095, 0.14, 0.014), mats.flange);
    ribGroup.add(rib);
    [-0.0085, 0.0085].forEach((sz) => {
      const rw = new THREE.Mesh(baseRibWeldGeo, mats.weldBead);
      rw.position.set(0.048, 0.003, sz);
      ribGroup.add(rw);
    });
    root.add(ribGroup);
  }

  // 支柱下部 端子点検蓋（ハンドホール＋ビス4本）
  const handhole = new THREE.Mesh(new RoundedBoxGeometry(0.088, 0.185, 0.018, 2, 0.003), mats.flange);
  handhole.position.set(mastX, 1.05, mastZ + mastR * 1.02);
  root.add(handhole);

  // 3. 上下水平アーム＋フランジ継手
  root.add(buildArmAssembly({ y: armUpperY, radius: armUpperR, mats, addChips: true }));
  root.add(buildArmAssembly({ y: armLowerY, radius: armLowerR, mats, addChips: true }));

  // 4. 実体蛇腹 防水フレキシブル電線管（プリカチューブ）2本＋サドルバンド＋ケーブルグランド
  const housingLeftX = -housingW / 2;

  const conduit1Curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(svgToX(236), armUpperY - armUpperR * 0.8, mastZ + 0.015),
    new THREE.Vector3(svgToX(210), svgToY(236), mastZ + 0.055),
    new THREE.Vector3(svgToX(212), svgToY(276), mastZ + 0.042),
    new THREE.Vector3(housingLeftX - 0.005, svgToY(290), mastZ + 0.012),
  ]);
  const conduit1 = new THREE.Mesh(
    createCorrugatedTubeGeometry(conduit1Curve, 120, 0.0125, 14, 34, 0.0018),
    mats.conduit
  );
  conduit1.castShadow = true;
  root.add(conduit1);

  const conduit2Curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(svgToX(244), armUpperY + armUpperR * 0.7, mastZ - 0.015),
    new THREE.Vector3(svgToX(220), svgToY(176), mastZ - 0.045),
    new THREE.Vector3(svgToX(226), svgToY(206), mastZ - 0.032),
    new THREE.Vector3(housingLeftX - 0.005, svgToY(216), mastZ - 0.015),
  ]);
  const conduit2 = new THREE.Mesh(
    createCorrugatedTubeGeometry(conduit2Curve, 96, 0.0095, 12, 26, 0.0015),
    mats.conduit
  );
  conduit2.castShadow = true;
  root.add(conduit2);

  // ステンレス製サドルバンド（電線管のアーム引出口固定金具）
  const saddleGeo = new THREE.CylinderGeometry(0.016, 0.016, 0.014, 16);
  const saddle1 = new THREE.Mesh(saddleGeo, mats.stainless);
  saddle1.position.set(svgToX(236), armUpperY - armUpperR * 0.88, mastZ + 0.015);
  const saddle2 = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.013, 0.014, 16), mats.stainless);
  saddle2.position.set(svgToX(244), armUpperY + armUpperR * 0.78, mastZ - 0.015);
  root.add(saddle1, saddle2);

  // 筐体左側面ケーブルグランド（六角ナット＋防水ブーツ）
  const glandHexGeo = new THREE.CylinderGeometry(0.018, 0.018, 0.014, 6).rotateZ(Math.PI / 2);
  const glandBootGeo = new THREE.CylinderGeometry(0.013, 0.016, 0.018, 14).rotateZ(Math.PI / 2);
  [
    [svgToY(290), mastZ + 0.012],
    [svgToY(216), mastZ - 0.015],
  ].forEach(([gy, gz]) => {
    const hex = new THREE.Mesh(glandHexGeo, mats.darkMetal);
    hex.position.set(housingLeftX - 0.007, gy, gz);
    const boot = new THREE.Mesh(glandBootGeo, mats.rubber);
    boot.position.set(housingLeftX - 0.020, gy, gz);
    root.add(hex, boot);
  });

  return { group: root };
}
