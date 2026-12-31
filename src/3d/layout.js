/**
 * 道路の線形と、表示板・坑口・道路付属物の置き場所
 *
 * 表示板は原点（z = 0）。車は +Z 側から -Z 側（坑口）へ進む。
 * 坑口までの距離は、国土交通省 中部地方整備局「道路設計要領」（2014年3月版）の
 * 「設計速度60km/hでトンネル入口の100m手前（95〜105m）を標準」に合わせる。
 */
export const PORTAL_Z = -100;
export const TUNNEL_LEN = 28.0;
export const ROAD_START_Z = 165;

export const ROAD_LEN = ROAD_START_Z - (PORTAL_Z - TUNNEL_LEN);
export const ROAD_CENTER_Z = (ROAD_START_Z + PORTAL_Z - TUNNEL_LEN) / 2;
export const APPROACH_LEN = ROAD_START_Z - PORTAL_Z;
export const APPROACH_CENTER_Z = (ROAD_START_Z + PORTAL_Z) / 2;

// 坑口前の切土（もたれ式擁壁＋法枠）は坑口から WALL_LEN まで。そこから WALL_TAPER で擁壁の高さを落とし、自然斜面へ移る
export const WALL_LEN = 28.0;
export const WALL_TAPER = 10.0;

/** 擁壁の高さの割合（坑口側 1 → 擁壁の端 0.08） */
export function wallHeightRatio(z) {
  const t = (z - (PORTAL_Z + WALL_LEN)) / WALL_TAPER;
  return 1 - 0.92 * Math.min(1, Math.max(0, t));
}

// ガードレール [x, z始点, z終点, 車道の向き, 支柱間隔m, 反射体の色]
// 表示板の支柱と坑口まわりは Gr-B-2E、谷側の一般部は Gr-B-4E
export const GUARDRAIL_RUNS = [
  { x: -1.84, z0: 1.8, z1: 22.0, face: 1, step: 2, delin: "white" },
  { x: -1.84, z0: -16.0, z1: -1.8, face: 1, step: 2, delin: "white" },
  { x: -1.84, z0: PORTAL_Z + 0.7, z1: PORTAL_Z + 24.0, face: 1, step: 2, delin: "white" },
  { x: 7.38, z0: PORTAL_Z + 0.7, z1: PORTAL_Z + 24.0, face: -1, step: 2, delin: "amber" },
  { x: 7.38, z0: PORTAL_Z + 26.0, z1: 150.0, face: -1, step: 4, delin: "amber" },
];

export const SIGN_SPEED_Z = 40; // 規制標識「最高速度50」
export const SIGN_TUNNEL_Z = PORTAL_Z + 30; // 警戒標識「その他の危険（トンネル内点灯）」
export const LAMP_BOARD = { x: -1.55, z: 14.5 }; // 表示板の手前（左）
export const LAMP_PORTAL = { x: 7.1, z: PORTAL_Z + 16.3 }; // 坑口（右）
