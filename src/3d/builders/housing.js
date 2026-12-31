/**
 * 第3世代 横型TIB 筐体・深型サンバイザー・背面観音開き保守扉・内部電装シャーシ
 */

import * as THREE from "three";
import { DIM, svgToX, svgToY } from "../constants.js";

/**
 * 側面台形バイザー板（上端 visorTopDepth → 下端 visorBottomDepth）の押し出しジオメトリを生成
 */
function createSideVisorGeometry(height, topDepth, bottomDepth, thick) {
  const shape = new THREE.Shape();
  shape.moveTo(0, -height / 2);
  shape.lineTo(bottomDepth, -height / 2);
  shape.lineTo(topDepth, height / 2);
  shape.lineTo(0, height / 2);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: thick,
    bevelEnabled: false,
  });
  geo.rotateY(-Math.PI / 2);
  geo.translate(thick / 2, 0, 0);
  return geo;
}

/**
 * 左右の点滅灯開口（φ236mm）をくり抜いた前面パネルジオメトリを生成
 */
function createFrontFaceGeometry(width, height, thick, shellCy) {
  const shape = new THREE.Shape();
  const hw = width / 2;
  const hh = height / 2;
  shape.moveTo(-hw, -hh);
  shape.lineTo(hw, -hh);
  shape.lineTo(hw, hh);
  shape.lineTo(-hw, hh);
  shape.closePath();

  const holeR = DIM.lampGlassR * 0.96;
  const localLampY = DIM.lampY - shellCy;

  [DIM.lampYellowX, DIM.lampRedX].forEach((lx) => {
    const hole = new THREE.Path();
    hole.absarc(lx, localLampY, holeR, 0, Math.PI * 2, true);
    shape.holes.push(hole);
  });

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: thick,
    bevelEnabled: false,
    curveSegments: 36,
  });
  geo.translate(0, 0, -thick);
  return geo;
}

/**
 * 丸頭ステンレスボルト（M8相当）の配置ヘルパー
 */
function addDomedBolts(parent, positions, mat, radius = 0.009) {
  const domeGeo = new THREE.SphereGeometry(radius, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55);
  domeGeo.rotateX(Math.PI / 2);
  const washerGeo = new THREE.CylinderGeometry(radius * 1.35, radius * 1.35, 0.0025, 14);
  washerGeo.rotateX(Math.PI / 2);

  positions.forEach(([x, y, z]) => {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    const washer = new THREE.Mesh(washerGeo, mat);
    const dome = new THREE.Mesh(domeGeo, mat);
    dome.position.z = 0.001;
    g.add(washer, dome);
    parent.add(g);
  });
}

export function buildHousing(mats) {
  const root = new THREE.Group();
  root.name = "TIB_Housing";

  const {
    housingW,
    housingH,
    housingD,
    visorTopDepth,
    visorBottomDepth,
    visorWallThick,
    seamY,
  } = DIM;
  const shellCy = DIM.faceBottomY + housingH / 2 - 0.016;
  const wallT = 0.022;

  // 1. 筐体メイン外殻（天板・底板・左右側板）
  const topPlate = new THREE.Mesh(new THREE.BoxGeometry(housingW, wallT, housingD), mats.shell);
  topPlate.position.set(0, shellCy + housingH / 2 - wallT / 2, -housingD / 2);
  topPlate.castShadow = true;
  topPlate.receiveShadow = true;
  root.add(topPlate);

  const botPlate = new THREE.Mesh(new THREE.BoxGeometry(housingW, wallT, housingD), mats.shell);
  botPlate.position.set(0, shellCy - housingH / 2 + wallT / 2, -housingD / 2);
  botPlate.castShadow = true;
  botPlate.receiveShadow = true;
  root.add(botPlate);

  const leftPlate = new THREE.Mesh(new THREE.BoxGeometry(wallT, housingH - wallT * 2, housingD), mats.shell);
  leftPlate.position.set(-housingW / 2 + wallT / 2, shellCy, -housingD / 2);
  leftPlate.castShadow = true;
  leftPlate.receiveShadow = true;
  root.add(leftPlate);

  const rightPlate = new THREE.Mesh(new THREE.BoxGeometry(wallT, housingH - wallT * 2, housingD), mats.shell);
  rightPlate.position.set(housingW / 2 - wallT / 2, shellCy, -housingD / 2);
  rightPlate.castShadow = true;
  rightPlate.receiveShadow = true;
  root.add(rightPlate);

  // 前面パネル（左右点滅灯の円形開口付き・筐体内寸に隙間なく密着）
  const frontFaceGeo = createFrontFaceGeometry(
    housingW - wallT * 1.5,
    housingH - wallT * 1.5,
    0.016,
    shellCy
  );
  const frontFace = new THREE.Mesh(frontFaceGeo, mats.face);
  frontFace.position.set(0, shellCy, 0);
  frontFace.receiveShadow = true;
  root.add(frontFace);

  // 上段／下段パネル分割シーム溝
  const seamBar = new THREE.Mesh(new THREE.BoxGeometry(housingW - wallT * 2, 0.006, 0.004), mats.darkMetal);
  seamBar.position.set(0, seamY, 0.001);
  root.add(seamBar);

  // 2. 深型サンバイザー（庇）: 上板・傾斜側板・下端水切りリップ
  const visorTop = new THREE.Mesh(
    new THREE.BoxGeometry(housingW, visorWallThick, visorTopDepth),
    mats.shell
  );
  visorTop.position.set(0, shellCy + housingH / 2 - visorWallThick / 2, visorTopDepth / 2);
  visorTop.castShadow = true;
  visorTop.receiveShadow = true;
  root.add(visorTop);

  const visorTopInner = new THREE.Mesh(
    new THREE.PlaneGeometry(housingW - visorWallThick * 2, visorTopDepth - 0.008),
    mats.visorInner
  );
  visorTopInner.rotation.x = Math.PI / 2;
  visorTopInner.position.set(0, shellCy + housingH / 2 - visorWallThick - 0.001, visorTopDepth / 2);
  root.add(visorTopInner);

  const dripLip = new THREE.Mesh(
    new THREE.BoxGeometry(housingW, 0.018, 0.008),
    mats.shell
  );
  dripLip.position.set(0, shellCy + housingH / 2 - 0.012, visorTopDepth - 0.004);
  root.add(dripLip);

  const sideVisorGeo = createSideVisorGeometry(housingH, visorTopDepth, visorBottomDepth, visorWallThick);
  const leftVisor = new THREE.Mesh(sideVisorGeo, mats.shell);
  leftVisor.position.set(-housingW / 2 + visorWallThick / 2, shellCy, 0);
  leftVisor.castShadow = true;
  leftVisor.receiveShadow = true;
  root.add(leftVisor);

  const rightVisor = new THREE.Mesh(sideVisorGeo, mats.shell);
  rightVisor.position.set(housingW / 2 - visorWallThick / 2, shellCy, 0);
  rightVisor.castShadow = true;
  rightVisor.receiveShadow = true;
  root.add(rightVisor);

  const visorBot = new THREE.Mesh(
    new THREE.BoxGeometry(housingW, visorWallThick, visorBottomDepth),
    mats.shell
  );
  visorBot.position.set(0, shellCy - housingH / 2 + visorWallThick / 2, visorBottomDepth / 2);
  visorBot.castShadow = true;
  visorBot.receiveShadow = true;
  root.add(visorBot);

  // 3. 前面下段パネルのステンレス丸頭ボルト（SVG座標一致）
  const lowerBoltTopY = svgToY(272);
  const lowerBoltBotY = svgToY(506);
  const lowerBoltPositions = [
    ...[292, 486, 690, 894, 1088].map((sx) => [svgToX(sx), lowerBoltTopY, 0.001]),
    ...[292, 1088].map((sx) => [svgToX(sx), lowerBoltBotY, 0.001]),
  ];
  addDomedBolts(root, lowerBoltPositions, mats.stainless, 0.0095);

  // 底面水抜きプラグ（3箇所）
  const drainGeo = new THREE.CylinderGeometry(0.012, 0.012, 0.008, 12);
  [-0.65, 0, 0.65].forEach((dx) => {
    const drain = new THREE.Mesh(drainGeo, mats.rubber);
    drain.position.set(dx, shellCy - housingH / 2 - 0.003, -housingD * 0.55);
    root.add(drain);
  });

  // 4. 内部電装シャーシ（背面保守扉を開いた際に視認可能）
  const interior = new THREE.Group();
  interior.name = "Internal_Electronics";

  // 内部仕切りシャーシ板（点滅灯反射鏡の後方 z = -0.105 に配置）
  const innerBack = new THREE.Mesh(
    new THREE.BoxGeometry(housingW - 0.06, housingH - 0.06, 0.010),
    mats.galvanized
  );
  innerBack.position.set(0, shellCy, -0.105);
  interior.add(innerBack);

  // 下段LED駆動基板 4枚（各窓の背面に配置）
  for (let i = 0; i < 4; i++) {
    const wx = DIM.lowerFaceLeftX + DIM.lowerWinPadX + i * (DIM.lowerWinW + DIM.lowerWinGap) + DIM.lowerWinW / 2;
    const wy = DIM.lowerWinTopY - DIM.lowerWinH / 2;
    const pcb = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.39, 0.014), mats.pcbGreen);
    pcb.position.set(wx, wy, -0.125);
    interior.add(pcb);

    const heatsink = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.045, 0.025), mats.darkMetal);
    heatsink.position.set(wx, wy + 0.12, -0.145);
    interior.add(heatsink);

    const ribbon = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.14, 0.004), mats.rubber);
    ribbon.position.set(wx, wy - 0.12, -0.138);
    interior.add(ribbon);
  }

  // 上段駆動ユニット + スイッチング電源ユニット
  const psu = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.18, 0.11), mats.psuAluminum);
  psu.position.set(-0.22, DIM.upperBoxCenterY, -0.17);
  interior.add(psu);

  const ctrlBox = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.19, 0.10), mats.psuAluminum);
  ctrlBox.position.set(0.24, DIM.upperBoxCenterY, -0.165);
  interior.add(ctrlBox);

  // 点滅灯ソケット背面ハウジング（左右上段）
  const lampBackGeo = new THREE.CylinderGeometry(0.115, 0.082, 0.12, 20).rotateX(Math.PI / 2);
  [DIM.lampYellowX, DIM.lampRedX].forEach((lx) => {
    const lb = new THREE.Mesh(lampBackGeo, mats.darkMetal);
    lb.position.set(lx, DIM.lampY, -0.155);
    interior.add(lb);
  });

  // 端子台（左側下部）
  const termBlock = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.22, 0.05), mats.darkMetal);
  termBlock.position.set(-housingW / 2 + 0.12, shellCy - 0.08, -0.16);
  interior.add(termBlock);

  // 内部配線ハーネス
  const harnessCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-housingW / 2 + 0.12, shellCy - 0.02, -0.19),
    new THREE.Vector3(-0.62, shellCy + 0.14, -0.21),
    new THREE.Vector3(-0.22, DIM.upperBoxCenterY - 0.06, -0.225),
    new THREE.Vector3(0.24, DIM.upperBoxCenterY - 0.06, -0.225),
    new THREE.Vector3(0.68, DIM.lampY - 0.08, -0.20),
  ]);
  const harness = new THREE.Mesh(new THREE.TubeGeometry(harnessCurve, 28, 0.011, 8, false), mats.copperWire);
  interior.add(harness);

  root.add(interior);

  // 5. 背面観音開き保守扉（左右2枚・開閉アニメーション対応）
  const doorFrameT = 0.025;
  const doorW = (housingW - doorFrameT * 2 - 0.012) / 2;
  const doorH = housingH - doorFrameT * 2;
  const doorThick = 0.018;

  const buildFrame4 = (w, h, barW, depth, mat, zPos) => {
    const fg = new THREE.Group();
    const top = new THREE.Mesh(new THREE.BoxGeometry(w, barW, depth), mat);
    top.position.set(0, shellCy + h / 2 - barW / 2, zPos);
    const bot = new THREE.Mesh(new THREE.BoxGeometry(w, barW, depth), mat);
    bot.position.set(0, shellCy - h / 2 + barW / 2, zPos);
    const lft = new THREE.Mesh(new THREE.BoxGeometry(barW, h - barW * 2, depth), mat);
    lft.position.set(-w / 2 + barW / 2, shellCy, zPos);
    const rgt = new THREE.Mesh(new THREE.BoxGeometry(barW, h - barW * 2, depth), mat);
    rgt.position.set(w / 2 - barW / 2, shellCy, zPos);
    fg.add(top, bot, lft, rgt);
    return fg;
  };
  root.add(buildFrame4(housingW - 0.02, housingH - 0.02, 0.024, 0.014, mats.rubber, -housingD + 0.005));

  function createRearDoor(isLeft) {
    const pivot = new THREE.Group();
    const hingeX = isLeft ? -(housingW / 2 - doorFrameT) : (housingW / 2 - doorFrameT);
    pivot.position.set(hingeX, shellCy, -housingD);

    const dir = isLeft ? 1 : -1;
    const panel = new THREE.Mesh(new THREE.BoxGeometry(doorW, doorH, doorThick), mats.rearDoor);
    panel.position.set(dir * (doorW / 2), 0, -doorThick / 2);
    panel.castShadow = true;
    panel.receiveShadow = true;
    pivot.add(panel);

    const hingeGeo = new THREE.CylinderGeometry(0.009, 0.009, 0.068, 12);
    [-0.32, 0.32].forEach((hy) => {
      const hMesh = new THREE.Mesh(hingeGeo, mats.stainless);
      hMesh.position.set(0, hy, -doorThick - 0.004);
      pivot.add(hMesh);
    });

    const latchX = dir * (doorW - 0.055);
    [-0.24, 0.24].forEach((ly) => {
      const base = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.085, 0.014), mats.stainless);
      base.position.set(latchX, ly, -doorThick - 0.007);
      const lever = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.058, 0.022), mats.darkMetal);
      lever.position.set(latchX, ly - 0.008, -doorThick - 0.018);
      pivot.add(base, lever);
    });

    const louverW = 0.26;
    const louverX = dir * (doorW * 0.50);
    for (let k = 0; k < 6; k++) {
      const slat = new THREE.Mesh(new THREE.BoxGeometry(louverW, 0.012, 0.014), mats.shell);
      slat.rotation.x = 0.48;
      slat.position.set(louverX, -0.34 + k * 0.022, -doorThick - 0.005);
      pivot.add(slat);
    }

    if (isLeft) {
      const plate = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.11, 0.003), mats.nameplate);
      plate.position.set(dir * (doorW * 0.48), 0.12, -doorThick - 0.002);
      plate.rotation.y = Math.PI;
      pivot.add(plate);
    }

    return pivot;
  }

  const leftDoorPivot = createRearDoor(true);
  const rightDoorPivot = createRearDoor(false);
  root.add(leftDoorPivot, rightDoorPivot);

  let doorTargetOpen = 0;
  let doorCurrentOpen = 0;

  function setDoorsOpen(open) {
    doorTargetOpen = open ? 1 : 0;
  }

  function updateDoors(dt) {
    const diff = doorTargetOpen - doorCurrentOpen;
    if (Math.abs(diff) < 0.001) {
      doorCurrentOpen = doorTargetOpen;
    } else {
      doorCurrentOpen += diff * Math.min(1, dt * 6.5);
    }
    const maxAngle = Math.PI * 0.42;
    leftDoorPivot.rotation.y = -doorCurrentOpen * maxAngle;
    rightDoorPivot.rotation.y = doorCurrentOpen * maxAngle;
  }

  return { group: root, setDoorsOpen, updateDoors };
}
