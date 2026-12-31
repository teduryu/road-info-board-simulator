/**
 * SVG生成・共通構造パーツ（ボルト・トラス梁）ユーティリティ
 */

export const SVG_NS = "http://www.w3.org/2000/svg";

/**
 * SVG要素を生成し属性を付与する
 * @param {string} tag
 * @param {Record<string, string | number>} [attrs]
 * @returns {SVGElement}
 */
export function el(tag, attrs) {
  const node = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    node.setAttribute(k, String(v));
  }
  return node;
}

/** 円を <path> の一部として書く。たくさんの粒を1つの <path> にまとめて、要素の数を減らす */
export function dotPath(cx, cy, r) {
  return `M${(cx - r).toFixed(1)},${cy.toFixed(1)}a${r},${r} 0 1,0 ${(r * 2).toFixed(1)},0a${r},${r} 0 1,0 ${(-r * 2).toFixed(1)},0`;
}

/**
 * 丸頭ボルト（筐体パネル留め具）を追加する
 */
export function addDomedBolt(parent, cx, cy, r = 4.4) {
  const g = el("g", { transform: `translate(${cx.toFixed(1)},${cy.toFixed(1)})` });
  g.appendChild(el("circle", { cx: 0.6, cy: 1.1, r: (r + 0.6).toFixed(1), fill: "#1f181a", opacity: 0.58 }));
  g.appendChild(el("circle", { cx: 0, cy: 0, r: r.toFixed(1), fill: "url(#boltGrad)", stroke: "#32282b", "stroke-width": 0.9 }));
  g.appendChild(el("circle", { cx: (-r * 0.28).toFixed(1), cy: (-r * 0.28).toFixed(1), r: (r * 0.30).toFixed(1), fill: "#ddd4d6", opacity: 0.72 }));
  parent.appendChild(g);
}

/**
 * 六角ボルト（フランジ留め具）を追加する
 */
export function addHexBolt(parent, cx, cy, r = 3.2) {
  const pts = [];
  for (let k = 0; k < 6; k++) {
    const a = (k * 60 + 30) * Math.PI / 180;
    pts.push(`${(cx + r * Math.cos(a)).toFixed(1)},${(cy + r * Math.sin(a)).toFixed(1)}`);
  }
  parent.appendChild(el("polygon", { points: pts.join(" "), fill: "#6e6467", stroke: "#261f21", "stroke-width": 0.8 }));
  parent.appendChild(el("circle", { cx: (cx - 0.6).toFixed(1), cy: (cy - 0.6).toFixed(1), r: (r * 0.42).toFixed(1), fill: "#a89fa2", opacity: 0.65 }));
}

/**
 * 門型鋼管ワーレントラス梁を生成する（門型の支えを持つ機種で共用）
 */
export function buildTruss(containerId, chordTopId, chordBotId, x0All, x1All, yT, yB, bays, options = {}) {
  const tg = document.getElementById(containerId);
  if (!tg) return;
  const {
    memberClass = "gen3-truss-member",
    outerStroke = "#252b2c",
    outerWidth = 6.8,
    innerStrokeA = "#8d9c9b",
    innerStrokeB = "#7f8f8e",
    innerWidth = 3.8,
    chordPadX = 4,
    chordOffsetY = 5,
    chordHeight = 12,
    chordStrokeWidth = 1.3,
  } = options;

  const bw = (x1All - x0All) / bays;
  for (let i = 0; i < bays; i++) {
    const ax = x0All + i * bw;
    const mx = ax + bw / 2;
    const bx = ax + bw;
    tg.appendChild(el("line", { x1: ax.toFixed(1), y1: yB, x2: mx.toFixed(1), y2: yT, stroke: outerStroke, "stroke-width": outerWidth, "stroke-linecap": "round" }));
    tg.appendChild(el("line", { x1: ax.toFixed(1), y1: yB, x2: mx.toFixed(1), y2: yT, stroke: innerStrokeA, "stroke-width": innerWidth, "stroke-linecap": "round", class: memberClass }));
    tg.appendChild(el("line", { x1: mx.toFixed(1), y1: yT, x2: bx.toFixed(1), y2: yB, stroke: outerStroke, "stroke-width": outerWidth, "stroke-linecap": "round" }));
    tg.appendChild(el("line", { x1: mx.toFixed(1), y1: yT, x2: bx.toFixed(1), y2: yB, stroke: innerStrokeB, "stroke-width": innerWidth, "stroke-linecap": "round", class: memberClass }));
  }
  tg.appendChild(el("rect", { id: chordTopId, x: x0All - chordPadX, y: yT - chordOffsetY, width: (x1All - x0All) + chordPadX * 2, height: chordHeight, fill: "url(#gen2TrussGray)", stroke: "#202625", "stroke-width": chordStrokeWidth }));
  tg.appendChild(el("rect", { id: chordBotId, x: x0All - chordPadX, y: yB - chordOffsetY, width: (x1All - x0All) + chordPadX * 2, height: chordHeight, fill: "url(#gen2TrussGray)", stroke: "#202625", "stroke-width": chordStrokeWidth }));
}
