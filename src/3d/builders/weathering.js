/**
 * 30年の古び（汚れ、錆、かすれ）
 *
 * 絵に描いた汚れは、貼る向きや繰り返しが目に付く。ここでは材質ごとに、場面の中の位置（上の端からの距離や高さ）で
 * 汚れを決めるので、同じ模様が並ばず、描くものの数も増えない。表示板の新しい部品には掛けない。
 */

import * as THREE from "three";
import { BORE, PORTAL_Z, WALL_LEN, WALL_TAPER } from "../layout.js";
import { makePrng } from "../utils/random.js";

const f = (v) => v.toFixed(3);

/** なめらかな乱数の絵。R が大きなむら、G が中くらい、B が細かいざらつき。端どうしがつながる */
function createNoiseTexture() {
  const S = 256;
  const rand = makePrng(3019);
  const layer = (cells, octaves) => {
    const out = new Float32Array(S * S);
    for (let o = 0, amp = 1; o < octaves; o++, amp *= 0.5) {
      const n = cells << o;
      const grid = Float32Array.from({ length: n * n }, rand);
      for (let y = 0; y < S; y++) {
        const gy = (y / S) * n;
        const y0 = Math.floor(gy);
        const ty = gy - y0;
        const sy = ty * ty * (3 - 2 * ty);
        for (let x = 0; x < S; x++) {
          const gx = (x / S) * n;
          const x0 = Math.floor(gx);
          const tx = gx - x0;
          const sx = tx * tx * (3 - 2 * tx);
          const at = (i, j) => grid[((j % n) * n) + (i % n)];
          const top = at(x0, y0) + (at(x0 + 1, y0) - at(x0, y0)) * sx;
          const bottom = at(x0, y0 + 1) + (at(x0 + 1, y0 + 1) - at(x0, y0 + 1)) * sx;
          out[y * S + x] += (top + (bottom - top) * sy) * amp;
        }
      }
    }
    // 0〜1 いっぱいに広げる
    let lo = Infinity;
    let hi = -Infinity;
    for (const v of out) { lo = Math.min(lo, v); hi = Math.max(hi, v); }
    return out.map((v) => (v - lo) / (hi - lo));
  };
  const channels = [layer(4, 5), layer(8, 4), layer(32, 3)];
  const data = new Uint8Array(S * S * 4);
  for (let i = 0; i < S * S; i++) {
    channels.forEach((c, k) => { data[i * 4 + k] = c[i] * 255; });
    data[i * 4 + 3] = 255;
  }
  const tex = new THREE.DataTexture(data, S, S);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

const COMMON = /* glsl */ `
  varying vec3 vWearPos;
  uniform sampler2D uWearNoise;
  vec3 wearNoise(vec2 p) { return texture2D(uWearNoise, p).rgb; }
  // 横に細かく、縦にのびる筋の強さ
  float wearDrip(float s, float seed) {
    return wearNoise(vec2(s * 0.05, seed)).r * 0.40 + wearNoise(vec2(s * 0.21, seed + 0.31)).g * 0.38 + wearNoise(vec2(s * 0.55, seed + 0.67)).b * 0.30;
  }
  float wearTop(vec3 p) {
    if (p.z < ${f(PORTAL_Z + 0.75)}) return p.y > 8.87 ? 9.26 : 8.87;
    return 3.32 * (1.0 - 0.92 * clamp((p.z - ${f(PORTAL_Z + WALL_LEN)}) / ${f(WALL_TAPER)}, 0.0, 1.0));
  }
`;

const SOOT_FILM = /* glsl */ `
    vec3 a = wearNoise(vec2(p.x + p.z * 0.9, p.y) * 0.43);
    float film = 0.30 + 0.34 * a.g + 0.45 * max(0.0, n.y) + 0.14 * wearNoise(vec2(p.z - p.x, p.y) * 2.1).g;
    c = mix(c, vec3(0.022, 0.020, 0.017), clamp(film, 0.0, 0.84));
    me *= 0.25;
    ro = max(ro, 0.86);
`;

/** 材質の種類ごとの汚れ。c は色、ro は粗さ、me は金属らしさ、p は場面の中の位置、n は面の向き */
const KINDS = {
  // 坑門と擁壁のコンクリート
  concrete: /* glsl */ `
    float s = abs(n.x) > abs(n.z) ? p.z : p.x;
    float h = max(0.0, wearTop(p) - p.y);
    vec3 big = wearNoise(vec2(s, p.y) * 0.031);
    vec3 mid = wearNoise(vec2(s, p.y * 0.8) * 0.13);
    bool portal = p.z < ${f(PORTAL_Z + 0.75)};
    c *= mix(vec3(0.90, 0.87, 0.80), vec3(0.50, 0.49, 0.45), smoothstep(0.25, 0.8, big.r * 0.6 + mid.g * 0.4));

    // 打ち継ぎの横の目地と、そこから垂れた白い析出物
    float lift = portal ? (p.y > 5.9 ? 5.9 : 2.95) : 1.62;
    float below = lift - p.y;
    float seam = 1.0 - smoothstep(0.006, 0.022, abs(below));
    c *= 1.0 - 0.6 * seam;
    float vent = wearNoise(vec2(s * 0.9, lift * 0.37)).g;
    float lime = smoothstep(0.58, 0.78, vent) * smoothstep(0.35, 0.60, big.g) * (1.0 - smoothstep(0.0, 0.15 + 1.5 * vent * mid.r, below)) * smoothstep(0.0, 0.03, below);
    c = mix(c, vec3(0.50, 0.49, 0.43), 0.55 * lime);

    // 伸縮目地（擁壁は9mおき）
    if (!portal) {
      float j = abs(mod(p.z - ${f(PORTAL_Z)} + 4.5, 9.0) - 4.5);
      c *= 1.0 - 0.72 * (1.0 - smoothstep(0.008, 0.02, j)) - 0.28 * (1.0 - smoothstep(0.0, 0.22, j)) * mid.g;
    }

    // 上の端から流れた黒い筋
    float drip = wearDrip(s, 0.13);
    float reach = (portal ? 6.2 : 3.0) * (0.12 + wearNoise(vec2(s * 0.083, 0.91)).g);
    float streak = smoothstep(0.47, 0.72, drip) * (1.0 - smoothstep(reach * 0.25, reach, h));
    float cap = exp(-h * 2.6) * (0.35 + 0.65 * mid.g);
    c = mix(c, vec3(0.020, 0.020, 0.016), clamp(0.80 * streak + 0.62 * cap, 0.0, 0.88));

    // 湿った足元と、筋の脇の苔
    float damp = smoothstep(0.50, 0.78, mid.g * 0.55 + big.g * 0.25 + 0.42 * exp(-max(0.0, p.y - 0.15) * 1.5));
    c = mix(c, vec3(0.050, 0.064, 0.026), 0.62 * damp);
    c = mix(c, vec3(0.055, 0.070, 0.030), 0.45 * cap * smoothstep(0.45, 0.75, big.g));

    // 坑口の上の排気の煤
    if (portal && n.z > 0.3) {
      vec2 a = vec2(p.x - ${f(BORE.cx)}, p.y - ${f(BORE.wallH)}) / vec2(${f(BORE.rx)}, ${f(BORE.ry)});
      float plume = (1.0 - smoothstep(0.98, 1.50 + 0.28 * (drip - 0.5), length(a))) * smoothstep(0.05, 0.85, a.y);
      c = mix(c, vec3(0.012, 0.011, 0.009), 0.92 * plume * (0.62 + 0.6 * mid.r));
    }
  `,

  // 亜鉛めっきの柱、金具、柵の支柱
  galvanized: /* glsl */ `
    vec3 a = wearNoise(vec2(p.x + p.z, p.y) * vec2(0.9, 0.55));
    vec3 b = wearNoise(vec2(p.z - p.x, p.y) * 2.7);
    c *= mix(vec3(0.62, 0.61, 0.58), vec3(0.30, 0.29, 0.27), a.g);
    me *= 0.35;
    ro = min(1.0, ro + 0.34);
    float foot = exp(-abs(p.y - 0.15) * 7.0);
    float drop = smoothstep(0.58, 0.80, a.r * 0.45 + b.g * 0.45 + 0.50 * foot + 0.06);
    vec3 rust = mix(vec3(0.19, 0.066, 0.020), vec3(0.060, 0.022, 0.010), b.b);
    c = mix(c, rust, drop);
    me *= 1.0 - drop;
    ro = mix(ro, 0.95, drop);
  `,

  // 白く塗った柵の板。白亜化し、飛び石と接触のこすり傷から錆びている
  rail: /* glsl */ `
    vec3 a = wearNoise(vec2(p.z * 0.11, p.y * 0.9));
    vec3 b = wearNoise(vec2(p.z * 0.9, p.y * 3.1));
    c *= mix(vec3(0.72, 0.70, 0.62), vec3(0.42, 0.40, 0.34), smoothstep(0.3, 0.8, a.g * 0.6 + b.g * 0.4));
    ro = min(1.0, ro + 0.36);
    me *= 0.25;
    float low = 1.0 - smoothstep(0.46, 0.66, p.y);
    c = mix(c, vec3(0.085, 0.072, 0.052), 0.55 * low * (0.4 + b.g));
    // 山の出ている高さだけが擦れる
    float ridge = exp(-pow((abs(p.y - 0.62) - 0.098) / 0.026, 2.0));
    float scrape = ridge * smoothstep(0.52, 0.66, wearNoise(vec2(p.z * 0.045, 0.27)).r) * smoothstep(0.30, 0.60, wearNoise(vec2(p.z * 0.31, p.y * 5.0)).g);
    c = mix(c, mix(vec3(0.10, 0.095, 0.09), vec3(0.15, 0.052, 0.017), b.r), 0.85 * scrape);
    vec3 e = wearNoise(vec2(p.z * 2.3, p.y * 2.7));
    float spot = smoothstep(0.64, 0.74, e.g * 0.42 + e.b * 0.26 + b.g * 0.22 + 0.14 * a.r);
    c = mix(c, mix(vec3(0.20, 0.070, 0.022), vec3(0.075, 0.028, 0.012), b.b), 0.9 * spot);
    // 上の縁から垂れた錆
    float run = smoothstep(0.62, 0.78, wearNoise(vec2(p.z * 0.74, 0.55)).g) * smoothstep(0.44, 0.78, p.y);
    c = mix(c, vec3(0.16, 0.062, 0.024), 0.5 * run);
  `,

  // 煤と砂ぼこりをかぶった鉄の設備
  sooty: /* glsl */ `
    ${SOOT_FILM}
    vec3 e = wearNoise(vec2(p.z - p.x, p.y) * 3.7);
    float rust = smoothstep(0.66, 0.77, e.g * 0.50 + e.b * 0.28 + a.r * 0.24);
    c = mix(c, mix(vec3(0.115, 0.043, 0.016), vec3(0.050, 0.020, 0.010), e.b), 0.85 * rust);
  `,

  // 煤だけをかぶった、錆びない樹脂の設備
  film: SOOT_FILM,

  // アスファルト。白っぽく枯れ、車の真下に油の帯、端に土がたまる
  asphalt: /* glsl */ `
    float dx = p.x - ${f(BORE.cx)};
    vec3 big = wearNoise(p.xz * vec2(0.045, 0.021));
    vec3 mid = wearNoise(p.xz * 0.19);
    vec3 fine = wearNoise(p.xz * 1.3);
    float lane = abs(abs(dx) - 1.75); // 車線の中心からの距離
    float wheel = exp(-pow((lane - 0.74) / 0.30, 2.0));
    c *= mix(1.45, 2.15, big.r * 0.6 + mid.g * 0.4);
    c *= 1.0 - 0.30 * wheel;
    c = mix(c, vec3(0.021, 0.019, 0.017), 0.42 * exp(-pow(lane / 0.27, 2.0)) * (0.5 + 0.8 * mid.g));
    // ひび。乱数の等高線を細い線として使う。遠くではちらつくので消す
    float near = 1.0 - smoothstep(0.02, 0.07, fwidth(p.z));
    float vein = abs(wearNoise(p.xz * vec2(0.085, 0.060)).g - 0.5);
    float web = abs(mid.r - 0.5);
    float zone = smoothstep(0.58, 0.72, big.g);
    float crack = (1.0 - smoothstep(0.002, 0.007, vein)) * smoothstep(0.35, 0.55, mid.b) + 0.55 * zone * (1.0 - smoothstep(0.004, 0.014, web));
    c *= 1.0 - 0.72 * clamp(crack, 0.0, 1.0) * near;
    float edge = smoothstep(3.02, 3.72, abs(dx) + (mid.g - 0.5) * 0.7 + (fine.g - 0.5) * 0.22);
    c = mix(c, mix(vec3(0.105, 0.083, 0.055), vec3(0.050, 0.041, 0.028), fine.g), 0.80 * edge);
    ro = mix(min(1.0, ro + 0.05), 1.0, edge);
  `,

  // 路面の線と文字。タイヤと除雪で削れ、下の舗装が見える
  line: /* glsl */ `
    vec3 a = wearNoise(p.xz * vec2(0.31, 0.083));
    vec3 b = wearNoise(p.xz * vec2(2.9, 1.7));
    vec3 g = wearNoise(p.xz * 0.55);
    c *= mix(vec3(0.78, 0.76, 0.70), vec3(0.47, 0.45, 0.40), g.g);
    float shelter = smoothstep(${f(PORTAL_Z - 6)}, ${f(PORTAL_Z + 1)}, p.z); // 雨と除雪のない坑内は傷みが少ない
    float gone = smoothstep(0.50, 0.70, a.g * 0.42 + b.g * 0.36 + b.b * 0.22 - 0.15 * (1.0 - shelter));
    c = mix(c, vec3(0.062, 0.058, 0.051), (0.60 + 0.30 * shelter) * gone);
    ro = min(1.0, ro + 0.08);
  `,

  // 側溝の蓋、街渠、縁石、歩道
  slab: /* glsl */ `
    vec3 a = wearNoise(p.xz * 0.11);
    vec3 b = wearNoise(p.xz * 0.83);
    vec3 d = wearNoise(p.xz * 3.3);
    c *= mix(vec3(0.84, 0.81, 0.74), vec3(0.44, 0.43, 0.39), smoothstep(0.2, 0.85, a.r * 0.5 + b.g * 0.5));
    float dirt = smoothstep(0.52, 0.78, b.r * 0.55 + a.g * 0.35 + d.g * 0.18);
    float indoor = 1.0 - step(${f(PORTAL_Z)}, p.z);
    c = mix(c, mix(vec3(0.088, 0.070, 0.047), vec3(0.045, 0.037, 0.026), d.g), (0.78 - 0.38 * indoor) * dirt);
    float moss = smoothstep(0.60, 0.80, a.g * 0.6 + b.g * 0.35 + d.b * 0.12);
    c = mix(c, vec3(0.045, 0.058, 0.022), 0.60 * moss * (1.0 - indoor));
    ro = 1.0;
  `,

  // 足された設備。絵に描いた汚れの上に、大きなむらと雨だれ、跳ねた泥を重ねる
  added: /* glsl */ `
    float s = p.x + p.z;
    vec3 a = wearNoise(vec2(s, p.y) * 0.17);
    vec3 b = wearNoise(vec2(p.z - p.x, p.y) * 1.3);
    c *= mix(vec3(1.06, 1.04, 0.99), vec3(0.74, 0.72, 0.66), a.g * 0.6 + b.g * 0.4);
    float side = 1.0 - smoothstep(0.3, 0.8, abs(n.y));
    c *= 1.0 - 0.34 * side * smoothstep(0.50, 0.74, wearDrip(s, 0.43));
    float foot = exp(-max(0.0, p.y - 0.1) * 4.0);
    c = mix(c, vec3(0.085, 0.072, 0.048), 0.55 * foot * (0.35 + 0.65 * b.r));
  `,
};

let noise = null;
const patches = new Map();

const replaceOnce = (code, from, to) => {
  if (!code.includes(from)) throw new Error(`three.js の材質に「${from}」がありません`);
  return code.replace(from, to);
};

function getPatch(kind) {
  if (patches.has(kind)) return patches.get(kind);
  noise ??= { value: createNoiseTexture() };
  const patch = (shader) => {
    shader.uniforms.uWearNoise = noise;
    shader.vertexShader = replaceOnce(shader.vertexShader, "#include <common>", "#include <common>\nvarying vec3 vWearPos;");
    shader.vertexShader = replaceOnce(shader.vertexShader, "#include <project_vertex>", `#include <project_vertex>
      vec4 wearPos = vec4(transformed, 1.0);
      #ifdef USE_INSTANCING
        wearPos = instanceMatrix * wearPos;
      #endif
      vWearPos = (modelMatrix * wearPos).xyz;`);
    let frag = replaceOnce(shader.fragmentShader, "#include <common>", `#include <common>\n${COMMON}
      void applyWear(inout vec3 c, inout float ro, inout float me, vec3 p, vec3 n) {${KINDS[kind]}}`);
    frag = replaceOnce(frag, "#include <metalnessmap_fragment>", `#include <metalnessmap_fragment>
      applyWear(diffuseColor.rgb, roughnessFactor, metalnessFactor, vWearPos, normalize(inverseTransformDirection(normalize(vNormal), viewMatrix)));`);
    shader.fragmentShader = frag;
  };
  patch.kind = kind;
  patches.set(kind, patch);
  return patch;
}

/**
 * 材質を古びさせる。坑内の光（tunnel-light.js）と重ねられるよう、使った関数を userData.wear に残す
 * @template {THREE.MeshStandardMaterial} T
 * @param {T} mat
 * @param {keyof typeof KINDS} kind
 * @returns {T}
 */
export function weather(mat, kind) {
  const patch = getPatch(kind);
  mat.userData.wear = patch;
  mat.onBeforeCompile = patch;
  mat.customProgramCacheKey = () => `wear/${kind}`;
  return mat;
}

/** 新しい部品の材質を写して、古い道路の設備に使う組を作る。古びると見分けの付かないものは、描く回数を減らすため1つにまとめる */
export function createOldMaterials(mats) {
  const old = (mat, kind) => weather(mat.clone(), kind);
  const metal = old(mats.galvanized, "galvanized");
  const dark = old(mats.darkMetal, "sooty");
  return {
    ...mats,
    galvanized: metal,
    stainless: metal,
    darkMetal: dark,
    conduit: dark,
    concrete: old(mats.concrete, "slab"),
  };
}

/**
 * コンクリートの絵を、実寸と上下の向きを合わせて貼り直す。横が道や壁に沿った方向、縦が高さ
 * @param {THREE.Object3D} root
 * @param {THREE.Material} mat この材質の面だけ
 * @param {number} size 絵の一辺の実寸[m]
 */
export function mapByWorldSize(root, mat, size) {
  root.updateWorldMatrix(true, true);
  const p = new THREE.Vector3();
  const n = new THREE.Vector3();
  const normalMatrix = new THREE.Matrix3();
  root.traverse((obj) => {
    if (!obj.isMesh || obj.material !== mat) return;
    obj.geometry = obj.geometry.clone();
    const { position, normal, uv } = obj.geometry.attributes;
    normalMatrix.getNormalMatrix(obj.matrixWorld);
    for (let i = 0; i < position.count; i++) {
      p.fromBufferAttribute(position, i).applyMatrix4(obj.matrixWorld);
      n.fromBufferAttribute(normal, i).applyMatrix3(normalMatrix);
      const [ax, ay, az] = [Math.abs(n.x), Math.abs(n.y), Math.abs(n.z)];
      if (ay > ax && ay > az) uv.setXY(i, p.x / size, p.z / size);
      else uv.setXY(i, (ax > az ? p.z : p.x) / size, p.y / size);
    }
  });
}
