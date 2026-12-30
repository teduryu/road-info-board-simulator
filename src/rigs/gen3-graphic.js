/**
 * 第3世代 高速・都市高速 3色LED図形情報板 SVGリグ
 */
export const RIG_SVG = `
<g id="rig-gen3-geom" style="display:none">
        <!-- Overhead Galvanized Steel Pipe Truss Gantry (matching nagoya_geom.jpg) -->
        <g id="geomGantry">
          <rect id="geomColLeft" x="62" y="294" width="30" height="296" fill="url(#gen2TrussGray)" stroke="#232829" stroke-width="1.5"/>
          <rect id="geomColRight" x="1088" y="294" width="30" height="296" fill="url(#gen2TrussGray)" stroke="#232829" stroke-width="1.5"/>
          <g id="geomTrussContainer"></g>
        </g>
        <!-- Dynamic Graphic Board Container (Mode A: Toyota JCT / Mode B: Shutoko C1/C2) -->
        <g id="geomBoardRoot" filter="url(#dropShadow)"></g>
      </g>
`;
