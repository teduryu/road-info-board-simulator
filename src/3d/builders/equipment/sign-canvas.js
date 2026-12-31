/**
 * 設備や標識のテクスチャで共通に使う、板の形と汚れ
 */

export function applySignAging(ctx, w, h, strength = 1.0) {
  // 10〜15年経過した封入レンズ型標識の軽微な雨だれ・外縁くすみ
  const topGrime = ctx.createLinearGradient(0, 0, 0, h * 0.22);
  topGrime.addColorStop(0, `rgba(40, 38, 34, ${0.14 * strength})`);
  topGrime.addColorStop(1, "rgba(40, 38, 34, 0.0)");
  ctx.fillStyle = topGrime;
  ctx.fillRect(0, 0, w, h * 0.22);
}

export function drawRoundedRectPath(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}
