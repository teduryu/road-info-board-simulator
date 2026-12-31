/**
 * 坑口から見えるトンネルの奥。設備まで作り込んだ手前の区間の先へ、灯りの続く空間を延ばす
 *
 * 奥は坑内の灯だけで照らされるので、光の計算はせず、灯の並びに合わせた明るさをシェーダーで直接塗る。
 */

import * as THREE from "three";
import { PORTAL_Z, TUNNEL_LEN } from "../layout.js";

const DEPTH = 240;
const LAMP_PITCH = 12;
const SEGMENTS = 40;

/**
 * @param {THREE.Vector2[]} archPts 坑内の断面（左の足元から右の足元まで）
 * @param {number} wallH 側壁のタイルの高さ
 * @param {THREE.Material} lampMat 坑内の灯
 */
export function buildTunnelDepth(archPts, wallH, lampMat) {
  const group = new THREE.Group();
  group.name = "Tunnel_Depth";

  const mat = new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    fog: true,
    uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { uGain: { value: 1 } }]),
    vertexShader: `
      varying vec3 vLocal;
      varying float vPortalFogDepth;
      void main() {
        vLocal = position;
        vec4 world = modelMatrix * vec4(position, 1.0);
        // もやは坑口の外にだけかかる。坑口までの距離のぶんだけかすませる
        float ahead = max(0.0, cameraPosition.z - (${PORTAL_Z.toFixed(1)}));
        vPortalFogDepth = distance(cameraPosition, world.xyz) * ahead / max(0.001, cameraPosition.z - world.z);
        gl_Position = projectionMatrix * viewMatrix * world;
      }
    `,
    fragmentShader: `
      uniform float uGain;
      uniform vec3 fogColor;
      uniform float fogNear;
      uniform float fogFar;
      varying vec3 vLocal;
      varying float vPortalFogDepth;

      void main() {
        float x = abs(vLocal.x);
        float y = vLocal.y;
        bool isRoad = y < 0.01;
        // 灯は左右の肩に ${LAMP_PITCH}m おき。近い壁と天井ほど明るい
        float toLamp = abs(fract(-vLocal.z / ${LAMP_PITCH.toFixed(1)}) - 0.5) * ${LAMP_PITCH.toFixed(1)};
        float dy = 5.8 - y;
        float dx = x - 2.45;
        float light = 0.16 + 2.4 / (2.0 + toLamp * toLamp + dy * dy + dx * dx);
        vec3 albedo = isRoad ? vec3(0.05) : (y < ${wallH.toFixed(2)} ? vec3(0.62) : vec3(0.26));
        if (isRoad) {
          if (x < 0.075) albedo = vec3(0.45, 0.30, 0.05);
          else if (abs(x - 3.42) < 0.075) albedo = vec3(0.6);
        }
        vec3 col = albedo * light * vec3(1.0, 0.33, 0.035) * uGain;
        col = mix(col, fogColor, smoothstep(fogNear, fogFar, vPortalFogDepth));
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });

  const pos = [];
  const idx = [];
  const ring = [...archPts, new THREE.Vector2(archPts.at(-1).x, 0), new THREE.Vector2(archPts[0].x, 0)];
  // 路面の左右の端に面の境目を作り、床と壁の色が混ざらないようにする
  const strips = [ring.slice(0, archPts.length), ring.slice(archPts.length)];
  strips.forEach((pts) => {
    const base = pos.length / 3;
    for (let iz = 0; iz <= SEGMENTS; iz++) {
      const z = -TUNNEL_LEN - (iz / SEGMENTS) * DEPTH;
      pts.forEach((p) => pos.push(p.x, p.y, z));
    }
    for (let iz = 0; iz < SEGMENTS; iz++) {
      for (let ip = 0; ip < pts.length - 1; ip++) {
        const a = base + iz * pts.length + ip;
        const b = a + pts.length;
        idx.push(a, b, a + 1, b, b + 1, a + 1);
      }
    }
  });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setIndex(idx);
  group.add(new THREE.Mesh(geo, mat));

  // 突き当たり。まっすぐ続いて見えなくなる先は、灯りがにじんで暗いだいだい色に見える
  const end = new THREE.Mesh(new THREE.PlaneGeometry(10, 8), new THREE.MeshBasicMaterial({ color: 0x1c0b02, fog: false }));
  end.position.set(0, 3.4, -TUNNEL_LEN - DEPTH);
  group.add(end);

  const lampGeo = new THREE.BoxGeometry(0.2, 0.08, 1.28);
  for (let z = LAMP_PITCH / 2 + Math.ceil(TUNNEL_LEN / LAMP_PITCH) * LAMP_PITCH; z < TUNNEL_LEN + DEPTH; z += LAMP_PITCH) {
    [-2.45, 2.45].forEach((x) => {
      const lamp = new THREE.Mesh(lampGeo, lampMat);
      lamp.position.set(x, 5.8, -z);
      group.add(lamp);
    });
  }

  return { group, setTimeMode: (isNight) => { mat.uniforms.uGain.value = isNight ? 0.5 : 0.42; } };
}
