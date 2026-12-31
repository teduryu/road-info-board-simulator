/**
 * 第3世代 横型TIB 上段「トンネル内」独立固定箱（6×5ドット・7素子クラスタLED・仕切り板・保守用取っ手）
 */

import * as THREE from "three";
import { UPPER_GLYPHS } from "../../data/glyphs-15x13.js";
import { DIM, svgToX, svgToY, svgLen } from "../constants.js";

const CHARS = ["ト", "ン", "ネ", "ル", "内"];

function createGrabHandle(xStart, xEnd, yBase, zFront, mat) {
  const w = xEnd - xStart;
  const cx = (xStart + xEnd) / 2;
  const r = 0.0055;
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(xStart, yBase, zFront - 0.004),
    new THREE.Vector3(xStart, yBase + 0.012, zFront + 0.022),
    new THREE.Vector3(xStart + 0.018, yBase + 0.014, zFront + 0.028),
    new THREE.Vector3(cx, yBase + 0.014, zFront + 0.029),
    new THREE.Vector3(xEnd - 0.018, yBase + 0.014, zFront + 0.028),
    new THREE.Vector3(xEnd, yBase + 0.012, zFront + 0.022),
    new THREE.Vector3(xEnd, yBase, zFront - 0.004),
  ]);
  const geo = new THREE.TubeGeometry(curve, 24, r, 10, false);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  void w;
  return mesh;
}

export function buildUpperDisplay(mats) {
  const root = new THREE.Group();
  root.name = "TIB_Upper_Fixed_Display";

  const {
    upperBoxW,
    upperBoxH,
    upperBoxCenterX,
    upperBoxCenterY,
    upperBoxDepth,
    upperInnerW,
    upperInnerH,
    upperInnerX0,
    upperInnerY0,
    upperDivW,
  } = DIM;

  // 1. 独立突出ボックス外枠（前面パネルから +28mm 突出）
  const boxMesh = new THREE.Mesh(
    new THREE.BoxGeometry(upperBoxW, upperBoxH, upperBoxDepth),
    mats.upperBox
  );
  boxMesh.position.set(upperBoxCenterX, upperBoxCenterY, upperBoxDepth / 2);
  boxMesh.castShadow = true;
  boxMesh.receiveShadow = true;
  root.add(boxMesh);

  // 下部水切りバー
  const bottomBar = new THREE.Mesh(
    new THREE.BoxGeometry(upperBoxW + 0.026, 0.018, upperBoxDepth + 0.008),
    mats.darkMetal
  );
  bottomBar.position.set(upperBoxCenterX, svgToY(253.5), upperBoxDepth / 2 + 0.002);
  root.add(bottomBar);

  // 左右U字型 保守用取っ手（SVG座標 426..508, 872..954）
  root.add(createGrabHandle(svgToX(426), svgToX(508), svgToY(254), upperBoxDepth, mats.darkMetal));
  root.add(createGrabHandle(svgToX(872), svgToX(954), svgToY(254), upperBoxDepth, mats.darkMetal));

  // ボックス下端のステンレス丸頭ボルト 3本（458, 690, 922）
  const boltGeo = new THREE.SphereGeometry(0.009, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55);
  boltGeo.rotateX(Math.PI / 2);
  [458, 690, 922].forEach((sx) => {
    const b = new THREE.Mesh(boltGeo, mats.stainless);
    b.position.set(svgToX(sx), svgToY(239), upperBoxDepth + 0.001);
    root.add(b);
  });

  // 2. 凹み表示窓バックプレート（5文字分）
  const recessZ = upperBoxDepth + 0.0015;
  const apertureBack = new THREE.Mesh(
    new THREE.BoxGeometry(upperInnerW, upperInnerH, 0.004),
    mats.visorInner
  );
  apertureBack.position.set(
    upperInnerX0 + upperInnerW / 2,
    upperInnerY0 - upperInnerH / 2,
    recessZ - 0.001
  );
  root.add(apertureBack);

  // 3. 文字間仕切り板 4枚（文字枠を物理的に仕切る）
  const charBoxW = (upperInnerW - upperDivW * 4) / 5;
  const pitchX = (charBoxW - svgLen(10)) / 5;
  const pitchY = (upperInnerH - svgLen(10)) / 6;
  const dotSize = Math.min(pitchX, pitchY) * 0.94;

  for (let i = 0; i < 4; i++) {
    const dx0 = upperInnerX0 + i * (charBoxW + upperDivW) + charBoxW;
    const divPlate = new THREE.Mesh(
      new THREE.BoxGeometry(upperDivW - 0.003, upperInnerH - 0.004, 0.012),
      mats.divider
    );
    divPlate.position.set(
      dx0 + upperDivW / 2,
      upperInnerY0 - upperInnerH / 2,
      recessZ + 0.005
    );
    divPlate.castShadow = true;
    root.add(divPlate);
  }

  // 4. 6×5固定LEDソケット & 7素子六角クラスタLED（InstancedMeshで一括描画）
  const dotCenters = [];
  CHARS.forEach((ch, i) => {
    const cx0 = upperInnerX0 + i * (charBoxW + upperDivW);
    const bm = UPPER_GLYPHS[ch];
    const gx0 = cx0 + (charBoxW - pitchX * 5) / 2;
    const gy0 = upperInnerY0 - (upperInnerH - pitchY * 6) / 2;

    for (let r = 0; r < 6; r++) {
      for (let c = 0; c < 5; c++) {
        if (bm[r][c] !== "#") continue;
        dotCenters.push({
          x: gx0 + (c + 0.5) * pitchX,
          y: gy0 - (r + 0.5) * pitchY,
        });
      }
    }
  });

  // 静的角型ソケット（InstancedMesh）
  const socketGeo = new THREE.BoxGeometry(dotSize, dotSize, 0.008);
  const socketInst = new THREE.InstancedMesh(socketGeo, mats.darkMetal, dotCenters.length);
  const dummy = new THREE.Object3D();
  dotCenters.forEach((pt, idx) => {
    dummy.position.set(pt.x, pt.y, recessZ + 0.004);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    socketInst.setMatrixAt(idx, dummy.matrix);
  });
  socketInst.instanceMatrix.needsUpdate = true;
  root.add(socketInst);

  // 7素子クラスタLEDドーム（中央1＋外周6 = dotCenters.length × 7）
  const ringR = dotSize * 0.255;
  const rLed = dotSize * 0.165;
  const hexOffsets = [[0, 0]];
  for (let k = 0; k < 6; k++) {
    const ang = ((k * 60 + 30) * Math.PI) / 180;
    hexOffsets.push([ringR * Math.cos(ang), ringR * Math.sin(ang)]);
  }

  const ledGeo = new THREE.SphereGeometry(rLed, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.65);
  ledGeo.rotateX(Math.PI / 2);

  const ledMat = new THREE.MeshStandardMaterial({
    color: 0x3a3234,
    emissive: new THREE.Color(0x000000),
    emissiveIntensity: 0.0,
    roughness: 0.22,
    metalness: 0.10,
  });

  const ledInst = new THREE.InstancedMesh(ledGeo, ledMat, dotCenters.length * 7);
  let ledIdx = 0;
  dotCenters.forEach((pt) => {
    hexOffsets.forEach(([ox, oy]) => {
      dummy.position.set(pt.x + ox, pt.y + oy, recessZ + 0.0085);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      ledInst.setMatrixAt(ledIdx++, dummy.matrix);
    });
  });
  ledInst.instanceMatrix.needsUpdate = true;
  root.add(ledInst);

  function setState(colorMode, isNight) {
    if (colorMode === "off") {
      ledMat.color.setHex(0x3a3234);
      ledMat.emissive.setHex(0x000000);
      ledMat.emissiveIntensity = 0;
    } else if (colorMode === "red") {
      ledMat.color.setHex(0xff3030);
      ledMat.emissive.setHex(0xff2222);
      ledMat.emissiveIntensity = isNight ? 3.2 : 2.1;
    } else {
      ledMat.color.setHex(0xff9c24);
      ledMat.emissive.setHex(0xff7714);
      ledMat.emissiveIntensity = isNight ? 3.0 : 2.0;
    }
  }

  return { group: root, setState };
}
