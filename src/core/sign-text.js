/**
 * 銘板・標識・幕などの固定文字を、書体の輪郭データから描く
 *
 * 端末に入っている書体に頼らないので、どの端末でも、書き出したSVGでも同じ字形になる。
 * 字形データは scripts/build_sign_outlines.py が src/data/ に作る。
 *
 * 公団ゴシック（GD-高速道路ゴシックJA-OTF。再配布できないため同梱しない）を自分の端末に入れている人には、
 * 名神ロール式と図形情報板だけ、その書体で出す。書き出しのときは常に輪郭で描く。
 */

import { el } from "./svg.js";
import { MPLUS_BOLD, ZEN_BOLD, ZEN_MEDIUM } from "../data/sign-outlines.js";

export const FACES = { zenMedium: ZEN_MEDIUM, zenBold: ZEN_BOLD, mplusBold: MPLUS_BOLD };

/** 文字の上下の中心（1000 × 1000 の字面、上が＋） */
const EM_MIDDLE = 380;

const KODAN_FAMILY = "'KodanGothic','GD-高速道路ゴシックJA-OTF'";
let kodanAvailable = false;
let outlinesOnly = false;

/** 端末の公団ゴシックを使えるか調べる。使えるようになったら true */
export async function detectKodanFont() {
  const host = window.location.hostname;
  const isLocal = host === "localhost" || host === "127.0.0.1" || host === "::1";
  if (isLocal && typeof FontFace !== "undefined") {
    // 開発用に fonts/ へ置いたサブセット（docs/FONTS.md）。公開サイトには無いので読みに行かない
    try {
      const face = new FontFace("KodanGothic", "url('./fonts/kodan_geom_clean.woff2') format('woff2')", { weight: "400 900" });
      document.fonts.add(await face.load());
      kodanAvailable = true;
      return true;
    } catch {
      // 置いていなければ輪郭で描く
    }
  }
  kodanAvailable = isInstalled(KODAN_FAMILY);
  return kodanAvailable;
}

/** 書体が端末にあるかを、代わりの書体と描き比べて確かめる */
function isInstalled(family) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 64;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  const draw = (font) => {
    ctx.clearRect(0, 0, 64, 64);
    ctx.font = `48px ${font}`;
    ctx.fillText("路", 8, 50);
    return ctx.getImageData(0, 0, 64, 64).data.join();
  };
  return draw(`${family},sans-serif`) !== draw("sans-serif") && draw(`${family},serif`) !== draw("serif");
}

/** fn を呼ぶ間だけ、端末の書体を使わずに輪郭で描かせる（SVGの書き出し用） */
export function withOutlinesOnly(fn) {
  outlinesOnly = true;
  try {
    return fn();
  } finally {
    outlinesOnly = false;
  }
}

/**
 * 1文字を、中心 (cx, cy) に描く
 * @param {Record<string, string>} paths 文字 → 輪郭（上が＋、送り幅 1000 の全角）
 */
export function drawOutlineChar(parent, paths, ch, cx, cy, size, { fill, opacity, scaleX = 1, middle = EM_MIDDLE } = {}) {
  const d = paths[ch];
  if (d === undefined) {
    console.warn(`字形データにない文字です: ${ch}`);
    return;
  }
  const k = size / 1000;
  const attrs = {
    d,
    transform: `translate(${cx.toFixed(1)},${cy.toFixed(1)}) scale(${(k * scaleX).toFixed(5)},${(-k).toFixed(5)}) translate(-500,-${middle})`,
  };
  if (fill !== undefined) attrs.fill = fill;
  if (opacity !== undefined) attrs.opacity = opacity;
  parent.appendChild(el("path", attrs));
}

/** 文字列の幅（送り幅の合計＋字間） */
export function measureText(face, text, size, letterSpacing = 0) {
  const chars = Array.from(text);
  const em = chars.reduce((sum, ch) => sum + (FACES[face][ch]?.[0] ?? 1000), 0) / 1000;
  return em * size + Math.max(0, chars.length - 1) * letterSpacing * size;
}

/**
 * 1行の固定文字を描く
 * @param {SVGElement} parent
 * @param {keyof typeof FACES} face
 * @param {string} text
 * @param {object} o
 * @param {number} o.x
 * @param {number} o.y anchor と baseline が指す位置
 * @param {number} o.size 文字の大きさ
 * @param {string} o.fill
 * @param {"start"|"middle"} [o.anchor]
 * @param {"alphabetic"|"middle"} [o.baseline]
 * @param {number} [o.letterSpacing] 字間（文字の大きさに対する割合）
 * @param {number} [o.width] 指定すると、この幅に収まるよう横に伸び縮みさせる
 * @param {number} [o.scaleX] 横の倍率（長体）
 * @param {boolean} [o.kodan] 公団ゴシックを入れている端末では、その書体で出す
 * @returns {number} 描いた幅
 */
export function drawSignText(parent, face, text, o) {
  const { x, y, size, fill, anchor = "start", baseline = "alphabetic", letterSpacing = 0, opacity } = o;
  const natural = measureText(face, text, size, letterSpacing);
  const scaleX = o.width ? o.width / natural : o.scaleX ?? 1;
  const total = natural * scaleX;
  const x0 = anchor === "middle" ? x - total / 2 : x;
  const baseY = baseline === "middle" ? y + (EM_MIDDLE / 1000) * size : y;

  if (o.kodan && kodanAvailable && !outlinesOnly) {
    const node = el("text", {
      x: 0, y: 0, fill, "font-family": `${KODAN_FAMILY},sans-serif`, "font-size": size, "letter-spacing": `${letterSpacing}em`,
      transform: `translate(${x0.toFixed(2)},${baseY.toFixed(2)}) scale(${scaleX.toFixed(4)},1)`,
    });
    if (opacity !== undefined) node.setAttribute("opacity", opacity);
    node.textContent = text;
    parent.appendChild(node);
    return total;
  }

  const k = size / 1000;
  const attrs = { fill, transform: `translate(${x0.toFixed(2)},${baseY.toFixed(2)}) scale(${(k * scaleX).toFixed(5)},${(-k).toFixed(5)})` };
  if (opacity !== undefined) attrs.opacity = opacity;
  const g = el("g", attrs);
  let penX = 0;
  for (const ch of text) {
    const glyph = FACES[face][ch];
    if (!glyph) {
      console.warn(`字形データ（${face}）にない文字です: ${ch}`);
      penX += 1000;
      continue;
    }
    if (glyph[1]) g.appendChild(el("path", { d: glyph[1], transform: `translate(${Math.round(penX)},0)` }));
    penX += glyph[0] + letterSpacing * 1000;
  }
  parent.appendChild(g);
  return total;
}
