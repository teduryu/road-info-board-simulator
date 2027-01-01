/**
 * 第3世代 横型TIB 上段「トンネル内」独立固定箱（6×5ドット・7素子砲弾型LEDクラスタ）
 * - RoundedBoxGeometryによるR面取り独立ボックス＋U字型保守用取っ手＋仕切り板4枚
 * - 砲弾型LEDの視野角指向性・消灯時の透明エポキシ反射カップ・素子ごとの微細輝度ムラをシェーダー再現
 */

import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { UPPER_GLYPHS } from "../../data/glyphs-15x13.js";
import { DIM, svgToX, svgToY, svgLen } from "../constants.js";
import { LED_CLUSTER_COLORS, LED_COLOR, LED_GLSL, ledSignal } from "../led-optics.js";
import { createLedDetail } from "../utils/optimize.js";

const CHARS = ["ト", "ン", "ネ", "ル", "内"];

function createGrabHandle(xStart, xEnd, yBase, zFront, mat) {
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
  const mesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 24, r, 10, false), mat);
  mesh.castShadow = true;
  return mesh;
}

function createUpperBulletLedMaterial() {
  return new THREE.ShaderMaterial({
    toneMapped: false,
    uniforms: {
      uColor: { value: new THREE.Color(0x000000) },
      uLit: { value: 0.0 },
      uNight: { value: 0.0 },
      uGain: { value: 1.0 },
    },
    vertexShader: `
      attribute float aJitter;
      varying vec3 vOwnColor;
      varying vec3 vNormalW;
      varying vec3 vViewDir;
      varying float vJitter;
      varying float vDist;

      void main() {
        vJitter = aJitter;
        vOwnColor = instanceColor;
        vec4 worldPos = modelMatrix * instanceMatrix * vec4(position, 1.0);
        mat3 normMat = mat3(modelMatrix) * mat3(instanceMatrix);
        vNormalW = normalize(normMat * normal);
        vDist = distance(cameraPosition, worldPos.xyz);
        vViewDir = normalize(cameraPosition - worldPos.xyz);
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      uniform float uLit;
      uniform float uNight;
      uniform float uGain;
      varying vec3 vOwnColor;
      varying vec3 vNormalW;
      varying vec3 vViewDir;
      varying float vJitter;
      varying float vDist;
      ${LED_GLSL}

      void main() {
        vec3 N = normalize(vNormalW);
        vec3 V = normalize(vViewDir);
        float ndv = clamp(dot(N, V), 0.0, 1.0);
        float fresnel = pow(1.0 - ndv, 3.0);

        // 消灯時：透明エポキシ樹脂ドーム＋中央の銀色反射カップの微細光沢
        float cup = smoothstep(0.68, 0.96, ndv);
        vec3 offCol = mix(vec3(0.055, 0.052, 0.058), vec3(0.28, 0.29, 0.32), cup * 0.65);
        offCol += vec3(0.22, 0.24, 0.28) * fresnel * 0.8;

        if (uLit < 0.5) {
          gl_FragColor = vec4(offCol * ledUnlitAmbient(uNight), 1.0);
          return;
        }

        // 点灯時：砲弾型LEDの視野角指向性（色は保ったまま正面ほど強い）
        float jitterGain = 1.0 + vJitter * 0.14;
        gl_FragColor = vec4(ledEmission(ledBlend(vOwnColor, uColor, vDist), ndv, uGain * jitterGain * ledDistanceGain(vDist, uNight)), 1.0);
      }
    `,
  });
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

  // 1. 独立突出ボックス外枠（RoundedBoxGeometryでR面取り）
  const boxMesh = new THREE.Mesh(
    new RoundedBoxGeometry(upperBoxW, upperBoxH, upperBoxDepth, 3, 0.003),
    mats.upperBox
  );
  boxMesh.position.set(upperBoxCenterX, upperBoxCenterY, upperBoxDepth / 2);
  boxMesh.castShadow = true;
  boxMesh.receiveShadow = true;
  root.add(boxMesh);

  // 下部水切りバー
  const bottomBar = new THREE.Mesh(
    new RoundedBoxGeometry(upperBoxW + 0.026, 0.018, upperBoxDepth + 0.008, 2, 0.002),
    mats.darkMetal
  );
  bottomBar.position.set(upperBoxCenterX, svgToY(253.5), upperBoxDepth / 2 + 0.002);
  root.add(bottomBar);

  // 左右U字型 保守用取っ手
  root.add(createGrabHandle(svgToX(426), svgToX(508), svgToY(254), upperBoxDepth, mats.darkMetal));
  root.add(createGrabHandle(svgToX(872), svgToX(954), svgToY(254), upperBoxDepth, mats.darkMetal));

  // ボックス下端のステンレス丸頭ボルト 3本＋直下の錆汁デカール
  const boltGeo = new THREE.SphereGeometry(0.009, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55).rotateX(Math.PI / 2);
  const uRustGeo = new THREE.PlaneGeometry(0.022, 0.055);
  [458, 690, 922].forEach((sx) => {
    const bx = svgToX(sx);
    const by = svgToY(239);
    const b = new THREE.Mesh(boltGeo, mats.stainless);
    b.position.set(bx, by, upperBoxDepth + 0.001);
    root.add(b);
    const rs = new THREE.Mesh(uRustGeo, mats.rustStreak);
    rs.position.set(bx, by - 0.028, upperBoxDepth + 0.0012);
    root.add(rs);
  });

  // 2. 凹み表示窓バックプレート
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

  // 3. 文字間仕切り板 4枚
  const charBoxW = (upperInnerW - upperDivW * 4) / 5;
  const pitchX = (charBoxW - svgLen(10)) / 5;
  const pitchY = (upperInnerH - svgLen(10)) / 6;
  const dotSize = Math.min(pitchX, pitchY) * 0.94;

  for (let i = 0; i < 4; i++) {
    const dx0 = upperInnerX0 + i * (charBoxW + upperDivW) + charBoxW;
    const divPlate = new THREE.Mesh(
      new RoundedBoxGeometry(upperDivW - 0.003, upperInnerH - 0.004, 0.012, 2, 0.0015),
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

  // 4. 6×5固定LEDソケット & 7素子六角砲弾型LEDクラスタ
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

  const socketGeo = new RoundedBoxGeometry(dotSize, dotSize, 0.008, 1, 0.0015);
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

  const ringR = dotSize * 0.255;
  const rLed = dotSize * 0.168;
  const hexOffsets = [[0, 0]];
  for (let k = 0; k < 6; k++) {
    const ang = ((k * 60 + 30) * Math.PI) / 180;
    hexOffsets.push([ringR * Math.cos(ang), ringR * Math.sin(ang)]);
  }

  const ledGeo = new THREE.SphereGeometry(rLed, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.65);
  ledGeo.rotateX(Math.PI / 2);

  // 素子ごとの決定論的輝度ムラ属性（±8%相当）
  const totalLeds = dotCenters.length * 7;
  const jitters = new Float32Array(totalLeds);
  let seed = 7331;
  for (let i = 0; i < totalLeds; i++) {
    seed = (seed * 16807) % 2147483647;
    jitters[i] = ((seed - 1) / 2147483646) * 2.0 - 1.0;
  }
  ledGeo.setAttribute("aJitter", new THREE.InstancedBufferAttribute(jitters, 1));

  const ledMat = createUpperBulletLedMaterial();
  const ledInst = new THREE.InstancedMesh(ledGeo, ledMat, totalLeds);
  let ledIdx = 0;
  /** 7つの粒の色を、橙なら赤と黄緑に分けて塗る */
  const paintLeds = (colorKey) => {
    const colors = LED_CLUSTER_COLORS[colorKey];
    for (let i = 0; i < totalLeds; i++) ledInst.setColorAt(i, colors[i % 7]);
    ledInst.instanceColor.needsUpdate = true;
  };
  paintLeds("red");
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

  // 夜間LED盤面周辺の微細な湿気ハロー（昼間は visible = false で完全非表示）
  const haloCanvas = document.createElement("canvas");
  haloCanvas.width = 128;
  haloCanvas.height = 64;
  const hctx = haloCanvas.getContext("2d");
  const hg = hctx.createRadialGradient(64, 32, 4, 64, 32, 62);
  hg.addColorStop(0, "rgba(255,255,255,0.58)");
  hg.addColorStop(0.5, "rgba(255,255,255,0.16)");
  hg.addColorStop(1, "rgba(255,255,255,0.0)");
  hctx.fillStyle = hg;
  hctx.fillRect(0, 0, 128, 64);
  const upperHaloMat = new THREE.SpriteMaterial({
    map: new THREE.CanvasTexture(haloCanvas),
    color: 0xff8c18,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
  });
  const upperHalo = new THREE.Sprite(upperHaloMat);
  upperHalo.position.set(upperBoxCenterX, upperBoxCenterY, upperBoxDepth + 0.04);
  upperHalo.scale.set(upperInnerW * 1.2, upperInnerH * 2.0, 1);
  upperHalo.visible = false;
  root.add(upperHalo);

  let painted = "red";
  function setState(colorMode, isNight) {
    if (colorMode !== "off" && colorMode !== painted) {
      painted = colorMode;
      paintLeds(colorMode);
    }
    ledMat.uniforms.uNight.value = isNight ? 1.0 : 0.0;
    if (colorMode === "off") {
      ledMat.uniforms.uLit.value = 0.0;
      ledMat.uniforms.uColor.value.setRGB(0, 0, 0);
      upperHalo.visible = false;
      upperHaloMat.opacity = 0.0;
    } else if (colorMode === "red") {
      ledMat.uniforms.uLit.value = 1.0;
      ledMat.uniforms.uColor.value.copy(LED_COLOR.red);
      ledMat.uniforms.uGain.value = ledSignal("red", isNight);
      upperHalo.visible = isNight;
      upperHaloMat.color.setHex(0xff2222);
      upperHaloMat.opacity = isNight ? 0.09 : 0.0;
    } else {
      ledMat.uniforms.uLit.value = 1.0;
      ledMat.uniforms.uColor.value.copy(LED_COLOR.amber);
      ledMat.uniforms.uGain.value = ledSignal("amber", isNight);
      upperHalo.visible = isNight;
      upperHaloMat.color.setHex(0xff8c14);
      upperHaloMat.opacity = isNight ? 0.09 : 0.0;
    }
  }

  const faceCenter = new THREE.Vector3(upperBoxCenterX, upperBoxCenterY, 0);
  return { group: root, setState, updateDetail: createLedDetail(ledInst, rLed, faceCenter) };
}
