/**
 * 第3世代 国道NHL5形 SVGリグ
 */
export const RIG_SVG = `
<g id="rig-gen3-nhl" style="display:none">
        <!-- Overhead Galvanized Steel Pipe Truss Gantry (poles + truss only, no catwalk) -->
        <g id="nhlGantry">
          <rect id="nhlColLeft" x="72" y="294" width="32" height="296" fill="url(#gen2TrussGray)" stroke="#232829" stroke-width="1.5"/>
          <rect id="nhlColRight" x="1076" y="294" width="32" height="296" fill="url(#gen2TrussGray)" stroke="#232829" stroke-width="1.5"/>
          <ellipse cx="88" cy="294" rx="17" ry="4" fill="#8a9696" stroke="#232829" stroke-width="1.2"/>
          <ellipse cx="1092" cy="294" rx="17" ry="4" fill="#8a9696" stroke="#232829" stroke-width="1.2"/>
          <!-- Vertical mounting posts from truss up to NHL5 housing -->
          <rect x="270" y="302" width="16" height="44" fill="#727c80" stroke="#232829" stroke-width="1.2"/>
          <rect x="582" y="302" width="16" height="44" fill="#727c80" stroke="#232829" stroke-width="1.2"/>
          <rect x="894" y="302" width="16" height="44" fill="#727c80" stroke="#232829" stroke-width="1.2"/>
          <g id="nhlTrussContainer"></g>
        </g>
        <!-- NHL5 Housing (W7,020 × H1,740 @ 0.125px/mm = 878 × 218px, x=151..1029, y=92..310) -->
        <g filter="url(#dropShadow)">
          <rect id="nhlShell" x="148" y="89" width="884" height="224" rx="11" fill="#2b211e" stroke="#181210" stroke-width="1.6"/>
          <rect id="nhlFace" x="151" y="92" width="878" height="218" rx="9" fill="url(#nhlBodyBrown)" stroke="#211917" stroke-width="1.4"/>
          <!-- Display window (W6,720 × H1,440 = 840 × 180px, x=170..1010, y=111..291) -->
          <rect x="167" y="108" width="846" height="186" rx="4" fill="#0b0c0e" stroke="#221c1a" stroke-width="1.4"/>
          <rect x="170" y="111" width="840" height="180" rx="2" fill="url(#ledDotGrid4)"/>
          <!-- Dynamic 3-Color LED Text & Symbol Layer (masked to 10mm-pitch LED dots) -->
          <g id="nhlLedLayer"></g>
          <!-- Subtle horizontal anti-glare louvers -->
          <rect x="170" y="111" width="840" height="180" fill="url(#ledLouverPattern)" pointer-events="none"/>
        </g>
      </g>
`;
