/**
 * テクスチャの文字。端末の書体に頼らず、字形の輪郭から描く
 *
 * 使える文字は scripts/sign_outlines.json に挙げたものだけ（足したら build_sign_outlines.py で作り直す）
 */

/** 文字の上下の中心（ベースラインから、文字の大きさに対する割合） */
const EM_MIDDLE = 0.38;

/**
 * 1行の文字を描く。揃え方と色は、ふつうの文字と同じく ctx.textAlign / textBaseline / fillStyle に従う
 * @param {CanvasRenderingContext2D} ctx
 * @param {Record<string, [number, string]>} face 文字 → [送り幅, 輪郭]（1000 × 1000、上が＋）
 * @param {number} size 文字の大きさ
 */
export function fillSignText(ctx, face, size, text, x, y) {
  const glyphs = Array.from(text, (ch) => {
    if (!face[ch]) console.warn(`字形データにない文字です: ${ch}`);
    return face[ch] ?? [1000, ""];
  });
  const k = size / 1000;
  const width = glyphs.reduce((sum, [advance]) => sum + advance, 0) * k;
  ctx.save();
  ctx.translate(ctx.textAlign === "center" ? x - width / 2 : x, ctx.textBaseline === "middle" ? y + EM_MIDDLE * size : y);
  ctx.scale(k, -k);
  glyphs.forEach(([advance, d]) => {
    if (d) ctx.fill(new Path2D(d));
    ctx.translate(advance, 0);
  });
  ctx.restore();
}
