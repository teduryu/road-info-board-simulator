/**
 * 道沿いに足された小さなもの。地点標、国道番号の標識、送水口、古い字幕式の情報板
 *
 * - 地点標: 1964年の通達どおり、黄色の地に黒の文字、終点に向かって左側、100mごと。柱の大きさは推定。
 *   表示板の所は基礎と重なるため、通達の認める20mの中でずらしている。トンネルでは壁に直接付けてよい
 * - 送水口: 1981年の基準では、付けるなら両方の坑口が標準。形と、この長さのトンネルに要るかは推定
 * - 字幕式の情報板: 1972年の規格のB型（1,100mm四方、手で巻く幕）。置き場所と、出ている文は推定
 */

import { BORE, OLD_BOARD, PORTAL_Z, SIGN_ROUTE_Z } from "../../layout.js";

const GROUND = 0.13;

function addKiloPosts(kit) {
  [["kilo1", 99.2], ["kilo2", -17.4]].forEach(([cell, z]) => {
    kit.box(0.13, 0.66, 0.13, -1.52, GROUND + 0.31, z, "concrete", { pz: cell, nz: cell });
    kit.box(0.34, 0.06, 0.34, -1.52, GROUND + 0.005, z, "concrete");
  });
  kit.box(0.05, 0.66, 0.13, -2.62, 1.45, PORTAL_Z + 2.6, "kilo3");
}

function addRouteSign(kit) {
  const x = -1.5;
  const z = SIGN_ROUTE_Z;
  kit.post(0.0303, 0.0303, 2.95, x, GROUND, z, "steel", 12);
  kit.post(0.07, 0.08, 0.05, x, GROUND - 0.01, z, "concrete", 12);
  kit.sheet(0.6, 0.548, x, GROUND + 2.66, z + 0.050, "route");
  kit.sheet(0.6, 0.548, x, GROUND + 2.66, z + 0.046, "routeBack");
  [0.1, -0.08].forEach((dy) => kit.box(0.34, 0.026, 0.016, x, GROUND + 2.66 + dy, z + 0.036, "steel"));
}

function addInlet(kit) {
  const x = BORE.cx + BORE.rx + 0.50;
  const y = 1.0; // 柵の上から見える高さ
  const z = PORTAL_Z;
  kit.box(0.30, 0.40, 0.10, x, y, z + 0.05, "red");
  [-0.07, 0.07].forEach((dx) => {
    kit.rod([x + dx, y - 0.02, z + 0.09], [x + dx * 1.15, y - 0.05, z + 0.21], 0.040, "brass", 12);
    kit.rod([x + dx * 1.15, y - 0.05, z + 0.21], [x + dx * 1.2, y - 0.055, z + 0.235], 0.047, "brass", 12);
  });
  kit.sheet(0.30, 0.09, x, y + 0.29, z + 0.06, "inlet");
}

function addOldBoard(kit) {
  const { x, z } = OLD_BOARD;
  const bottom = GROUND + 1.42;
  const d = 0.3;
  const cy = bottom + 0.55;
  const brown = "ochreDark";
  kit.box(1.1, 1.1, d, x, cy, z - d / 2, "ochre", { pz: "oldBoard" });
  // 前へ傾いたひさしと、三角の側板
  kit.box(1.14, 0.02, 0.24, x, bottom + 1.11, z + 0.1, "ochre");
  kit.box(1.14, 0.05, 0.012, x, bottom + 1.09, z + 0.22, brown);
  [-1, 1].forEach((s) => kit.box(0.012, 0.26, 0.11, x + s * 0.555, bottom + 0.98, z + 0.055, "ochre"));
  // 受けの金具、1本の柱、基礎、幕を巻く把手
  kit.box(0.4, 0.07, 0.24, x, bottom - 0.035, z - d / 2, brown);
  kit.post(0.07, 0.07, 1.5, x, GROUND - 0.06, z - d / 2, brown, 14);
  kit.post(0.09, 0.09, 0.05, x, bottom - 0.12, z - d / 2, brown, 14);
  kit.box(0.5, 0.12, 0.5, x, GROUND + 0.01, z - d / 2, "concrete");
  kit.box(0.05, 0.52, 0.2, x + 0.575, bottom + 0.4, z - d / 2, brown);
  [0.24, 0.40, 0.56].forEach((dy) => kit.rod([x + 0.6, bottom + dy, z - d / 2], [x + 0.66, bottom + dy, z - d / 2], 0.014, "steel"));
  // 裏の扉と、地面へ入る電線管
  kit.box(0.96, 0.94, 0.012, x, cy, z - d - 0.006, brown);
  kit.rod([x + 0.16, bottom, z - d / 2], [x + 0.16, GROUND - 0.1, z - d / 2], 0.02, "steel");
}

export function addRoadsideAdded(kit) {
  addKiloPosts(kit);
  addRouteSign(kit);
  addInlet(kit);
  addOldBoard(kit);
}
