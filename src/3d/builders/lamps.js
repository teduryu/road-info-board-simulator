/**
 * 第3世代 横型TIB 白熱電球式点滅灯（左：黄 縦プリズムリブ／右：赤 同心円フレネル）
 * - 国交省仕様書 R3.3 準拠: 毎分80回点滅（半周期 375ms）
 * - 放物面アルミ反射鏡・白熱電球・タングステンフィラメントの熱慣性立ち上がり/減衰を再現
 */

import * as THREE from "three";
import { DIM } from "../constants.js";

function createParabolicReflectorGeometry(radius, depth) {
  const pts = [];
  const steps = 16;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const r = 0.018 + (radius - 0.018) * t;
    const z = -depth * (1 - t * t);
    pts.push(new THREE.Vector2(r, z));
  }
  const geo = new THREE.LatheGeometry(pts, 36);
  geo.rotateX(Math.PI / 2);
  return geo;
}

function buildSingleLamp({ x, y, isYellow, mats }) {
  const group = new THREE.Group();
  group.name = isYellow ? "Lamp_Yellow_Left" : "Lamp_Red_Right";
  group.position.set(x, y, 0);

  const { lampBezelR, lampRubberR, lampGlassR } = DIM;

  // 1. 鋳造アルミ外枠ベゼル（わずかに前面へ突出）
  const bezelGeo = new THREE.TorusGeometry(
    (lampBezelR + lampRubberR) / 2,
    (lampBezelR - lampRubberR) / 2 + 0.005,
    14,
    48
  );
  const bezel = new THREE.Mesh(bezelGeo, mats.shell);
  bezel.position.z = 0.010;
  bezel.castShadow = true;
  bezel.receiveShadow = true;
  group.add(bezel);

  // ベゼル固定ビス 4本
  const screwGeo = new THREE.CylinderGeometry(0.004, 0.004, 0.006, 10);
  screwGeo.rotateX(Math.PI / 2);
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
  const gasketGeo = new THREE.TorusGeometry(lampRubberR - 0.002, 0.005, 10, 48);
  const gasket = new THREE.Mesh(gasketGeo, mats.rubber);
  gasket.position.z = 0.009;
  group.add(gasket);

  // 3. 放物面アルミ蒸着反射鏡（筐体前面より奥へ 95mm）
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
    color: isYellow ? 0xfff5cc : 0xffd0d0,
    transparent: true,
    opacity: 0.15,
  });
  const filamentBulb = new THREE.Mesh(new THREE.SphereGeometry(0.022, 18, 14), filamentMat);
  filamentBulb.position.set(0, -0.016, -0.048);
  group.add(filamentBulb);

  // 内部グロースフィア（白熱球の柔らかな内部拡散光）
  const innerGlowMat = new THREE.MeshBasicMaterial({
    color: isYellow ? 0xffb820 : 0xff2233,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const innerGlow = new THREE.Mesh(new THREE.SphereGeometry(lampGlassR * 0.62, 20, 14), innerGlowMat);
  innerGlow.scale.set(1, 0.92, 0.45);
  innerGlow.position.set(0, -0.012, -0.022);
  group.add(innerGlow);

  // 5. ドーム型光学ガラスレンズ（扁平球殻）
  const lensGeo = new THREE.SphereGeometry(
    lampGlassR,
    44,
    24,
    0,
    Math.PI * 2,
    0,
    Math.PI * 0.38
  );
  lensGeo.rotateX(Math.PI / 2);
  lensGeo.scale(1, 1, 0.42);
  const lensMat = isYellow ? mats.yellowLens : mats.redLens;
  const lens = new THREE.Mesh(lensGeo, lensMat);
  lens.position.z = -0.012;
  group.add(lens);

  // 6. 動的ポイントライト（夜間時の周囲筐体・バイザー内面への照り返し）
  const light = new THREE.PointLight(
    isYellow ? 0xffaa18 : 0xff1e2a,
    0,
    2.4,
    2.0
  );
  light.position.set(0, 0, 0.14);
  group.add(light);

  return {
    group,
    lensMat,
    filamentMat,
    innerGlowMat,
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
  function update(dt, { yellowTarget, redTarget, isNight }) {
    const updateOne = (lamp, target, isYellow) => {
      const rate = target > lamp.level ? 24.0 : 12.5; // フィラメントの立ち上がり/余熱減衰
      lamp.level += (target - lamp.level) * Math.min(1, dt * rate);
      if (Math.abs(target - lamp.level) < 0.005) lamp.level = target;

      const v = lamp.level;
      const nightBoost = isNight ? 1.35 : 1.0;

      lamp.lensMat.emissiveIntensity = v * (isYellow ? 2.4 : 2.6) * nightBoost;
      lamp.lensMat.opacity = 0.84 - v * 0.12;
      lamp.filamentMat.opacity = 0.12 + v * 0.88;
      lamp.innerGlowMat.opacity = v * (isNight ? 0.85 : 0.65);
      lamp.light.intensity = v * (isNight ? 2.8 : 0.55);
    };

    updateOne(yellow, yellowTarget ? 1 : 0, true);
    updateOne(red, redTarget ? 1 : 0, false);
  }

  return { group: root, update };
}
