/**
 * 図形情報板の板面の文字（和文と欧文）
 */
import { drawSignText } from "../../core/sign-text.js";

/** 実物の欧文は幅の狭い書体なので、横を縮めて近づける */
const LATIN_SCALE = 0.88;

export function createLabels(root) {
  const jp = (x, y, text, size, o = {}) => drawSignText(root, "zenMedium", text, { x, y, size, fill: "#ffffff", kodan: true, ...o });
  const en = (x, y, text, size, o = {}) => drawSignText(root, "zenBold", text, { x, y, size, fill: "#ffffff", scaleX: LATIN_SCALE, ...o });

  /** 大きさや書体の違う語を、横に続けて描く。parts は [種類, 文字, 大きさ, 前の語との間] */
  const run = (x, y, parts, { anchor = "start" } = {}) => {
    const draw = (startX, target) => {
      let penX = startX;
      parts.forEach(([kind, text, size, gap = 0]) => {
        penX += gap;
        const face = kind === "jp" ? "zenMedium" : "zenBold";
        const o = { x: penX, y, size, fill: "#ffffff", kodan: kind === "jp", scaleX: kind === "jp" ? 1 : LATIN_SCALE };
        penX += drawSignText(target, face, text, o);
      });
      return penX - startX;
    };
    const offset = anchor === "middle" ? draw(0, document.createDocumentFragment()) / 2 : 0;
    draw(x - offset, root);
  };
  return { jp, en, run };
}
