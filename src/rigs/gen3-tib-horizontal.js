/**
 * 第3世代 横型トンネル警報表示板（TIB）SVGリグ
 *
 * 座標は 3Dモデル（src/3d/constants.js の svgToX / svgToY）と共通で、1単位 = 約2.216mm（下段1窓 390mm = 176単位）。
 * 筐体 2,100×1,100mm、支柱 φ267mm、腕 φ114mm、支柱と筐体の間 0.8m を、すべて同じ縮尺で描く。
 * 支柱から筐体の右端までが画面に入るよう、全体を 0.8 倍にして置く。
 */
export const RIG_SVG = `
<g id="rig-gen3">
    <g transform="translate(230.8,62.7) scale(0.8)">
      <!-- 支柱・腕・継手 -->
      <g id="layer-left-pole-and-arms">
        <rect id="armUpper" x="-150" y="83.7" width="372" height="51.6" fill="url(#armGradBrown)" stroke="#272022" stroke-width="1.6"/>
        <rect id="armLower" x="-150" y="534.6" width="1322" height="51.6" fill="url(#armGradBrown)" stroke="#272022" stroke-width="1.6"/>
        <ellipse id="armLowerCap" cx="1172" cy="560.4" rx="5" ry="25.8" fill="#4f4547" stroke="#272022" stroke-width="1.4"/>
        <rect id="mastRect" x="-265.5" y="-44" width="120.6" height="760" fill="url(#mastGradBrown)" stroke="#231c1e" stroke-width="1.8"/>
        <ellipse id="mastCap" class="tib-steel" cx="-205.2" cy="-44" rx="62" ry="9" fill="#403739" stroke="#221b1d" stroke-width="1.5"/>
        <rect class="tib-steel" x="-274" y="75.5" width="138" height="68" rx="5" fill="#403739" stroke="#1f191b" stroke-width="1.5"/>
        <rect class="tib-steel" x="-140" y="78.5" width="34" height="62" fill="#403739" stroke="#1f191b" stroke-width="1.3"/>
        <rect class="tib-steel" x="-106" y="66.5" width="11" height="86" rx="1.5" fill="#403739" stroke="#1f191b" stroke-width="1.3"/>
        <rect class="tib-steel" x="-95" y="66.5" width="11" height="86" rx="1.5" fill="#403739" stroke="#1f191b" stroke-width="1.3"/>
        <rect class="tib-steel" x="-274" y="526.4" width="138" height="68" rx="5" fill="#403739" stroke="#1f191b" stroke-width="1.5"/>
        <rect class="tib-steel" x="-140" y="529.4" width="34" height="62" fill="#403739" stroke="#1f191b" stroke-width="1.3"/>
        <rect class="tib-steel" x="-106" y="517.4" width="11" height="86" rx="1.5" fill="#403739" stroke="#1f191b" stroke-width="1.3"/>
        <rect class="tib-steel" x="-95" y="517.4" width="11" height="86" rx="1.5" fill="#403739" stroke="#1f191b" stroke-width="1.3"/>
        <g id="flangeBolts"></g>

        <!-- 電線管（支柱 → 筐体の左側面） -->
        <path d="M-145,250 C-40,250 40,330 218,300" fill="none" stroke="#18201e" stroke-width="10" stroke-linecap="round"/>
        <path d="M-145,250 C-40,250 40,330 218,300" fill="none" stroke="#455650" stroke-width="3" stroke-linecap="round"/>
        <path d="M-145,290 C-50,290 30,390 218,350" fill="none" stroke="#151c1a" stroke-width="8" stroke-linecap="round"/>
        <path d="M-145,290 C-50,290 30,390 218,350" fill="none" stroke="#4d5e57" stroke-width="2.4" stroke-linecap="round"/>
        <rect x="205" y="291" width="13" height="18" rx="2" fill="#3a3f42" stroke="#1c1f21" stroke-width="1"/>
        <rect x="205" y="341" width="13" height="18" rx="2" fill="#3a3f42" stroke="#1c1f21" stroke-width="1"/>
      </g>

      <!-- 筐体と庇（外形 2,100×1,100mm。縁は板端の折り返し 15mm） -->
      <g><rect x="365" y="26" width="18" height="8" fill="#8b9196" stroke="#33383c" stroke-width="1"/><circle cx="374" cy="16" r="10" fill="none" stroke="#33383c" stroke-width="7"/><circle cx="374" cy="16" r="10" fill="none" stroke="#9aa0a5" stroke-width="4.4"/><rect x="997" y="26" width="18" height="8" fill="#8b9196" stroke="#33383c" stroke-width="1"/><circle cx="1006" cy="16" r="10" fill="none" stroke="#33383c" stroke-width="7"/><circle cx="1006" cy="16" r="10" fill="none" stroke="#9aa0a5" stroke-width="4.4"/></g>
      <g id="layer-housing" filter="url(#dropShadow)">
        <rect id="housingShell" x="216.2" y="32.8" width="947.6" height="496.4" rx="3" fill="#453b3d" stroke="#241e20" stroke-width="2"/>
        <rect x="217.4" y="34" width="945.2" height="494" rx="2" fill="none" stroke="#ffffff" stroke-width="1.2" opacity="0.22"/>
        <rect id="visorTop" x="223" y="39.6" width="934" height="34" fill="url(#visorInner)"/>
        <polygon id="visorSideL" points="223,39.6 233,73.6 233,519 223,522.4" fill="#2a2325"/>
        <polygon id="visorSideR" points="1157,39.6 1147,73.6 1147,519 1157,522.4" fill="#221c1e"/>
        <rect id="housingFaceRect" x="233" y="73.6" width="914" height="448.8" fill="url(#housingFaceBrown)" stroke="#17181a" stroke-width="1.4"/>
        <rect x="233" y="73.6" width="914" height="20" fill="#000000" opacity="0.22"/>
        <line x1="233" y1="260" x2="1147" y2="260" stroke="#0f0f10" stroke-width="2.4" opacity="0.75"/>
        <line x1="233" y1="262" x2="1147" y2="262" stroke="#ffffff" stroke-width="1" opacity="0.16"/>
      </g>
      <g><path d="M323,532 V588 H337 V532" fill="none" stroke="#6f7579" stroke-width="4"/><path d="M563,532 V588 H577 V532" fill="none" stroke="#6f7579" stroke-width="4"/><path d="M803,532 V588 H817 V532" fill="none" stroke="#6f7579" stroke-width="4"/><path d="M1043,532 V588 H1057 V532" fill="none" stroke="#6f7579" stroke-width="4"/></g>

      <!-- 上段：点滅灯（レンズ φ270mm）と「トンネル内」 -->
      <g id="layer-upper-row">
        <!-- Left Yellow Lamp -->
        <g id="lamp-yellow">
          <circle cx="352" cy="189.5" r="69" fill="#2b2325" opacity="0.65"/>
          <circle cx="352" cy="188" r="67" fill="#504547" stroke="#2d2527" stroke-width="1.4"/>
          <circle cx="352" cy="188" r="63.2" fill="#231c1d"/>
          <circle id="lampYellowGlass" cx="352" cy="188" r="61" fill="url(#grad-lamp-yellow-lit)"/>
          <g clip-path="url(#clip-lamp-yellow)">
            <g id="yellowRibs"></g>
            <g id="yellowFilament">
              <ellipse cx="352" cy="201" rx="24.2" ry="20.9" fill="url(#filamentGlowYellow)" opacity="0.95"/>
              <ellipse cx="358.6" cy="218" rx="12.1" ry="7.2" fill="#ffcb3b" opacity="0.65"/>
              <circle cx="352" cy="201" r="7.2" fill="#fff9db" opacity="0.92"/>
            </g>
            <ellipse cx="335.5" cy="173.7" rx="20.9" ry="13.8" transform="rotate(-28 335.5 173.7)" fill="#ffffff" opacity="0.26"/>
          </g>
          <circle cx="352" cy="188" r="61" fill="none" stroke="#1b1415" stroke-width="1.8"/>
        </g>

        <!-- Right Red Lamp -->
        <g id="lamp-red">
          <circle cx="1028" cy="189.5" r="69" fill="#2b2325" opacity="0.65"/>
          <circle cx="1028" cy="188" r="67" fill="#504547" stroke="#2d2527" stroke-width="1.4"/>
          <circle cx="1028" cy="188" r="63.2" fill="#231c1d"/>
          <circle id="lampRedGlass" cx="1028" cy="188" r="61" fill="url(#grad-lamp-red-off)"/>
          <g clip-path="url(#clip-lamp-red)">
            <circle cx="1028" cy="188" r="42.9" fill="none" stroke="#2d0206" stroke-width="1.3" opacity="0.14"/>
            <circle cx="1028" cy="188" r="30.8" fill="none" stroke="#2d0206" stroke-width="1.3" opacity="0.12"/>
            <circle cx="1028" cy="188" r="18.7" fill="none" stroke="#2d0206" stroke-width="1.3" opacity="0.10"/>
            <ellipse cx="1034.6" cy="206.7" rx="28.6" ry="9.9" transform="rotate(-14 1034.6 206.7)" fill="#ff1a2a" opacity="0.34"/>
            <g id="redFilament" opacity="0">
              <ellipse cx="1028" cy="200" rx="26" ry="22" fill="url(#filamentGlowRed)" opacity="0.96"/>
              <ellipse cx="1035" cy="218" rx="13" ry="7.5" fill="#ff5560" opacity="0.72"/>
              <circle cx="1028" cy="200" r="7.8" fill="#fff0f0" opacity="0.95"/>
            </g>
            <ellipse cx="1011.5" cy="173.7" rx="20.9" ry="13.8" transform="rotate(-28 1011.5 173.7)" fill="#ffffff" opacity="0.26"/>
          </g>
          <circle cx="1028" cy="188" r="61" fill="none" stroke="#1b1415" stroke-width="1.8"/>
        </g>

        <!-- Upper Raised "トンネル内" Box -->
        <g id="upper-display-box">
          <rect x="434" y="122" width="518" height="135" rx="2" fill="#231c1e" opacity="0.45"/>
          <rect id="upperBoxRect" x="432" y="118" width="516" height="132" rx="2" fill="url(#upperBoxFaceBrown)" stroke="#32292b" stroke-width="2"/>
          <line x1="434" y1="119.5" x2="946" y2="119.5" stroke="#958a8d" stroke-width="1.1" opacity="0.65"/>
          <rect x="426" y="249" width="528" height="9" rx="2" fill="#201a1c"/>
          <path d="M426,261 L426,252 Q426,248 432,248 L502,248 Q508,248 508,252 L508,261" fill="none" stroke="#1b1517" stroke-width="4.5" stroke-linecap="round"/>
          <path d="M426,261 L426,252 Q426,248 432,248 L502,248 Q508,248 508,252 L508,261" fill="none" stroke="#4a4143" stroke-width="1.2" stroke-linecap="round"/>
          <path d="M872,261 L872,252 Q872,248 878,248 L948,248 Q954,248 954,252 L954,261" fill="none" stroke="#1b1517" stroke-width="4.5" stroke-linecap="round"/>
          <path d="M872,261 L872,252 Q872,248 878,248 L948,248 Q954,248 954,252 L954,261" fill="none" stroke="#4a4143" stroke-width="1.2" stroke-linecap="round"/>
          <rect x="454" y="136" width="472" height="90" fill="#483f42" stroke="#261f21" stroke-width="2.2"/>
          <g id="upperDividerPlates"></g>
          <g id="upperLedDots"></g>
          <g id="upperBoxBolts"></g>
        </g>
      </g>


      <!-- 下段：15×13ドット × 4窓 -->
      <g id="layer-lower-row">
        <g id="lowerWindowsContainer"></g>
        <g id="lowerPanelBolts"></g>
      </g>
    </g>
</g>
`;
