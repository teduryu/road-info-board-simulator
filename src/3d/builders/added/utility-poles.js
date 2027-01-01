/**
 * 電柱と電線。電気（高圧3本と低圧3本）と電話の線が、谷側に沿って電気室まで来る。柱の間隔と高さは推定
 */

import * as THREE from "three";
import { UTILITY_POLES, YARD } from "../../layout.js";

const HV_Y = 11.55;
const LV_Y = 9.7;
const TEL_Y = 6.4;
const HV_X = [-0.72, 0.12, 0.72];
const LV_X = [-0.48, 0, 0.48];
const SPAN_SAG = 0.42;

function addPole(kit, x, y, z) {
  kit.post(0.095, 0.17, 12.2, x, y - 0.3, z, "pole", 12);
  kit.box(1.7, 0.075, 0.075, x, y + HV_Y - 0.16, z + 0.13, "steel");
  HV_X.forEach((dx) => {
    kit.post(0.05, 0.07, 0.16, x + dx, y + HV_Y - 0.12, z + 0.13, "porcelain", 8);
  });
  kit.box(1.2, 0.07, 0.07, x, y + LV_Y - 0.12, z + 0.13, "steel");
  LV_X.forEach((dx) => kit.post(0.035, 0.035, 0.09, x + dx, y + LV_Y - 0.09, z + 0.13, "porcelain", 8));
  kit.box(0.26, 0.05, 0.05, x - 0.15, y + TEL_Y, z + 0.1, "steel");
  // 足場ボルトと、柱の番号の札
  for (let k = 0; k < 14; k++) {
    const side = k % 2 ? 1 : -1;
    kit.rod([x + side * 0.1, y + 2.4 + k * 0.45, z], [x + side * 0.28, y + 2.4 + k * 0.45, z], 0.009, "steel", 5);
  }
  kit.box(0.012, 0.3, 0.1, x - 0.166, y + 1.9, z, "white");
}

/**
 * @param {(x: number, z: number) => number} sampleH 地形の高さ
 * @returns {THREE.LineSegments} 電線
 */
export function addUtilityPoles(kit, sampleH) {
  const feet = UTILITY_POLES.map(([x, z]) => [x, sampleH(x, z), z]);
  feet.forEach(([x, y, z]) => addPole(kit, x, y, z));

  const pts = [];
  const hang = (a, b, sag, n = 14) => {
    const at = (t) => [0, 1, 2].map((k) => a[k] + (b[k] - a[k]) * t - (k === 1 ? sag * 4 * t * (1 - t) : 0));
    for (let i = 0; i < n; i++) pts.push(...at(i / n), ...at((i + 1) / n));
  };
  for (let i = 1; i < feet.length; i++) {
    const [[ax, ay, az], [bx, by, bz]] = [feet[i - 1], feet[i]];
    HV_X.forEach((dx) => hang([ax + dx, ay + HV_Y + 0.05, az + 0.13], [bx + dx, by + HV_Y + 0.05, bz + 0.13], SPAN_SAG));
    LV_X.forEach((dx, k) => hang([ax + dx, ay + LV_Y, az + 0.13], [bx + dx, by + LV_Y, bz + 0.13], SPAN_SAG * (1.1 + k * 0.04)));
    // 電話の線は太い管のように見えるので、2本を重ねる
    [0, 0.045].forEach((dy) => hang([ax - 0.24, ay + TEL_Y + dy, az + 0.1], [bx - 0.24, by + TEL_Y + dy, bz + 0.1], SPAN_SAG * 1.25));
  }

  // 敷地の中の最後の柱: 変圧器、開閉器、引き下ろしの管、支線
  const [x, y, z] = feet.at(-1);
  [-0.42, 0.42].forEach((dx) => {
    kit.post(0.25, 0.25, 0.74, x + dx, y + 7.7, z - 0.32, "transformer", 16);
    kit.post(0.27, 0.27, 0.05, x + dx, y + 8.42, z - 0.32, "transformer", 16);
    [-0.09, 0.09].forEach((k) => kit.post(0.03, 0.045, 0.2, x + dx + k, y + 8.46, z - 0.32, "porcelain", 8));
  });
  kit.box(1.5, 0.08, 0.5, x, y + 7.64, z - 0.32, "steel");
  kit.box(0.5, 0.3, 0.24, x + 0.1, y + 10.6, z + 0.28, "steel");
  [-0.14, 0, 0.14].forEach((dx) => kit.post(0.022, 0.04, 0.36, x + dx, y + 9.0, z - 0.2, "porcelain", 8));
  kit.rod([x, y + 9.0, z - 0.2], [x, y + 0.02, z - 0.2], 0.05, "steel", 10);
  kit.tube([[x - 0.72, y + HV_Y, z + 0.13], [x - 0.5, y + 10.2, z - 0.1], [x - 0.14, y + 9.36, z - 0.2]], 0.009, "rubber", 10, 5);
  kit.tube([[x + 0.72, y + HV_Y, z + 0.13], [x + 0.5, y + 10.2, z - 0.1], [x + 0.14, y + 9.36, z - 0.2]], 0.009, "rubber", 10, 5);
  kit.box(0.16, 0.42, 0.36, x - 0.22, y + 1.35, z, "transformer"); // 電話の端子箱
  kit.sheet(0.34, 0.24, x - 0.19, y + 2.15, z - 0.01, "danger", -Math.PI / 2);
  hang([x, y + 10.9, z], [x, y, z - 5.2], 0, 1);
  kit.rod([x, y + 0.02, z - 5.2], [x, y + 2.05, z - 4.23], 0.03, "guard");
  // 建物への引き込み
  const bracket = [12.1, YARD.y + 3.5, -45.35];
  [-0.1, 0.1].forEach((dx) => hang([x + dx, y + LV_Y - 0.1, z], [bracket[0] + dx, bracket[1], bracket[2]], 0.25));
  hang([x - 0.24, y + TEL_Y, z], [bracket[0] - 0.3, bracket[1] - 0.25, bracket[2]], 0.2);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
  const wires = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: 0x17191a, transparent: true, opacity: 0.8 }));
  wires.name = "Overhead_Wires";
  return wires;
}
