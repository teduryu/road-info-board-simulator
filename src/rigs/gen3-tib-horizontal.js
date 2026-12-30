/**
 * 第3世代 横型トンネル警報表示板（TIB）SVGリグ
 */
export const RIG_SVG = `
<g id="rig-gen3">
      <!-- LAYER 1: Left Main Mast, Flange Joints & Conduits -->
      <g id="layer-left-pole-and-arms">
        <rect id="mastRect" x="52" y="24" width="66" height="566" fill="url(#mastGradBrown)" stroke="#231c1e" stroke-width="1.6"/>
        <ellipse id="mastCap" cx="85" cy="24" rx="35" ry="7" fill="#4f4648" stroke="#221b1d" stroke-width="1.4"/>
        <rect x="49" y="68" width="72" height="12" rx="2" fill="#3a3234" stroke="#1f191b" stroke-width="1.2"/>
        <rect x="49" y="68" width="72" height="3" fill="#7c7375" opacity="0.65"/>

        <rect id="armUpper" x="148" y="166" width="120" height="44" fill="url(#armGradBrown)" stroke="#272022" stroke-width="1.6"/>
        <g id="armChipsUpper">
          <path d="M180,172 C192,169 204,173 208,181 C202,190 187,187 182,179 Z" fill="#b4b0b0" opacity="0.82"/>
          <path d="M214,176 C225,171 238,178 232,192 C224,197 212,191 210,183 Z" fill="#a8a4a5" opacity="0.78"/>
          <path d="M196,191 C203,188 210,194 206,201 C198,203 192,196 196,191 Z" fill="#c0bcbc" opacity="0.75"/>
        </g>
        <rect x="118" y="148" width="14" height="80" rx="2" fill="#463e40" stroke="#221b1d" stroke-width="1.4"/>
        <rect x="132" y="148" width="12" height="80" rx="2" fill="#5e5557" stroke="#221b1d" stroke-width="1.4"/>
        <polygon points="144,154 174,166 174,210 144,222" fill="#453c3e" stroke="#221b1d" stroke-width="1.2"/>
        <polygon points="144,166 172,172 172,178 144,174" fill="#736a6c" opacity="0.8"/>
        <polygon points="144,200 172,198 172,204 144,210" fill="#2b2426" opacity="0.85"/>
        <polygon points="116,148 76,160 116,170" fill="#3d3537" stroke="#201a1c" stroke-width="1.2"/>
        <polygon points="116,228 76,216 116,206" fill="#2f282a" stroke="#201a1c" stroke-width="1.2"/>

        <rect id="armLower" x="148" y="384" width="120" height="42" fill="url(#armGradBrown)" stroke="#272022" stroke-width="1.6"/>
        <path id="armChipsLower" d="M188,392 C198,388 212,394 206,406 C197,411 184,404 188,392 Z" fill="#b0acac" opacity="0.78"/>
        <rect x="118" y="368" width="14" height="74" rx="2" fill="#463e40" stroke="#221b1d" stroke-width="1.4"/>
        <rect x="132" y="368" width="12" height="74" rx="2" fill="#5e5557" stroke="#221b1d" stroke-width="1.4"/>
        <polygon points="144,374 174,384 174,426 144,436" fill="#453c3e" stroke="#221b1d" stroke-width="1.2"/>
        <polygon points="144,384 172,390 172,396 144,392" fill="#736a6c" opacity="0.8"/>
        <polygon points="144,416 172,414 172,420 144,426" fill="#2b2426" opacity="0.85"/>
        <polygon points="116,368 76,380 116,390" fill="#3d3537" stroke="#201a1c" stroke-width="1.2"/>
        <polygon points="116,442 76,430 116,420" fill="#2f282a" stroke="#201a1c" stroke-width="1.2"/>

        <g id="flangeBolts"></g>

        <path d="M236,210 C208,230 204,278 262,290" fill="none" stroke="#18201e" stroke-width="8.5" stroke-linecap="round"/>
        <path d="M236,210 C208,230 204,278 262,290" fill="none" stroke="#455650" stroke-width="2.4" stroke-linecap="round"/>
        <path d="M244,166 C224,156 214,200 262,216" fill="none" stroke="#151c1a" stroke-width="6.5" stroke-linecap="round"/>
        <path d="M244,166 C224,156 214,200 262,216" fill="none" stroke="#4d5e57" stroke-width="1.8" stroke-linecap="round"/>
        <rect x="254" y="209" width="10" height="14" rx="2" fill="#3a3335" stroke="#1c1719" stroke-width="1"/>
        <rect x="254" y="283" width="10" height="14" rx="2" fill="#3a3335" stroke="#1c1719" stroke-width="1"/>
      </g>

      <!-- LAYER 2: Main Housing & Deep Visor -->
      <g id="layer-housing" filter="url(#dropShadow)">
        <rect id="housingShell" x="260" y="52" width="860" height="480" rx="3" fill="#473d3f" stroke="#241e20" stroke-width="2.4"/>
        <polygon points="263,55 1117,55 1106,98 274,98" fill="url(#visorInner)"/>
        <polygon points="263,55 274,98 274,522 263,529" fill="#32292b"/>
        <polygon points="1117,55 1106,98 1106,522 1117,529" fill="#282123"/>
        <polygon id="visorBottom" points="263,529 274,522 1106,522 1117,529" fill="#655a5d"/>
        <rect x="261.5" y="53.5" width="857" height="477" rx="2" fill="none" stroke="#7d7275" stroke-width="1.4" opacity="0.72"/>
        <rect id="housingFaceRect" x="274" y="98" width="832" height="424" fill="url(#housingFaceBrown)" stroke="#2c2426" stroke-width="1.8"/>
        <line x1="274" y1="260" x2="1106" y2="260" stroke="#332a2c" stroke-width="2.2"/>
        <line x1="274" y1="262" x2="1106" y2="262" stroke="#877c7f" stroke-width="1.0" opacity="0.6"/>
        <rect x="282" y="266" width="816" height="248" fill="none" stroke="#473e40" stroke-width="1.2"/>
      </g>

      <!-- LAYER 3: Upper Row (Lamps + 6x5 "トンネル内") -->
      <g id="layer-upper-row">
        <!-- Left Yellow Lamp -->
        <g id="lamp-yellow">
          <circle cx="352" cy="189.5" r="63.5" fill="#2b2325" opacity="0.65"/>
          <circle cx="352" cy="188" r="61.5" fill="#504547" stroke="#2d2527" stroke-width="1.4"/>
          <circle cx="352" cy="188" r="57.2" fill="#231c1d"/>
          <circle id="lampYellowGlass" cx="352" cy="188" r="55" fill="url(#grad-lamp-yellow-lit)"/>
          <g clip-path="url(#clip-lamp-yellow)">
            <g id="yellowRibs"></g>
            <g id="yellowFilament">
              <ellipse cx="352" cy="201" rx="24.2" ry="20.9" fill="url(#filamentGlowYellow)" opacity="0.95"/>
              <ellipse cx="358.6" cy="218" rx="12.1" ry="7.2" fill="#ffcb3b" opacity="0.65"/>
              <circle cx="352" cy="201" r="7.2" fill="#fff9db" opacity="0.92"/>
            </g>
            <ellipse cx="335.5" cy="173.7" rx="20.9" ry="13.8" transform="rotate(-28 335.5 173.7)" fill="#ffffff" opacity="0.26"/>
          </g>
          <circle cx="352" cy="188" r="55" fill="none" stroke="#1b1415" stroke-width="1.8"/>
        </g>

        <!-- Right Red Lamp -->
        <g id="lamp-red">
          <circle cx="1028" cy="189.5" r="63.5" fill="#2b2325" opacity="0.65"/>
          <circle cx="1028" cy="188" r="61.5" fill="#504547" stroke="#2d2527" stroke-width="1.4"/>
          <circle cx="1028" cy="188" r="57.2" fill="#231c1d"/>
          <circle id="lampRedGlass" cx="1028" cy="188" r="55" fill="url(#grad-lamp-red-off)"/>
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
          <circle cx="1028" cy="188" r="55" fill="none" stroke="#1b1415" stroke-width="1.8"/>
        </g>

        <!-- Gen 1 Deep Cylindrical Lamp Visor Hoods (toggled for gen1) -->
        <g id="gen1LampHoods" style="display:none">
          <!-- Left yellow deep hood + crescent cast shadow -->
          <path d="M294,188 A58,58 0 0,1 410,188 A58,34 0 0,0 294,188 Z" fill="#0d0a0b" opacity="0.52"/>
          <path d="M289,192 A63,63 0 0,1 415,192 L408,184 A56,56 0 0,0 296,184 Z" fill="#2c2527" stroke="#181315" stroke-width="1.5"/>
          <path d="M292,184 A60,60 0 0,1 412,184" fill="none" stroke="#6f6568" stroke-width="1.4" opacity="0.7"/>
          <!-- Right red deep hood + crescent cast shadow -->
          <path d="M970,188 A58,58 0 0,1 1086,188 A58,34 0 0,0 970,188 Z" fill="#0d0a0b" opacity="0.52"/>
          <path d="M965,192 A63,63 0 0,1 1091,192 L1084,184 A56,56 0 0,0 972,184 Z" fill="#2c2527" stroke="#181315" stroke-width="1.5"/>
          <path d="M968,184 A60,60 0 0,1 1088,184" fill="none" stroke="#6f6568" stroke-width="1.4" opacity="0.7"/>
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

      <!-- LAYER 4: Lower 4 Louvered Windows -->
      <g id="layer-lower-row">
        <g id="lowerWindowsContainer"></g>
        <g id="lowerPanelBolts"></g>
      </g>
      </g>
`;
