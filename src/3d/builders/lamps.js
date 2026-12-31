/**
 * 第3世代 横型TIB 白熱電球式点滅灯（光学擬似屈折シェーダー搭載）
 * - 左・黄：34本縦プリズムリブによるフィラメント光の水平帯状拡散・コースティクス
 * - 右・赤：12段同心円フレネルリングによる同心円状ルビー発光・コースティクス
 * - 放物面アルミ反射鏡・白熱電球・熱慣性点滅（80回/分）・夜間湿気ハロー
 */

import * as THREE from "three";
import { DIM } from "../constants.js";
import { LAMP_NIGHT_SIGNAL } from "../led-optics.js";

function createParabolicReflectorGeometry(radius, depth) {
  const pts = [];
  const steps = 18;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const r = 0.018 + (radius - 0.018) * t;
    const z = -depth * (1 - t * t);
    pts.push(new THREE.Vector2(r, z));
  }
  const geo = new THREE.LatheGeometry(pts, 40);
  geo.rotateX(Math.PI / 2);
  return geo;
}

/**
 * 夜間・点滅時の大気散乱ハロー用ラジアルグラデーションテクスチャ
 */
function createHaloTexture(hexColor) {
  const size = 128;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  const c = new THREE.Color(hexColor);
  const r = Math.round(c.r * 255);
  const g = Math.round(c.g * 255);
  const b = Math.round(c.b * 255);
  const grad = ctx.createRadialGradient(size / 2, size / 2, 2, size / 2, size / 2, size / 2);
  grad.addColorStop(0.0, `rgba(${r},${g},${b},0.85)`);
  grad.addColorStop(0.28, `rgba(${r},${g},${b},0.36)`);
  grad.addColorStop(0.65, `rgba(${r},${g},${b},0.08)`);
  grad.addColorStop(1.0, `rgba(${r},${g},${b},0.0)`);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * 点滅灯ガラスレンズ用 光学擬似屈折カスタムシェーダー
 * - isYellow=true : 縦プリズムリブ（34本）が背後フィラメントを横帯状に光学拡散
 * - isYellow=false: 同心円フレネル（12リング）が背後フィラメントを同心リング状に集光拡散
 */
function createOpticalLensMaterial(isYellow) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    toneMapped: false,
    uniforms: {
      uLevel: { value: 0.0 },
      uNight: { value: 0.0 },
      uIsYellow: { value: isYellow ? 1.0 : 0.0 },
      uGlassR: { value: DIM.lampGlassR },
    },
    vertexShader: `
      varying vec3 vLocalPos;
      varying vec3 vWorldNormal;
      varying vec3 vViewDir;

      void main() {
        vLocalPos = position;
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorldNormal = normalize(mat3(modelMatrix) * normal);
        vViewDir = normalize(cameraPosition - worldPos.xyz);
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: `
      uniform float uLevel;
      uniform float uNight;
      uniform float uIsYellow;
      uniform float uGlassR;

      varying vec3 vLocalPos;
      varying vec3 vWorldNormal;
      varying vec3 vViewDir;

      void main() {
        vec2 p = vLocalPos.xy / max(uGlassR, 0.001);
        float r = length(p);
        vec3 N = normalize(vWorldNormal);
        vec3 V = normalize(vViewDir);
        float ndv = clamp(dot(N, V), 0.0, 1.0);
        float fresnel = pow(1.0 - ndv, 3.0);

        // 背後フィラメント位置（わずかに下寄り）＋視差オフセット
        vec2 parallax = -V.xy * 0.16;
        vec2 filPos = vec2(0.0, -0.10) + parallax;
        vec2 dFil = p - filPos;

        vec3 glassBase;
        vec3 litColor;
        float opticalPattern = 0.0;
        vec3 perturbedN = N;

        if (uIsYellow > 0.5) {
          // 縦プリズムリブ（34本）: 水平方向に周期的な屈折角変化
          float flutePhase = p.x * 34.0 * 3.14159265;
          float fluteSlope = cos(flutePhase);
          float fluteRidge = 0.5 + 0.5 * sin(flutePhase);
          perturbedN = normalize(N + vec3(fluteSlope * 0.32, 0.0, 0.0));

          // 縦プリズムは中央フィラメント光を水平方向に引き伸ばし、各リブの稜線でコースティクスを作る
          float horizBand = exp(-pow(dFil.y * 2.1, 2.0)) * exp(-pow(dFil.x * 0.95, 2.0));
          float coreHot = exp(-dot(dFil, dFil) * 4.8);
          float ribCaustic = mix(0.62, 1.48, pow(fluteRidge, 1.6));
          opticalPattern = (horizBand * 0.85 + coreHot * 0.95) * ribCaustic;

          glassBase = mix(vec3(0.48, 0.26, 0.02), vec3(0.24, 0.11, 0.006), smoothstep(0.3, 1.0, r));
          glassBase *= mix(0.85, 1.15, fluteRidge);
          litColor = mix(vec3(1.7, 0.62, 0.0), vec3(2.6, 1.45, 0.28), clamp(coreHot * 1.15, 0.0, 1.0));
        } else {
          // 同心円フレネルリング（12段）: 鋸歯状の段差による同心円集光
          float ringCoord = r * 12.0;
          float saw = fract(ringCoord);
          float ringSharp = smoothstep(0.05, 0.25, saw) * (1.0 - smoothstep(0.82, 0.98, saw));
          float ringSlope = (saw - 0.5) * 0.55;
          vec2 radDir = r > 0.001 ? p / r : vec2(0.0, 1.0);
          perturbedN = normalize(N + vec3(radDir * ringSlope, 0.0));

          float radialGlow = exp(-dot(dFil, dFil) * 2.1);
          float coreHot = exp(-dot(dFil, dFil) * 5.2);
          float causticRings = mix(0.58, 1.45, ringSharp) * (0.72 + 0.28 * cos(ringCoord * 6.28318));
          opticalPattern = (radialGlow * 0.82 + coreHot * 1.05) * causticRings;

          glassBase = mix(vec3(0.42, 0.03, 0.04), vec3(0.16, 0.008, 0.015), smoothstep(0.35, 1.0, r));
          glassBase *= mix(0.82, 1.16, ringSharp);
          litColor = mix(vec3(1.7, 0.02, 0.01), vec3(2.8, 0.42, 0.24), clamp(coreHot * 1.05, 0.0, 1.0));
        }

        // 環境光・太陽光スペキュラ反射（ガラス表面のクリアコート感）
        vec3 L1 = normalize(vec3(0.45, 0.72, 0.52));
        vec3 H1 = normalize(L1 + V);
        float spec = pow(max(dot(perturbedN, H1), 0.0), 48.0) * mix(0.75, 0.22, uNight);
        float skyRefl = fresnel * mix(0.30, 0.10, uNight);

        // 消灯時のガラス透過＋反射、点灯時の白熱光コースティクス合成
        float dimming = mix(1.05, ${LAMP_NIGHT_SIGNAL.toFixed(2)}, uNight); // 夜は表示部と一緒に減光
        vec3 ambientTerm = glassBase * mix(1.15, 0.28, uNight);
        vec3 emissionTerm = litColor * opticalPattern * uLevel * dimming;
        vec3 specTerm = vec3(1.0, 0.98, 0.95) * (spec + skyRefl * 0.40);

        // 外周のベゼル影（縁の暗み）
        float edgeDark = 1.0 - smoothstep(0.84, 1.02, r) * 0.55;
        vec3 finalCol = (ambientTerm + emissionTerm) * edgeDark + specTerm;

        // 消灯時は内部の放物面反射鏡が透けて見える半透明ガラス、点灯時は明るく発光
        float alpha = clamp(mix(0.72, 0.94, uLevel) + fresnel * 0.20, 0.0, 0.98);
        gl_FragColor = vec4(finalCol, alpha);
      }
    `,
  });
}

function buildSingleLamp({ x, y, isYellow, mats }) {
  const group = new THREE.Group();
  group.name = isYellow ? "Lamp_Yellow_Left" : "Lamp_Red_Right";
  group.position.set(x, y, 0);

  const { lampBezelR, lampRubberR, lampGlassR } = DIM;

  // 1. 鋳造アルミ外枠ベゼル
  const bezelGeo = new THREE.TorusGeometry(
    (lampBezelR + lampRubberR) / 2,
    (lampBezelR - lampRubberR) / 2 + 0.005,
    16,
    56
  );
  const bezel = new THREE.Mesh(bezelGeo, mats.shell);
  bezel.position.z = 0.010;
  bezel.castShadow = true;
  bezel.receiveShadow = true;
  group.add(bezel);

  // ベゼル固定ビス 4本
  const screwGeo = new THREE.CylinderGeometry(0.004, 0.004, 0.006, 10).rotateX(Math.PI / 2);
  for (let k = 0; k < 4; k++) {
    const ang = (k * Math.PI) / 2 + Math.PI / 4;
    const screw = new THREE.Mesh(screwGeo, mats.stainless);
    screw.position.set(
      Math.cos(ang) * (lampBezelR - 0.005),
      Math.sin(ang) * (lampBezelR - 0.005),
      0.018
    );
    group.add(screw);
  }

  // 2. 防水ゴムパッキンリング
  const gasket = new THREE.Mesh(
    new THREE.TorusGeometry(lampRubberR - 0.002, 0.005, 12, 56),
    mats.rubber
  );
  gasket.position.z = 0.009;
  group.add(gasket);

  // 3. 放物面アルミ蒸着反射鏡
  const reflector = new THREE.Mesh(
    createParabolicReflectorGeometry(lampGlassR * 0.96, 0.092),
    mats.reflector
  );
  reflector.position.z = 0.002;
  group.add(reflector);

  // 4. 白熱電球ソケット＋ガラス球＋発光フィラメントコア
  const socket = new THREE.Mesh(
    new THREE.CylinderGeometry(0.016, 0.018, 0.028, 16).rotateX(Math.PI / 2),
    mats.galvanized
  );
  socket.position.set(0, -0.012, -0.078);
  group.add(socket);

  const filamentMat = new THREE.MeshBasicMaterial({
    color: isYellow ? 0xfff6d4 : 0xffd4d4,
    transparent: true,
    opacity: 0.14,
    toneMapped: false,
  });
  const filamentBulb = new THREE.Mesh(new THREE.SphereGeometry(0.022, 18, 14), filamentMat);
  filamentBulb.position.set(0, -0.014, -0.048);
  group.add(filamentBulb);

  // 5. 光学擬似屈折ドームガラスレンズ（縦プリズム / 同心円フレネル）
  const lensGeo = new THREE.SphereGeometry(
    lampGlassR,
    56,
    28,
    0,
    Math.PI * 2,
    0,
    Math.PI * 0.38
  );
  lensGeo.rotateX(Math.PI / 2);
  lensGeo.scale(1, 1, 0.42);
  const lensMat = createOpticalLensMaterial(isYellow);
  const lens = new THREE.Mesh(lensGeo, lensMat);
  lens.position.z = -0.012;
  group.add(lens);

  // 6. 大気散乱ソフトハロースプライト（夜間点滅時のみ表示）
  const haloMat = new THREE.SpriteMaterial({
    map: createHaloTexture(isYellow ? 0xffae1a : 0xff1e2a),
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
  });
  const halo = new THREE.Sprite(haloMat);
  halo.position.set(0, 0, 0.055);
  halo.scale.set(0.42, 0.42, 1.0);
  halo.visible = false;
  group.add(halo);

  // 7. 動的ポイントライト（筐体・バイザー内面への照り返し）
  const light = new THREE.PointLight(
    isYellow ? 0xffaa18 : 0xff1e2a,
    0,
    2.6,
    2.0
  );
  light.position.set(0, 0, 0.15);
  group.add(light);

  return {
    group,
    lensMat,
    filamentMat,
    halo,
    haloMat,
    light,
    level: 0,
  };
}

export function buildLamps(mats) {
  const root = new THREE.Group();
  root.name = "TIB_Flashing_Lamps";

  const yellow = buildSingleLamp({
    x: DIM.lampYellowX,
    y: DIM.lampY,
    isYellow: true,
    mats,
  });
  const red = buildSingleLamp({
    x: DIM.lampRedX,
    y: DIM.lampY,
    isYellow: false,
    mats,
  });

  root.add(yellow.group, red.group);

  /**
   * 白熱電球の熱慣性（立ち上がり速め・残光やや長め）を反映した毎フレーム更新
   */
  let lastNight = null;
  function update(dt, { yellowTarget, redTarget, isNight }) {
    let changed = lastNight !== isNight;
    lastNight = isNight;

    const updateOne = (lamp, target) => {
      const prev = lamp.level;
      const rate = target > lamp.level ? 24.0 : 12.0;
      lamp.level += (target - lamp.level) * Math.min(1, dt * rate);
      if (Math.abs(target - lamp.level) < 0.004) lamp.level = target;

      if (lamp.level !== prev || changed) {
        changed = true;
        const v = lamp.level;
        lamp.lensMat.uniforms.uLevel.value = v;
        lamp.lensMat.uniforms.uNight.value = isNight ? 1.0 : 0.0;
        lamp.filamentMat.opacity = 0.12 + v * 0.88;
        const haloOp = isNight ? v * 0.14 : 0.0;
        lamp.halo.visible = haloOp > 0.005;
        lamp.haloMat.opacity = haloOp;
        lamp.light.intensity = v * (isNight ? 0.6 : 0.55);
      }
    };

    updateOne(yellow, yellowTarget ? 1 : 0);
    updateOne(red, redTarget ? 1 : 0);
    return changed;
  }

  return { group: root, update };
}
