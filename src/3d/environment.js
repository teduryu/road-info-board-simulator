/**
 * 第3世代 横型TIB 3Dシーン環境・屋外SkyベースIBL・ライティング・路肩路面
 * - Three.js Sky（レイリー／ミー散乱）＋下半球アスファルト照り返しをPMREM環境マップへ焼き込み
 * - 昼間（晴天トンネル坑口前）／夜間（暗空＋遠景ナトリウム灯環境反射）を切替
 */

import * as THREE from "three";
import { Sky } from "three/addons/objects/Sky.js";

function createAsphaltTexture() {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#34363a";
  ctx.fillRect(0, 0, size, size);
  let seed = 9001;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < 7000; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const v = Math.floor(34 + rand() * 36);
    ctx.fillStyle = `rgb(${v},${v},${v + 2})`;
    ctx.fillRect(x, y, 1.5, 1.5);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(18, 18);
  return tex;
}

/**
 * 屋外 Sky + 下半球アスファルト／山肌照り返しから IBL 環境マップを焼き込む
 */
function bakeOutdoorEnvMap(pmrem, isNight) {
  const envScene = new THREE.Scene();

  if (!isNight) {
    const sky = new Sky();
    sky.scale.setScalar(100);
    const u = sky.material.uniforms;
    u.turbidity.value = 3.2;
    u.rayleigh.value = 1.65;
    u.mieCoefficient.value = 0.004;
    u.mieDirectionalG.value = 0.82;
    const sunDir = new THREE.Vector3();
    sunDir.setFromSphericalCoords(1, THREE.MathUtils.degToRad(58), THREE.MathUtils.degToRad(40));
    u.sunPosition.value.copy(sunDir);
    envScene.add(sky);

    // 下半球に暗いアスファルト・山肌バウンスを配置（金属下面が白飛びしないように）
    const groundDome = new THREE.Mesh(
      new THREE.SphereGeometry(80, 24, 12, 0, Math.PI * 2, Math.PI * 0.5, Math.PI * 0.5),
      new THREE.MeshBasicMaterial({ color: 0x2a2d30, side: THREE.BackSide })
    );
    envScene.add(groundDome);
  } else {
    // 夜間: 深い紺色の夜空＋水平線付近に微かなトンネル坑口ナトリウム灯反射帯
    const nightGeo = new THREE.SphereGeometry(80, 32, 16);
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
          // トンネル坑口方向（後方斜め）のわずかなナトリウム灯グロー
          float portal = pow(max(dot(vDir, normalize(vec3(-0.4, 0.08, -0.9))), 0.0), 10.0);
          col += vec3(0.32, 0.16, 0.04) * portal;
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
    envScene.add(new THREE.Mesh(nightGeo, nightMat));
  }

  const rt = pmrem.fromScene(envScene, 0.025);
  return rt.texture;
}

export function buildEnvironment(scene, renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();

  const dayEnvTex = bakeOutdoorEnvMap(pmrem, false);
  const nightEnvTex = bakeOutdoorEnvMap(pmrem, true);

  // シーン背景用の可視スカイドーム（昼間用）
  const skyDome = new Sky();
  skyDome.scale.setScalar(120);
  const su = skyDome.material.uniforms;
  su.turbidity.value = 3.5;
  su.rayleigh.value = 1.5;
  su.mieCoefficient.value = 0.004;
  su.mieDirectionalG.value = 0.80;
  const sunPos = new THREE.Vector3();
  sunPos.setFromSphericalCoords(1, THREE.MathUtils.degToRad(58), THREE.MathUtils.degToRad(40));
  su.sunPosition.value.copy(sunPos);
  scene.add(skyDome);

  // ライティング
  const hemiLight = new THREE.HemisphereLight(0xd6e8ff, 0x3b3d40, 0.85);
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight(0xfff5e6, 2.3);
  sunLight.position.set(5.2, 7.8, 5.8);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(2048, 2048);
  sunLight.shadow.camera.near = 1.0;
  sunLight.shadow.camera.far = 22.0;
  sunLight.shadow.camera.left = -3.4;
  sunLight.shadow.camera.right = 3.4;
  sunLight.shadow.camera.top = 5.2;
  sunLight.shadow.camera.bottom = -1.0;
  sunLight.shadow.bias = -0.0004;
  sunLight.shadow.normalBias = 0.015;
  scene.add(sunLight);

  // 背面からのスカイリムライト
  const rimLight = new THREE.DirectionalLight(0x9ec4f0, 0.65);
  rimLight.position.set(-4.5, 4.8, -5.2);
  scene.add(rimLight);

  // 夜間用：トンネル坑口側からの微かなナトリウム灯照り返し
  const portalGlowLight = new THREE.DirectionalLight(0xff9b38, 0.0);
  portalGlowLight.position.set(-2.5, 2.8, -6.0);
  scene.add(portalGlowLight);

  // 路面・路肩グランドプレーン
  const groundGroup = new THREE.Group();
  groundGroup.name = "Ground_RoadShoulder";

  const asphaltMat = new THREE.MeshStandardMaterial({
    map: createAsphaltTexture(),
    roughness: 0.90,
    metalness: 0.04,
  });
  const ground = new THREE.Mesh(new THREE.CircleGeometry(18, 64), asphaltMat);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  groundGroup.add(ground);

  // 路肩の白線（外側線・幅150mm）
  const whiteLine = new THREE.Mesh(
    new THREE.PlaneGeometry(0.15, 28),
    new THREE.MeshStandardMaterial({ color: 0xd4d8dc, roughness: 0.84 })
  );
  whiteLine.rotation.x = -Math.PI / 2;
  whiteLine.position.set(-0.72, 0.003, 0);
  whiteLine.receiveShadow = true;
  groundGroup.add(whiteLine);

  // コンクリート縁石（L型歩車道境界ブロック風）
  const curbMat = new THREE.MeshStandardMaterial({ color: 0x929490, roughness: 0.88 });
  const curb = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.14, 28), curbMat);
  curb.position.set(-0.96, 0.07, 0);
  curb.receiveShadow = true;
  groundGroup.add(curb);

  scene.add(groundGroup);

  const nightBg = new THREE.Color(0x060a12);

  function setTimeMode(isNight) {
    if (isNight) {
      skyDome.visible = false;
      scene.background = nightBg;
      scene.environment = nightEnvTex;
      scene.environmentIntensity = 0.65;
      scene.fog = new THREE.FogExp2(0x060a12, 0.048);
      hemiLight.intensity = 0.18;
      hemiLight.color.setHex(0x22365c);
      hemiLight.groundColor.setHex(0x101216);
      sunLight.intensity = 0.22;
      sunLight.color.setHex(0x7ca0d8);
      rimLight.intensity = 0.25;
      rimLight.color.setHex(0x4c6b9c);
      portalGlowLight.intensity = 0.32;
      renderer.toneMappingExposure = 1.04;
    } else {
      skyDome.visible = true;
      scene.background = null;
      scene.environment = dayEnvTex;
      scene.environmentIntensity = 0.88;
      scene.fog = new THREE.FogExp2(0xc4d4e4, 0.022);
      hemiLight.intensity = 0.85;
      hemiLight.color.setHex(0xd6e8ff);
      hemiLight.groundColor.setHex(0x45433f);
      sunLight.intensity = 2.25;
      sunLight.color.setHex(0xfff6e8);
      rimLight.intensity = 0.65;
      rimLight.color.setHex(0xa8ccf4);
      portalGlowLight.intensity = 0.0;
      renderer.toneMappingExposure = 0.96;
    }
  }

  return { setTimeMode, groundGroup };
}
