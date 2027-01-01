/**
 * 道路の線形と、表示板・坑口・道路付属物の置き場所
 *
 * 表示板は原点（z = 0）。車は +Z 側から -Z 側（坑口）へ進む。
 * 坑口までの距離は、国土交通省 中部地方整備局「道路設計要領」（2014年3月版）の
 * 「設計速度60km/hでトンネル入口の100m手前（95〜105m）を標準」に合わせる。
 */
export const PORTAL_Z = -100;
export const TUNNEL_LEN = 28.0; // 設備まで作り込む区間
export const TUNNEL_DEPTH = 240.0; // その奥。壁と路面、灯、50mおきの設備だけを置く

/** 坑内の断面（道路の中心線を x = 0 とする） */
export const BORE = {
  cx: 2.78, // 中央線
  rx: 4.50, // 内空半幅（全幅9.0m）
  wallH: 2.30, // 側壁の立ち上がり
  ry: 4.30, // アーチの半径（頂部 6.60m）
};

// 消火栓は50mおき（道路トンネル非常用施設設置基準、1981年）。誘導表示板の間隔は推定で、坑口の近くには置かない
export const HYDRANT_PITCH = 50;
export const HYDRANT_FIRST = 8.5;
export const GUIDE_SIGN_PITCH = 50;
export const ROAD_START_Z = 165;

export const ROAD_LEN = ROAD_START_Z - (PORTAL_Z - TUNNEL_LEN);
export const ROAD_CENTER_Z = (ROAD_START_Z + PORTAL_Z - TUNNEL_LEN) / 2;
export const APPROACH_LEN = ROAD_START_Z - PORTAL_Z;

// 坑口前の切土（もたれ式擁壁＋法枠）は坑口から WALL_LEN まで。そこから WALL_TAPER で擁壁の高さを落とし、自然斜面へ移る
export const WALL_LEN = 28.0;
export const WALL_TAPER = 10.0;
/** 歩道は擁壁の前だけにあり、ここから手前は路肩と側溝だけになる */
export const WALK_END_Z = PORTAL_Z + WALL_LEN + WALL_TAPER;

/** 擁壁の高さの割合（坑口側 1 → 擁壁の端 0.08） */
export function wallHeightRatio(z) {
  const t = (z - (PORTAL_Z + WALL_LEN)) / WALL_TAPER;
  return 1 - 0.92 * Math.min(1, Math.max(0, t));
}

// ガードレール [x, z始点, z終点, 車道の向き, 支柱間隔m, 反射体の色, 新しいか]
// 表示板の前だけは、2000年の工事で新しい基準（1999年4月から）の柵に替えた。ほかは古いまま
// 表示板の支柱と坑口まわりは Gr-B-2E、谷側の一般部は Gr-B-4E
export const GUARDRAIL_RUNS = [
  { x: -1.84, z0: 1.8, z1: 22.0, face: 1, step: 2, delin: "white", isNew: true },
  { x: -1.84, z0: -16.0, z1: -1.8, face: 1, step: 2, delin: "white", isNew: true },
  { x: -1.84, z0: PORTAL_Z + 0.7, z1: PORTAL_Z + 24.0, face: 1, step: 2, delin: "white" },
  { x: 7.38, z0: PORTAL_Z + 0.7, z1: PORTAL_Z + 24.0, face: -1, step: 2, delin: "amber" },
  // 電気室の敷地の出入口だけ、柵が切れる
  { x: 7.38, z0: PORTAL_Z + 26.0, z1: -51.5, face: -1, step: 4, delin: "amber" },
  { x: 7.38, z0: -43.5, z1: 150.0, face: -1, step: 4, delin: "amber" },
];

/** 電気室とポンプ室、水槽を置いた谷側の平らな敷地 */
export const YARD = { x0: 8.3, x1: 17.2, z0: -59.0, z1: -37.5, y: 0.02 };
/** 谷側に並ぶ電柱 [x, z]。最後の1本が敷地の中にある */
export const UTILITY_POLES = [[9.2, 176.5], [9.2, 140.5], [9.2, 104.5], [9.2, 68.5], [9.2, 32.5], [9.2, -3.5], [9.9, -39.0]];
/** 1972年の規格の、幕を手で巻く情報板。表示板の手前に残っている */
export const OLD_BOARD = { x: -2.42, z: 26 };
/** 架空の国道の番号。欠番から選ぶ（59〜100、109〜111、214〜216 は、いまの国道にない） */
export const ROUTE_NUMBER = "59";
export const SIGN_ROUTE_Z = -26;

export const SIGN_SPEED_Z = 40; // 規制標識「最高速度50」
export const SIGN_TUNNEL_Z = PORTAL_Z + 30; // 警戒標識「その他の危険（トンネル内点灯）」
export const LAMP_BOARD = { x: -1.55, z: 14.5 }; // 表示板の手前（左）
export const LAMP_PORTAL = { x: 7.1, z: PORTAL_Z + 16.3 }; // 坑口（右）

/** 谷の向かいの集落。段々にならした平らな所 [x始点, x終点, z始点, z終点, 高さ] */
export const TERRACES = {
  house: { x0: 30.0, x1: 50.0, z0: -33.0, z1: 7.0, y: -2.6 },
  upperField: { x0: 20.5, x1: 29.0, z0: -31.0, z1: 5.0, y: -4.5 },
  lowerField: { x0: 20.5, x1: 31.0, z0: 7.5, z1: 27.0, y: -5.2 },
};
