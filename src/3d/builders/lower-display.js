/**
 * 第3世代 横型TIB 下段 15×13ドット×4窓（実体3D格子ルーバー＋赤/緑/橙 3素子LEDクラスタ）
 * - 1文字 390mm × 450mm（30mmピッチ・国交省仕様準拠）
 * - 各セルに物理的な縦横格子ルーバー（奥行 22mm）を配置し、斜め視角からの遮光・立体感を再現
 * - 橙色表示時は実機通り赤＋緑LEDの混色、赤色表示時は赤LED群が発光
 */

import * as THREE from "three";
import { LOWER_GLYPHS } from "../../data/glyphs-15x13.js";
import { DIM } from "../constants.js";

export function buildLowerDisplay(mats) {
  const root = new THREE.Group();
  root.name = "TIB_Lower_Matrix_Display";

  const {
    lowerFaceLeftX,
    lowerWinPadX,
    lowerWinW,
    lowerWinH,
    lowerWinGap,
    lowerWinTopY,
    lowerCols,
    lowerRows,
    louverDepth,
    louverThick,
  } = DIM;

  const cw = lowerWinW / lowerCols; // 0.030m (30mm)
  const ch = lowerWinH / lowerRows; // 0.030m (30mm)

  // 1. 4窓の黒色バックプレーン＋外周枠
  const windowOrigins = [];
  for (let w = 0; w < 4; w++) {
    const wx0 = lowerFaceLeftX + lowerWinPadX + w * (lowerWinW + lowerWinGap);
    const wyTop = lowerWinTopY;
    windowOrigins.push({ wx0, wyTop });

    const back = new THREE.Mesh(
      new THREE.BoxGeometry(lowerWinW, lowerWinH, 0.008),
      mats.backplaneBlack
    );
    back.position.set(wx0 + lowerWinW / 2, wyTop - lowerWinH / 2, 0.002);
    back.receiveShadow = true;
    root.add(back);

    // 窓外周の黒枠フレーム（ルーバーと同奥行で張り出し）
    const frameT = 0.006;
    const topF = new THREE.Mesh(new THREE.BoxGeometry(lowerWinW + frameT * 2, frameT, louverDepth + 0.004), mats.louverBlack);
    topF.position.set(wx0 + lowerWinW / 2, wyTop + frameT / 2, louverDepth / 2 + 0.004);
    const botF = new THREE.Mesh(new THREE.BoxGeometry(lowerWinW + frameT * 2, frameT, louverDepth + 0.004), mats.louverBlack);
    botF.position.set(wx0 + lowerWinW / 2, wyTop - lowerWinH - frameT / 2, louverDepth / 2 + 0.004);
    const lftF = new THREE.Mesh(new THREE.BoxGeometry(frameT, lowerWinH, louverDepth + 0.004), mats.louverBlack);
    lftF.position.set(wx0 - frameT / 2, wyTop - lowerWinH / 2, louverDepth / 2 + 0.004);
    const rgtF = new THREE.Mesh(new THREE.BoxGeometry(frameT, lowerWinH, louverDepth + 0.004), mats.louverBlack);
    rgtF.position.set(wx0 + lowerWinW + frameT / 2, wyTop - lowerWinH / 2, louverDepth / 2 + 0.004);
    root.add(topF, botF, lftF, rgtF);
  }

  // 2. 物理3D格子ルーバー（水平羽根 14×4=56枚、垂直仕切り 12×4=48枚をInstancedMeshで生成）
  const dummy = new THREE.Object3D();

  const hBladeGeo = new THREE.BoxGeometry(lowerWinW, louverThick, louverDepth);
  const hBlades = new THREE.InstancedMesh(hBladeGeo, mats.louverBlack, 4 * (lowerRows - 1));
  hBlades.castShadow = true;
  hBlades.receiveShadow = true;
  let hi = 0;
  windowOrigins.forEach(({ wx0, wyTop }) => {
    for (let r = 1; r < lowerRows; r++) {
      dummy.position.set(wx0 + lowerWinW / 2, wyTop - r * ch, louverDepth / 2 + 0.005);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      hBlades.setMatrixAt(hi++, dummy.matrix);
    }
  });
  hBlades.instanceMatrix.needsUpdate = true;
  root.add(hBlades);

  const vBladeGeo = new THREE.BoxGeometry(louverThick, lowerWinH, louverDepth * 0.88);
  const vBlades = new THREE.InstancedMesh(vBladeGeo, mats.louverBlack, 4 * (lowerCols - 1));
  vBlades.castShadow = true;
  vBlades.receiveShadow = true;
  let vi = 0;
  windowOrigins.forEach(({ wx0, wyTop }) => {
    for (let c = 1; c < lowerCols; c++) {
      dummy.position.set(wx0 + c * cw, wyTop - lowerWinH / 2, (louverDepth * 0.88) / 2 + 0.005);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      vBlades.setMatrixAt(vi++, dummy.matrix);
    }
  });
  vBlades.instanceMatrix.needsUpdate = true;
  root.add(vBlades);

  // 3. 3素子三角配置LEDドーム（4窓 × 15行 × 13列 × 3素子 = 2,340 LEDを1回のInstancedMesh描画で更新）
  const totalCells = 4 * lowerRows * lowerCols;
  const totalLeds = totalCells * 3;
  const dx = cw * 0.21;
  const dy = ch * 0.14;
  const ledR = cw * 0.155;
  const subOffsets = [
    [-dx, -dy * 0.55], // 左下（赤/橙）
    [dx, -dy * 0.55],  // 右下（赤/緑）
    [0, dy * 0.95],    // 上（赤/黄橙）
  ];

  const ledGeo = new THREE.SphereGeometry(ledR, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.65);
  ledGeo.rotateX(Math.PI / 2);

  // MeshBasicMaterialにすることでInstancedMeshのinstanceColorがそのまま高輝度発光＋Bloom対象になる
  const ledMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    toneMapped: false,
  });

  const ledInst = new THREE.InstancedMesh(ledGeo, ledMat, totalLeds);
  let idx = 0;
  for (let w = 0; w < 4; w++) {
    const { wx0, wyTop } = windowOrigins[w];
    for (let r = 0; r < lowerRows; r++) {
      for (let c = 0; c < lowerCols; c++) {
        const cx = wx0 + (c + 0.5) * cw;
        const cy = wyTop - (r + 0.5) * ch;
        for (let s = 0; s < 3; s++) {
          dummy.position.set(cx + subOffsets[s][0], cy + subOffsets[s][1], 0.0072);
          dummy.scale.set(1, 1, 1);
          dummy.updateMatrix();
          ledInst.setMatrixAt(idx++, dummy.matrix);
        }
      }
    }
  }
  ledInst.instanceMatrix.needsUpdate = true;
  root.add(ledInst);

  // 発光セルの背面拡散グロー（点灯セルを視認しやすくするソフトディスク）
  const glowGeo = new THREE.CircleGeometry(cw * 0.42, 12);
  const glowMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.45,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
  });
  const glowInst = new THREE.InstancedMesh(glowGeo, glowMat, totalCells);
  const cellPositions = [];
  for (let w = 0; w < 4; w++) {
    const { wx0, wyTop } = windowOrigins[w];
    for (let r = 0; r < lowerRows; r++) {
      for (let c = 0; c < lowerCols; c++) {
        cellPositions.push([wx0 + (c + 0.5) * cw, wyTop - (r + 0.5) * ch, 0.0068]);
      }
    }
  }
  root.add(glowInst);

  const offColor = new THREE.Color(0x191b1f);
  const redSub = [
    new THREE.Color(1.9, 0.12, 0.12),
    new THREE.Color(2.2, 0.18, 0.16),
    new THREE.Color(2.4, 0.28, 0.22),
  ];
  const amberSub = [
    new THREE.Color(2.3, 0.58, 0.04), // 赤橙素子
    new THREE.Color(1.25, 1.85, 0.16), // 黄緑混色素子（実機2色LED再現）
    new THREE.Color(2.4, 1.15, 0.10), // 橙素子
  ];
  const glowRed = new THREE.Color(1.5, 0.15, 0.12);
  const glowAmber = new THREE.Color(1.6, 0.72, 0.06);
  const blackColor = new THREE.Color(0x000000);
  const tmpColor = new THREE.Color();

  function setFrame(text4, colorMode, isNight) {
    const chars = Array.from((text4 || "    ").padEnd(4, " ")).slice(0, 4);
    const isOff = colorMode === "off";
    const isRed = colorMode === "red";
    const boost = isNight ? 1.25 : 0.92;
    glowMat.opacity = isNight ? 0.58 : 0.36;

    let ledIndex = 0;
    let cellIndex = 0;
    for (let w = 0; w < 4; w++) {
      const bm = LOWER_GLYPHS[chars[w]] || LOWER_GLYPHS[" "];
      for (let r = 0; r < lowerRows; r++) {
        for (let c = 0; c < lowerCols; c++) {
          const lit = !isOff && bm[r][c] === "#";
          if (lit) {
            const palette = isRed ? redSub : amberSub;
            for (let s = 0; s < 3; s++) {
              tmpColor.copy(palette[s]).multiplyScalar(boost);
              ledInst.setColorAt(ledIndex++, tmpColor);
            }
            const [gx, gy, gz] = cellPositions[cellIndex];
            dummy.position.set(gx, gy, gz);
            dummy.scale.set(1, 1, 1);
            dummy.updateMatrix();
            glowInst.setMatrixAt(cellIndex, dummy.matrix);
            tmpColor.copy(isRed ? glowRed : glowAmber).multiplyScalar(boost);
            glowInst.setColorAt(cellIndex, tmpColor);
          } else {
            for (let s = 0; s < 3; s++) {
              ledInst.setColorAt(ledIndex++, offColor);
            }
            dummy.position.set(0, -100, 0);
            dummy.scale.set(0.0001, 0.0001, 0.0001);
            dummy.updateMatrix();
            glowInst.setMatrixAt(cellIndex, dummy.matrix);
            glowInst.setColorAt(cellIndex, blackColor);
          }
          cellIndex++;
        }
      }
    }
    ledInst.instanceColor.needsUpdate = true;
    glowInst.instanceMatrix.needsUpdate = true;
    glowInst.instanceColor.needsUpdate = true;
  }

  return { group: root, setFrame };
}
