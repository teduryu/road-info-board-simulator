/**
 * 坑内の光
 *
 * three.js の太陽、空、環境光は、山があっても坑内まで届いてしまう。坑内にある材質だけ、次のように光を置き換える。
 * - 太陽: 坑口の開口を通って差し込む所だけに当てる（山を影の計算に入れなくても、坑内の路面に外の木の影が落ちない）
 * - 空と環境光: 坑口から離れるほど弱める
 * - 坑内の灯: 両肩に並ぶ低圧ナトリウム灯の光を、奥まで同じ式で足す
 * - もや: 坑口の外にある分だけかける
 */

import { BORE, PORTAL_Z } from "../layout.js";

/** 灯の間隔。坑口に近い所は密に並ぶので、明るさのむらを付けない（ENTRANCE_END から先がこの間隔） */
export const LAMP_PITCH = 12;
export const LAMP_X = 2.45;
export const LAMP_Y = 5.8;
const ENTRANCE_END = 27;

const GAIN = { day: 0.50, night: 0.68 };
const f = (v) => v.toFixed(3);

const PARS = /* glsl */ `
  varying vec3 vBoreWorld;
  uniform float uTunnelGain;

  // 坑内の断面で、中心が 0、壁が 1
  float boreRadius(vec2 q) {
    return q.y < ${f(BORE.wallH)} ? abs(q.x) / ${f(BORE.rx)} : length(vec2(q.x / ${f(BORE.rx)}, (q.y - ${f(BORE.wallH)}) / ${f(BORE.ry)}));
  }
  bool isInBore() {
    return vBoreWorld.z < ${f(PORTAL_Z - 0.02)} && boreRadius(vec2(vBoreWorld.x - ${f(BORE.cx)}, vBoreWorld.y)) < 1.03;
  }
  float boreSun(vec3 dir) {
    if (!isInBore()) return 1.0;
    if (dir.z < 0.02) return 0.0;
    vec2 q = vBoreWorld.xy + dir.xy * (${f(PORTAL_Z)} - vBoreWorld.z) / dir.z;
    return 1.0 - smoothstep(0.97, 1.03, boreRadius(vec2(q.x - ${f(BORE.cx)}, q.y)));
  }
  float boreSky() {
    if (!isInBore()) return 1.0;
    float d = (${f(PORTAL_Z)} - vBoreWorld.z) / 4.5;
    return 1.0 / (1.0 + d * d);
  }
  // 灯の光は単色に近いので、物の色は、だいだい色の明暗としてだけ見える（赤と緑の差がわずかに残る程度）
  vec3 boreLamps(vec3 albedo, vec3 n) {
    if (!isInBore()) return vec3(0.0);
    vec2 p = vec2(vBoreWorld.x - ${f(BORE.cx)}, vBoreWorld.y);
    float depth = ${f(PORTAL_Z)} - vBoreWorld.z;
    float ripple = smoothstep(${f(ENTRANCE_END - 9)}, ${f(ENTRANCE_END + 9)}, depth) * cos((depth / ${f(LAMP_PITCH)} - 0.5) * 6.28318);
    float light = 0.26 + 0.55 * max(0.0, n.y); // 灯は路面へ向いている
    for (int i = 0; i < 2; i++) {
      vec2 toLamp = vec2((i == 0 ? -1.0 : 1.0) * ${f(LAMP_X)}, ${f(LAMP_Y)}) - p;
      float d = max(0.9, length(toLamp));
      float facing = 0.3 + 0.7 * max(0.0, dot(n.xy, toLamp) / d);
      light += 0.62 * facing / d * (1.0 + 0.75 * ripple * exp(-0.28 * d));
    }
    vec3 lampColor = vec3(1.0, 0.33, 0.035);
    return mix(albedo, vec3(dot(albedo, vec3(0.6, 0.4, 0.0))), 0.8) * lampColor * light * uTunnelGain;
  }
`;

const replaceOnce = (code, from, to) => {
  if (!code.includes(from)) throw new Error(`three.js の材質に「${from}」がありません`);
  return code.replace(from, to);
};

export function createTunnelLight(THREE) {
  const gain = { value: GAIN.day };
  const chunk = THREE.ShaderChunk;

  // 材質ごとに作り直さず、同じ関数を渡す（three.js は関数の中身で、シェーダーを使い回せるかを見分ける）
  function onBeforeCompile(shader) {
    shader.uniforms.uTunnelGain = gain;
    shader.vertexShader = replaceOnce(shader.vertexShader, "#include <common>", "#include <common>\nvarying vec3 vBoreWorld;");
    shader.vertexShader = replaceOnce(shader.vertexShader, "#include <project_vertex>", `#include <project_vertex>
      vec4 boreWorld = vec4(transformed, 1.0);
      #ifdef USE_INSTANCING
        boreWorld = instanceMatrix * boreWorld;
      #endif
      vBoreWorld = (modelMatrix * boreWorld).xyz;`);

    let frag = replaceOnce(shader.fragmentShader, "#include <common>", `#include <common>\n${PARS}`);
    let pars = replaceOnce(chunk.lights_pars_begin, "light.color = directionalLight.color;",
      "light.color = directionalLight.color * boreSun(inverseTransformDirection(directionalLight.direction, viewMatrix));");
    pars = replaceOnce(pars, "light.visible = ( light.color != vec3( 0.0 ) );",
      "if (isInBore()) light.color = vec3(0.0);\nlight.visible = ( light.color != vec3( 0.0 ) );");
    frag = replaceOnce(frag, "#include <lights_pars_begin>", pars);
    frag = replaceOnce(frag, "#include <lights_fragment_maps>", `#include <lights_fragment_maps>
      float skyShare = boreSky();
      irradiance *= skyShare;
      iblIrradiance *= skyShare;
      radiance *= skyShare;`);
    frag = replaceOnce(frag, "#include <lights_fragment_end>", `#include <lights_fragment_end>
      totalEmissiveRadiance += boreLamps(diffuseColor.rgb, inverseTransformDirection(normal, viewMatrix));`);
    frag = replaceOnce(frag, "#include <fog_fragment>", `#ifdef USE_FOG
        float hazeDepth = vFogDepth;
        if (isInBore()) hazeDepth *= max(0.0, cameraPosition.z - ${f(PORTAL_Z)}) / max(0.001, abs(cameraPosition.z - vBoreWorld.z));
        gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, smoothstep(fogNear, fogFar, hazeDepth));
      #endif`);
    shader.fragmentShader = frag;
  }

  const box = new THREE.Box3();
  const bore = new THREE.Box3(
    new THREE.Vector3(BORE.cx - BORE.rx, -0.1, -Infinity),
    new THREE.Vector3(BORE.cx + BORE.rx, BORE.wallH + BORE.ry, PORTAL_Z - 0.05)
  );

  return {
    /** root の中で坑内に掛かるものの材質を、坑内の光に替える。同じ材質を坑外で使っていても、坑外の見え方は変わらない */
    apply(root) {
      root.updateWorldMatrix(true, true);
      root.traverse((obj) => {
        if (!obj.isMesh || !box.setFromObject(obj).intersectsBox(bore)) return;
        [obj.material].flat().forEach((m) => {
          if (!m.isMeshStandardMaterial) return;
          const wear = m.userData.wear; // weathering.js の汚れに重ねる
          m.onBeforeCompile = wear ? (shader) => { onBeforeCompile(shader); wear(shader); } : onBeforeCompile;
          if (wear) m.customProgramCacheKey = () => `bore+wear/${wear.kind}`;
        });
      });
    },
    setTimeMode: (isNight) => { gain.value = isNight ? GAIN.night : GAIN.day; },
  };
}
