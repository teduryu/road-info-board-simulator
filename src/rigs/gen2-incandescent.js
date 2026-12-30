/**
 * 第2世代 電光式A型 SVGリグ
 */
export const RIG_SVG = `
<g id="rig-gen2" style="display:none">
        <!-- Overhead Portal Gantry Columns & Steel Pipe Warren-Truss Beam (matching photo3_denkou.png) -->
        <g id="gen2-gantry">
          <!-- Left & Right vertical steel columns -->
          <rect id="gen2ColLeft" x="44" y="210" width="38" height="380" fill="url(#gen2TrussGray)" stroke="#232a29" stroke-width="1.6"/>
          <ellipse cx="63" cy="210" rx="20" ry="5" fill="#70807d" stroke="#232a29" stroke-width="1.3"/>
          <rect id="gen2ColRight" x="1098" y="210" width="38" height="380" fill="url(#gen2TrussGray)" stroke="#232a29" stroke-width="1.6"/>
          <ellipse cx="1117" cy="210" rx="20" ry="5" fill="#70807d" stroke="#232a29" stroke-width="1.3"/>

          <!-- Horizontal Warren-truss girder chords & diagonal lacing -->
          <g id="gen2TrussContainer"></g>

          <!-- Column collar clamps -->
          <rect x="40" y="340" width="46" height="24" rx="2" fill="#4f5c5a" stroke="#1e2423" stroke-width="1.3"/>
          <rect x="40" y="422" width="46" height="24" rx="2" fill="#4f5c5a" stroke="#1e2423" stroke-width="1.3"/>
          <rect x="1094" y="340" width="46" height="24" rx="2" fill="#4f5c5a" stroke="#1e2423" stroke-width="1.3"/>
          <rect x="1094" y="422" width="46" height="24" rx="2" fill="#4f5c5a" stroke="#1e2423" stroke-width="1.3"/>
        </g>

        <!-- Exact W8,000 x H850mm Matte-Black Housing (Fig. 3, scale 0.1235 px/mm -> 988 x 105px front face + 300mm slanted top visor) -->
        <g id="gen2-housing" filter="url(#dropShadow)">
          <!-- Mounting saddles onto upper truss chord -->
          <rect x="210" y="330" width="24" height="22" fill="#3a4240" stroke="#1c2020" stroke-width="1.2"/>
          <rect x="578" y="330" width="24" height="22" fill="#3a4240" stroke="#1c2020" stroke-width="1.2"/>
          <rect x="946" y="330" width="24" height="22" fill="#3a4240" stroke="#1c2020" stroke-width="1.2"/>
          <!-- Outer shell & deep 300mm top visor hood -->
          <rect x="92" y="190" width="996" height="144" rx="2.5" fill="#18191c" stroke="#0c0d0f" stroke-width="2.2"/>
          <polygon points="94,192 1086,192 1084,224 96,224" fill="#0d0e10"/>
          <polygon points="94,192 96,224 96,329 94,332" fill="#141518"/>
          <polygon points="1086,192 1084,224 1084,329 1086,332" fill="#111215"/>
          <polygon points="94,332 96,329 1084,329 1086,332" fill="#32353b"/>
          <!-- Exact 8,000 x 850mm Matte-Black Front Face (988 x 105px at x=96, y=224) -->
          <rect x="96" y="224" width="988" height="105" fill="url(#gen2HousingFace)" stroke="#24262b" stroke-width="1.2"/>
          <!-- 13 Lamp Blocks: Block 1 (15x21 Route Mark) + Blocks 2-12 (15x13) + Block 13 (15x21 Route Mark) -->
          <g id="gen2LampBlocks"></g>
        </g>
      </g>
`;
