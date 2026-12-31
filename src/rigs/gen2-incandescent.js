/**
 * 第2世代 電光式A型 SVGリグ
 */
import { gantrySvg } from "./gantry.js";

export const RIG_SVG = `
<g id="rig-gen2" style="display:none">${gantrySvg("gen2")}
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
