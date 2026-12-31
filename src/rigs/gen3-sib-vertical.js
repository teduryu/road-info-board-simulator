/**
 * 第3世代 縦型トンネル情報板（SIB）SVGリグ
 */
export const RIG_SVG = `
<g id="rig-gen3-sib" style="display:none">
        <!-- Single roadside steel pole (Seiwa SIB real unit style, no horn speaker) -->
        <g id="sibPole">
          <rect id="sibMast" x="598" y="514" width="32" height="76" fill="url(#mastGradGray)" stroke="#1f2226" stroke-width="1.5"/>
          <rect x="582" y="512" width="64" height="10" rx="2" fill="#3a3f46" stroke="#181a1d" stroke-width="1.2"/>
        </g>
        <g filter="url(#dropShadow)">
          <!-- Left-side 2-Lamp Vertical Flasher Box (28% height = 132px, x=492..556, y=54..186) -->
          <rect id="sibLampBox" x="492" y="54" width="64" height="132" rx="3" fill="#181b20" stroke="#0d0f12" stroke-width="1.5"/>
          <rect x="496" y="58" width="56" height="124" rx="2" fill="#101216" stroke="#2d323a" stroke-width="0.9"/>
          <!-- Top Red LED Lamp (with concentric LED matrix & upper sun-visor hood) -->
          <g id="sib-lamp-red">
          <circle cx="524" cy="89" r="24.5" fill="#090a0c" stroke="#323842" stroke-width="1.2"/>
          <circle id="sibLampRed" cx="524" cy="89" r="22" fill="url(#sibRedOff)"/>
          <g id="sibLampRedDots" pointer-events="none" opacity="0.45">
            <circle cx="524" cy="89" r="16" fill="none" stroke="#180808" stroke-width="1.1" stroke-dasharray="2.5 2.5"/>
            <circle cx="524" cy="89" r="10" fill="none" stroke="#180808" stroke-width="1.1" stroke-dasharray="2.5 2.5"/>
            <circle cx="524" cy="89" r="4.5" fill="none" stroke="#180808" stroke-width="1.0" stroke-dasharray="2 2"/>
          </g>
          <path d="M500,86 A24,24 0 0,1 548,86 L545,80 A22,18 0 0,0 503,80 Z" fill="#101216" opacity="0.88" pointer-events="none"/>
          </g>
          <g id="sib-lamp-yellow">
          <!-- Bottom Yellow LED Lamp (with concentric LED matrix & upper sun-visor hood) -->
          <circle cx="524" cy="151" r="24.5" fill="#090a0c" stroke="#323842" stroke-width="1.2"/>
          <circle id="sibLampYellow" cx="524" cy="151" r="22" fill="url(#sibYellowOff)"/>
          <g id="sibLampYellowDots" pointer-events="none" opacity="0.45">
            <circle cx="524" cy="151" r="16" fill="none" stroke="#181208" stroke-width="1.1" stroke-dasharray="2.5 2.5"/>
            <circle cx="524" cy="151" r="10" fill="none" stroke="#181208" stroke-width="1.1" stroke-dasharray="2.5 2.5"/>
            <circle cx="524" cy="151" r="4.5" fill="none" stroke="#181208" stroke-width="1.0" stroke-dasharray="2 2"/>
          </g>
          <path d="M500,148 A24,24 0 0,1 548,148 L545,142 A22,18 0 0,0 503,142 Z" fill="#101216" opacity="0.88" pointer-events="none"/>

          </g>

          <!-- Left-side Yellow Reflective Panel "トンネル内" (45% height = 212px, x=504..556, y=188..400) -->
          <g id="sibReflector">
          <rect x="504" y="188" width="52" height="212" rx="2" fill="#f5b800" stroke="#7a5800" stroke-width="1.3"/>
          <rect x="506.5" y="190.5" width="47" height="207" rx="1" fill="none" stroke="#ffe066" stroke-width="0.8" opacity="0.55"/>
          <g fill="#161616" font-family="'Hiragino Kaku Gothic ProN','Yu Gothic','Meiryo',sans-serif" font-weight="800" font-size="31" text-anchor="middle">
            <text x="530" y="227">ト</text>
            <text x="530" y="266">ン</text>
            <text x="530" y="305">ネ</text>
            <text x="530" y="344">ル</text>
            <text x="530" y="383">内</text>
          </g>
          </g>

          <!-- Main Vertical SIB Housing (W600×H2700 @ 0.175px/mm = 105×472px, x=560..665, y=46..518) -->
          <rect id="sibShell" x="558" y="44" width="109" height="476" rx="3" fill="#2c3036" stroke="#121417" stroke-width="1.6"/>
          <!-- Upper LED Display Cabinet (81% = 382px, y=46..428) -->
          <rect id="sibUpperDoor" x="560" y="46" width="105" height="382" rx="2" fill="#171a1f" stroke="#2c3139" stroke-width="1.1"/>
          <!-- Recessed LED Display Window (4 stacked 15×13 real-traced matrices) -->
          <rect x="571" y="56" width="83" height="362" rx="1.5" fill="#0d1014" stroke="#2b3038" stroke-width="1"/>
          <g id="sibMatrixLayer"></g>
          <!-- Horizontal seam between upper LED cabinet & lower control box -->
          <line x1="559" y1="429" x2="666" y2="429" stroke="#090a0c" stroke-width="2.2"/>
          <!-- Lower Integrated Control Box Door (19% = 90px, y=430..518) -->
          <rect id="sibLowerDoor" x="560" y="430" width="105" height="88" rx="2" fill="#181b20" stroke="#2c3139" stroke-width="1.1"/>
          <!-- Door Key Cylinder / Handle matching Nagoya Denki photo -->
          <circle cx="574" cy="466" r="4.5" fill="#bfc5cc" stroke="#30343a" stroke-width="1"/>
          <rect x="572.4" y="468" width="3.2" height="10" rx="1.2" fill="#aeb5bd" stroke="#30343a" stroke-width="0.7"/>
        </g>
      </g>
`;
