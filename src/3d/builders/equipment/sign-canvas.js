/**
 * 設備や標識のテクスチャで共通に使う、板の形と汚れ
 */

import { makePrng } from "../../utils/random.js";

/**
 * 年月を経た板の見た目。日焼けで色が抜け、上から雨と煤が流れ、下の縁と角から錆びる
 * @param {{ seed: number, fade?: number, grime?: number, rust?: number }} amount それぞれ 0〜1
 */
export function agePlate(ctx, w, h, { seed, fade = 0, grime = 0, rust = 0 }) {
  const rand = makePrng(seed);
  const unit = Math.min(w, h) / 512;
  ctx.save();
  // 透明な所（板の外）には描かない
  ctx.globalCompositeOperation = "source-atop";
  ctx.fillStyle = `rgba(206,196,180,${0.55 * fade})`;
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = `rgba(74,66,52,${0.22 * grime})`;
  ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < 46; i++) {
    const x = rand() * w;
    const len = h * (0.15 + rand() * 0.75);
    const sw = (2 + rand() * 15) * unit;
    const g = ctx.createLinearGradient(0, 0, 0, len);
    g.addColorStop(0, `rgba(36,32,26,${(0.42 * grime * rand()).toFixed(3)})`);
    g.addColorStop(1, "rgba(36,32,26,0)");
    ctx.fillStyle = g;
    ctx.fillRect(x - sw / 2, 0, sw, len);
  }
  for (let i = 0; i < 900; i++) {
    ctx.fillStyle = `rgba(${rand() < 0.5 ? "228,220,204" : "50,44,36"},${(rand() * 0.16 * (fade + grime)).toFixed(3)})`;
    ctx.fillRect(rand() * w, rand() * h, (1 + rand() * 4) * unit, (1 + rand() * 4) * unit);
  }
  // 錆は、水の残る下の縁と角、飛び石の跡から広がる
  for (let i = 0; i < 90 * rust; i++) {
    const low = rand() < 0.62;
    const x = rand() < 0.3 ? (rand() < 0.5 ? rand() * 0.04 : 1 - rand() * 0.04) * w : rand() * w;
    const y = low ? h * (1 - rand() * rand() * 0.16) : rand() * h;
    const r = (low ? 5 + rand() * 20 : 2 + rand() * 8) * unit;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, "rgba(62,26,11,0.92)");
    g.addColorStop(0.5, "rgba(112,50,20,0.7)");
    g.addColorStop(1, "rgba(122,62,28,0)");
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
    if (rand() < 0.4) {
      const len = (30 + rand() * 110) * unit;
      const run = ctx.createLinearGradient(0, y, 0, y + len);
      run.addColorStop(0, "rgba(116,54,22,0.5)");
      run.addColorStop(1, "rgba(116,54,22,0)");
      ctx.fillStyle = run;
      ctx.fillRect(x - 1.5 * unit, y, 3 * unit, len);
    }
  }
  ctx.restore();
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
