/**
 * 第3世代 横型TIB 筐体・深型サンバイザー・背面観音開き保守扉・内部電装シャーシ
 * - 鋼板 t2.3 を曲げた箱として作る（角は曲げR、板端は折り返し。無垢の厚板にしない）
 * - 筐体天面のクレーン吊り上げ用アイボルト（M16）2基
 * - 点滅灯用円形開口付き前面パネル・開閉可能な背面保守扉（2組の観音開き・4枚）
 */

import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { DIM, svgToX, svgToY } from "../constants.js";

/**
 * 側面板（前縁が上端 topDepth → 下端 bottomDepth と傾き、後ろは back まで伸びる・板厚 thick）
 * 経年マップの上端／下端の汚れが合うよう、UV は板の高さを 0〜1 に割り付ける
 */
function createSideVisorGeometry(height, topDepth, bottomDepth, thick, back) {
  const shape = new THREE.Shape();
  shape.moveTo(-back, -height / 2);
  shape.lineTo(bottomDepth, -height / 2);
  shape.lineTo(topDepth, height / 2);
  shape.lineTo(-back, height / 2);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, { depth: thick, bevelEnabled: false });
  geo.translate(0, 0, -thick / 2);
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    uv.setXY(i, (pos.getX(i) + back) / (topDepth + back), pos.getY(i) / height + 0.5);
  }
  geo.rotateY(-Math.PI / 2); // shape の +X を筐体前方 +Z へ
  return geo;
}

/**
 * 左右の点滅灯開口（φ260mm）をくり抜いた前面パネルジオメトリを生成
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
    curveSegments: 40,
  });
  geo.translate(0, 0, -thick);
  return geo;
}

/**
 * 丸頭ステンレスボルト（M8相当・平座金＋ドーム頭）
 */
function addDomedBolts(parent, positions, mat, radius = 0.009) {
  const domeGeo = new THREE.SphereGeometry(radius, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55);
  domeGeo.rotateX(Math.PI / 2);
  const washerGeo = new THREE.CylinderGeometry(radius * 1.4, radius * 1.4, 0.0028, 16);
  washerGeo.rotateX(Math.PI / 2);

  positions.forEach(([x, y, z]) => {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    const washer = new THREE.Mesh(washerGeo, mat);
    const dome = new THREE.Mesh(domeGeo, mat);
    dome.position.z = 0.0012;
    g.add(washer, dome);
    parent.add(g);
  });
}

/**
 * 筐体天面クレーン吊り上げ用アイボルト（M16鍛造リング）
 */
function createLiftingEyebolt(mat) {
  const g = new THREE.Group();
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.020, 0.024, 0.016, 18), mat);
  collar.position.y = 0.008;
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.026, 0.0075, 12, 24), mat);
  ring.position.y = 0.040;
  g.add(collar, ring);
  return g;
}

export function buildHousing(mats) {
  const root = new THREE.Group();
  root.name = "TIB_Housing";

  const {
    housingW,
    housingH,
    housingD,
    housingBottomY,
    housingTopY,
    visorTopDepth,
    visorBottomDepth,
    sheetT,
    bendR,
    hem,
    seamY,
  } = DIM;
  const shellCy = DIM.housingCenterY;
  const halfW = housingW / 2;

  const addBox = (parent, w, h, d, x, y, z, mat, shadow = true) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    m.castShadow = shadow;
    m.receiveShadow = shadow;
    parent.add(m);
    return m;
  };

  // 1. 筐体メイン外殻（t2.3 鋼板4面＋曲げRの角）。各面は背面から庇の先まで1枚で通す
  const topLen = housingD + visorTopDepth;
  const bottomLen = housingD + visorBottomDepth;
  addBox(root, housingW - bendR * 2, sheetT, topLen, 0, housingTopY - sheetT / 2, topLen / 2 - housingD, mats.shell);
  addBox(root, housingW - bendR * 2, sheetT, bottomLen, 0, housingBottomY + sheetT / 2, bottomLen / 2 - housingD, mats.shell);
  const sideGeo = createSideVisorGeometry(housingH - bendR * 2, visorTopDepth, visorBottomDepth, sheetT, housingD);
  [-1, 1].forEach((sx) => {
    const side = new THREE.Mesh(sideGeo, mats.shell);
    side.position.set(sx * (halfW - sheetT / 2), shellCy, 0);
    side.castShadow = true;
    side.receiveShadow = true;
    root.add(side);
  });

  // 曲げRの角（CylinderGeometry の角度0は +Z。X軸回りに倒すと +Z→上 になる向きで4隅へ配る）
  const cornerDepth = (yTop) => housingD + (yTop ? visorTopDepth : visorBottomDepth);
  [
    [1, 1, 0],
    [1, -1, Math.PI / 2],
    [-1, -1, Math.PI],
    [-1, 1, Math.PI * 1.5],
  ].forEach(([sx, sy, start]) => {
    const len = cornerDepth(sy > 0);
    const geo = new THREE.CylinderGeometry(bendR, bendR, len, 6, 1, true, start, Math.PI / 2);
    geo.rotateX(-Math.PI / 2);
    const corner = new THREE.Mesh(geo, mats.shell);
    corner.position.set(sx * (halfW - bendR), sy > 0 ? housingTopY - bendR : housingBottomY + bendR, len / 2 - housingD);
    corner.castShadow = true;
    corner.receiveShadow = true;
    root.add(corner);
  });

  // 天面クレーン吊り上げ用アイボルト（左右2基）
  [-0.7, 0.7].forEach((ex) => {
    const eb = createLiftingEyebolt(mats.galvanized);
    eb.position.set(ex, housingTopY, -housingD * 0.52);
    eb.traverse((c) => { if (c.isMesh) c.castShadow = true; });
    root.add(eb);
  });

  // 前面パネル（左右点滅灯の円形開口付き・筐体内寸に隙間なく密着）
  const frontFaceGeo = createFrontFaceGeometry(
    housingW - sheetT * 2,
    housingH - sheetT * 2,
    sheetT,
    shellCy
  );
  const frontFace = new THREE.Mesh(frontFaceGeo, mats.face);
  frontFace.position.set(0, shellCy, 0);
  frontFace.receiveShadow = true;
  root.add(frontFace);

  // 上段／下段パネル分割シーム溝
  const seamBar = new THREE.Mesh(new THREE.BoxGeometry(housingW - sheetT * 2, 0.0055, 0.004), mats.darkMetal);
  seamBar.position.set(0, seamY, 0.001);
  root.add(seamBar);

  // 部位固有ピンポイント雨だれ帯（サンバイザー直下・上段ボックス直下・分割シーム直下）
  const visorDrip = new THREE.Mesh(new THREE.PlaneGeometry(housingW - 0.06, 0.14), mats.rainDrip);
  visorDrip.position.set(0, housingTopY - 0.076, 0.0012);
  root.add(visorDrip);

  const seamDrip = new THREE.Mesh(new THREE.PlaneGeometry(housingW - 0.06, 0.065), mats.rainDrip);
  seamDrip.position.set(0, seamY - 0.034, 0.0012);
  root.add(seamDrip);

  const upperBoxDrip = new THREE.Mesh(new THREE.PlaneGeometry(DIM.upperBoxW + 0.02, 0.075), mats.rainDrip);
  upperBoxDrip.position.set(DIM.upperBoxCenterX, svgToY(254) - 0.042, 0.0014);
  root.add(upperBoxDrip);

  // 2. 深型サンバイザー（庇）: 外面は筐体と同色、内面は前面と同じ黒
  // 板端の折り返し（上: 下向き＝水切り、下: 上向き、左右: 内向きで傾斜に沿う）
  addBox(root, housingW - bendR * 2, hem, sheetT, 0, housingTopY - hem / 2, visorTopDepth - sheetT / 2, mats.shell);
  addBox(root, housingW - bendR * 2, hem, sheetT, 0, housingBottomY + hem / 2, visorBottomDepth - sheetT / 2, mats.shell);
  const slopeRun = visorTopDepth - visorBottomDepth;
  const slopeLen = Math.hypot(housingH - bendR * 2, slopeRun);
  [-1, 1].forEach((sx) => {
    const lip = addBox(
      root, hem, slopeLen, sheetT,
      sx * (halfW - hem / 2), shellCy, (visorTopDepth + visorBottomDepth) / 2 - sheetT / 2,
      mats.shell
    );
    lip.rotation.x = Math.atan2(slopeRun, housingH - bendR * 2);
  });

  // 内面の黒塗り（鋼板の内側に貼る薄い面。端は折り返しが隠す）
  const lin = sheetT + 0.003; // 近すぎると遠目で外板の色が透けて見える
  const tuck = 0.006; // 前面パネルの裏まで差し込み、入隅に外板の色を出さない
  const topInner = new THREE.Mesh(new THREE.PlaneGeometry(housingW - lin * 2, visorTopDepth - sheetT + tuck), mats.visorInner);
  topInner.rotation.x = Math.PI / 2;
  topInner.position.set(0, housingTopY - lin, (visorTopDepth - sheetT - tuck) / 2);
  const botInner = new THREE.Mesh(new THREE.PlaneGeometry(housingW - lin * 2, visorBottomDepth - sheetT + tuck), mats.visorInner);
  botInner.rotation.x = -Math.PI / 2;
  botInner.position.set(0, housingBottomY + lin, (visorBottomDepth - sheetT - tuck) / 2);
  root.add(topInner, botInner);
  const sideInnerGeo = createSideVisorGeometry(housingH - lin * 2, visorTopDepth - sheetT, visorBottomDepth - sheetT, 0.0004, tuck);
  [-1, 1].forEach((sx) => {
    const m = new THREE.Mesh(sideInnerGeo, mats.visorInner);
    m.position.set(sx * (halfW - lin), shellCy, 0);
    m.receiveShadow = true;
    root.add(m);
  });

  // 3. 前面下段パネルのステンレス丸頭ボルト（SVG座標一致）
  const lowerBoltTopY = svgToY(272);
  const lowerBoltBotY = svgToY(506);
  const lowerBoltPositions = [
    ...[292, 486, 690, 894, 1088].map((sx) => [svgToX(sx), lowerBoltTopY, 0.001]),
    ...[292, 1088].map((sx) => [svgToX(sx), lowerBoltBotY, 0.001]),
  ];
  addDomedBolts(root, lowerBoltPositions, mats.stainless, 0.0095);

  // ボルト下の微細な錆汁（ラストストリーク）デカール
  const rustGeo = new THREE.PlaneGeometry(0.026, 0.095);
  lowerBoltPositions.forEach(([bx, by, bz]) => {
    const streak = new THREE.Mesh(rustGeo, mats.rustStreak);
    streak.position.set(bx, by - 0.044, bz + 0.0005);
    root.add(streak);
  });

  // 底面水抜きプラグ（3箇所）
  const drainGeo = new THREE.CylinderGeometry(0.012, 0.012, 0.008, 12);
  [-0.65, 0, 0.65].forEach((dx) => {
    const drain = new THREE.Mesh(drainGeo, mats.rubber);
    drain.position.set(dx, housingBottomY - 0.003, -housingD * 0.55);
    root.add(drain);
  });

  // 4. 内部電装シャーシ（背面保守扉を開いた際に視認可能）
  const interior = new THREE.Group();
  interior.name = "Internal_Electronics";

  const innerBack = new THREE.Mesh(
    new THREE.BoxGeometry(housingW - 0.06, housingH - 0.06, 0.010),
    mats.galvanized
  );
  innerBack.position.set(0, shellCy, -0.070);
  interior.add(innerBack);

  for (let i = 0; i < 4; i++) {
    const wx = DIM.lowerFaceLeftX + DIM.lowerWinPadX + i * (DIM.lowerWinW + DIM.lowerWinGap) + DIM.lowerWinW / 2;
    const wy = DIM.lowerWinTopY - DIM.lowerWinH / 2;
    const pcb = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.39, 0.014), mats.pcbGreen);
    pcb.position.set(wx, wy, -0.088);
    interior.add(pcb);

    const heatsink = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.045, 0.025), mats.darkMetal);
    heatsink.position.set(wx, wy + 0.12, -0.106);
    interior.add(heatsink);

    const ribbon = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.14, 0.004), mats.rubber);
    ribbon.position.set(wx, wy - 0.12, -0.098);
    interior.add(ribbon);
  }

  const psu = new THREE.Mesh(new RoundedBoxGeometry(0.38, 0.18, 0.075, 2, 0.004), mats.psuAluminum);
  psu.position.set(-0.22, DIM.upperBoxCenterY, -0.115);
  interior.add(psu);

  const ctrlBox = new THREE.Mesh(new RoundedBoxGeometry(0.42, 0.19, 0.070, 2, 0.004), mats.psuAluminum);
  ctrlBox.position.set(0.24, DIM.upperBoxCenterY, -0.112);
  interior.add(ctrlBox);

  const lampBackGeo = new THREE.CylinderGeometry(0.125, 0.085, 0.085, 20).rotateX(Math.PI / 2);
  [DIM.lampYellowX, DIM.lampRedX].forEach((lx) => {
    const lb = new THREE.Mesh(lampBackGeo, mats.darkMetal);
    lb.position.set(lx, DIM.lampY, -0.118);
    interior.add(lb);
  });

  const termBlock = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.22, 0.045), mats.darkMetal);
  termBlock.position.set(-housingW / 2 + 0.12, shellCy - 0.08, -0.100);
  interior.add(termBlock);

  const harnessCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-housingW / 2 + 0.12, shellCy - 0.02, -0.135),
    new THREE.Vector3(-0.62, shellCy + 0.14, -0.155),
    new THREE.Vector3(-0.22, DIM.upperBoxCenterY - 0.06, -0.165),
    new THREE.Vector3(0.24, DIM.upperBoxCenterY - 0.06, -0.165),
    new THREE.Vector3(0.68, DIM.lampY - 0.08, -0.170),
  ]);
  const harness = new THREE.Mesh(new THREE.TubeGeometry(harnessCurve, 28, 0.011, 8, false), mats.copperWire);
  interior.add(harness);

  root.add(interior);

  // 5. 背面保守扉: 観音開き2組・4枚（1枚の幅を約0.5mに抑え、背面の点検用足場の上で開けられる）
  const frameW = 0.026;
  const mullionW = 0.036;
  const rearZ = -housingD;

  // 開口枠（外殻の板端を内側へ折り返した枠）と中央の縦桟
  addBox(root, housingW - sheetT * 2, frameW, sheetT, 0, housingTopY - frameW / 2 - sheetT, rearZ + sheetT / 2, mats.shell);
  addBox(root, housingW - sheetT * 2, frameW, sheetT, 0, housingBottomY + frameW / 2 + sheetT, rearZ + sheetT / 2, mats.shell);
  [-1, 1].forEach((sx) => {
    addBox(root, frameW, housingH - frameW * 2, sheetT, sx * (halfW - frameW / 2 - sheetT), shellCy, rearZ + sheetT / 2, mats.shell);
  });
  addBox(root, mullionW, housingH - frameW * 2, 0.03, 0, shellCy, rearZ + 0.016, mats.shell);

  // 防水パッキン（枠の扉当たり面）
  const gasketZ = rearZ - 0.002;
  addBox(root, housingW - 0.03, 0.012, 0.004, 0, housingTopY - 0.02, gasketZ, mats.rubber, false);
  addBox(root, housingW - 0.03, 0.012, 0.004, 0, housingBottomY + 0.02, gasketZ, mats.rubber, false);
  [-(halfW - 0.02), 0, halfW - 0.02].forEach((gx) => {
    addBox(root, 0.012, housingH - 0.05, 0.004, gx, shellCy, gasketZ, mats.rubber, false);
  });

  const doorGap = 0.004;
  const doorDepth = 0.018; // 皿曲げした扉の折り返し深さ
  const doorH = housingH - 0.012;
  const doorW = (housingW - 0.012 - doorGap * 3) / 4;

  // 扉: t2.3 の面板＋四周の折り返し（開くと内側は浅い皿状）
  function createRearDoor(hingeX, dir, { withPlate = false } = {}) {
    const pivot = new THREE.Group();
    pivot.position.set(hingeX, shellCy, rearZ - 0.004);
    const cx = dir * (doorW / 2);

    addBox(pivot, doorW, doorH, sheetT, cx, 0, -doorDepth + sheetT / 2, mats.rearDoor);
    addBox(pivot, doorW, sheetT, doorDepth, cx, doorH / 2 - sheetT / 2, -doorDepth / 2, mats.rearDoor);
    addBox(pivot, doorW, sheetT, doorDepth, cx, -doorH / 2 + sheetT / 2, -doorDepth / 2, mats.rearDoor);
    addBox(pivot, sheetT, doorH, doorDepth, dir * (sheetT / 2), 0, -doorDepth / 2, mats.rearDoor);
    addBox(pivot, sheetT, doorH, doorDepth, dir * (doorW - sheetT / 2), 0, -doorDepth / 2, mats.rearDoor);

    const hingeGeo = new THREE.CylinderGeometry(0.009, 0.009, 0.068, 12);
    [-0.36, 0.36].forEach((hy) => {
      const hMesh = new THREE.Mesh(hingeGeo, mats.stainless);
      hMesh.position.set(0, hy, -doorDepth - 0.004);
      pivot.add(hMesh);
      const rStreak = new THREE.Mesh(new THREE.PlaneGeometry(0.032, 0.11), mats.rustStreak);
      rStreak.position.set(dir * 0.018, hy - 0.088, -doorDepth - 0.0012);
      rStreak.rotation.y = Math.PI;
      pivot.add(rStreak);
    });

    const latchX = dir * (doorW - 0.045);
    [-0.26, 0.26].forEach((ly) => {
      const base = new THREE.Mesh(new RoundedBoxGeometry(0.034, 0.085, 0.012, 2, 0.002), mats.stainless);
      base.position.set(latchX, ly, -doorDepth - 0.006);
      const lever = new THREE.Mesh(new RoundedBoxGeometry(0.014, 0.058, 0.018, 2, 0.002), mats.darkMetal);
      lever.position.set(latchX, ly - 0.008, -doorDepth - 0.015);
      pivot.add(base, lever);
    });

    for (let k = 0; k < 6; k++) {
      const slat = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.016, sheetT), mats.rearDoor);
      slat.rotation.x = 0.9;
      slat.position.set(dir * (doorW * 0.48), -0.36 + k * 0.022, -doorDepth - 0.005);
      pivot.add(slat);
    }

    if (withPlate) {
      const plate = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.11, 0.003), mats.nameplate);
      plate.position.set(dir * (doorW * 0.48), 0.12, -doorDepth - 0.002);
      plate.rotation.y = Math.PI;
      pivot.add(plate);
    }

    pivot.userData.openSign = dir; // 自由端が外側（-Z）へ振れる向き
    return pivot;
  }

  const outerX = halfW - 0.006;
  const doorPivots = [
    createRearDoor(-outerX, 1, { withPlate: true }),
    createRearDoor(-doorGap / 2, -1),
    createRearDoor(doorGap / 2, 1),
    createRearDoor(outerX, -1),
  ];
  root.add(...doorPivots);

  // 扉が完全に閉じている間は内部電装を非表示にして描画負荷をゼロ化
  interior.visible = false;

  let doorTargetOpen = 0;
  let doorCurrentOpen = 0;

  function setDoorsOpen(open) {
    doorTargetOpen = open ? 1 : 0;
  }

  function updateDoors(dt) {
    const prev = doorCurrentOpen;
    const diff = doorTargetOpen - doorCurrentOpen;
    if (Math.abs(diff) < 0.001) {
      doorCurrentOpen = doorTargetOpen;
    } else {
      doorCurrentOpen += diff * Math.min(1, dt * 6.5);
    }
    const changed = doorCurrentOpen !== prev;
    if (changed) {
      const maxAngle = Math.PI * 0.5;
      doorPivots.forEach((pivot) => {
        pivot.rotation.y = pivot.userData.openSign * doorCurrentOpen * maxAngle;
      });
      interior.visible = doorCurrentOpen > 0.001;
    }
    return changed;
  }

  return {
    group: root,
    setDoorsOpen,
    updateDoors,
    doorPivots,
    interior,
  };
}
