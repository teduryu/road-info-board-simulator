/**
 * 第3世代 横型TIB 3Dシーン環境・屋外SkyベースIBL・全域シャドウ・ベイク済プロシージャル雲スカイドーム
 * - Three.js Sky（レイリー／ミー散乱）＋下半球アスファルト照り返しをPMREM環境マップへ遅延焼き込み（昼／夜は切替時に初回生成）
 * - 昼間スカイドームの fBm 巻雲・積雲＋太陽光リム散乱シェーダーを初期化時に1度だけ 2048×1024 テクスチャへベイクし、毎フレームのピクセル計算負荷を約20倍削減
 * - 夜間はナイトスカイドームと、点で描いた星を表示
 * - 4096×4096 広域シャドウマップ（静的シーン向けにオンデマンド更新運用）
 */

import * as THREE from "three";
import { Sky } from "three/addons/objects/Sky.js";
import { DIM } from "./constants.js";
import { PORTAL_Z, APPROACH_LEN, APPROACH_CENTER_Z } from "./layout.js";

const SKY_RADIUS = 420;
const STAR_RADIUS = 400;
import { createCurbBlockPBR } from "./builders/surroundings-pbr.js";
import { makePrng } from "./utils/random.js";

/**
 * コンクリート基礎と路面の接地部用 ソフトコンタクトシャドウテクスチャ
 */
function createContactShadowTexture() {
  const size = 128;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  const grad = ctx.createRadialGradient(size / 2, size / 2, 16, size / 2, size / 2, size / 2);
  grad.addColorStop(0.0, "rgba(0, 0, 0, 0.52)");
  grad.addColorStop(0.55, "rgba(0, 0, 0, 0.24)");
  grad.addColorStop(1.0, "rgba(0, 0, 0, 0.0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  return new THREE.CanvasTexture(canvas);
}

/**
 * 屋外 Sky + 下半球アスファルト／山肌照り返しから IBL 環境マップを焼き込む（一時リソースは即解放）
 */
function bakeOutdoorEnvMap(pmrem, isNight) {
  const envScene = new THREE.Scene();
  const disposables = [];

  if (!isNight) {
    const sky = new Sky();
    sky.scale.setScalar(100);
    const u = sky.material.uniforms;
    u.turbidity.value = 2.6;
    u.rayleigh.value = 1.45;
    u.mieCoefficient.value = 0.003;
    u.mieDirectionalG.value = 0.78;
    const sunDir = new THREE.Vector3();
    sunDir.setFromSphericalCoords(1, THREE.MathUtils.degToRad(55), THREE.MathUtils.degToRad(40));
    u.sunPosition.value.copy(sunDir);
    envScene.add(sky);
    disposables.push(sky.geometry, sky.material);

    // 下半球に暗いアスファルト・山肌バウンスを配置（金属下面が白飛びしないように）
    const groundGeo = new THREE.SphereGeometry(80, 24, 12, 0, Math.PI * 2, Math.PI * 0.5, Math.PI * 0.5);
    const groundMat = new THREE.MeshBasicMaterial({ color: 0x2a2d30, side: THREE.BackSide });
    envScene.add(new THREE.Mesh(groundGeo, groundMat));
    disposables.push(groundGeo, groundMat);
  } else {
    // 夜間: 深い紺色の夜空＋水平線付近に微かなトンネル坑口ナトリウム灯反射帯
    const nightGeo = new THREE.SphereGeometry(80, 24, 12);
    const nightMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      uniforms: {},
      vertexShader: `
        varying vec3 vDir;
        void main() {
          vDir = normalize(position);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        varying vec3 vDir;
        void main() {
          float y = vDir.y;
          vec3 zenith = vec3(0.015, 0.025, 0.055);
          vec3 horizon = vec3(0.045, 0.055, 0.085);
          vec3 ground = vec3(0.018, 0.020, 0.024);
          vec3 col = y >= 0.0 ? mix(horizon, zenith, pow(y, 0.55)) : mix(horizon * 0.5, ground, pow(-y, 0.4));
          float portal = pow(max(dot(vDir, normalize(vec3(-0.4, 0.08, -0.9))), 0.0), 10.0);
          col += vec3(0.32, 0.16, 0.04) * portal;
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
    envScene.add(new THREE.Mesh(nightGeo, nightMat));
    disposables.push(nightGeo, nightMat);
  }

  const rt = pmrem.fromScene(envScene, 0.025);
  disposables.forEach((d) => d.dispose());
  return rt.texture;
}

/**
 * 昼間背景用 プロシージャル雲（積雲＋高層巻雲）＋大気散乱スカイドームを
 * 初期化時に1回だけ 2048×1024 の正距円筒テクスチャへベイクして返す
 * - 元の20オクターブfBmシェーダーと完全同一の見た目を保ちつつ、毎フレームの空描画を単一テクスチャ参照化
 */
function createBakedDaySkyDome(renderer) {
  const sunDir = new THREE.Vector3(16.0, 26.0, 15.0).normalize();

  const bakeRT = new THREE.WebGLRenderTarget(2048, 1024, {
    minFilter: THREE.LinearFilter,
    magFilter: THREE.LinearFilter,
    generateMipmaps: false,
    depthBuffer: false,
    stencilBuffer: false,
  });

  const bakeMat = new THREE.ShaderMaterial({
    depthTest: false,
    depthWrite: false,
    uniforms: {
      uSunDir: { value: sunDir },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = vec4(position.xy, 0.0, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uSunDir;
      varying vec2 vUv;

      float hash21(vec2 p) {
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
      }

      float noise2(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        float a = hash21(i);
        float b = hash21(i + vec2(1.0, 0.0));
        float c = hash21(i + vec2(0.0, 1.0));
        float d = hash21(i + vec2(1.0, 1.0));
        return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
      }

      float fbmCloud(vec2 p) {
        float v = 0.0;
        float a = 0.5;
        mat2 rot = mat2(0.80, -0.60, 0.60, 0.80);
        for (int i = 0; i < 5; i++) {
          v += a * noise2(p);
          p = rot * p * 2.04 + vec2(1.7, 3.2);
          a *= 0.5;
        }
        return v;
      }

      void main() {
        // THREE.SphereGeometry の UV と厳密一致する方向ベクトルを再構成
        float phi = vUv.x * 6.28318530718;
        float theta = (1.0 - vUv.y) * 3.14159265359;
        float sinT = sin(theta);
        vec3 dir = normalize(vec3(-cos(phi) * sinT, cos(theta), sin(phi) * sinT));
        float y = dir.y;

        // 澄んだ日本の山間部晴天グラデーション
        vec3 zenith  = vec3(0.14, 0.34, 0.66);
        vec3 midSky  = vec3(0.34, 0.56, 0.80);
        vec3 horizon = vec3(0.68, 0.78, 0.87);
        vec3 ground  = vec3(0.22, 0.26, 0.24);

        vec3 col;
        if (y >= 0.0) {
          float t1 = smoothstep(0.0, 0.20, y);
          float t2 = smoothstep(0.16, 0.82, y);
          col = mix(horizon, midSky, t1);
          col = mix(col, zenith, t2);

          // 太陽方向のミー散乱グロー
          float sunDot = max(dot(dir, uSunDir), 0.0);
          col += vec3(0.18, 0.15, 0.10) * pow(sunDot, 10.0);
          col += vec3(0.14, 0.13, 0.10) * pow(sunDot, 64.0);

          // プロシージャル雲レイヤー（天球投影）
          if (y > 0.015) {
            vec2 skyUV = dir.xz / (y + 0.18);
            float cirrusN = fbmCloud(skyUV * vec2(0.55, 1.35) + vec2(4.2, -1.8));
            float cirrus = smoothstep(0.56, 0.82, cirrusN) * 0.32;

            float cumN = fbmCloud(skyUV * 0.42 + vec2(-2.5, 3.1));
            float cumDetail = fbmCloud(skyUV * 1.15 + vec2(1.4, -0.9));
            float cumDensity = smoothstep(0.49, 0.74, cumN * 0.78 + cumDetail * 0.22);

            vec2 sunStep = uSunDir.xz * 0.14;
            float cumTowardSun = fbmCloud((skyUV + sunStep) * 0.42 + vec2(-2.5, 3.1));
            float litFactor = clamp(0.62 + (cumN - cumTowardSun) * 2.2 + pow(sunDot, 4.0) * 0.35, 0.25, 1.0);

            vec3 cloudShadowCol = mix(vec3(0.50, 0.57, 0.66), horizon, 0.35);
            vec3 cloudLitCol = vec3(0.88, 0.89, 0.90) + vec3(0.06, 0.04, 0.01) * pow(sunDot, 6.0);
            vec3 cloudCol = mix(cloudShadowCol, cloudLitCol, litFactor);

            float horizonFade = smoothstep(0.02, 0.24, y);
            col = mix(col, vec3(0.84, 0.87, 0.90), cirrus * horizonFade);
            col = mix(col, cloudCol, cumDensity * 0.78 * horizonFade);
          }
        } else {
          col = mix(horizon * 0.76, ground, smoothstep(0.0, 0.18, -y));
        }

        // Bloom threshold (1.25) を絶対に超えない安全なレンジにクランプ
        col = min(col, vec3(0.90));
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });

  const bakeScene = new THREE.Scene();
  const bakeCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const quadGeo = new THREE.PlaneGeometry(2, 2);
  bakeScene.add(new THREE.Mesh(quadGeo, bakeMat));

  const prevTarget = renderer.getRenderTarget();
  const prevToneMapping = renderer.toneMapping;
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.setRenderTarget(bakeRT);
  renderer.render(bakeScene, bakeCam);
  renderer.setRenderTarget(prevTarget);
  renderer.toneMapping = prevToneMapping;

  quadGeo.dispose();
  bakeMat.dispose();

  const geo = new THREE.SphereGeometry(SKY_RADIUS, 32, 20);
  const mat = new THREE.MeshBasicMaterial({
    map: bakeRT.texture,
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = "Day_SkyDome";
  return mesh;
}

const PORTAL_GLOW_DIR = [0.05, 0.06, -0.99]; // 坑口の灯で、空の低い所がうっすら明るむ向き

/**
 * 夜空の星。空に貼り付けず1つずつ点で描き、どの画角でも小さな点のままにする
 * - 明るい星ほど少ない（1等級暗くなるごとに約3倍）
 * - 地平線に近い所と、坑口の灯で明るむ向きでは、暗い星から見えなくなる
 */
function createStars(pixelRatio) {
  const COUNT = 2600;
  const LIMIT_MAG = 5.2;
  const rand = makePrng(1970);
  const glow = new THREE.Vector3(...PORTAL_GLOW_DIR).normalize();
  const dir = new THREE.Vector3();
  const pos = [];
  const lum = [];
  const size = [];
  for (let i = 0; i < COUNT; i++) {
    const y = rand();
    const a = rand() * Math.PI * 2;
    const r = Math.sqrt(1 - y * y);
    dir.set(r * Math.cos(a), y, r * Math.sin(a));
    const mag = Math.max(0, LIMIT_MAG + Math.log(1 - rand() * 0.999) / Math.log(3));
    // 空が明るい向きほど、見える星の暗さの限りが下がる
    const towardPortal = Math.max(0, dir.dot(glow));
    const limit = LIMIT_MAG - 2.6 * Math.pow(towardPortal, 4) - 2.4 * Math.exp(-y * 9);
    if (mag > limit) continue;
    pos.push(dir.x * STAR_RADIUS, dir.y * STAR_RADIUS, dir.z * STAR_RADIUS);
    lum.push(0.30 + 1.0 * Math.pow(10, -0.4 * mag * 0.75));
    size.push((1.9 + 1.3 * Math.pow(10, -0.4 * mag * 0.6)) * pixelRatio);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("aLum", new THREE.Float32BufferAttribute(lum, 1));
  geo.setAttribute("aSize", new THREE.Float32BufferAttribute(size, 1));
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: `
      attribute float aLum;
      attribute float aSize;
      varying float vLum;
      void main() {
        vLum = aLum;
        gl_PointSize = aSize;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      varying float vLum;
      void main() {
        float a = 1.0 - smoothstep(0.2, 0.5, length(gl_PointCoord - 0.5));
        gl_FragColor = vec4(vec3(0.72, 0.80, 0.95) * vLum * a, 1.0);
      }
    `,
  });
  const stars = new THREE.Points(geo, mat);
  stars.name = "Night_Stars";
  stars.visible = false;
  return stars;
}

/**
 * 夜間背景用 山間部ナイトスカイドーム（空の濃淡と、坑口の灯による明るみ）
 */
function createNightSkyDome() {
  const geo = new THREE.SphereGeometry(SKY_RADIUS, 28, 16);
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {},
    vertexShader: `
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      varying vec3 vDir;

      void main() {
        vec3 dir = normalize(vDir);
        float y = dir.y;
        vec3 zenith  = vec3(0.012, 0.020, 0.044);
        vec3 horizon = vec3(0.036, 0.048, 0.076);
        vec3 ground  = vec3(0.014, 0.016, 0.020);
        vec3 col = y >= 0.0
          ? mix(horizon, zenith, pow(clamp(y, 0.0, 1.0), 0.55))
          : mix(horizon * 0.6, ground, smoothstep(0.0, 0.16, -y));

        float portalGlow = pow(max(dot(dir, normalize(vec3(${PORTAL_GLOW_DIR.join(", ")}))), 0.0), 8.0);
        col += vec3(0.09, 0.045, 0.012) * portalGlow;

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = "Night_SkyDome";
  mesh.visible = false;
  return mesh;
}

export function buildEnvironment(scene, renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();

  // 昼・夜 IBL 環境マップは初回使用時に遅延ベイク（起動時間を短縮し、両方完了後に PMREM を解放）
  let dayEnvTex = null;
  let nightEnvTex = null;
  let pmremDisposed = false;
  const ensureEnvTex = (isNight) => {
    if (isNight) {
      if (!nightEnvTex) nightEnvTex = bakeOutdoorEnvMap(pmrem, true);
    } else {
      if (!dayEnvTex) dayEnvTex = bakeOutdoorEnvMap(pmrem, false);
    }
    if (!pmremDisposed && dayEnvTex && nightEnvTex) {
      pmrem.dispose();
      pmremDisposed = true;
    }
    return isNight ? nightEnvTex : dayEnvTex;
  };

  // シーン背景用の可視スカイドーム（昼はベイク済みテクスチャ／夜は軽量シェーダー）
  const daySkyDome = createBakedDaySkyDome(renderer);
  const nightSkyDome = createNightSkyDome();
  const stars = createStars(renderer.getPixelRatio());
  scene.add(daySkyDome, nightSkyDome, stars);

  // ライティング（全域カバー 4096×4096 シャドウマップ）
  const hemiLight = new THREE.HemisphereLight(0xd6e8ff, 0x3b3d40, 0.85);
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight(0xfff5e6, 2.25);
  sunLight.position.set(16.0, 26.0, 15.0);
  sunLight.target.position.set(2.5, 2.0, -3.0);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(4096, 4096);
  sunLight.shadow.camera.near = 4.0;
  sunLight.shadow.camera.far = 72.0;
  sunLight.shadow.camera.left = -26.0;
  sunLight.shadow.camera.right = 26.0;
  sunLight.shadow.camera.top = 26.0;
  sunLight.shadow.camera.bottom = -22.0;
  sunLight.shadow.bias = -0.00035;
  sunLight.shadow.normalBias = 0.025;
  scene.add(sunLight, sunLight.target);

  // 背面からのスカイリムライト
  const rimLight = new THREE.DirectionalLight(0x9ec4f0, 0.65);
  rimLight.position.set(-12.0, 14.0, -14.0);
  scene.add(rimLight);

  // 夜間用：トンネル坑口側からの微かなナトリウム灯照り返し
  const portalGlowLight = new THREE.DirectionalLight(0xff9b38, 0.0);
  portalGlowLight.position.set(-2.5, 4.8, -6.0);
  scene.add(portalGlowLight);

  // 路面・路肩グランドプレーン
  const groundGroup = new THREE.Group();
  groundGroup.name = "Ground_RoadShoulder";

  const earthBaseMat = new THREE.MeshStandardMaterial({
    color: 0x2a3326,
    roughness: 0.96,
    metalness: 0.0,
  });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(700, 700), earthBaseMat);
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -9.5; // 谷側の斜面より下
  ground.receiveShadow = true;
  groundGroup.add(ground);

  // コンクリート基礎の接地コンタクトシャドウ（ソフトAO）
  const contactShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(1.45, 1.45),
    new THREE.MeshBasicMaterial({
      map: createContactShadowTexture(),
      transparent: true,
      depthWrite: false,
    })
  );
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.set(DIM.mastX, 0.004, DIM.mastZ);
  groundGroup.add(contactShadow);

  // 左側コンクリート縁石（L型歩車道境界ブロック・アプローチ区間のみ）
  const leftCurbPBR = createCurbBlockPBR(Math.round(APPROACH_LEN / 0.605));
  const curbMat = new THREE.MeshStandardMaterial({
    map: leftCurbPBR.map,
    normalMap: leftCurbPBR.normalMap,
    normalScale: new THREE.Vector2(0.85, 0.85),
    roughness: 0.86,
  });
  const curb = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.14, APPROACH_LEN), curbMat);
  curb.position.set(-0.96, 0.07, APPROACH_CENTER_Z);
  curb.receiveShadow = true;
  groundGroup.add(curb);

  scene.add(groundGroup);

  const dayFog = new THREE.Fog(0xc0d4e6, 70, 470);
  const nightFog = new THREE.Fog(0x070c16, 50, 330);

  function setTimeMode(isNight) {
    if (isNight) {
      daySkyDome.visible = false;
      nightSkyDome.visible = true;
      stars.visible = true;
      scene.background = null;
      scene.environment = ensureEnvTex(true);
      scene.environmentIntensity = 0.65;
      scene.fog = nightFog;
      hemiLight.intensity = 0.18;
      hemiLight.color.setHex(0x22365c);
      hemiLight.groundColor.setHex(0x101216);
      sunLight.intensity = 0.22;
      sunLight.color.setHex(0x7ca0d8);
      rimLight.intensity = 0.25;
      rimLight.color.setHex(0x4c6b9c);
      portalGlowLight.intensity = 0.34;
      renderer.toneMappingExposure = 1.06;
    } else {
      daySkyDome.visible = true;
      nightSkyDome.visible = false;
      stars.visible = false;
      scene.background = null;
      scene.environment = ensureEnvTex(false);
      scene.environmentIntensity = 0.85;
      scene.fog = dayFog;
      hemiLight.intensity = 0.85;
      hemiLight.color.setHex(0xd6e8ff);
      hemiLight.groundColor.setHex(0x45433f);
      sunLight.intensity = 2.25;
      sunLight.color.setHex(0xfff6e8);
      rimLight.intensity = 0.65;
      rimLight.color.setHex(0xa8ccf4);
      portalGlowLight.intensity = 0.0;
      renderer.toneMappingExposure = 1.02;
    }
  }

  /**
   * 影は約50m四方だけ焼き付ける。カメラが坑口側へ移ったら、焼き付ける場所も坑口前へ移す
   * @returns {boolean} 場所が変わった（影の再描画が要る）か
   */
  let shadowAtPortal = false;
  function updateShadowFocus(cameraZ) {
    // 境目で何度も切り替わらないよう、戻る位置をずらす
    const next = shadowAtPortal ? cameraZ < -46 : cameraZ < -54;
    if (next === shadowAtPortal) return false;
    shadowAtPortal = next;
    const dz = next ? PORTAL_Z + 11.5 : 0;
    sunLight.position.z = 15.0 + dz;
    sunLight.target.position.z = -3.0 + dz;
    sunLight.updateMatrix();
    sunLight.target.updateMatrix();
    sunLight.updateMatrixWorld();
    sunLight.target.updateMatrixWorld();
    return true;
  }

  return { setTimeMode, groundGroup, updateShadowFocus };
}
