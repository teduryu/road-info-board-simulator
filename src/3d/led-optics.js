/**
 * 第3世代 横型TIB 表示部LED・点滅灯の発光色と昼夜の明るさ（上段・下段・点滅灯で共用）
 *
 * 色の考え方:
 * - 画面全体は最後に ACES トーンマッピングを通るため、白を足して明るく見せると赤が桃色、橙が白に寄る。
 *   発光は「単色のまま強くする」だけにして、文字色を保つ。
 *
 * 明るさの考え方（国交省「道路トンネル非常用設備 機器仕様書」令和3年3月 5-2 警報表示板）:
 * - 昼間（標準）: 赤 1,040 cd/m2 以上・橙 1,890 cd/m2 以上
 * - 夜間（標準）: 赤 85 cd/m2・橙 205 cd/m2（自動点滅器で表示部と点滅灯を減光）
 * - 夜の場面はカメラ側も露出を上げて撮る想定なので、減光比に露出の持ち上げ分を掛けて画面上の明るさにする。
 */

import * as THREE from "three";
import { LED_ELEMENTS, LED_LUMINANCE, NIGHT_CAMERA_GAIN } from "../core/led-luminance.js";

// 画面上の基準値（リニアHDR）。仕様値ではなく見え方の調整値
const DAY_SIGNAL = 1.2;

/** 点滅灯の夜間の明るさ（昼=1.0）。仕様書に点滅灯の輝度値は無いため、文字が読める範囲の調整値 */
export const LAMP_NIGHT_SIGNAL = 0.5;

/** 画面上のLEDの明るさ（リニアHDRの倍率） */
export function ledSignal(colorMode, isNight) {
  const spec = LED_LUMINANCE[colorMode];
  if (!spec) return 0;
  return isNight ? DAY_SIGNAL * (spec.night / spec.day) * NIGHT_CAMERA_GAIN : DAY_SIGNAL;
}

const colorsOf = (pick) => Object.fromEntries(Object.entries(LED_ELEMENTS).map(([key, v]) => [key, pick(v)]));
const toColor = (rgb) => new THREE.Color(...rgb);

/** 離れて見たときの発光色（リニア） */
export const LED_COLOR = colorsOf((v) => toColor(v.mixed));
/** 下段1ドット内の3粒それぞれの色 */
export const LED_SUBPIXEL_COLORS = colorsOf((v) => v.dot.map(toColor));
/** 上段1ドット内の7粒（中央と、まわりの6つ）それぞれの色 */
export const LED_CLUSTER_COLORS = colorsOf((v) => v.cluster.map(toColor));

/** 上段・下段の砲弾型LEDで共用するGLSL */
export const LED_GLSL = /* glsl */ `
  // 砲弾型LEDの指向性。正面ほど強いが、白は混ぜず素子の色のまま強める
  vec3 ledEmission(vec3 color, float ndv, float gain) {
    float beam = mix(0.42, 1.0, pow(ndv, 1.6));
    float core = 1.0 + 0.55 * pow(ndv, 4.0);
    return color * beam * core * gain;
  }

  // 近くでは素子ごとの色が見え、離れると目の中で混ざって1つの色に見える
  vec3 ledBlend(vec3 own, vec3 mixed, float dist) {
    return mix(own, mixed, smoothstep(1.3, 3.2, dist));
  }

  // 離れると素子が画素より小さくなり、黒い地と平均されて昼は沈んで見える。その分だけ昼の遠目を持ち上げる
  float ledDistanceGain(float dist, float night) {
    return 1.0 + 1.1 * smoothstep(4.0, 11.0, dist) * (1.0 - night);
  }

  // 消灯素子は周りの光を返すだけなので、夜は暗く沈む
  float ledUnlitAmbient(float night) {
    return mix(1.0, 0.16, night);
  }
`;

/**
 * UnrealBloomPass の抽出で、純赤の発光（赤のLEDと点滅灯）だけは輝度ではなく赤チャンネルの値で判定する。
 * 輝度のままだと純赤は明るくても閾値に届かず、にじみが出ない。
 * 路面の白線や坑内のナトリウム灯は、元の輝度判定のまま変えない。
 */
export function bloomPureRedByRedChannel(bloomPass) {
  const mat = bloomPass.materialHighPassFilter;
  const original = "float v = luminance( texel.xyz );";
  if (!mat.fragmentShader.includes(original)) {
    console.warn("UnrealBloomPass の抽出シェーダーが想定と違うため、赤のにじみ補正を省きます");
    return;
  }
  mat.fragmentShader = mat.fragmentShader.replace(
    original,
    `float redPurity = 1.0 - max( texel.g, texel.b ) / max( texel.r, 1e-4 );
			float v = mix( luminance( texel.xyz ), texel.r, smoothstep( 0.80, 0.92, redPurity ) );`
  );
  mat.needsUpdate = true;
}
