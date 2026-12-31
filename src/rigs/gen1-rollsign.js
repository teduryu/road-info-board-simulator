/**
 * 第1世代 道路情報表示装置 B型（字幕式・実機準拠）SVGリグ
 * モデル: 滋賀県大津土木事務所 大津信楽線 B型実機 ＋ 昭和47年建設省道企発第52号 図-1
 */
export const RIG_SVG = `
<g id="rig-gen1" style="display:none">
        <!-- Rear Upper Post Tip (visible slightly behind top-right of hood in reference photo) -->
        <g id="gen1-rear-post">
          <rect id="gen1RearPost" x="768" y="8" width="16" height="26" fill="url(#gen1PostDark)" stroke="#1a1512" stroke-width="1.2"/>
        </g>

        <!-- Central Ground-Mounted Support Pole & Trapezoidal Gusset Bracket -->
        <g id="gen1-pole">
          <!-- Main central cylindrical post -->
          <rect id="gen1MastRect" x="562" y="542" width="56" height="48" fill="url(#gen1PostDark)" stroke="#1c1816" stroke-width="1.6"/>
          <!-- Collar ring -->
          <rect id="gen1Collar" x="556" y="542" width="68" height="8" rx="1.5" fill="#3a2f2a" stroke="#1a1512" stroke-width="1.2"/>
          <!-- Trapezoidal gusset saddle beneath cabinet -->
          <polygon id="gen1Gusset" points="518,516 662,516 626,544 554,544" fill="url(#gen1BracketDark)" stroke="#1a1512" stroke-width="1.5"/>
          <!-- Gusset under-cabinet cast shadow -->
          <polygon points="522,516 658,516 650,526 530,526" fill="#000000" opacity="0.48"/>
          <!-- Gusset side stiffener ribs -->
          <line x1="548" y1="518" x2="564" y2="542" stroke="#1e1714" stroke-width="1.4" opacity="0.65"/>
          <line x1="632" y1="518" x2="616" y2="542" stroke="#1e1714" stroke-width="1.4" opacity="0.65"/>
        </g>

        <!-- Main B-Type Steel Cabinet (Centered at cx=590, 448x464px front face) -->
        <g id="gen1-housing" filter="url(#dropShadow)">
          <!-- Outer folded steel shell -->
          <rect id="gen1Shell" x="360" y="48" width="460" height="472" rx="2.5" fill="#3b2c24" stroke="#1a1411" stroke-width="2.0"/>
          <!-- Subtle steel chamfer edges -->
          <polygon points="362,50 366,54 366,514 362,518" fill="#ffffff" opacity="0.09"/>
          <polygon points="818,50 814,54 814,514 818,518" fill="#000000" opacity="0.28"/>
          <polygon points="362,518 366,514 814,514 818,518" fill="#000000" opacity="0.36"/>

          <!-- Front Painted Steel Face (Default: Weathered Matte Dark Brown / Alternate: Munsell 5YR6/13) -->
          <rect id="gen1Face" x="366" y="52" width="448" height="464" fill="url(#gen1BoxBrown)" stroke="#241b16" stroke-width="1.4"/>

          <!-- Subtle surface weathering & panel edge sheen -->
          <rect x="367" y="53" width="446" height="462" fill="url(#gen1FaceWeather)" pointer-events="none"/>

          <!-- Lower-left & lower-right cabinet mounting bolts/rivets -->
          <g id="gen1-cabinet-rivets" opacity="0.88">
            <circle cx="375" cy="476" r="2.8" fill="#231c18" stroke="#120e0c" stroke-width="0.8"/>
            <circle cx="374.4" cy="475.4" r="0.9" fill="#8b786e" opacity="0.55"/>
            <circle cx="805" cy="476" r="2.8" fill="#231c18" stroke="#120e0c" stroke-width="0.8"/>
            <circle cx="804.4" cy="475.4" r="0.9" fill="#8b786e" opacity="0.55"/>
          </g>

          <!-- Top Hood Cast Shadow onto upper face -->
          <rect x="366" y="52" width="448" height="36" fill="url(#gen1HoodCastShadow)" pointer-events="none"/>

          <!-- Header Row (y=65..147, H=82px) -->
          <!-- Left Rectangular Amber Warning Lamp (44x82px bezel, 34x72px Fresnel lens) -->
          <g id="gen1-lamp-left">
            <rect x="398" y="65" width="44" height="82" rx="2.5" fill="url(#gen1LampBezel)" stroke="#110f0e" stroke-width="1.5"/>
            <rect x="400.5" y="67.5" width="39" height="77" rx="1.6" fill="none" stroke="#4d4540" stroke-width="0.8" opacity="0.55"/>
            <rect id="gen1LampLeftGlass" x="403" y="70" width="34" height="72" rx="1.2" fill="url(#gen1RectLampLit)"/>
            <g clip-path="url(#clip-gen1-lamp-l)">
              <!-- Off-state internal reflector depth -->
              <ellipse cx="420" cy="108" rx="12" ry="15" fill="#9c4806" opacity="0.32"/>
              <!-- Lit incandescent filament & amber glow -->
              <g id="gen1LampLeftGlow">
                <ellipse cx="420" cy="108" rx="16" ry="28" fill="url(#gen1LampBulbCore)" opacity="0.96"/>
                <circle cx="420" cy="108" r="6.5" fill="#fffbe0" opacity="0.86"/>
              </g>
              <!-- Prismatic Fresnel vertical & horizontal lens facets -->
              <path d="M408.5,70 V142 M414.2,70 V142 M420,70 V142 M425.8,70 V142 M431.5,70 V142" stroke="#522100" stroke-width="0.7" opacity="0.34"/>
              <path d="M403,80 H437 M403,90 H437 M403,100 H437 M403,110 H437 M403,120 H437 M403,130 H437" stroke="#662b00" stroke-width="0.65" opacity="0.30"/>
              <path d="M403,81 H437 M403,91 H437 M403,101 H437 M403,111 H437 M403,121 H437 M403,131 H437" stroke="#ffe5a3" stroke-width="0.45" opacity="0.22"/>
              <!-- Top hood shadow across upper lens -->
              <rect x="403" y="70" width="34" height="16" fill="#000000" opacity="0.34"/>
            </g>
            <rect x="403" y="70" width="34" height="72" rx="1.2" fill="none" stroke="#18120e" stroke-width="1.2"/>
            <!-- Side bezel mounting screws -->
            <circle cx="400.4" cy="106" r="1.4" fill="#8f867f" stroke="#14110f" stroke-width="0.5"/>
            <circle cx="439.6" cy="106" r="1.4" fill="#8f867f" stroke="#14110f" stroke-width="0.5"/>
          </g>

          <!-- Center "道路情報" Enamel Header Plaque (268x82px, x=456..724) -->
          <g id="gen1-header-plaque">
            <rect x="454.5" y="63.5" width="271" height="85" rx="1.5" fill="#1d1815" stroke="#14100e" stroke-width="1.2"/>
            <rect id="gen1HeaderBg" x="456" y="65" width="268" height="82" rx="1" fill="url(#gen1PlaqueDay)" stroke="#2c2a29" stroke-width="1.0"/>
            <!-- Top hood cast shadow on plaque -->
            <rect x="456.5" y="65.5" width="267" height="15" fill="url(#gen1WindowTopShadow)" opacity="0.58" pointer-events="none"/>
            <g id="gen1HeaderText"></g>
            <!-- 4 corner silver mounting screws -->
            <g fill="#b5b8ba" stroke="#36383a" stroke-width="0.65">
              <circle cx="461.5" cy="70.5" r="2.0"/>
              <circle cx="718.5" cy="70.5" r="2.0"/>
              <circle cx="461.5" cy="141.5" r="2.0"/>
              <circle cx="718.5" cy="141.5" r="2.0"/>
            </g>
          </g>

          <!-- Right Rectangular Amber Warning Lamp (44x82px bezel, 34x72px Fresnel lens) -->
          <g id="gen1-lamp-right">
            <rect x="738" y="65" width="44" height="82" rx="2.5" fill="url(#gen1LampBezel)" stroke="#110f0e" stroke-width="1.5"/>
            <rect x="740.5" y="67.5" width="39" height="77" rx="1.6" fill="none" stroke="#4d4540" stroke-width="0.8" opacity="0.55"/>
            <rect id="gen1LampRightGlass" x="743" y="70" width="34" height="72" rx="1.2" fill="url(#gen1RectLampOff)"/>
            <g clip-path="url(#clip-gen1-lamp-r)">
              <ellipse cx="760" cy="108" rx="12" ry="15" fill="#9c4806" opacity="0.32"/>
              <g id="gen1LampRightGlow" opacity="0">
                <ellipse cx="760" cy="108" rx="16" ry="28" fill="url(#gen1LampBulbCore)" opacity="0.96"/>
                <circle cx="760" cy="108" r="6.5" fill="#fffbe0" opacity="0.86"/>
              </g>
              <path d="M748.5,70 V142 M754.2,70 V142 M760,70 V142 M765.8,70 V142 M771.5,70 V142" stroke="#522100" stroke-width="0.7" opacity="0.34"/>
              <path d="M743,80 H777 M743,90 H777 M743,100 H777 M743,110 H777 M743,120 H777 M743,130 H777" stroke="#662b00" stroke-width="0.65" opacity="0.30"/>
              <path d="M743,81 H777 M743,91 H777 M743,101 H777 M743,111 H777 M743,121 H777 M743,131 H777" stroke="#ffe5a3" stroke-width="0.45" opacity="0.22"/>
              <rect x="743" y="70" width="34" height="16" fill="#000000" opacity="0.34"/>
            </g>
            <rect x="743" y="70" width="34" height="72" rx="1.2" fill="none" stroke="#18120e" stroke-width="1.2"/>
            <circle cx="740.4" cy="106" r="1.4" fill="#8f867f" stroke="#14110f" stroke-width="0.5"/>
            <circle cx="779.6" cy="106" r="1.4" fill="#8f867f" stroke="#14110f" stroke-width="0.5"/>
          </g>

          <!-- 3 Stacked Recessed Display Windows (dynamically populated by gen1-rollsign.js) -->
          <g id="gen1FilmWindows"></g>

          <!-- Bottom Centered Road Administrator Nameplate (滋賀県大津土木事務所) -->
          <g id="gen1-admin-plate">
            <rect id="gen1AdminPlateBg" x="498" y="479" width="184" height="35" rx="1.5" fill="#3a2d26" stroke="#1a1310" stroke-width="1.2"/>
            <line x1="499.5" y1="480.5" x2="680.5" y2="480.5" stroke="#856e60" stroke-width="0.8" opacity="0.45"/>
            <!-- 4 corner rivets -->
            <g fill="#9e958e" stroke="#1f1916" stroke-width="0.5">
              <circle cx="503.5" cy="484.5" r="1.5"/>
              <circle cx="676.5" cy="484.5" r="1.5"/>
              <circle cx="503.5" cy="508.5" r="1.5"/>
              <circle cx="676.5" cy="508.5" r="1.5"/>
            </g>
            <text x="590" y="493.5" text-anchor="middle" dominant-baseline="central" fill="#e9e7e2" font-family="'M PLUS Rounded 1c','Hiragino Kaku Gothic ProN','Yu Gothic',sans-serif" font-size="11.5" font-weight="700" letter-spacing="0.8">滋賀県大津土木事務所</text>
            <text x="590" y="506.5" text-anchor="middle" dominant-baseline="central" fill="#dddad4" font-family="'M PLUS Rounded 1c','Hiragino Kaku Gothic ProN',sans-serif" font-size="9.5" font-weight="700" letter-spacing="0.6">TEL 0775-24-2812</text>
          </g>

          <!-- Protruding Upper Rain/Sun Hood (庇・ひさし) with Tapered Side Cheeks -->
          <g id="gen1-hood">
            <!-- Left tapered side cheek -->
            <polygon id="gen1HoodLeft" points="346,32 366,52 366,204 356,184" fill="url(#gen1HoodCheekBrown)" stroke="#140f0c" stroke-width="1.4"/>
            <!-- Right tapered side cheek -->
            <polygon id="gen1HoodRight" points="834,32 814,52 814,204 824,184" fill="url(#gen1HoodCheekBrown)" stroke="#140f0c" stroke-width="1.4"/>
            <!-- Hood deep underside overhang -->
            <polygon points="346,32 834,32 814,54 366,54" fill="url(#gen1HoodUnder)" stroke="#120d0b" stroke-width="1.3"/>
            <!-- Hood front rolled roof lip -->
            <rect id="gen1HoodLip" x="344" y="28" width="492" height="7" rx="1.2" fill="url(#gen1HoodTopBrown)" stroke="#140f0c" stroke-width="1.3"/>
            <line x1="346" y1="29.5" x2="834" y2="29.5" stroke="#a69385" stroke-width="0.9" opacity="0.5"/>
          </g>
        </g>
      </g>
`;
