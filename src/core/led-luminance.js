/**
 * 表示板のLEDの昼夜の輝度（2D・3D共用）
 *
 * 国土交通省の機器仕様書「標準」の値（cd/m2）。
 * - 赤・橙: 道路トンネル非常用設備（令和3年3月）5-2、NHL形表示機（令和4年3月）とも同じ値
 * - 黄緑: NHL形表示機（令和4年3月）
 * 路側BL13形と図形情報板は値を確かめられていないため、同じ比で減光する。
 */
export const LED_LUMINANCE = {
  red: { day: 1040, night: 85 },
  amber: { day: 1890, night: 205 },
  green: { day: 1430, night: 120 },
};

/** 夜は目やカメラが暗さに慣れて明るく感じる。その分を減光比に掛ける倍率（仕様値ではなく見え方の調整値） */
export const NIGHT_CAMERA_GAIN = 9.0;

/** 2Dで描くLED1粒の色。昼は中心が白く飛び、夜は白飛びせず素子の色のまま沈む */
const DAY_TONES = {
  red: { main: [255, 70, 50], core: [255, 224, 216], halo: [255, 58, 38, 0.38] },
  amber: { main: [255, 170, 34], core: [255, 247, 214], halo: [255, 168, 28, 0.38] },
  green: { main: [79, 242, 124], core: [226, 255, 234], halo: [75, 240, 120, 0.36] },
};

const rgb = (c) => `rgb(${c.map((v) => Math.round(v)).join(",")})`;
const rgba = ([r, g, b, a]) => `rgba(${r},${g},${b},${a})`;

function buildNightTone(key) {
  const { day, night } = LED_LUMINANCE[key];
  const k = Math.pow((night / day) * NIGHT_CAMERA_GAIN, 1 / 2.2);
  const main = DAY_TONES[key].main.map((v) => v * k);
  const [r, g, b] = DAY_TONES[key].halo;
  return {
    main: rgb(main),
    core: rgb(main.map((v) => v + (255 - v) * 0.16)),
    halo: rgba([r, g, b, 0.2]),
  };
}

const TONES = Object.fromEntries(
  Object.entries(DAY_TONES).map(([key, t]) => [
    key,
    { day: { main: rgb(t.main), core: rgb(t.core), halo: rgba(t.halo) }, night: buildNightTone(key) },
  ])
);

/**
 * @param {"red" | "amber" | "green"} colorKey
 * @param {boolean} isNight
 * @returns {{ main: string, core: string, halo: string }}
 */
export function ledTone(colorKey, isNight) {
  return (TONES[colorKey] || TONES.amber)[isNight ? "night" : "day"];
}
