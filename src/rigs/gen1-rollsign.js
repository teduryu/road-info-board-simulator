/**
 * 第1世代 字幕式B型 SVGリグ
 */
export const RIG_SVG = `
<g id="rig-gen1" style="display:none">
        <!-- Roadside Galvanized Steel Pole & Mounting Arms -->
        <g id="gen1-pole">
          <rect id="gen1MastRect" x="282" y="24" width="46" height="566" fill="url(#mastGradGray)" stroke="#232629" stroke-width="1.6"/>
          <ellipse cx="305" cy="24" rx="24" ry="5.5" fill="#6b7076" stroke="#232629" stroke-width="1.3"/>
          <!-- Upper horizontal cantilever arm -->
          <rect id="gen1ArmUpper" x="328" y="102" width="90" height="22" fill="url(#armGradGray)" stroke="#232629" stroke-width="1.4"/>
          <rect x="278" y="94" width="54" height="38" rx="2" fill="#5e6369" stroke="#232629" stroke-width="1.4"/>
          <rect x="332" y="94" width="10" height="38" rx="1.5" fill="#7c828a" stroke="#232629" stroke-width="1.2"/>
          <!-- Lower horizontal support beam under housing bottom -->
          <rect id="gen1ArmLower" x="328" y="528" width="568" height="22" fill="url(#armGradGray)" stroke="#232629" stroke-width="1.5"/>
          <rect x="278" y="518" width="54" height="42" rx="2" fill="#5e6369" stroke="#232629" stroke-width="1.4"/>
          <rect x="332" y="518" width="10" height="42" rx="1.5" fill="#7c828a" stroke="#232629" stroke-width="1.2"/>
          <!-- Under-box mounting brackets -->
          <rect x="462" y="522" width="26" height="12" rx="1.5" fill="#464a50" stroke="#1f2124" stroke-width="1.1"/>
          <rect x="812" y="522" width="26" height="12" rx="1.5" fill="#464a50" stroke="#1f2124" stroke-width="1.1"/>
        </g>

        <!-- Exact 1,100 x 1,100mm Housing (Showa 47 Spec Fig. 1, scale 0.42 px/mm -> 462 x 462px at x=419, y=58) -->
        <g id="gen1-housing" filter="url(#dropShadow)">
          <!-- Outer folded steel shell -->
          <rect id="gen1Shell" x="411" y="50" width="478" height="478" rx="3" fill="#8a4200" stroke="#1d1f22" stroke-width="2.2"/>
          <polygon points="413,52 887,52 881,58 419,58" fill="#ffffff" opacity="0.22"/>
          <polygon points="413,52 419,58 419,520 413,526" fill="#000000" opacity="0.16"/>
          <polygon points="887,52 881,58 881,520 887,526" fill="#000000" opacity="0.28"/>
          <polygon points="413,526 419,520 881,520 887,526" fill="#000000" opacity="0.34"/>
          <!-- Exact 1,100 x 1,100mm Front Face (462 x 462px, Munsell 5YR6/13 ochre default) -->
          <rect id="gen1Face" x="419" y="58" width="462" height="462" fill="url(#gen1BoxOchre)" stroke="#26201a" stroke-width="1.5"/>

          <!-- Header Row (Fig. 1: y=70..250mm -> y=87.4..163.0, H=75.6px) -->
          <!-- Left Rectangular Amber Warning Lamp (Fig. 1: 50x180mm -> 21.0x75.6px at x=461.0, y=87.4) -->
          <g id="gen1-lamp-left">
            <rect x="459.4" y="85.8" width="24.2" height="78.8" rx="1.5" fill="url(#gen1FrameMatte)" stroke="#16181a" stroke-width="1.4"/>
            <rect id="gen1LampLeftGlass" x="462.2" y="88.6" width="18.6" height="73.2" rx="1" fill="url(#gen1RectLampLit)"/>
            <g clip-path="url(#clip-gen1-lamp-l)">
              <g id="gen1LampLeftGlow">
                <ellipse cx="471.5" cy="125.2" rx="11" ry="30" fill="url(#filamentGlowYellow)" opacity="0.95"/>
                <rect x="469.5" y="106" width="4" height="38" rx="2" fill="#fffde2" opacity="0.82"/>
              </g>
              <!-- Vertical & horizontal fluted lens prism ribs -->
              <path d="M466.5,88.6 V161.8 M471.5,88.6 V161.8 M476.5,88.6 V161.8" stroke="#6a3600" stroke-width="0.65" opacity="0.34"/>
              <path d="M462.2,100 H480.8 M462.2,112 H480.8 M462.2,125 H480.8 M462.2,138 H480.8 M462.2,150 H480.8" stroke="#ffffff" stroke-width="0.55" opacity="0.22"/>
            </g>
            <rect x="462.2" y="88.6" width="18.6" height="73.2" rx="1" fill="none" stroke="#18191c" stroke-width="1.1"/>
          </g>

          <!-- Center "道路情報" Header Plaque (Fig. 1: 720x180mm -> 302.4x75.6px at x=498.8, y=87.4) -->
          <!-- Spec 3(1): 4 chars 150x150mm, 40mm spacing -> exact centers 530.3, 610.1, 689.9, 769.7 -->
          <g id="gen1-header-plaque">
            <rect x="497.0" y="85.8" width="306.0" height="78.8" rx="1.5" fill="url(#gen1FrameMatte)" stroke="#1b1c1f" stroke-width="1.5"/>
            <rect id="gen1HeaderBg" x="500.2" y="88.8" width="299.6" height="72.8" fill="url(#gen1FilmDayLit)" stroke="#18191c" stroke-width="1.0"/>
            <g id="gen1HeaderText"></g>
          </g>

          <!-- Right Rectangular Amber Warning Lamp (Fig. 1: 50x180mm -> 21.0x75.6px at x=818.0, y=87.4) -->
          <g id="gen1-lamp-right">
            <rect x="816.4" y="85.8" width="24.2" height="78.8" rx="1.5" fill="url(#gen1FrameMatte)" stroke="#16181a" stroke-width="1.4"/>
            <rect id="gen1LampRightGlass" x="819.2" y="88.6" width="18.6" height="73.2" rx="1" fill="url(#gen1RectLampOff)"/>
            <g clip-path="url(#clip-gen1-lamp-r)">
              <g id="gen1LampRightGlow" opacity="0">
                <ellipse cx="828.5" cy="125.2" rx="11" ry="30" fill="url(#filamentGlowYellow)" opacity="0.95"/>
                <rect x="826.5" y="106" width="4" height="38" rx="2" fill="#fffde2" opacity="0.82"/>
              </g>
              <path d="M823.5,88.6 V161.8 M828.5,88.6 V161.8 M833.5,88.6 V161.8" stroke="#6a3600" stroke-width="0.65" opacity="0.34"/>
              <path d="M819.2,100 H837.8 M819.2,112 H837.8 M819.2,125 H837.8 M819.2,138 H837.8 M819.2,150 H837.8" stroke="#ffffff" stroke-width="0.55" opacity="0.22"/>
            </g>
            <rect x="819.2" y="88.6" width="18.6" height="73.2" rx="1" fill="none" stroke="#18191c" stroke-width="1.1"/>
          </g>

          <!-- 3 Stacked Scroll-Film Windows (Fig. 1 exact: 900x200mm -> 378x84px, 50mm -> 21px gaps, dynamically rendered) -->
          <g id="gen1FilmWindows"></g>
        </g>
      </g>
`;
