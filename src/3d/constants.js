/**
 * 第3世代 横型トンネル警報表示板（TIB）3Dモデル 物理寸法・定数定義
 *
 * 実測・仕様根拠:
 * - 国土交通省「道路トンネル非常用設備 機器仕様書」（令和3年3月）5-2 警報表示板
 *   - 上段「トンネル内」1文字公称寸法: 縦180mm × 横150mm（6×5ドット, 30mmピッチ）
 *   - 下段4文字 1文字公称寸法: 縦450mm × 横390mm（15×13ドット, 30mmピッチ）
 *   - 点滅灯: 毎分80回点滅（半周期 375ms）
 * - 座標変換基準: 下段1窓幅 176 SVG単位 = 0.390 m（S = 0.002215909 m/SVG単位）
 * - 原点: 地表面（y = 0）、筐体水平中心（x = 0）、筐体前面パネル基準面（z = 0）
 */
import { PORTAL_Z } from "./layout.js";

export const SVG_SCALE = 0.390 / 176; // ≈ 0.002215909 m per SVG unit
export const SVG_CX = 690;
export const SVG_CY = 292;
export const HOUSING_CENTER_Y = 5.18; // 下の腕の下端が 約4.53m（道路建築限界4.5m以上）になる高さ

export const svgToX = (sx) => (sx - SVG_CX) * SVG_SCALE;
export const svgToY = (sy) => HOUSING_CENTER_Y - (sy - SVG_CY) * SVG_SCALE;
export const svgLen = (d) => d * SVG_SCALE;

// 筐体外形: 名古屋電機工業「警報表示板（TIB）」の公表寸法 W2,100×H1,100×D200mm
const HOUSING_W = 2.1;
const HOUSING_H = 1.1;
const HOUSING_D = 0.2;
const HOUSING_BOTTOM_Y = svgToY(522) - 0.016;
const HOUSING_LEFT_X = -HOUSING_W / 2;
const HOUSING_TOP_Y = HOUSING_BOTTOM_Y + HOUSING_H;

// 支柱・腕: 星和電機の設置写真の比率（箱幅2.1mとして支柱φ240〜270mm、箱まで0.7〜0.9m）に近いJIS鋼管径
const MAST_R = 0.2674 / 2; // 250A
const ARM_R = 0.1143 / 2; // 100A
const MAST_GAP = 0.8; // 支柱表面〜筐体側面

export const DIM = {
  // 筐体外形
  housingW: HOUSING_W,
  housingH: HOUSING_H,
  housingD: HOUSING_D,
  housingLeftX: HOUSING_LEFT_X,
  housingRightX: HOUSING_W / 2,
  housingBottomY: HOUSING_BOTTOM_Y,
  housingTopY: HOUSING_TOP_Y,
  housingCenterY: HOUSING_BOTTOM_Y + HOUSING_H / 2,
  sheetT: 0.0023, // 鋼板 t2.3（国交省仕様書: SPCC t2.3以上）
  bendR: 0.006, // 板金の曲げ外R
  hem: 0.015, // 板端の折り返し幅

  faceBottomY: svgToY(522),
  seamY: svgToY(260),

  // 深型サンバイザー（庇）: 上端 225mm 突出、下端 55mm 突出の傾斜側板
  visorTopDepth: 0.225,
  visorBottomDepth: 0.055,

  // 点滅灯（レンズ有効口径 φ270mm。国交省仕様書: 250〜300mm程度）
  lampY: svgToY(188),
  lampYellowX: svgToX(352),
  lampRedX: svgToX(1028),
  lampGlassR: 0.135,
  lampRubberR: 0.14,
  lampBezelR: 0.149,

  // 上段「トンネル内」独立固定箱
  upperBoxW: svgLen(516),
  upperBoxH: svgLen(132),
  upperBoxCenterX: svgToX(690),
  upperBoxCenterY: svgToY(184),
  upperBoxDepth: 0.028,
  upperInnerW: svgLen(472),
  upperInnerH: svgLen(90),
  upperInnerX0: svgToX(454),
  upperInnerY0: svgToY(136),
  upperDivW: svgLen(23),

  // 下段 15×13ドット×4窓（格子ルーバー付き）
  lowerWinW: 0.390,
  lowerWinH: 0.450,
  lowerWinGap: svgLen(28),
  lowerWinPadX: svgLen(22),
  lowerWinTopY: svgToY(282),
  lowerFaceLeftX: svgToX(274),
  lowerCols: 13,
  lowerRows: 15,
  louverDepth: 0.022,
  louverThick: 0.0022,

  // 片持支柱・腕（下の腕は筐体の下を右端まで通り、筐体を受ける）
  mastX: HOUSING_LEFT_X - MAST_GAP - MAST_R,
  mastR: MAST_R,
  mastZ: -HOUSING_D / 2,
  mastTopY: HOUSING_TOP_Y + 0.18,
  mastBaseY: 0.22, // コンクリート基礎天端（歩道面 +80mm）
  armR: ARM_R,
  armUpperY: HOUSING_TOP_Y - 0.17,
  armLowerY: HOUSING_BOTTOM_Y - 0.012 - ARM_R,
};

export const PAINT_PALETTES = {
  brown: {
    label: "景観ブラウン（ダークブラウン）",
    shell: 0x453b3d,
    face: 0x5c5154,
    upperBox: 0x675b5e,
    divider: 0x564c4f,
    visorInner: 0x262022,
    mast: 0x4a4042,
    arm: 0x4f4547,
    flange: 0x403739,
    rearDoor: 0x4d4345,
    chipOpacity: 0.85,
  },
  // 国交省仕様書: 前面は黒色半艶、内外面はマンセル N7.0 艶有り（N7.0 ≒ sRGB 173）
  gray: {
    label: "国交省標準 前面黒・外面 N7.0",
    shell: 0xadadad,
    face: 0x1b1c1e,
    upperBox: 0x202123,
    divider: 0x1b1c1e,
    visorInner: 0x18191b,
    mast: 0xadadad,
    arm: 0xadadad,
    flange: 0xadadad,
    rearDoor: 0xadadad,
    chipOpacity: 0.12,
  },
};

// 左車線を走る乗用車の運転席（右ハンドル）。目の高さは道路構造令の視距の基準と同じ 1.2m
// 画角は、画面で見る文字の大きさが実際の見え方に近づくよう狭める
export const DRIVER = {
  x: 1.4,
  eyeY: 1.2,
  fov: 24,
  minHfov: 18,
  speedKmh: 50, // この区間の最高速度
  startZ: 120,
  stopZ: PORTAL_Z + 20, // 警報が出ているときに止まる位置（坑口の20m手前）
  endZ: PORTAL_Z - 10, // 警報が出ていないときの終点（坑内）
  decel: 3.0, // m/s²（ふつうのブレーキよりやや強め）
};

// 縦持ちのスマホなど幅の狭い画面では、横が切れないように引いて見せる
// - fit: { x, width }: x を中心に width[m] が入る距離まで下がる
// - minHfov: 横の画角[度]がこれを下回らないよう、画角のほうを広げる（運転者の目線は立つ場所を変えられないため）
export const CAMERA_PRESETS = {
  threeQuarter: {
    label: "斜め正面",
    pos: [1.95, 5.35, 3.75],
    target: [-0.42, 5.12, -0.05],
    fit: { x: 0, width: 2.45 },
  },
  front: {
    label: "正面",
    pos: [-0.40, 5.18, 3.85],
    target: [-0.40, 5.18, 0.0],
    fit: { x: 0, width: 2.45 },
  },
  driver: {
    label: "運転者の目線",
    pos: [DRIVER.x, DRIVER.eyeY, 50.0],
    target: [0.9, 3.0, 0.0],
    fov: DRIVER.fov,
    minHfov: DRIVER.minHfov,
  },
  rear: {
    label: "背面保守扉",
    pos: [-1.35, 5.55, -3.35],
    target: [-0.25, 5.10, -0.25],
    fit: { x: 0, width: 2.5 },
  },
  louver: {
    label: "ルーバー接写",
    pos: [0.55, 4.84, 0.72],
    target: [0.18, 4.84, 0.0],
  },
  lamp: {
    label: "点滅灯接写",
    pos: [-0.50, 5.44, 0.84],
    target: [-0.75, 5.41, 0.02],
  },
  flange: {
    label: "支柱・フランジ",
    pos: [-0.95, 5.35, 1.90],
    target: [-1.55, 5.18, -0.20],
  },
  fullPole: {
    label: "支柱全体",
    pos: [2.25, 3.15, 7.90],
    target: [-0.60, 3.05, -0.15],
    fit: { x: -0.4, width: 3.9 },
  },
  panel: {
    label: "機側操作盤",
    pos: [-0.75, 1.95, -3.05],
    target: [-1.95, 1.25, -0.50],
  },
  approach: {
    label: "坑口全景",
    pos: [1.55, 3.25, PORTAL_Z + 24.0],
    target: [2.20, 4.05, PORTAL_Z + 6.0],
  },
};

/**
 * 3Dモデル内 標識・銘板・路面標示用フォントファミリー定義
 * - naaru: 写研ナール（公団丸ゴシック）系 — 道路標識・補助標識・非常設備表示
 * - gona:  写研ゴナ（極太広懐角ゴシック）系 — トンネル坑口扁額・管理銘板・制御盤
 * - pavementHand: 溶融式手引き施工の独特な手書き書体 — 路面標示（速度落せ・50）
 */
export const SIGN_FONTS = {
  naaru: '"M PLUS Rounded 1c", "Hiragino Maru Gothic ProN", "Kosugi Maru", sans-serif',
  gona: '"Zen Kaku Gothic New", "Hiragino Kaku Gothic ProN", "Noto Sans JP", sans-serif',
  pavementHand: '"Yusei Magic", "Klee One", "Hiragino Kaku Gothic ProN", sans-serif',
  specMono: '"Zen Kaku Gothic New", "BIZ UDGothic", monospace',
};

/**
 * 3Dビューア 時代考証シナリオ定義（将来の時代切替・路線拡張用ベースメタデータ）
 * - 時代設定: 2000年（平成12年）春 — 中央省庁再編（2001年1月）直前の建設省直轄国道
 * - 対比構造: 1970年（昭和45年・高度経済成長期）開通の築30年トンネルに、
 *             2000年3月に最新鋭LED横型警報表示板（標準グレーN7.0）が新設された直後
 */
export const SCENARIO_2000 = {
  eraYear: 2000,
  eraLabel: "平成12年（2000年）春",
  administrator: "建設省 関東地方建設局",
  office: "国見国道工事事務所",
  routeName: "一般国道508号（国見峠）",
  tunnelName: "国見トンネル",
  tunnelOpenedYear: 1970,
  tunnelLengthMeters: 1240,
  kilopost: "KP 14.2",
  tibInstalled: "平成12年3月",
  tibCode: "TIB-03-A",
  climate: "非積雪・山間部",
  tunnelLighting: "低圧ナトリウムランプ（SOX・単色橙光）",
  streetLighting: "コブラヘッド型 高圧ナトリウムランプ（HPS・黄金橙光）",
};
