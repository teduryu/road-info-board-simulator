/**
 * 全機種共通SVG <defs>（グラデーション・フィルタ・パターン定義）
 */
export const SVG_DEFS = `
<linearGradient id="bgGradDay" x1="0" y1="0" x2="0" y2="1">
  <stop offset="0%" stop-color="#f2f1f0"/>
  <stop offset="100%" stop-color="#e3e0de"/>
</linearGradient>
<linearGradient id="bgGradNight" x1="0" y1="0" x2="0" y2="1">
  <stop offset="0%" stop-color="#111622"/>
  <stop offset="100%" stop-color="#090c12"/>
</linearGradient>

<!-- Brown (景観ダークブラウン) palette -->
<linearGradient id="mastGradBrown" x1="0" y1="0" x2="1" y2="0">
  <stop offset="0%" stop-color="#2c2527"/>
  <stop offset="24%" stop-color="#5d5355"/>
  <stop offset="40%" stop-color="#766c6f"/>
  <stop offset="68%" stop-color="#3c3436"/>
  <stop offset="100%" stop-color="#211b1d"/>
</linearGradient>
<linearGradient id="armGradBrown" x1="0" y1="0" x2="0" y2="1">
  <stop offset="0%" stop-color="#8b8385"/>
  <stop offset="24%" stop-color="#696063"/>
  <stop offset="65%" stop-color="#3b3335"/>
  <stop offset="100%" stop-color="#262022"/>
</linearGradient>
<linearGradient id="housingFaceBrown" x1="0" y1="0" x2="0" y2="1">
  <stop offset="0%" stop-color="#5b5053"/>
  <stop offset="16%" stop-color="#6e6366"/>
  <stop offset="70%" stop-color="#665b5e"/>
  <stop offset="100%" stop-color="#52474a"/>
</linearGradient>
<linearGradient id="upperBoxFaceBrown" x1="0" y1="0" x2="0" y2="1">
  <stop offset="0%" stop-color="#766b6e"/>
  <stop offset="100%" stop-color="#605659"/>
</linearGradient>
<linearGradient id="dividerPlateBrown" x1="0" y1="0" x2="0" y2="1">
  <stop offset="0%" stop-color="#8b8285"/>
  <stop offset="100%" stop-color="#776f72"/>
</linearGradient>

<!-- Standard Gray (外面 マンセルN7.0 + 前面 黒色半艶) palette。前面の色は 3Dモデルの PAINT_PALETTES.gray と同じ -->
<linearGradient id="mastGradGray" x1="0" y1="0" x2="1" y2="0">
  <stop offset="0%" stop-color="#5c6066"/>
  <stop offset="26%" stop-color="#a2a7ad"/>
  <stop offset="44%" stop-color="#bfc4ca"/>
  <stop offset="72%" stop-color="#747980"/>
  <stop offset="100%" stop-color="#484c52"/>
</linearGradient>
<linearGradient id="armGradGray" x1="0" y1="0" x2="0" y2="1">
  <stop offset="0%" stop-color="#bfc4ca"/>
  <stop offset="26%" stop-color="#9ca1a8"/>
  <stop offset="68%" stop-color="#676b72"/>
  <stop offset="100%" stop-color="#474b52"/>
</linearGradient>
<linearGradient id="housingFaceGray" x1="0" y1="0" x2="0" y2="1">
  <stop offset="0%" stop-color="#17181a"/>
  <stop offset="18%" stop-color="#232427"/>
  <stop offset="75%" stop-color="#1b1c1e"/>
  <stop offset="100%" stop-color="#151618"/>
</linearGradient>
<linearGradient id="upperBoxFaceGray" x1="0" y1="0" x2="0" y2="1">
  <stop offset="0%" stop-color="#2b2c2f"/>
  <stop offset="100%" stop-color="#1e1f21"/>
</linearGradient>
<linearGradient id="dividerPlateGray" x1="0" y1="0" x2="0" y2="1">
  <stop offset="0%" stop-color="#2a2b2e"/>
  <stop offset="100%" stop-color="#1b1c1e"/>
</linearGradient>

<linearGradient id="visorInner" x1="0" y1="0" x2="0" y2="1">
  <stop offset="0%" stop-color="#1d181a"/>
  <stop offset="55%" stop-color="#2f282a"/>
  <stop offset="100%" stop-color="#433b3d"/>
</linearGradient>
<radialGradient id="boltGrad" cx="35%" cy="30%" r="70%">
  <stop offset="0%" stop-color="#bab0b3"/>
  <stop offset="60%" stop-color="#7a7073"/>
  <stop offset="100%" stop-color="#42393c"/>
</radialGradient>

<!-- Lamp glass gradients -->
<radialGradient id="grad-lamp-yellow-lit" cx="46%" cy="56%" r="58%">
  <stop offset="0%" stop-color="#ffc940"/>
  <stop offset="48%" stop-color="#e38d12"/>
  <stop offset="86%" stop-color="#9e5607"/>
  <stop offset="100%" stop-color="#613104"/>
</radialGradient>
<radialGradient id="grad-lamp-yellow-off" cx="46%" cy="52%" r="58%">
  <stop offset="0%" stop-color="#9c6b1c"/>
  <stop offset="58%" stop-color="#6e470c"/>
  <stop offset="90%" stop-color="#452a05"/>
  <stop offset="100%" stop-color="#291803"/>
</radialGradient>
<radialGradient id="filamentGlowYellow" cx="50%" cy="50%" r="50%">
  <stop offset="0%" stop-color="#fffce0" stop-opacity="1"/>
  <stop offset="38%" stop-color="#ffb724" stop-opacity="0.95"/>
  <stop offset="100%" stop-color="#ff6600" stop-opacity="0"/>
</radialGradient>

<radialGradient id="grad-lamp-red-lit" cx="46%" cy="54%" r="58%">
  <stop offset="0%" stop-color="#ff3845"/>
  <stop offset="48%" stop-color="#d91424"/>
  <stop offset="86%" stop-color="#870914"/>
  <stop offset="100%" stop-color="#4a040a"/>
</radialGradient>
<radialGradient id="grad-lamp-red-off" cx="44%" cy="46%" r="58%">
  <stop offset="0%" stop-color="#b81725"/>
  <stop offset="58%" stop-color="#820d17"/>
  <stop offset="88%" stop-color="#50050c"/>
  <stop offset="100%" stop-color="#2d0206"/>
</radialGradient>
<radialGradient id="filamentGlowRed" cx="50%" cy="50%" r="50%">
  <stop offset="0%" stop-color="#ffe5e5" stop-opacity="1"/>
  <stop offset="38%" stop-color="#ff3040" stop-opacity="0.95"/>
  <stop offset="100%" stop-color="#d40014" stop-opacity="0"/>
</radialGradient>

<!-- LED glow gradients -->
<radialGradient id="upperGlowAmber" cx="50%" cy="50%" r="50%">
  <stop offset="0%" stop-color="#ff8c24" stop-opacity="1"/>
  <stop offset="100%" stop-color="#ff3d00" stop-opacity="0"/>
</radialGradient>
<radialGradient id="upperGlowRed" cx="50%" cy="50%" r="50%">
  <stop offset="0%" stop-color="#ff3020" stop-opacity="1"/>
  <stop offset="100%" stop-color="#cc0000" stop-opacity="0"/>
</radialGradient>
<radialGradient id="lowerGlowAmber" cx="50%" cy="50%" r="50%">
  <stop offset="0%" stop-color="#ffb020" stop-opacity="0.95"/>
  <stop offset="65%" stop-color="#ff6a00" stop-opacity="0.32"/>
  <stop offset="100%" stop-color="#ff4800" stop-opacity="0"/>
</radialGradient>
<radialGradient id="lowerGlowRed" cx="50%" cy="50%" r="50%">
  <stop offset="0%" stop-color="#ff2e2e" stop-opacity="0.95"/>
  <stop offset="65%" stop-color="#d40010" stop-opacity="0.35"/>
  <stop offset="100%" stop-color="#990000" stop-opacity="0"/>
</radialGradient>

<!-- Gen 1: Showa 47 Spec Matte Milky Film & 40W Fluorescent Internal Lighting -->
<linearGradient id="gen1FilmDayLit" x1="0" y1="0" x2="0" y2="1">
  <stop offset="0%" stop-color="#ecebe3"/>
  <stop offset="14%" stop-color="#f7f6ef"/>
  <stop offset="50%" stop-color="#faf9f2"/>
  <stop offset="86%" stop-color="#f3f2ea"/>
  <stop offset="100%" stop-color="#e2e0d6"/>
</linearGradient>
<linearGradient id="gen1FilmDayOff" x1="0" y1="0" x2="0" y2="1">
  <stop offset="0%" stop-color="#c4c2b8"/>
  <stop offset="50%" stop-color="#d2d0c6"/>
  <stop offset="100%" stop-color="#bab8ae"/>
</linearGradient>
<linearGradient id="gen1FilmNightLit" x1="0" y1="0" x2="0" y2="1">
  <stop offset="0%" stop-color="#dde4dc"/>
  <stop offset="18%" stop-color="#f2f6ef"/>
  <stop offset="50%" stop-color="#f7faf3"/>
  <stop offset="82%" stop-color="#edf2ea"/>
  <stop offset="100%" stop-color="#d2dad1"/>
</linearGradient>
<linearGradient id="gen1FilmNightOff" x1="0" y1="0" x2="0" y2="1">
  <stop offset="0%" stop-color="#2c2e30"/>
  <stop offset="50%" stop-color="#35383a"/>
  <stop offset="100%" stop-color="#26282a"/>
</linearGradient>

<!-- Gen 2: Single-Color Incandescent Tungsten Bulb Matrix (6W / 1.5W Clear Glass Bulbs) -->
<radialGradient id="bulbGlowWarmDay" cx="50%" cy="50%" r="50%">
  <stop offset="0%" stop-color="#fffef4" stop-opacity="1"/>
  <stop offset="38%" stop-color="#ffe096" stop-opacity="0.92"/>
  <stop offset="72%" stop-color="#f2a93b" stop-opacity="0.36"/>
  <stop offset="100%" stop-color="#d97b16" stop-opacity="0"/>
</radialGradient>
<radialGradient id="bulbGlowWarmNight" cx="50%" cy="50%" r="50%">
  <stop offset="0%" stop-color="#fffef6" stop-opacity="1"/>
  <stop offset="35%" stop-color="#ffe49e" stop-opacity="0.96"/>
  <stop offset="70%" stop-color="#f5ae42" stop-opacity="0.48"/>
  <stop offset="100%" stop-color="#cc7214" stop-opacity="0"/>
</radialGradient>

<!-- Gen 1 B-Type Authentic Weathered Dark Brown & Munsell 5YR6/13 Gradients -->
<linearGradient id="gen1BoxBrown" x1="0" y1="0" x2="1" y2="1">
  <stop offset="0%" stop-color="#685245"/>
  <stop offset="28%" stop-color="#5a463b"/>
  <stop offset="74%" stop-color="#4d3b31"/>
  <stop offset="100%" stop-color="#413128"/>
</linearGradient>
<linearGradient id="gen1FaceWeather" x1="0" y1="0" x2="0" y2="1">
  <stop offset="0%" stop-color="#000000" stop-opacity="0.16"/>
  <stop offset="12%" stop-color="#ffffff" stop-opacity="0.03"/>
  <stop offset="55%" stop-color="#000000" stop-opacity="0"/>
  <stop offset="100%" stop-color="#000000" stop-opacity="0.18"/>
</linearGradient>
<!-- Munsell 5YR 6/13 (淡かつ色 / 日塗工旧番236 / #DF7400) -->
<linearGradient id="gen1BoxOchre" x1="0" y1="0" x2="0" y2="1">
  <stop offset="0%" stop-color="#ec8818"/>
  <stop offset="16%" stop-color="#df7400"/>
  <stop offset="86%" stop-color="#c96500"/>
  <stop offset="100%" stop-color="#ab5200"/>
</linearGradient>
<linearGradient id="gen1HoodTopBrown" x1="0" y1="0" x2="0" y2="1">
  <stop offset="0%" stop-color="#4f3e34"/>
  <stop offset="55%" stop-color="#342720"/>
  <stop offset="100%" stop-color="#221915"/>
</linearGradient>
<linearGradient id="gen1HoodCheekBrown" x1="0" y1="0" x2="0" y2="1">
  <stop offset="0%" stop-color="#2b201a"/>
  <stop offset="45%" stop-color="#3d2e26"/>
  <stop offset="100%" stop-color="#4f3d33"/>
</linearGradient>
<linearGradient id="gen1HoodTopOchre" x1="0" y1="0" x2="0" y2="1">
  <stop offset="0%" stop-color="#d66d08"/>
  <stop offset="60%" stop-color="#9c4b00"/>
  <stop offset="100%" stop-color="#6e3400"/>
</linearGradient>
<linearGradient id="gen1HoodCheekOchre" x1="0" y1="0" x2="0" y2="1">
  <stop offset="0%" stop-color="#7c3b00"/>
  <stop offset="50%" stop-color="#a85200"/>
  <stop offset="100%" stop-color="#c26000"/>
</linearGradient>
<linearGradient id="gen1HoodUnder" x1="0" y1="0" x2="0" y2="1">
  <stop offset="0%" stop-color="#17110e"/>
  <stop offset="65%" stop-color="#261c17"/>
  <stop offset="100%" stop-color="#100c0a"/>
</linearGradient>
<linearGradient id="gen1HoodCastShadow" x1="0" y1="0" x2="0" y2="1">
  <stop offset="0%" stop-color="#0a0705" stop-opacity="0.72"/>
  <stop offset="45%" stop-color="#120c09" stop-opacity="0.34"/>
  <stop offset="100%" stop-color="#120c09" stop-opacity="0"/>
</linearGradient>
<linearGradient id="gen1PostDark" x1="0" y1="0" x2="1" y2="0">
  <stop offset="0%" stop-color="#2f2723"/>
  <stop offset="28%" stop-color="#53463f"/>
  <stop offset="52%" stop-color="#62544c"/>
  <stop offset="78%" stop-color="#3a302b"/>
  <stop offset="100%" stop-color="#231c19"/>
</linearGradient>
<linearGradient id="gen1BracketDark" x1="0" y1="0" x2="0" y2="1">
  <stop offset="0%" stop-color="#40332c"/>
  <stop offset="50%" stop-color="#332822"/>
  <stop offset="100%" stop-color="#261e1a"/>
</linearGradient>
<linearGradient id="gen1LampBezel" x1="0" y1="0" x2="0" y2="1">
  <stop offset="0%" stop-color="#2b2624"/>
  <stop offset="45%" stop-color="#1e1a18"/>
  <stop offset="100%" stop-color="#141110"/>
</linearGradient>
<linearGradient id="gen1RectLampLit" x1="0" y1="0" x2="1" y2="0">
  <stop offset="0%" stop-color="#c45100"/>
  <stop offset="24%" stop-color="#f28c0a"/>
  <stop offset="50%" stop-color="#ffd452"/>
  <stop offset="76%" stop-color="#f28c0a"/>
  <stop offset="100%" stop-color="#b54800"/>
</linearGradient>
<linearGradient id="gen1RectLampOff" x1="0" y1="0" x2="1" y2="0">
  <stop offset="0%" stop-color="#592204"/>
  <stop offset="30%" stop-color="#8c3b07"/>
  <stop offset="50%" stop-color="#a84a0a"/>
  <stop offset="70%" stop-color="#853706"/>
  <stop offset="100%" stop-color="#4a1b03"/>
</linearGradient>
<radialGradient id="gen1LampBulbCore" cx="50%" cy="50%" r="52%">
  <stop offset="0%" stop-color="#fffce0" stop-opacity="1"/>
  <stop offset="34%" stop-color="#ffd24d" stop-opacity="0.92"/>
  <stop offset="70%" stop-color="#f27a05" stop-opacity="0.48"/>
  <stop offset="100%" stop-color="#b84200" stop-opacity="0"/>
</radialGradient>
<linearGradient id="gen1PlaqueDay" x1="0" y1="0" x2="0" y2="1">
  <stop offset="0%" stop-color="#d5dbde"/>
  <stop offset="18%" stop-color="#e5eaec"/>
  <stop offset="60%" stop-color="#ebeff0"/>
  <stop offset="100%" stop-color="#d9dfe1"/>
</linearGradient>
<linearGradient id="gen1PlaqueNightLit" x1="0" y1="0" x2="0" y2="1">
  <stop offset="0%" stop-color="#cfd8d4"/>
  <stop offset="25%" stop-color="#e6eee9"/>
  <stop offset="75%" stop-color="#e2eae6"/>
  <stop offset="100%" stop-color="#c6d0cc"/>
</linearGradient>
<linearGradient id="gen1PlaqueNightOff" x1="0" y1="0" x2="0" y2="1">
  <stop offset="0%" stop-color="#303436"/>
  <stop offset="50%" stop-color="#3a3e41"/>
  <stop offset="100%" stop-color="#2a2d2f"/>
</linearGradient>
<linearGradient id="gen1WindowTopShadow" x1="0" y1="0" x2="0" y2="1">
  <stop offset="0%" stop-color="#0d0b0a" stop-opacity="0.62"/>
  <stop offset="38%" stop-color="#141210" stop-opacity="0.24"/>
  <stop offset="100%" stop-color="#141210" stop-opacity="0"/>
</linearGradient>
<linearGradient id="gen1SheetSheen" x1="0" y1="0" x2="1" y2="0">
  <stop offset="0%" stop-color="#000000" stop-opacity="0.10"/>
  <stop offset="4%" stop-color="#ffffff" stop-opacity="0.32"/>
  <stop offset="8%" stop-color="#000000" stop-opacity="0.06"/>
  <stop offset="16%" stop-color="#ffffff" stop-opacity="0"/>
  <stop offset="86%" stop-color="#ffffff" stop-opacity="0"/>
  <stop offset="93%" stop-color="#ffffff" stop-opacity="0.22"/>
  <stop offset="97%" stop-color="#000000" stop-opacity="0.08"/>
  <stop offset="100%" stop-color="#000000" stop-opacity="0.14"/>
</linearGradient>
<linearGradient id="gen2TrussGray" x1="0" y1="0" x2="0" y2="1">
  <stop offset="0%" stop-color="#9fb0ad"/>
  <stop offset="45%" stop-color="#7c8f8c"/>
  <stop offset="100%" stop-color="#536360"/>
</linearGradient>
<linearGradient id="gen2TrussBrown" x1="0" y1="0" x2="0" y2="1">
  <stop offset="0%" stop-color="#6f6467"/>
  <stop offset="45%" stop-color="#504649"/>
  <stop offset="100%" stop-color="#322b2d"/>
</linearGradient>
<linearGradient id="gen2HousingFace" x1="0" y1="0" x2="0" y2="1">
  <stop offset="0%" stop-color="#222326"/>
  <stop offset="14%" stop-color="#17181b"/>
  <stop offset="88%" stop-color="#131417"/>
  <stop offset="100%" stop-color="#0d0e10"/>
</linearGradient>
<clipPath id="clip-gen1-lamp-l"><rect x="403" y="70" width="34" height="72" rx="1.2"/></clipPath>
<clipPath id="clip-gen1-lamp-r"><rect x="743" y="70" width="34" height="72" rx="1.2"/></clipPath>

<!-- Gen 1 Meishin Expressway JH Roll-Sign Gradients -->
<linearGradient id="gen1mPoleGray" x1="0" y1="0" x2="1" y2="0">
  <stop offset="0%" stop-color="#7c8185"/>
  <stop offset="28%" stop-color="#b4b9bd"/>
  <stop offset="52%" stop-color="#c6cbcf"/>
  <stop offset="78%" stop-color="#8b9094"/>
  <stop offset="100%" stop-color="#606569"/>
</linearGradient>
<linearGradient id="gen1mArmGray" x1="0" y1="0" x2="0" y2="1">
  <stop offset="0%" stop-color="#adb2b6"/>
  <stop offset="50%" stop-color="#878c90"/>
  <stop offset="100%" stop-color="#5d6266"/>
</linearGradient>
<linearGradient id="gen1mWalkwayDeck" x1="0" y1="0" x2="0" y2="1">
  <stop offset="0%" stop-color="#8d9296"/>
  <stop offset="55%" stop-color="#686d71"/>
  <stop offset="100%" stop-color="#484c50"/>
</linearGradient>
<linearGradient id="gen1mWalkwayChord" x1="0" y1="0" x2="0" y2="1">
  <stop offset="0%" stop-color="#73787c"/>
  <stop offset="100%" stop-color="#464a4e"/>
</linearGradient>
<linearGradient id="gen1mBoxGray" x1="0" y1="0" x2="0" y2="1">
  <stop offset="0%" stop-color="#cdd0ce"/>
  <stop offset="22%" stop-color="#c1c4c2"/>
  <stop offset="78%" stop-color="#aeb2b0"/>
  <stop offset="100%" stop-color="#9ca09e"/>
</linearGradient>
<linearGradient id="gen1mBoxBrown" x1="0" y1="0" x2="0" y2="1">
  <stop offset="0%" stop-color="#645044"/>
  <stop offset="30%" stop-color="#544238"/>
  <stop offset="80%" stop-color="#45362d"/>
  <stop offset="100%" stop-color="#382b24"/>
</linearGradient>
<linearGradient id="gen1mWeather" x1="0" y1="0" x2="1" y2="1">
  <stop offset="0%" stop-color="#ffffff" stop-opacity="0.08"/>
  <stop offset="50%" stop-color="#000000" stop-opacity="0"/>
  <stop offset="100%" stop-color="#000000" stop-opacity="0.12"/>
</linearGradient>
<linearGradient id="gen1mHoodDark" x1="0" y1="0" x2="0" y2="1">
  <stop offset="0%" stop-color="#4f5255"/>
  <stop offset="55%" stop-color="#323538"/>
  <stop offset="100%" stop-color="#202224"/>
</linearGradient>
<linearGradient id="gen1mHoodBrown" x1="0" y1="0" x2="0" y2="1">
  <stop offset="0%" stop-color="#47372e"/>
  <stop offset="100%" stop-color="#241b16"/>
</linearGradient>
<linearGradient id="gen1mHoodShadow" x1="0" y1="0" x2="0" y2="1">
  <stop offset="0%" stop-color="#141618" stop-opacity="0.56"/>
  <stop offset="50%" stop-color="#141618" stop-opacity="0.18"/>
  <stop offset="100%" stop-color="#141618" stop-opacity="0"/>
</linearGradient>
<linearGradient id="gen1mPlaqueBlack" x1="0" y1="0" x2="0" y2="1">
  <stop offset="0%" stop-color="#25282b"/>
  <stop offset="22%" stop-color="#181a1c"/>
  <stop offset="85%" stop-color="#131517"/>
  <stop offset="100%" stop-color="#0c0e10"/>
</linearGradient>
<linearGradient id="gen1mFilmDayLit" x1="0" y1="0" x2="0" y2="1">
  <stop offset="0%" stop-color="#dbd9d0"/>
  <stop offset="16%" stop-color="#e7e5dc"/>
  <stop offset="52%" stop-color="#eceae2"/>
  <stop offset="86%" stop-color="#e1dfd6"/>
  <stop offset="100%" stop-color="#d2d0c7"/>
</linearGradient>
<linearGradient id="gen1mFilmDayOff" x1="0" y1="0" x2="0" y2="1">
  <stop offset="0%" stop-color="#bebcb3"/>
  <stop offset="50%" stop-color="#cac8bf"/>
  <stop offset="100%" stop-color="#b4b2a9"/>
</linearGradient>
<linearGradient id="gen1mFilmNightLit" x1="0" y1="0" x2="0" y2="1">
  <stop offset="0%" stop-color="#dadfd4"/>
  <stop offset="20%" stop-color="#eff3e8"/>
  <stop offset="50%" stop-color="#f6f9ef"/>
  <stop offset="82%" stop-color="#eaf0e3"/>
  <stop offset="100%" stop-color="#cfd5c9"/>
</linearGradient>
<linearGradient id="gen1mFilmNightOff" x1="0" y1="0" x2="0" y2="1">
  <stop offset="0%" stop-color="#2a2c2e"/>
  <stop offset="50%" stop-color="#333638"/>
  <stop offset="100%" stop-color="#242628"/>
</linearGradient>
<radialGradient id="gen1mYellowLit" cx="50%" cy="48%" r="54%">
  <stop offset="0%" stop-color="#fff8c4"/>
  <stop offset="36%" stop-color="#ffc92e"/>
  <stop offset="76%" stop-color="#e88708"/>
  <stop offset="100%" stop-color="#a85200"/>
</radialGradient>
<radialGradient id="gen1mYellowOff" cx="50%" cy="48%" r="54%">
  <stop offset="0%" stop-color="#9e6412"/>
  <stop offset="55%" stop-color="#6e4208"/>
  <stop offset="100%" stop-color="#3d2203"/>
</radialGradient>
<radialGradient id="gen1mYellowCore" cx="50%" cy="48%" r="50%">
  <stop offset="0%" stop-color="#fffce0" stop-opacity="1"/>
  <stop offset="40%" stop-color="#ffd244" stop-opacity="0.90"/>
  <stop offset="80%" stop-color="#ee8800" stop-opacity="0.45"/>
  <stop offset="100%" stop-color="#b85400" stop-opacity="0"/>
</radialGradient>
<radialGradient id="gen1mRedLit" cx="50%" cy="48%" r="54%">
  <stop offset="0%" stop-color="#ffdad0"/>
  <stop offset="34%" stop-color="#ff4c36"/>
  <stop offset="74%" stop-color="#cc1812"/>
  <stop offset="100%" stop-color="#7c0a08"/>
</radialGradient>
<radialGradient id="gen1mRedOff" cx="50%" cy="48%" r="54%">
  <stop offset="0%" stop-color="#b82c24"/>
  <stop offset="52%" stop-color="#8a1a15"/>
  <stop offset="100%" stop-color="#4d0b08"/>
</radialGradient>
<radialGradient id="gen1mRedCore" cx="50%" cy="48%" r="50%">
  <stop offset="0%" stop-color="#ffe6de" stop-opacity="1"/>
  <stop offset="42%" stop-color="#ff4834" stop-opacity="0.92"/>
  <stop offset="80%" stop-color="#cc1410" stop-opacity="0.45"/>
  <stop offset="100%" stop-color="#800806" stop-opacity="0"/>
</radialGradient>
<clipPath id="clip-gen1m-lamp-l"><circle cx="474" cy="112" r="23.5"/></clipPath>
<clipPath id="clip-gen1m-lamp-r"><circle cx="878" cy="112" r="23.5"/></clipPath>

<filter id="dropShadow" x="-8%" y="-8%" width="118%" height="122%">
  <feDropShadow dx="0" dy="9" stdDeviation="10" flood-color="#1a1416" flood-opacity="0.24"/>
</filter>
<!-- A型字幕式の注意灯 -->
<radialGradient id="gen1aLampLit" cx="50%" cy="50%" r="70%">
  <stop offset="0%" stop-color="#fff8cf"/>
  <stop offset="45%" stop-color="#ffd43a"/>
  <stop offset="100%" stop-color="#f0a500"/>
</radialGradient>
<!-- A型透光式のレンズの継ぎ目（25mm間隔） -->
<pattern id="gen1tLensGrid" width="2.6" height="2.6" patternUnits="userSpaceOnUse">
  <path d="M0,0H2.6M0,0V2.6" stroke="#0a0a0b" stroke-width="0.9" fill="none" opacity="0.42"/>
</pattern>
<!-- 夜に、光らない部分だけを暗くする（src/core/night.js） -->
<filter id="nightPaint" filterUnits="userSpaceOnUse" x="-400" y="-200" width="2000" height="1100" color-interpolation-filters="sRGB"><feColorMatrix values="0.36 0 0 0 0  0 0.38 0 0 0  0 0 0.44 0 0  0 0 0 1 0"/></filter>
<filter id="nightReflective" filterUnits="userSpaceOnUse" x="-400" y="-200" width="2000" height="1100" color-interpolation-filters="sRGB"><feColorMatrix values="0.62 0 0 0 0  0 0.62 0 0 0  0 0 0.62 0 0  0 0 0 1 0"/></filter>
<!-- 灰色の部品を、明暗を残したまま景観ブラウンにする（名神ロール式の支柱・足場） -->
<filter id="tintBrown" filterUnits="userSpaceOnUse" x="-400" y="-200" width="2000" height="1100" color-interpolation-filters="sRGB"><feColorMatrix values=".139 .273 .053 0 0  .112 .220 .043 0 0  .100 .196 .038 0 0  0 0 0 1 0"/></filter>
<linearGradient id="gen1PostOchre" x1="0" y1="0" x2="1" y2="0">
  <stop offset="0%" stop-color="#6b3400"/>
  <stop offset="28%" stop-color="#b86000"/>
  <stop offset="52%" stop-color="#d67408"/>
  <stop offset="78%" stop-color="#8a4500"/>
  <stop offset="100%" stop-color="#5a2b00"/>
</linearGradient>
<linearGradient id="gen1BracketOchre" x1="0" y1="0" x2="0" y2="1">
  <stop offset="0%" stop-color="#a45200"/>
  <stop offset="50%" stop-color="#8a4300"/>
  <stop offset="100%" stop-color="#693200"/>
</linearGradient>
<clipPath id="clip-lamp-yellow"><circle cx="352" cy="188" r="61"/></clipPath>
<clipPath id="clip-lamp-red"><circle cx="1028" cy="188" r="61"/></clipPath>
<!-- Gen 3 Expansion: NHL5 / SIB / Graphic / BL13 Gradients & LED Dot Masks -->
<linearGradient id="nhlBodyBrown" x1="0" y1="0" x2="0" y2="1">
  <stop offset="0%" stop-color="#5d4b46"/>
  <stop offset="18%" stop-color="#4e3e3a"/>
  <stop offset="85%" stop-color="#41332f"/>
  <stop offset="100%" stop-color="#312623"/>
</linearGradient>
<linearGradient id="nhlBodyGray" x1="0" y1="0" x2="0" y2="1">
  <stop offset="0%" stop-color="#7c8288"/>
  <stop offset="18%" stop-color="#686e74"/>
  <stop offset="85%" stop-color="#565b61"/>
  <stop offset="100%" stop-color="#404449"/>
</linearGradient>
<linearGradient id="blBodyDark" x1="0" y1="0" x2="0" y2="1">
  <stop offset="0%" stop-color="#45403c"/>
  <stop offset="20%" stop-color="#332f2c"/>
  <stop offset="85%" stop-color="#272421"/>
  <stop offset="100%" stop-color="#1b1917"/>
</linearGradient>
<linearGradient id="geomGreenGrad" x1="0" y1="0" x2="0" y2="1">
  <stop offset="0%" stop-color="#108a60"/>
  <stop offset="18%" stop-color="#0b7d56"/>
  <stop offset="88%" stop-color="#086b49"/>
  <stop offset="100%" stop-color="#06583c"/>
</linearGradient>
<pattern id="ledDotGrid4" width="4" height="4" patternUnits="userSpaceOnUse">
  <rect width="4" height="4" fill="#111316"/>
  <circle cx="2" cy="2" r="1.25" fill="#1e2228"/>
</pattern>
<pattern id="ledLouverPattern" width="8" height="4" patternUnits="userSpaceOnUse">
  <line x1="0" y1="0.5" x2="8" y2="0.5" stroke="#000000" stroke-width="0.9" opacity="0.52"/>
</pattern>
<radialGradient id="sibRedLit" cx="50%" cy="46%" r="54%">
  <stop offset="0%" stop-color="#fff0e8"/>
  <stop offset="30%" stop-color="#ff4838"/>
  <stop offset="72%" stop-color="#e01b10"/>
  <stop offset="100%" stop-color="#6b0a05"/>
</radialGradient>
<radialGradient id="sibRedOff" cx="50%" cy="46%" r="54%">
  <stop offset="0%" stop-color="#4d2626"/>
  <stop offset="65%" stop-color="#2c1616"/>
  <stop offset="100%" stop-color="#190d0d"/>
</radialGradient>
<radialGradient id="sibYellowLit" cx="50%" cy="46%" r="54%">
  <stop offset="0%" stop-color="#fffbe0"/>
  <stop offset="30%" stop-color="#ffcb2b"/>
  <stop offset="72%" stop-color="#ea8c00"/>
  <stop offset="100%" stop-color="#6e3c00"/>
</radialGradient>
<radialGradient id="sibYellowOff" cx="50%" cy="46%" r="54%">
  <stop offset="0%" stop-color="#464b50"/>
  <stop offset="65%" stop-color="#2a2e32"/>
  <stop offset="100%" stop-color="#181b1e"/>
</radialGradient>
<filter id="ledGlowSoft" filterUnits="userSpaceOnUse" x="0" y="0" width="1180" height="590">
  <feGaussianBlur stdDeviation="1.35" result="blur"/>
  <feMerge>
    <feMergeNode in="blur"/>
    <feMergeNode in="SourceGraphic"/>
  </feMerge>
</filter>
`;
