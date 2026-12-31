/**
 * 第3世代 横型TIB 下段 15×13ドット×4窓（物理3D格子ルーバー＋砲弾型LED指向性シェーダー＋ルーバー内壁照り返し）
 * - 1文字 390mm × 450mm（30mmピッチ・国交省仕様準拠）
 * - 砲弾型LED（2,340素子）に視野角依存輝度・消灯時エポキシ反射カップ・素子ごとの微細輝度ムラを適用
 * - 点灯セルの格子ルーバー内壁に赤／橙のバウンス照り返しを描画
 */

import * as THREE from "three";
import { LOWER_GLYPHS } from "../../data/glyphs-15x13.js";
import { DIM } from "../constants.js";

/**
 * 下段3素子砲弾型LED用 視野角指向性＋反射カップ＋微細輝度ムラ カスタムシェーダー
 */
function createLowerBulletLedMaterial() {
  return new THREE.ShaderMaterial({
    toneMapped: false,
    uniforms: {
      uNight: { value: 0.0 },
      uWeathered: { value: 1.0 },
    },
    vertexShader: `
      attribute float aJitter;
      attribute float aAging;
      varying vec3 vColor;
      varying float vAging;
      varying vec3 vNormalW;
      varying vec3 vViewDir;
      varying float vJitter;

      void main() {
        #ifdef USE_INSTANCING_COLOR
          vColor = instanceColor;
        #else
          vColor = vec3(1.0);
        #endif
        vJitter = aJitter;
        vAging = aAging;
        vec4 worldPos = modelMatrix * instanceMatrix * vec4(position, 1.0);
        mat3 normMat = mat3(modelMatrix) * mat3(instanceMatrix);
        vNormalW = normalize(normMat * normal);
        vViewDir = normalize(cameraPosition - worldPos.xyz);
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: `
      uniform float uNight;
      uniform float uWeathered;
      varying vec3 vColor;
      varying float vAging;
      varying vec3 vNormalW;
      varying vec3 vViewDir;
      varying float vJitter;

      void main() {
        vec3 N = normalize(vNormalW);
        vec3 V = normalize(vViewDir);
        float ndv = clamp(dot(N, V), 0.0, 1.0);
        float fresnel = pow(1.0 - ndv, 3.0);

        float lum = max(vColor.r, max(vColor.g, vColor.b));

        // 消灯時：透明エポキシ樹脂ドーム＋中央の銀色反射カップの微細光沢
        if (lum < 0.25) {
          float cup = smoothstep(0.66, 0.96, ndv);
          vec3 offCol = mix(vec3(0.042, 0.045, 0.050), vec3(0.24, 0.26, 0.29), cup * 0.68);
          offCol += vec3(0.18, 0.20, 0.24) * fresnel * mix(0.85, 0.18, uNight);
          gl_FragColor = vec4(offCol, 1.0);
          return;
        }

        // 点灯時：砲弾型LEDの視野角指向性（正面は白熱コア、斜め視角では彩度高く減衰）
        float beam = mix(0.45, 1.0, pow(ndv, 1.6));
        float core = pow(ndv, 4.0);
        float agingFactor = mix(1.0, vAging, uWeathered);
        float jitterGain = (1.0 + vJitter * 0.13 * uWeathered) * agingFactor;

        // 色度のわずかな経年バラつき
        vec3 tintShift = vec3(1.0 + vJitter * 0.04, 1.0 - vJitter * 0.03, 1.0);
        vec3 base = vColor * tintShift * beam * jitterGain;
        vec3 hotCore = vec3(2.25, 2.10, 1.75) * core * 0.52 * mix(0.95, 1.25, uNight);

        gl_FragColor = vec4(base + hotCore, 1.0);
      }
    `,
  });
}

/**
 * 格子ルーバーセル内壁（前後開放の4面角筒）のジオメトリを生成し、点灯セルのルーバー内壁照り返しを表現
 */
function createLouverCavityBounceGeometry(cw, ch, depth) {
  const geo = new THREE.BoxGeometry(cw * 0.90, ch * 0.90, depth * 0.72, 1, 1, 1);
  // 前面(+Z)と背面(-Z)の2グループ（各2三角形）を取り除き、上下左右の4内壁だけ残す
  const norm = geo.attributes.normal;
  const idx = geo.index;
  const keepIndices = [];
  for (let i = 0; i < idx.count; i += 3) {
    const a = idx.getX(i);
    const nz = norm.getZ(a);
    if (Math.abs(nz) < 0.5) {
      keepIndices.push(idx.getX(i), idx.getX(i + 1), idx.getX(i + 2));
    }
  }
  geo.setIndex(keepIndices);
  return geo;
}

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

  // 2. 物理3D格子ルーバー（水平羽根 56枚、垂直仕切り 48枚）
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

  // 3. 3素子三角配置 砲弾型LEDドーム（2,340素子）
  const totalCells = 4 * lowerRows * lowerCols;
  const totalLeds = totalCells * 3;
  const dx = cw * 0.21;
  const dy = ch * 0.14;
  const ledR = cw * 0.165;
  const subOffsets = [
    [-dx, -dy * 0.55],
    [dx, -dy * 0.55],
    [0, dy * 0.95],
  ];

  const ledGeo = new THREE.SphereGeometry(ledR, 10, 7, 0, Math.PI * 2, 0, Math.PI * 0.65);
  ledGeo.rotateX(Math.PI / 2);

  // 素子ごとの決定論的輝度・色度ムラ属性（±8%相当）
  const jitters = new Float32Array(totalLeds);
  let seed = 20261;
  for (let i = 0; i < totalLeds; i++) {
    seed = (seed * 16807) % 2147483647;
    jitters[i] = ((seed - 1) / 2147483646) * 2.0 - 1.0;
  }
  ledGeo.setAttribute("aJitter", new THREE.InstancedBufferAttribute(jitters, 1));

  // 経年でわずかに減光した特定3素子（実機の長期運用劣化をさりげなく再現）
  const agings = new Float32Array(totalLeds).fill(1.0);
  [314, 982, 1647].forEach((diodeIdx, k) => {
    if (diodeIdx < totalLeds) agings[diodeIdx] = k === 1 ? 0.42 : 0.56;
  });
  ledGeo.setAttribute("aAging", new THREE.InstancedBufferAttribute(agings, 1));

  const offColor = new THREE.Color(0x050506);
  const ledMat = createLowerBulletLedMaterial();
  const ledInst = new THREE.InstancedMesh(ledGeo, ledMat, totalLeds);
  let idx = 0;
  for (let w = 0; w < 4; w++) {
    const { wx0, wyTop } = windowOrigins[w];
    for (let r = 0; r < lowerRows; r++) {
      for (let c = 0; c < lowerCols; c++) {
        const cx = wx0 + (c + 0.5) * cw;
        const cy = wyTop - (r + 0.5) * ch;
        for (let s = 0; s < 3; s++) {
          dummy.position.set(cx + subOffsets[s][0], cy + subOffsets[s][1], 0.0075);
          dummy.scale.set(1, 1, 1);
          dummy.updateMatrix();
          ledInst.setMatrixAt(idx, dummy.matrix);
          ledInst.setColorAt(idx, offColor);
          idx++;
        }
      }
    }
  }
  ledInst.instanceMatrix.needsUpdate = true;
  if (ledInst.instanceColor) ledInst.instanceColor.needsUpdate = true;
  root.add(ledInst);

  // 4. 点灯セルの背面拡散グロー＋格子ルーバー内壁の照り返し（バウンス光）
  const glowGeo = new THREE.CircleGeometry(cw * 0.42, 12);
  const glowMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.40,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
  });
  const glowInst = new THREE.InstancedMesh(glowGeo, glowMat, totalCells);

  const bounceGeo = createLouverCavityBounceGeometry(cw, ch, louverDepth);
  const bounceMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.24,
    side: THREE.BackSide, // セル内側の4壁面のみを発光させる
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
  });
  const bounceInst = new THREE.InstancedMesh(bounceGeo, bounceMat, totalCells);

  const cellPositions = [];
  for (let w = 0; w < 4; w++) {
    const { wx0, wyTop } = windowOrigins[w];
    for (let r = 0; r < lowerRows; r++) {
      for (let c = 0; c < lowerCols; c++) {
        cellPositions.push([wx0 + (c + 0.5) * cw, wyTop - (r + 0.5) * ch, 0.0070]);
      }
    }
  }
  root.add(glowInst, bounceInst);

  // 夜間LED4窓の微細な湿気ハロー（昼間は visible = false で完全非表示）
  const lhCanvas = document.createElement("canvas");
  lhCanvas.width = 128;
  lhCanvas.height = 128;
  const lhCtx = lhCanvas.getContext("2d");
  const lhG = lhCtx.createRadialGradient(64, 64, 6, 64, 64, 62);
  lhG.addColorStop(0, "rgba(255,255,255,0.52)");
  lhG.addColorStop(0.52, "rgba(255,255,255,0.14)");
  lhG.addColorStop(1, "rgba(255,255,255,0.0)");
  lhCtx.fillStyle = lhG;
  lhCtx.fillRect(0, 0, 128, 128);
  const lhTex = new THREE.CanvasTexture(lhCanvas);

  const windowHalos = windowOrigins.map(({ wx0, wyTop }) => {
    const mat = new THREE.SpriteMaterial({
      map: lhTex,
      color: 0xff8c14,
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    });
    const sprite = new THREE.Sprite(mat);
    sprite.position.set(wx0 + lowerWinW / 2, wyTop - lowerWinH / 2, louverDepth + 0.045);
    sprite.scale.set(lowerWinW * 1.45, lowerWinH * 1.45, 1);
    sprite.visible = false;
    root.add(sprite);
    return { sprite, mat };
  });

  const redSub = [
    new THREE.Color(2.05, 0.14, 0.12),
    new THREE.Color(2.35, 0.20, 0.16),
    new THREE.Color(2.55, 0.30, 0.22),
  ];
  const amberSub = [
    new THREE.Color(2.45, 0.62, 0.05),
    new THREE.Color(1.30, 1.95, 0.18),
    new THREE.Color(2.55, 1.22, 0.12),
  ];
  const glowRed = new THREE.Color(1.45, 0.14, 0.11);
  const glowAmber = new THREE.Color(1.55, 0.72, 0.06);
  const bounceRed = new THREE.Color(0.95, 0.08, 0.06);
  const bounceAmber = new THREE.Color(1.05, 0.48, 0.04);
  const blackColor = new THREE.Color(0x000000);
  const tmpColor = new THREE.Color();

  function setWeathering(enabled) {
    ledMat.uniforms.uWeathered.value = enabled ? 1.0 : 0.0;
  }

  function setFrame(text4, colorMode, isNight) {
    const chars = Array.from((text4 || "    ").padEnd(4, " ")).slice(0, 4);
    const isOff = colorMode === "off";
    const isRed = colorMode === "red";
    const boost = isNight ? 1.32 : 1.10;
    ledMat.uniforms.uNight.value = isNight ? 1.0 : 0.0;
    glowMat.opacity = isNight ? 0.52 : 0.36;
    bounceMat.opacity = isNight ? 0.34 : 0.20;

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

            dummy.position.set(gx, gy, louverDepth * 0.42 + 0.006);
            dummy.scale.set(1, 1, 1);
            dummy.updateMatrix();
            bounceInst.setMatrixAt(cellIndex, dummy.matrix);
            tmpColor.copy(isRed ? bounceRed : bounceAmber).multiplyScalar(boost);
            bounceInst.setColorAt(cellIndex, tmpColor);
          } else {
            for (let s = 0; s < 3; s++) {
              ledInst.setColorAt(ledIndex++, offColor);
            }
            dummy.position.set(0, -100, 0);
            dummy.scale.set(0.0001, 0.0001, 0.0001);
            dummy.updateMatrix();
            glowInst.setMatrixAt(cellIndex, dummy.matrix);
            glowInst.setColorAt(cellIndex, blackColor);
            bounceInst.setMatrixAt(cellIndex, dummy.matrix);
            bounceInst.setColorAt(cellIndex, blackColor);
          }
          cellIndex++;
        }
      }
    }
    ledInst.instanceColor.needsUpdate = true;
    glowInst.instanceMatrix.needsUpdate = true;
    glowInst.instanceColor.needsUpdate = true;
    bounceInst.instanceMatrix.needsUpdate = true;
    bounceInst.instanceColor.needsUpdate = true;
    windowHalos.forEach(({ sprite, mat }, w) => {
      const show = !isOff && chars[w] !== " " && isNight;
      sprite.visible = show;
      mat.color.setHex(isRed ? 0xff2222 : 0xff8c14);
      mat.opacity = show ? 0.20 : 0.0;
    });
  }

  return { group: root, setFrame, setWeathering };
}
