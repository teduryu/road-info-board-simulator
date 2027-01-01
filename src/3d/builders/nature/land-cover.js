/**
 * 山の使われ方。どこが杉の植林で、どこが雑木林、草の斜面、集落か
 *
 * 場面は2000年4月下旬。杉は1970年ごろまでに盛んに植えられ、30年ほどで高さ約17m、1haに1,400〜1,900本になる
 * （愛知県のスギ人工林の収穫表、地位3級、3,000本植え、30年）。植林の区画の境はまっすぐで、列もそろう。
 * 置き場所は架空で、道路と表示板の見え方に合わせて決めた
 */

import { BORE, PORTAL_Z, ROAD_START_Z, TERRACES, WALL_LEN, YARD } from "../../layout.js";

const CX = BORE.cx;
/** 集落と田畑のまわりの、木を植えない範囲 */
const VILLAGE = { x0: 16.5, x1: 53.0, z0: -36.0, z1: 31.0 };

/** 集落の上の斜面の、杉を伐って植え直した区画。境はまっすぐ */
const inCut = (x, z) => x > 57 && x < 96 && z + (x - 57) * 0.16 > -4 && z + (x - 57) * 0.16 < 33;

const inside = (r, x, z, m = 0) => x > r.x0 - m && x < r.x1 + m && z > r.z0 - m && z < r.z1 + m;
/** 電気室の敷地。道路側は柵まで */
export const inYard = (x, z, m) => x > YARD.x0 && x < YARD.x1 + m && z > YARD.z0 - m && z < YARD.z1 + m;
export const inVillage = (x, z, m = 0) => inside(VILLAGE, x, z, m);
export const inTerrace = (x, z, m = 0) => Object.values(TERRACES).some((t) => inside(t, x, z, m));

/** 遠くの斜面の、植林の区画。1つずつ境のまっすぐな四角にする */
function farBlock(x, z) {
  const i = Math.floor((z + 150 + x * 0.18) / 46);
  const j = Math.floor((x - z * 0.12) / 38);
  return (((i * 7 + j * 11) % 5) + 5) % 5 < 3 ? "cedar" : "wood";
}

/**
 * @returns {"cedar" | "wood" | "grass" | "cut"} その場所の覆われ方（道路と構造物の中かどうかは見ない）
 */
export function landCover(x, z) {
  const d = Math.abs(x - CX);
  const left = x < CX;

  // 坑口の上と裏。切った斜面の肩は雑木が生え、その外は植林
  if (z < PORTAL_Z - 1) {
    if (d < 7.6 && z > PORTAL_Z - 4) return "grass";
    if (left) return z < PORTAL_Z - 20 && d < 34 ? "cedar" : "wood";
    return d < 15 ? "wood" : "cedar";
  }
  // 坑口の前。擁壁と法面より上
  if (z < PORTAL_Z + WALL_LEN + 8) {
    if (d < (left ? 15.2 : 20)) return "grass";
    return left || d < 28 ? "wood" : "cedar";
  }
  if (left) {
    if (d < 11.2) return "grass";
    return z > -7 ? "cedar" : "wood";
  }
  if (z > ROAD_START_Z + 8) return "cedar";
  if (d < (z < YARD.z0 + 4 ? 20 : 14.2) || inVillage(x, z) || inYard(x, z, 3.5)) return "grass";
  if (inCut(x, z)) return "cut";
  if (d > 50) return farBlock(x, z);
  return z > 56 ? "cedar" : "wood";
}
