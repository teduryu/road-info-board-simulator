/**
 * 第3世代 路側3色LED B型情報板（BL13形）SVGリグ
 */
export const RIG_SVG = `
<g id="rig-gen3-bl" style="display:none">
        <!-- Single Galvanized Steel Roadside Pole + Cantilever Support Beam (bl13_1.jpg) -->
        <g id="blPole">
          <rect id="blMast" x="594" y="432" width="34" height="158" fill="url(#mastGradGray)" stroke="#222629" stroke-width="1.5"/>
          <!-- Diagonal gusset + horizontal steel support channel matching bl13_1.jpg -->
          <polygon points="594,452 594,474 568,452" fill="#7c838b" stroke="#222629" stroke-width="1.2"/>
          <rect x="498" y="432" width="132" height="20" rx="2" fill="url(#armGradGray)" stroke="#222629" stroke-width="1.4"/>
          <rect x="586" y="450" width="50" height="12" rx="2" fill="#8b929a" stroke="#222629" stroke-width="1.2"/>
        </g>
        <!-- Square W1,300×H1,300 Housing (370×370px, x=405..775, y=62..432) -->
        <g filter="url(#dropShadow)">
          <!-- Slight top rain drip cap -->
          <rect x="401" y="57" width="378" height="8" rx="2" fill="#23201e" stroke="#12100f" stroke-width="1.2"/>
          <rect id="blShell" x="403" y="62" width="374" height="372" rx="7" fill="#1e1c1a" stroke="#100f0e" stroke-width="1.6"/>
          <rect id="blFace" x="406" y="65" width="368" height="366" rx="5" fill="url(#blBodyDark)" stroke="#2c2825" stroke-width="1.3"/>

          <!-- Header Band: Left Red Lamp + Center "道路情報" White Reflective Plaque + Right Yellow Lamp -->
          <rect x="424" y="79" width="26" height="38" rx="2" fill="#0d0e10" stroke="#45413e" stroke-width="1.1"/>
          <rect id="blLampRed" x="427" y="82" width="20" height="32" rx="1.5" fill="#4a1616"/>
          <rect x="427" y="82" width="20" height="32" fill="url(#ledDotGrid4)" opacity="0.3" pointer-events="none"/>

          <g id="blPlaque">
          <rect x="464" y="80" width="252" height="36" rx="2" fill="#eceee9" stroke="#363432" stroke-width="1.2"/>
          <text x="590" y="107" text-anchor="middle" fill="#141618" font-family="'Hiragino Kaku Gothic ProN','Yu Gothic','Meiryo',sans-serif" font-weight="800" font-size="25" letter-spacing="12">道路情報</text>
          </g>

          <rect x="730" y="79" width="26" height="38" rx="2" fill="#0d0e10" stroke="#45413e" stroke-width="1.1"/>
          <rect id="blLampYellow" x="733" y="82" width="20" height="32" rx="1.5" fill="#3b3e42"/>
          <rect x="733" y="82" width="20" height="32" fill="url(#ledDotGrid4)" opacity="0.3" pointer-events="none"/>

          <!-- 3-Color LED Matrix Display Window (x=422..758, y=130..416) -->
          <rect x="420" y="128" width="340" height="290" rx="3" fill="#0b0c0e" stroke="#47423e" stroke-width="1.3"/>
          <rect x="423" y="131" width="334" height="284" rx="1.5" fill="url(#ledDotGrid4)"/>
          <g id="blLedLayer"></g>
          <rect x="423" y="131" width="334" height="284" fill="url(#ledLouverPattern)" pointer-events="none"/>
        </g>
      </g>
`;
