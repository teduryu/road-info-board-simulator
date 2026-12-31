/**
 * SVG <defs> および 全機種のSVGリグ定義レジストリ・マウント処理
 */

import { SVG_DEFS } from "./defs.js";
import { RIG_SVG as GEN1_RIG } from "./gen1-rollsign.js";
import { RIG_SVG as GEN1_MEISHIN_RIG } from "./gen1-meishin.js";
import { RIG_SVG as GEN2_RIG } from "./gen2-incandescent.js";
import { RIG_SVG as GEN3_TIB_RIG } from "./gen3-tib-horizontal.js";
import { RIG_SVG as GEN3_NHL5_RIG } from "./gen3-nhl5.js";
import { RIG_SVG as GEN3_SIB_RIG } from "./gen3-sib-vertical.js";
import { RIG_SVG as GEN3_GRAPHIC_RIG } from "./gen3-graphic.js";
import { RIG_SVG as GEN3_BL13_RIG } from "./gen3-bl13.js";

export const RIG_SVGS = [
  GEN1_RIG,
  GEN1_MEISHIN_RIG,
  GEN2_RIG,
  GEN3_TIB_RIG,
  GEN3_NHL5_RIG,
  GEN3_SIB_RIG,
  GEN3_GRAPHIC_RIG,
  GEN3_BL13_RIG,
];

function parseSvgChildren(innerMarkup, label) {
  const parser = new DOMParser();
  const wrapper = `<svg xmlns="http://www.w3.org/2000/svg">${innerMarkup}</svg>`;
  const doc = parser.parseFromString(wrapper, "image/svg+xml");
  const parseErr = doc.querySelector("parsererror");
  if (parseErr) {
    throw new Error(`SVG ${label} parse error: ${parseErr.textContent}`);
  }
  const frag = document.createDocumentFragment();
  Array.from(doc.documentElement.children).forEach((node) => {
    frag.appendChild(document.importNode(node, true));
  });
  return frag;
}

/**
 * 共通SVG <defs> を正しいSVG名前空間で #svgDefsMount に展開する
 * @param {Element} defsEl
 */
export function mountSvgDefs(defsEl) {
  if (!defsEl) throw new Error("Missing #svgDefsMount element in SVG");
  defsEl.replaceChildren(parseSvgChildren(SVG_DEFS, "defs"));
}

/**
 * 全機種のSVGリグを正しいSVG名前空間で #rigsMount に展開する
 * @param {Element} mountEl
 */
export function mountAllRigs(mountEl) {
  if (!mountEl) throw new Error("Missing #rigsMount element in SVG");
  mountEl.replaceChildren(parseSvgChildren(RIG_SVGS.join("\n"), "rig"));
}
