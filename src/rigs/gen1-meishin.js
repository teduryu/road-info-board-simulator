/**
 * 第1世代 日本道路公団・名神高速道路 ロール式情報板 SVGリグ
 * モデル: 昭和期 名神高速道路 初期ロール式情報板（片持ち柱・点検足場・2段白幕・丸型黄赤灯・黒地銘板）
 */
export const RIG_SVG = `
<g id="rig-gen1meishin" style="display:none">
        <!-- Left Cantilever Steel Mast & Control Box -->
        <g id="gen1m-pole">
          <!-- Rear pole-mounted relay/control cabinet -->
          <rect x="292" y="136" width="22" height="114" rx="2" fill="url(#gen1mPoleGray)" stroke="#2c3033" stroke-width="1.4"/>
          <line x1="295" y1="150" x2="311" y2="150" stroke="#3c4044" stroke-width="1.0" opacity="0.6"/>
          <line x1="295" y1="236" x2="311" y2="236" stroke="#3c4044" stroke-width="1.0" opacity="0.6"/>

          <!-- Left-side pole climbing steps/bolts -->
          <g fill="#5b6065" stroke="#25282b" stroke-width="1.0">
            <rect x="234" y="88" width="16" height="6" rx="1"/>
            <rect x="234" y="182" width="16" height="6" rx="1"/>
            <rect x="234" y="276" width="16" height="6" rx="1"/>
            <rect x="234" y="370" width="16" height="6" rx="1"/>
          </g>

          <!-- Main vertical galvanized steel pole -->
          <rect id="gen1mMastRect" x="248" y="34" width="48" height="556" fill="url(#gen1mPoleGray)" stroke="#2b2f33" stroke-width="1.7"/>
          <ellipse cx="272" cy="34" rx="25" ry="5.5" fill="#9fa4a8" stroke="#2b2f33" stroke-width="1.4"/>

          <!-- Upper cantilever support arm & bolted collar -->
          <rect x="296" y="84" width="132" height="16" fill="url(#gen1mArmGray)" stroke="#2b2f33" stroke-width="1.4"/>
          <rect x="244" y="74" width="56" height="36" rx="2" fill="#7d8287" stroke="#282b2e" stroke-width="1.4"/>
          <rect x="300" y="76" width="12" height="32" rx="1.5" fill="#989da2" stroke="#282b2e" stroke-width="1.2"/>
          <circle cx="306" cy="83" r="2.1" fill="#3a3e42"/>
          <circle cx="306" cy="101" r="2.1" fill="#3a3e42"/>

          <!-- Lower cantilever main beam & under-housing walkway truss -->
          <rect x="244" y="384" width="56" height="42" rx="2" fill="#767b80" stroke="#282b2e" stroke-width="1.5"/>
          <rect x="300" y="386" width="14" height="38" rx="1.5" fill="#92979c" stroke="#282b2e" stroke-width="1.2"/>
          <circle cx="307" cy="394" r="2.2" fill="#383c40"/>
          <circle cx="307" cy="416" r="2.2" fill="#383c40"/>

          <!-- Under-housing walkway grating & steel truss frame (extends from pole across full width under cabinet) -->
          <g id="gen1m-walkway">
            <!-- Walkway deck & lower chord -->
            <rect x="314" y="394" width="612" height="14" fill="url(#gen1mWalkwayDeck)" stroke="#25282b" stroke-width="1.4"/>
            <rect x="330" y="426" width="582" height="11" fill="url(#gen1mWalkwayChord)" stroke="#25282b" stroke-width="1.3"/>
            <!-- Vertical truss struts & diagonal bracing underneath cabinet -->
            <g stroke="#2a2d30" stroke-width="2.6" opacity="0.85">
              <line x1="336" y1="408" x2="336" y2="426"/>
              <line x1="396" y1="408" x2="396" y2="426"/>
              <line x1="458" y1="408" x2="458" y2="426"/>
              <line x1="542" y1="408" x2="542" y2="426"/>
              <line x1="634" y1="408" x2="634" y2="426"/>
              <line x1="726" y1="408" x2="726" y2="426"/>
              <line x1="818" y1="408" x2="818" y2="426"/>
              <line x1="904" y1="408" x2="904" y2="426"/>
            </g>
            <!-- Diagonal struts for depth -->
            <g stroke="#4c5156" stroke-width="1.6" opacity="0.65">
              <line x1="336" y1="408" x2="396" y2="426"/>
              <line x1="458" y1="408" x2="542" y2="426"/>
              <line x1="634" y1="408" x2="726" y2="426"/>
              <line x1="818" y1="408" x2="904" y2="426"/>
            </g>
            <!-- Underside cast shadow beneath cabinet -->
            <polygon points="424,398 926,398 914,424 436,424" fill="#181a1c" opacity="0.52"/>
          </g>

          <!-- Left-side Maintenance Platform Cage / Tubular Handrail (点検用足場・手すり) -->
          <g id="gen1m-handrail" fill="none" stroke-linecap="round" stroke-linejoin="round">
            <!-- Rear/far side rails (slightly darker & offset for 3D cage perspective) -->
            <path d="M338,244 L348,232 L428,232 M338,318 L348,308 L428,308" stroke="#666b70" stroke-width="3.0" opacity="0.72"/>
            <line x1="348" y1="232" x2="348" y2="394" stroke="#666b70" stroke-width="2.8" opacity="0.68"/>
            <line x1="392" y1="232" x2="392" y2="394" stroke="#666b70" stroke-width="2.6" opacity="0.62"/>
            <!-- Front tubular steel rails -->
            <path d="M328,394 V244 H426" stroke="#2c3034" stroke-width="5.2"/>
            <path d="M328,394 V244 H426" stroke="#a6abad" stroke-width="2.6"/>
            <line x1="328" y1="318" x2="426" y2="318" stroke="#2c3034" stroke-width="4.4"/>
            <line x1="328" y1="318" x2="426" y2="318" stroke="#9ea3a6" stroke-width="2.2"/>
            <!-- Middle vertical stanchion -->
            <line x1="378" y1="244" x2="378" y2="394" stroke="#2c3034" stroke-width="4.2"/>
            <line x1="378" y1="244" x2="378" y2="394" stroke="#9ea3a6" stroke-width="2.0"/>
            <!-- Toeboard along bottom of cage -->
            <rect x="328" y="382" width="98" height="12" fill="#82878b" stroke="#2a2d30" stroke-width="1.2"/>
          </g>
        </g>

        <!-- Main Roll-Sign Housing (500 x 344px boxy cabinet at x=426..926, y=54..398) -->
        <g id="gen1m-housing" filter="url(#dropShadow)">
          <!-- Outer folded steel cabinet shell -->
          <rect id="gen1mShell" x="422" y="52" width="508" height="348" rx="2.5" fill="#707578" stroke="#25282b" stroke-width="2.0"/>
          <!-- Front Face (Default: Vintage JH Light Silver-Gray / Alternate: Landscape Brown) -->
          <rect id="gen1mFace" x="426" y="56" width="500" height="340" fill="url(#gen1mBoxGray)" stroke="#3a3e42" stroke-width="1.3"/>
          <!-- Subtle vintage metallic panel weathering -->
          <rect x="427" y="57" width="498" height="338" fill="url(#gen1mWeather)" pointer-events="none"/>

          <!-- Slim Top Rain Visor / Hood Lip casting shadow onto upper cabinet -->
          <rect id="gen1mHood" x="420" y="48" width="512" height="11" rx="1.2" fill="url(#gen1mHoodDark)" stroke="#1b1d1f" stroke-width="1.4"/>
          <rect x="426" y="59" width="500" height="20" fill="url(#gen1mHoodShadow)" pointer-events="none"/>

          <!-- Corner panel rivets -->
          <g fill="#5b6064" stroke="#282b2e" stroke-width="0.6" opacity="0.82">
            <circle cx="436" cy="70" r="2.1"/>
            <circle cx="916" cy="70" r="2.1"/>
            <circle cx="436" cy="384" r="2.1"/>
            <circle cx="916" cy="384" r="2.1"/>
          </g>

          <!-- Header Row (y=80..144) -->
          <!-- Left Round Amber/Yellow Warning Lamp (cx=474, cy=112, r=24) -->
          <g id="gen1m-lamp-left">
            <circle cx="474" cy="112" r="28" fill="#2b2e31" stroke="#181a1c" stroke-width="1.5"/>
            <circle cx="474" cy="112" r="25.5" fill="none" stroke="#62676c" stroke-width="0.9" opacity="0.6"/>
            <circle id="gen1mLampLeftGlass" cx="474" cy="112" r="23.5" fill="url(#gen1mYellowLit)"/>
            <g clip-path="url(#clip-gen1m-lamp-l)">
              <g id="gen1mLampLeftGlow">
                <circle cx="474" cy="112" r="22" fill="url(#gen1mYellowCore)" opacity="0.96"/>
                <circle cx="474" cy="110" r="7.5" fill="#fffce0" opacity="0.88"/>
              </g>
              <!-- Concentric Fresnel lens rings -->
              <circle cx="474" cy="112" r="18" fill="none" stroke="#804300" stroke-width="0.8" opacity="0.34"/>
              <circle cx="474" cy="112" r="12" fill="none" stroke="#804300" stroke-width="0.8" opacity="0.34"/>
              <circle cx="474" cy="112" r="6" fill="none" stroke="#804300" stroke-width="0.7" opacity="0.28"/>
              <path d="M450,112 H498 M474,88 V136" stroke="#804300" stroke-width="0.6" opacity="0.22"/>
              <ellipse cx="474" cy="94" rx="22" ry="9" fill="#000000" opacity="0.22"/>
            </g>
            <circle cx="474" cy="112" r="23.5" fill="none" stroke="#1c1e20" stroke-width="1.2"/>
          </g>

          <!-- Center Black Route Nameplate ("名神高速道路", x=516..836, y=84..140) -->
          <g id="gen1m-header-plaque">
            <rect x="514" y="82" width="324" height="60" rx="2" fill="#2c3033" stroke="#16181a" stroke-width="1.4"/>
            <rect id="gen1mHeaderBg" x="516.5" y="84.5" width="319" height="55" rx="1" fill="url(#gen1mPlaqueBlack)" stroke="#0f1112" stroke-width="1.0"/>
            <!-- 4 corner tiny rivets -->
            <g fill="#7c8185" stroke="#141618" stroke-width="0.5">
              <circle cx="522" cy="90" r="1.6"/>
              <circle cx="830" cy="90" r="1.6"/>
              <circle cx="522" cy="134" r="1.6"/>
              <circle cx="830" cy="134" r="1.6"/>
            </g>
            <g id="gen1mHeaderText"></g>
          </g>

          <!-- Right Round Red Warning Lamp (cx=878, cy=112, r=24) -->
          <g id="gen1m-lamp-right">
            <circle cx="878" cy="112" r="28" fill="#2b2e31" stroke="#181a1c" stroke-width="1.5"/>
            <circle cx="878" cy="112" r="25.5" fill="none" stroke="#62676c" stroke-width="0.9" opacity="0.6"/>
            <circle id="gen1mLampRightGlass" cx="878" cy="112" r="23.5" fill="url(#gen1mRedOff)"/>
            <g clip-path="url(#clip-gen1m-lamp-r)">
              <g id="gen1mLampRightGlow" opacity="0">
                <circle cx="878" cy="112" r="22" fill="url(#gen1mRedCore)" opacity="0.96"/>
                <circle cx="878" cy="110" r="7.5" fill="#ffe6dc" opacity="0.86"/>
              </g>
              <circle cx="878" cy="112" r="18" fill="none" stroke="#4d0808" stroke-width="0.8" opacity="0.36"/>
              <circle cx="878" cy="112" r="12" fill="none" stroke="#4d0808" stroke-width="0.8" opacity="0.36"/>
              <circle cx="878" cy="112" r="6" fill="none" stroke="#4d0808" stroke-width="0.7" opacity="0.30"/>
              <path d="M854,112 H902 M878,88 V136" stroke="#4d0808" stroke-width="0.6" opacity="0.24"/>
              <ellipse cx="878" cy="94" rx="22" ry="9" fill="#000000" opacity="0.22"/>
            </g>
            <circle cx="878" cy="112" r="23.5" fill="none" stroke="#1c1e20" stroke-width="1.2"/>
          </g>

          <!-- 2 Stacked Wide Roll-Sign Windows (dynamically populated by gen1-meishin.js) -->
          <g id="gen1mFilmWindows"></g>
        </g>
      </g>
`;
