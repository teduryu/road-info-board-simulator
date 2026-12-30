/**
 * 仕様準拠 固定ドットマトリクスLEDフォント読み込み・Canvas描画エンジン
 * 対象: NHL5形 / BL13形 / NEXCO図形情報板 / 首都高図形情報板
 * フォントデータ: src/data/spec-led-fonts.json（scripts/build_spec_led_fonts.py で生成）
 */

import { el } from "./svg.js";

let specLedFonts = {};
const decodedCache = new Map();
const renderedImgCache = new Map();

/**
 * 固定ドットフォントJSONを非同期で読み込む
 */
export async function loadSpecLedFonts() {
  const url = new URL("../data/spec-led-fonts.json", import.meta.url);
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Failed to load spec-led-fonts.json (${res.status})`);
  }
  specLedFonts = await res.json();
  decodedCache.clear();
  renderedImgCache.clear();
  return specLedFonts;
}

/**
 * 指定フォントキー・文字の1bitビットマップをデコードして返す
 */
export function getSpecGlyph(fontKey, ch) {
  const k = `${fontKey}|${ch}`;
  if (decodedCache.has(k)) return decodedCache.get(k);
  const f = specLedFonts[fontKey];
  if (!f || !f.g[ch]) return null;
  const bin = atob(f.g[ch]);
  const total = f.w * f.h;
  const arr = new Uint8Array(total);
  for (let i = 0; i < total; i++) {
    arr[i] = (bin.charCodeAt(i >> 3) >> (7 - (i & 7))) & 1;
  }
  const obj = { w: f.w, h: f.h, data: arr };
  decodedCache.set(k, obj);
  return obj;
}

/**
 * 消灯ドットと水平ルーバー陰影を備えたLED表示面Canvasを生成する
 */
export function createLedMatrixCanvas(gridW, gridH, pxPerDot) {
  const c = document.createElement("canvas");
  c.width = gridW * pxPerDot;
  c.height = gridH * pxPerDot;
  const ctx = c.getContext("2d");

  ctx.fillStyle = "#0e1114";
  ctx.fillRect(0, 0, c.width, c.height);

  const rOff = Math.max(0.55, pxPerDot * 0.28);
  ctx.fillStyle = "#1a1f24";
  for (let y = 0; y < gridH; y++) {
    const cy = y * pxPerDot + pxPerDot * 0.5;
    for (let x = 0; x < gridW; x++) {
      const cx = x * pxPerDot + pxPerDot * 0.5;
      ctx.fillRect(cx - rOff, cy - rOff, rOff * 2, rOff * 2);
    }
  }

  ctx.fillStyle = "rgba(0,0,0,0.34)";
  for (let y = 0; y < gridH; y++) {
    ctx.fillRect(0, y * pxPerDot, c.width, Math.max(0.5, pxPerDot * 0.16));
  }
  return { c, ctx };
}

/**
 * 点灯LEDドット1粒（ハロー＋レンズ＋中心ハイライト）を描画する
 */
export function stampLitDot(ctx, gx, gy, pxPerDot, colorKey) {
  const cx = gx * pxPerDot + pxPerDot * 0.5;
  const cy = gy * pxPerDot + pxPerDot * 0.5;
  const r = pxPerDot * 0.48;
  const mainCol = colorKey === "red" ? "#ff4632" : colorKey === "green" ? "#4ff27c" : "#ffaa22";
  const coreCol = colorKey === "red" ? "#ffe0d8" : colorKey === "green" ? "#e2ffea" : "#fff7d6";

  ctx.fillStyle = colorKey === "red"
    ? "rgba(255,58,38,0.38)"
    : colorKey === "green"
      ? "rgba(75,240,120,0.36)"
      : "rgba(255,168,28,0.38)";
  ctx.beginPath();
  ctx.arc(cx, cy, pxPerDot * 0.62, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = mainCol;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = coreCol;
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.52, 0, Math.PI * 2);
  ctx.fill();
}

/**
 * 固定ドットフォント1文字を指定グリッド座標にスタンプする
 */
export function stampSpecGlyph(ctx, fontKey, ch, ox, oy, pxPerDot, colorKey) {
  const g = getSpecGlyph(fontKey, ch);
  if (!g) return 0;
  for (let r = 0; r < g.h; r++) {
    const rowOff = r * g.w;
    for (let c = 0; c < g.w; c++) {
      if (g.data[rowOff + c]) {
        stampLitDot(ctx, ox + c, oy + r, pxPerDot, colorKey);
      }
    }
  }
  return g.w;
}

/**
 * LEDマトリクス画像をキャッシュ付きでSVGの<image>要素として配置する
 */
export function appendCachedLedImage(parent, cacheKey, x, y, w, h, gridW, gridH, pxPerDot, drawCallback) {
  let url = renderedImgCache.get(cacheKey);
  if (!url) {
    const { c, ctx } = createLedMatrixCanvas(gridW, gridH, pxPerDot);
    drawCallback(ctx, pxPerDot);
    url = c.toDataURL("image/png");
    renderedImgCache.set(cacheKey, url);
  }
  const img = el("image", { x, y, width: w, height: h, preserveAspectRatio: "none" });
  img.setAttribute("href", url);
  parent.appendChild(img);
}
