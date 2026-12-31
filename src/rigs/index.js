/**
 * SVG <defs> と、機種ごとのSVGリグの組み込み。リグは、その機種を初めて開いたときに組み込む
 */

import { SVG_DEFS } from "./defs.js";
import { LENS_RIG_SVG as GEN1_LENS_RIG, ROLL_RIG_SVG as GEN1_ROLL_RIG } from "./gen1-atype.js";
import { RIG_SVG as GEN1C_RIG } from "./gen1-ctype.js";
import { RIG_SVG as GEN1_RIG } from "./gen1-rollsign.js";
import { RIG_SVG as GEN1_MEISHIN_RIG } from "./gen1-meishin.js";
import { RIG_SVG as GEN2_RIG } from "./gen2-incandescent.js";
import { RIG_SVG as GEN3_TIB_RIG } from "./gen3-tib-horizontal.js";
import { RIG_SVG as GEN3_NHL5_RIG } from "./gen3-nhl5.js";
import { RIG_SVG as GEN3_SIB_RIG } from "./gen3-sib-vertical.js";
import { RIG_SVG as GEN3_GRAPHIC_RIG } from "./gen3-graphic.js";
import { RIG_SVG as GEN3_BL13_RIG } from "./gen3-bl13.js";

/** 機種ID → リグ（最上位の要素は <g id="rig-<機種ID>">） */
export const RIG_SVGS = {
  gen1: GEN1_RIG,
  gen1c: GEN1C_RIG,
  gen1a: GEN1_ROLL_RIG,
  gen1t: GEN1_LENS_RIG,
  gen1meishin: GEN1_MEISHIN_RIG,
  gen2: GEN2_RIG,
  gen3: GEN3_TIB_RIG,
  "gen3-nhl": GEN3_NHL5_RIG,
  "gen3-sib": GEN3_SIB_RIG,
  "gen3-geom": GEN3_GRAPHIC_RIG,
  "gen3-bl": GEN3_BL13_RIG,
};

function parseSvgChildren(innerMarkup, label) {
  const doc = new DOMParser().parseFromString(`<svg xmlns="http://www.w3.org/2000/svg">${innerMarkup}</svg>`, "image/svg+xml");
  const parseErr = doc.querySelector("parsererror");
  if (parseErr) throw new Error(`SVG ${label} parse error: ${parseErr.textContent}`);
  return Array.from(doc.documentElement.children).map((node) => document.importNode(node, true));
}

/** 共通SVG <defs> を #svgDefsMount に展開する */
export function mountSvgDefs(defsEl) {
  defsEl.replaceChildren(...parseSvgChildren(SVG_DEFS, "defs"));
}

/** 1機種のSVGリグを #rigsMount に足す */
export function mountRig(mountEl, boardId) {
  mountEl.append(...parseSvgChildren(RIG_SVGS[boardId], boardId));
}
