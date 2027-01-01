/**
 * 電気室とポンプ室、消火用の水槽（1980年代前半に足した想定）
 *
 * - 水槽の大きさ: 消火栓3個を40分使う水（約16m³。道路トンネル非常用施設設置基準、1981年）が入る
 * - 建物の外観、大きさ、位置は推定
 */

import { PORTAL_Z, YARD } from "../../layout.js";

const HOUSE = { x: 13.2, z: -48.6, w: 4.2, len: 6.4, h: 3.1 };
const TANK = { x: 13.3, z: -55.2, w: 4.4, len: 3.6, h: 1.25 };

/** 柵。角の柱と、2mごとの網 */
function addFence(kit, ground) {
  const [x0, x1, z0, z1] = [YARD.x0 + 1.5, YARD.x1 - 0.6, YARD.z0 + 0.6, YARD.z1 + 0.2];
  const run = (ax, az, bx, bz, gaps = []) => {
    const len = Math.hypot(bx - ax, bz - az);
    const n = Math.round(len / 2);
    const turn = Math.atan2(-(bz - az), bx - ax);
    for (let i = 0; i <= n; i++) {
      const [x, z] = [ax + ((bx - ax) * i) / n, az + ((bz - az) * i) / n];
      kit.post(0.03, 0.03, 1.95, x, ground, z, "steel", 6);
      if (i < n && !gaps.includes(i)) kit.sheet(len / n, 1.8, x + (bx - ax) / n / 2, ground + 0.98, z + (bz - az) / n / 2, "fence", turn);
    }
  };
  run(x0, z0, x0, z1, [5, 6]); // 車の出入口は開いている
  run(x0, z1, x1, z1);
  run(x1, z1, x1, z0);
  run(x1, z0, x0, z0);
  // 開いた門扉。敷地の内側へ寄せてある
  const gate = z0 + ((z1 - z0) / Math.round((z1 - z0) / 2)) * 5;
  kit.sheet(1.9, 1.7, x0 + 0.95, ground + 0.95, gate + 0.06, "fence", 0);
  kit.sheet(0.42, 0.28, x0 - 0.03, ground + 1.35, gate - 1.0, "keepOut", -Math.PI / 2);
}

export function addPowerHouse(kit) {
  const g = YARD.y;
  const { x, z, w, len, h } = HOUSE;
  const front = x - w / 2; // 道路を向く面
  kit.box(w, h, len, x, g + h / 2, z, "houseSide", { nx: "houseFront", px: "houseFront", py: "roof", ny: "roof" });
  // 屋根の立ち上がり（四方の縁）と、陸屋根のへこみ
  kit.box(w + 0.16, 0.16, 0.16, x, g + h + 0.06, z - len / 2, "concrete");
  kit.box(w + 0.16, 0.16, 0.16, x, g + h + 0.06, z + len / 2, "concrete");
  kit.box(0.16, 0.16, len, x - w / 2, g + h + 0.06, z, "concrete");
  kit.box(0.16, 0.16, len, x + w / 2, g + h + 0.06, z, "concrete");
  // 扉の上のひさしと灯
  kit.box(0.62, 0.07, 2.0, front - 0.31, g + 2.62, z - 1.6, "concrete");
  kit.box(0.62, 0.07, 1.2, front - 0.31, g + 2.48, z + 1.7, "concrete");
  kit.box(0.12, 0.1, 0.24, front - 0.06, g + 2.8, z + 0.6, "white");
  // 雨どい、発電機の排気管、屋上の換気口
  kit.post(0.04, 0.04, h, front - 0.06, g, z + len / 2 - 0.16, "steel", 8);
  kit.rod([x + 1.2, g + 2.4, z + len / 2], [x + 1.2, g + 2.4, z + len / 2 + 0.3], 0.06, "rust");
  kit.rod([x + 1.2, g + 2.4, z + len / 2 + 0.3], [x + 1.2, g + 3.7, z + len / 2 + 0.3], 0.06, "rust");
  kit.post(0.16, 0.16, 0.34, x - 0.6, g + h, z - 1.2, "steel", 12);
  kit.post(0.27, 0.27, 0.07, x - 0.6, g + h + 0.34, z - 1.2, "steel", 12);
  // 引込みの計器箱と、屋根から下りる管
  kit.box(0.2, 0.62, 0.42, x - 1.1, g + 1.5, z + len / 2 + 0.1, "transformer", {}, Math.PI / 2);
  kit.rod([x - 1.1, g + 1.8, z + len / 2 + 0.06], [x - 1.1, g + 3.5, z + len / 2 + 0.06], 0.028, "steel");
  kit.lid(3.2, len + 1.4, front - 1.6, g + 0.05, z, "apron");

  // 半分埋まった水槽。点検口のふた、はしご、通気管、ポンプ室へ行く管
  const t = TANK;
  kit.box(t.w, t.h, t.len, t.x, g + t.h / 2, t.z, "tank", { py: "roof", ny: "roof" });
  kit.box(0.8, 0.08, 0.8, t.x - 1.3, g + t.h + 0.04, t.z + 0.7, "steel");
  kit.post(0.04, 0.04, 0.42, t.x + 1.5, g + t.h, t.z - 1.1, "steel", 8);
  kit.rod([t.x + 1.5, g + t.h + 0.42, t.z - 1.1], [t.x + 1.5, g + t.h + 0.30, t.z - 0.9], 0.04, "steel");
  [-0.18, 0.18].forEach((dz) => kit.rod([t.x - t.w / 2 - 0.08, g, t.z + 0.7 + dz], [t.x - t.w / 2 - 0.08, g + t.h + 0.5, t.z + 0.7 + dz], 0.018, "steel"));
  for (let y = 0.25; y < t.h + 0.1; y += 0.28) kit.rod([t.x - t.w / 2 - 0.08, g + y, t.z + 0.52], [t.x - t.w / 2 - 0.08, g + y, t.z + 0.88], 0.014, "steel");
  [0.55, 0.85].forEach((dy, i) => {
    const px = t.x - 1.6 + i * 0.5;
    kit.rod([px, g + dy, t.z + t.len / 2], [px, g + dy, z - len / 2], 0.055, i ? "red" : "steel", 10);
    kit.post(0.09, 0.09, 0.03, px, g + dy + 0.13, (t.z + t.len / 2 + z - len / 2) / 2, "red", 12);
    kit.post(0.018, 0.018, 0.14, px, g + dy, (t.z + t.len / 2 + z - len / 2) / 2, "steel", 6);
  });
  addFence(kit, g);
  // 坑口の歩道に続く、消火の水の弁のふた
  [-66.5, -79, PORTAL_Z + 2.2].forEach((vz) => kit.lid(0.34, 0.34, 7.0 + (vz < -62 ? 0.72 : 0), 0.148, vz, "valve"));
}

/** 電気室から坑口までの電線管。擁壁に沿って進み、坑門を上がってケーブルラックへつながる */
export function addPortalConduits(kit) {
  const wallX = (y) => 8.08 + (y / 3.3) * 0.32;
  const z0 = -70.2;
  const z1 = PORTAL_Z + 0.1;
  [0.52, 0.64, 0.76].forEach((y, i) => {
    const x = wallX(y) - 0.04;
    const r = i === 2 ? 0.02 : 0.028;
    kit.rod([x, y, z0], [x, y, z1], r, "steel");
    kit.rod([x, y, z0], [x, 0.1, z0 + 0.1 + i * 0.07], r, "steel");
    const up = 8.06 - i * 0.05;
    kit.rod([x, y, z1], [up, y, z1], r, "steel");
    kit.rod([up, y, z1], [up, 5.24, z1], r, "steel");
  });
  for (let z = z0 - 0.6; z > z1; z -= 1.9) kit.box(0.05, 0.36, 0.035, wallX(0.64) - 0.045, 0.64, z, "dark");
  for (let y = 1.3; y < 5; y += 1.1) kit.box(0.18, 0.035, 0.05, 8.01, y, z1, "dark");
  // 坑門の肩の接続箱から、坑内へ
  kit.box(0.5, 0.4, 0.2, 7.92, 5.36, PORTAL_Z + 0.14, "steel");
  kit.rod([7.7, 5.36, PORTAL_Z + 0.14], [6.35, 5.36, PORTAL_Z + 0.22], 0.032, "steel");
  kit.rod([6.35, 5.36, PORTAL_Z + 0.22], [5.72, 5.52, PORTAL_Z - 0.9], 0.032, "steel");
}
