/**
 * 第3世代 横型TIB 片持式鋼管支柱・上下水平アーム・フランジ継手・ガセットプレート・防水フレキシブル電線管・コンクリート基礎
 */

import * as THREE from "three";
import { DIM, svgToX, svgToY } from "../constants.js";

function createGussetGeometry(lengthX, heightY, thickZ) {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.lineTo(lengthX, 0);
  shape.lineTo(0, heightY);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, { depth: thickZ, bevelEnabled: false });
  geo.translate(0, 0, -thickZ / 2);
  return geo;
}

function buildHexBoltAndNut(mat, shaftLen = 0.068, headR = 0.011) {
  const g = new THREE.Group();
  const headGeo = new THREE.CylinderGeometry(headR, headR, 0.009, 6);
  headGeo.rotateZ(Math.PI / 2);
  const shaftGeo = new THREE.CylinderGeometry(headR * 0.52, headR * 0.52, shaftLen, 10);
  shaftGeo.rotateZ(Math.PI / 2);

  const headL = new THREE.Mesh(headGeo, mat);
  headL.position.x = -shaftLen / 2;
  const headRMesh = new THREE.Mesh(headGeo, mat);
  headRMesh.position.x = shaftLen / 2;
  const shaft = new THREE.Mesh(shaftGeo, mat);
  g.add(headL, headRMesh, shaft);
  return g;
}

function buildArmAssembly({ y, radius, mats, addChips }) {
  const group = new THREE.Group();
  const { mastX, mastR, housingW, housingD } = DIM;
  const armZ = -housingD * 0.5; // 筐体側面の奥行中央（z = -0.160m）へ真っ直ぐ接続し背面扉と干渉しない構造
  const housingLeftX = -housingW / 2;

  // 1. 支柱側フランジ取付カラー＋上下三角ガセットプレート
  const mastFlangeX = mastX + mastR + 0.018;
  const plateThick = 0.018;
  const plateH = radius * 3.6;
  const plateD = radius * 3.0;

  const flangeL = new THREE.Mesh(new THREE.BoxGeometry(plateThick, plateH, plateD), mats.flange);
  flangeL.position.set(mastFlangeX, y, armZ);
  flangeL.castShadow = true;
  group.add(flangeL);

  const flangeR = new THREE.Mesh(new THREE.BoxGeometry(plateThick, plateH, plateD), mats.flange);
  flangeR.position.set(mastFlangeX + plateThick + 0.003, y, armZ);
  flangeR.castShadow = true;
  group.add(flangeR);

  // 支柱〜左フランジ間のスタブ管
  const stubLen = mastFlangeX - mastX;
  const stub = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 1.05, radius * 1.05, stubLen, 24).rotateZ(Math.PI / 2),
    mats.flange
  );
  stub.position.set(mastX + stubLen / 2, y, armZ);
  group.add(stub);

  // フランジ締結用 六角ボルト・ナット 4本（四隅）
  const boltX = mastFlangeX + plateThick / 2 + 0.0015;
  const byOff = plateH * 0.36;
  const bzOff = plateD * 0.32;
  [
    [byOff, bzOff],
    [byOff, -bzOff],
    [-byOff, bzOff],
    [-byOff, -bzOff],
  ].forEach(([dy, dz]) => {
    const bolt = buildHexBoltAndNut(mats.stainless, 0.056, 0.010);
    bolt.position.set(boltX, y + dy, armZ + dz);
    group.add(bolt);
  });

  // 支柱側の上下三角補強ガセットプレート
  const gussetUp = new THREE.Mesh(createGussetGeometry(0.088, 0.044, 0.014), mats.flange);
  gussetUp.position.set(mastX + mastR - 0.012, y + radius * 0.85, armZ);
  gussetUp.scale.x = -1; // 支柱へ向かって斜辺が伸びる向きに反転
  gussetUp.position.x = mastFlangeX - plateThick / 2;
  group.add(gussetUp);

  const gussetDn = new THREE.Mesh(createGussetGeometry(0.088, 0.044, 0.014), mats.flange);
  gussetDn.scale.set(-1, -1, 1);
  gussetDn.position.set(mastFlangeX - plateThick / 2, y - radius * 0.85, armZ);
  group.add(gussetDn);

  // 右フランジ〜水平アームへのテーパー溶接カラー
  const coneLen = 0.072;
  const cone = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 1.02, radius * 1.38, coneLen, 24).rotateZ(-Math.PI / 2),
    mats.flange
  );
  cone.position.set(mastFlangeX + plateThick * 1.5 + coneLen / 2, y, armZ);
  group.add(cone);

  // 2. 水平アーム主鋼管（フランジから筐体左側面まで）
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

  // 3. 筐体左側面への重荷重取付フランジ座＋4本ボルト
  const sideFlange = new THREE.Mesh(
    new THREE.BoxGeometry(0.016, radius * 3.1, radius * 2.9),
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

  // 1. 垂直鋼管支柱（基礎天端から頂部まで）
  const mastH = mastTopY - mastBaseY;
  const mast = new THREE.Mesh(
    new THREE.CylinderGeometry(mastR, mastR * 1.06, mastH, 32),
    mats.mast
  );
  mast.position.set(mastX, mastBaseY + mastH / 2, mastZ);
  mast.castShadow = true;
  mast.receiveShadow = true;
  root.add(mast);

  // 支柱頂部レインキャップ（わずかにドーム状）
  const cap = new THREE.Mesh(
    new THREE.CylinderGeometry(mastR * 1.08, mastR * 1.08, 0.022, 32),
    mats.flange
  );
  cap.position.set(mastX, mastTopY + 0.011, mastZ);
  cap.castShadow = true;
  root.add(cap);

  // 上部補強カラーバンド（SVG y=68）
  const topBand = new THREE.Mesh(
    new THREE.CylinderGeometry(mastR * 1.11, mastR * 1.11, 0.032, 32),
    mats.flange
  );
  topBand.position.set(mastX, svgToY(74), mastZ);
  root.add(topBand);

  // 2. 支柱ベースプレート・アンカーボルト・コンクリート基礎（地上部 y=0..0.42m）
  const pedestal = new THREE.Mesh(new THREE.BoxGeometry(0.56, mastBaseY, 0.56), mats.concrete);
  pedestal.position.set(mastX, mastBaseY / 2, mastZ);
  pedestal.castShadow = true;
  pedestal.receiveShadow = true;
  root.add(pedestal);

  // 鋼製ベースフランジ板
  const basePlate = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.028, 0.36), mats.flange);
  basePlate.position.set(mastX, mastBaseY + 0.014, mastZ);
  basePlate.castShadow = true;
  root.add(basePlate);

  // ベース補強リブ（4方向）＋アンカーボルト（4本）
  const anchorGeo = new THREE.CylinderGeometry(0.014, 0.014, 0.055, 6);
  [
    [0.125, 0.125],
    [0.125, -0.125],
    [-0.125, 0.125],
    [-0.125, -0.125],
  ].forEach(([dx, dz]) => {
    const ab = new THREE.Mesh(anchorGeo, mats.stainless);
    ab.position.set(mastX + dx, mastBaseY + 0.036, mastZ + dz);
    root.add(ab);
  });

  for (let k = 0; k < 4; k++) {
    const rib = new THREE.Mesh(createGussetGeometry(0.095, 0.14, 0.014), mats.flange);
    rib.rotation.y = (k * Math.PI) / 2;
    rib.position.set(
      mastX + Math.cos((k * Math.PI) / 2) * (mastR * 0.96),
      mastBaseY + 0.026,
      mastZ - Math.sin((k * Math.PI) / 2) * (mastR * 0.96)
    );
    root.add(rib);
  }

  // 支柱下部 端子点検蓋（ハンドホール）
  const handhole = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.18, 0.018), mats.flange);
  handhole.position.set(mastX, 1.05, mastZ + mastR * 1.02);
  root.add(handhole);

  // 3. 上下水平アーム＋フランジ継手
  root.add(buildArmAssembly({ y: armUpperY, radius: armUpperR, mats, addChips: true }));
  root.add(buildArmAssembly({ y: armLowerY, radius: armLowerR, mats, addChips: true }));

  // 4. 防水フレキシブル電線管（プリカチューブ）2本＋防水ケーブルグランド
  const housingLeftX = -housingW / 2;

  const conduit1Curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(svgToX(236), armUpperY - armUpperR * 0.8, mastZ + 0.015),
    new THREE.Vector3(svgToX(210), svgToY(236), mastZ + 0.055),
    new THREE.Vector3(svgToX(212), svgToY(276), mastZ + 0.042),
    new THREE.Vector3(housingLeftX - 0.005, svgToY(290), mastZ + 0.012),
  ]);
  const conduit1 = new THREE.Mesh(
    new THREE.TubeGeometry(conduit1Curve, 28, 0.0125, 12, false),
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
    new THREE.TubeGeometry(conduit2Curve, 24, 0.0095, 12, false),
    mats.conduit
  );
  conduit2.castShadow = true;
  root.add(conduit2);

  // 筐体左側面ケーブルグランド（2箇所）
  const glandGeo = new THREE.CylinderGeometry(0.017, 0.019, 0.026, 6).rotateZ(Math.PI / 2);
  [
    [svgToY(290), mastZ + 0.012],
    [svgToY(216), mastZ - 0.015],
  ].forEach(([gy, gz]) => {
    const gland = new THREE.Mesh(glandGeo, mats.darkMetal);
    gland.position.set(housingLeftX - 0.012, gy, gz);
    root.add(gland);
  });

  return { group: root };
}
