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

export const SVG_SCALE = 0.390 / 176; // ≈ 0.002215909 m per SVG unit
export const SVG_CX = 690;
export const SVG_CY = 292;
export const HOUSING_CENTER_Y = 5.08; // 地上高 5.08m（筐体下端 約4.55m・道路建築限界4.5m準拠）

export const svgToX = (sx) => (sx - SVG_CX) * SVG_SCALE;
export const svgToY = (sy) => HOUSING_CENTER_Y - (sy - SVG_CY) * SVG_SCALE;
export const svgLen = (d) => d * SVG_SCALE;

export const DIM = {
  // 筐体外形（W 1,906mm × H 1,064mm × 奥行 320mm）
  housingW: svgLen(860),
  housingH: svgLen(480),
  housingD: 0.320,
  faceW: svgLen(832),
  faceH: svgLen(424),
  faceTopY: svgToY(98),
  faceBottomY: svgToY(522),
  faceCenterY: svgToY(310),
  seamY: svgToY(260),

  // 深型サンバイザー（庇）: 上端 225mm 突出、下端 55mm 突出の傾斜側板
  visorTopDepth: 0.225,
  visorBottomDepth: 0.055,
  visorWallThick: 0.016,

  // 点滅灯（φ244mm レンズ、外枠 φ273mm）
  lampY: svgToY(188),
  lampYellowX: svgToX(352),
  lampRedX: svgToX(1028),
  lampGlassR: svgLen(55),
  lampRubberR: svgLen(57.2),
  lampBezelR: svgLen(61.5),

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

  // 片持支柱・アーム・フランジ（背面中心 z = -0.405m）
  mastX: svgToX(85),
  mastR: 0.086, // φ172mm 鋼管（片持F型柱165A相当）
  mastTopY: svgToY(24),
  mastBaseY: 0.42, // コンクリート基礎天端
  armZ: -0.405,
  armUpperY: svgToY(188),
  armUpperR: svgLen(22),
  armLowerY: svgToY(405),
  armLowerR: svgLen(21),
  armEndX: 0.76, // 筐体背面の取付チャネルまで貫通支持
  flangeX: svgToX(131),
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
  gray: {
    label: "国交省標準 N7.0 グレー",
    shell: 0x8c9299,
    face: 0x9ea4ac,
    upperBox: 0xa6acb4,
    divider: 0x848a92,
    visorInner: 0x2a2d32,
    mast: 0x8e949c,
    arm: 0x949aa2,
    flange: 0x7a8088,
    rearDoor: 0x9298a0,
    chipOpacity: 0.12,
  },
};

export const CAMERA_PRESETS = {
  threeQuarter: {
    label: "斜め正面",
    pos: [1.55, 5.25, 3.05],
    target: [-0.22, 5.05, -0.05],
  },
  front: {
    label: "正面",
    pos: [-0.15, 5.08, 3.35],
    target: [-0.15, 5.08, 0.0],
  },
  rear: {
    label: "背面保守扉",
    pos: [-1.15, 5.15, -2.85],
    target: [-0.10, 5.05, -0.25],
  },
  louver: {
    label: "ルーバー接写",
    pos: [0.55, 4.74, 0.72],
    target: [0.18, 4.74, 0.0],
  },
  lamp: {
    label: "点滅灯接写",
    pos: [-0.52, 5.34, 0.78],
    target: [-0.75, 5.31, 0.02],
  },
  flange: {
    label: "支柱・フランジ",
    pos: [-0.75, 5.12, 1.35],
    target: [-1.18, 5.10, -0.35],
  },
  fullPole: {
    label: "支柱全体",
    pos: [2.25, 3.15, 7.60],
    target: [-0.35, 3.05, -0.15],
  },
  approach: {
    label: "坑口全景",
    pos: [1.55, 3.25, 11.2],
    target: [1.15, 4.15, -5.5],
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
