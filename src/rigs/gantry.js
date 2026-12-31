/**
 * 道路をまたぐ門型の支え（第2世代A型と第1世代A型で共用）
 */
import { buildTruss } from "../core/svg.js";

/** 柱と、トラス梁の置き場所のSVG。id は接頭辞 p から作る */
export const gantrySvg = (p) => `
        <g id="${p}Gantry">
          <rect id="${p}ColLeft" x="44" y="210" width="38" height="380" fill="url(#gen2TrussGray)" stroke="#232a29" stroke-width="1.6"/>
          <ellipse cx="63" cy="210" rx="20" ry="5" fill="#70807d" stroke="#232a29" stroke-width="1.3"/>
          <rect id="${p}ColRight" x="1098" y="210" width="38" height="380" fill="url(#gen2TrussGray)" stroke="#232a29" stroke-width="1.6"/>
          <ellipse cx="1117" cy="210" rx="20" ry="5" fill="#70807d" stroke="#232a29" stroke-width="1.3"/>
          <g id="${p}TrussContainer"></g>
          <g fill="#4f5c5a" stroke="#1e2423" stroke-width="1.3">
            <rect x="40" y="340" width="46" height="24" rx="2"/>
            <rect x="40" y="422" width="46" height="24" rx="2"/>
            <rect x="1094" y="340" width="46" height="24" rx="2"/>
            <rect x="1094" y="422" width="46" height="24" rx="2"/>
          </g>
        </g>`;

export function buildGantryTruss(p) {
  buildTruss(`${p}TrussContainer`, `${p}ChordTop`, `${p}ChordBot`, 84, 1096, 346, 428, 12, {
    memberClass: `${p}-truss-member`,
    outerStroke: "#2b3332",
    outerWidth: 7.5,
    innerStrokeA: "#8c9e9b",
    innerStrokeB: "#7d8f8c",
    innerWidth: 4.2,
    chordPadX: 2,
    chordOffsetY: 6,
    chordHeight: 14,
    chordStrokeWidth: 1.4,
  });
}

export function paintGantry(p, isGray) {
  const fill = isGray ? "url(#gen2TrussGray)" : "url(#gen2TrussBrown)";
  ["ColLeft", "ColRight", "ChordTop", "ChordBot"].forEach((part) => {
    document.getElementById(p + part).setAttribute("fill", fill);
  });
  document.querySelectorAll(`.${p}-truss-member`).forEach((m) => m.setAttribute("stroke", isGray ? "#869895" : "#5e5356"));
}
