/**
 * 第3世代 横型TIB 3Dシーン環境・ライティング・路肩基礎ベース（昼間／夜間切替）
 */

import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

function createAsphaltTexture() {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#36383c";
  ctx.fillRect(0, 0, size, size);
  let seed = 9001;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < 6000; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const v = Math.floor(38 + rand() * 34);
    ctx.fillStyle = `rgb(${v},${v},${v + 2})`;
    ctx.fillRect(x, y, 1.5, 1.5);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(16, 16);
  return tex;
}

export function buildEnvironment(scene, renderer) {
  // PBR金属反射用のRoomEnvironment
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTex;

  // ライティング
  const hemiLight = new THREE.HemisphereLight(0xdce8f8, 0x4b4a46, 0.95);
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight(0xfff8ee, 2.2);
  sunLight.position.set(4.5, 7.5, 5.2);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(2048, 2048);
  sunLight.shadow.camera.near = 1.0;
  sunLight.shadow.camera.far = 20.0;
  sunLight.shadow.camera.left = -3.2;
  sunLight.shadow.camera.right = 3.2;
  sunLight.shadow.camera.top = 5.0;
  sunLight.shadow.camera.bottom = -1.0;
  sunLight.shadow.bias = -0.0005;
  scene.add(sunLight);

  // 背面からのリムライト（背面保守扉や支柱フランジの輪郭を引き立てる）
  const rimLight = new THREE.DirectionalLight(0xb8d0f0, 0.75);
  rimLight.position.set(-4.0, 4.5, -5.0);
  scene.add(rimLight);

  // 路面・路肩グランドプレーン
  const groundGroup = new THREE.Group();
  groundGroup.name = "Ground_RoadShoulder";

  const asphaltMat = new THREE.MeshStandardMaterial({
    map: createAsphaltTexture(),
    roughness: 0.92,
    metalness: 0.04,
  });
  const ground = new THREE.Mesh(new THREE.CircleGeometry(14, 64), asphaltMat);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  groundGroup.add(ground);

  // 路肩の白線（外側線・幅150mm）
  const whiteLine = new THREE.Mesh(
    new THREE.PlaneGeometry(0.15, 22),
    new THREE.MeshStandardMaterial({ color: 0xd8dce0, roughness: 0.82 })
  );
  whiteLine.rotation.x = -Math.PI / 2;
  whiteLine.position.set(-0.72, 0.003, 0);
  whiteLine.receiveShadow = true;
  groundGroup.add(whiteLine);

  // コンクリート縁石
  const curbMat = new THREE.MeshStandardMaterial({ color: 0x9b9c98, roughness: 0.88 });
  const curb = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.14, 22), curbMat);
  curb.position.set(-0.96, 0.07, 0);
  curb.receiveShadow = true;
  groundGroup.add(curb);

  scene.add(groundGroup);

  const dayBg = new THREE.Color(0xcfd8e3);
  const nightBg = new THREE.Color(0x090d14);

  function setTimeMode(isNight) {
    if (isNight) {
      scene.background = nightBg;
      scene.fog = new THREE.FogExp2(0x090d14, 0.055);
      scene.environmentIntensity = 0.22;
      hemiLight.intensity = 0.22;
      hemiLight.color.setHex(0x2c4068);
      hemiLight.groundColor.setHex(0x14161a);
      sunLight.intensity = 0.35;
      sunLight.color.setHex(0x88a8d8);
      rimLight.intensity = 0.38;
      rimLight.color.setHex(0x5a78a8);
      renderer.toneMappingExposure = 1.05;
    } else {
      scene.background = dayBg;
      scene.fog = new THREE.FogExp2(0xcfd8e3, 0.032);
      scene.environmentIntensity = 0.82;
      hemiLight.intensity = 0.95;
      hemiLight.color.setHex(0xdce8f8);
      hemiLight.groundColor.setHex(0x5c5852);
      sunLight.intensity = 2.1;
      sunLight.color.setHex(0xfff7ec);
      rimLight.intensity = 0.72;
      rimLight.color.setHex(0xc4daf6);
      renderer.toneMappingExposure = 1.0;
    }
  }

  return { setTimeMode, groundGroup };
}
