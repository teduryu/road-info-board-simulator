/**
 * 仕様準拠 固定ドットマトリクスLEDフォント読み込み・Canvas描画エンジン
 * 対象: NHL5形 / BL13形 / NEXCO図形情報板 / 首都高図形情報板
 * フォントデータ: src/data/spec-led-fonts.json（scripts/build_spec_led_fonts.py で生成）
 */

import { ledTone } from "./led-luminance.js";
import { el } from "./svg.js";

let specLedFonts = null;
let loading = null;
const decodedCache = new Map();
const renderedImgCache = new Map();

export const isLedFontReady = () => specLedFonts !== null;

/**
 * 固定ドットフォントを読み込む。使う機種を初めて開いたときに呼び、失敗したら次に呼んだときに読み直す
 */
export function loadSpecLedFonts() {
  loading ??= (async () => {
    // 字形だけ古いまま残ることがないよう、毎回サーバーに新しいものがないか確かめる
    const res = await fetch(new URL("../data/spec-led-fonts.json", import.meta.url), { cache: "no-cache" });
    if (!res.ok) throw new Error(`Failed to load spec-led-fonts.json (${res.status})`);
    specLedFonts = await res.json();
  })().catch((err) => {
    loading = null;
    throw err;
  });
  return loading;
}

/** テスト用: 読み込みを経ずに字形データを渡す */
export function setSpecLedFonts(data) {
  specLedFonts = data;
}

/**
 * 指定フォントキー・文字の1bitビットマップをデコードして返す
 */
function getSpecGlyph(fontKey, ch) {
  const k = `${fontKey}|${ch}`;
  if (decodedCache.has(k)) return decodedCache.get(k);
  const f = specLedFonts?.[fontKey];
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
function createLedMatrixCanvas(gridW, gridH, pxPerDot) {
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
function stampLitDot(ctx, gx, gy, pxPerDot, tone) {
  const cx = gx * pxPerDot + pxPerDot * 0.5;
  const cy = gy * pxPerDot + pxPerDot * 0.5;
  const r = pxPerDot * 0.48;
  [[tone.halo, pxPerDot * 0.62], [tone.main, r], [tone.core, r * 0.52]].forEach(([fill, radius]) => {
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.fill();
  });
}

/**
 * 固定ドットフォント1文字を指定グリッド座標にスタンプする
 */
export function stampSpecGlyph(ctx, fontKey, ch, ox, oy, pxPerDot, colorKey, isNight) {
  const g = getSpecGlyph(fontKey, ch);
  if (!g) {
    console.warn(`LED字形（${fontKey}）にない文字です: ${ch}`);
    return 0;
  }
  const tone = ledTone(colorKey, isNight);
  for (let r = 0; r < g.h; r++) {
    const rowOff = r * g.w;
    for (let c = 0; c < g.w; c++) {
      if (g.data[rowOff + c]) {
        stampLitDot(ctx, ox + c, oy + r, pxPerDot, tone);
      }
    }
  }
  return g.w;
}

/**
 * LEDマトリクス画像をキャッシュ付きでSVGの<image>要素として配置する
 */
export function appendCachedLedImage(parent, cacheKey, x, y, w, h, gridW, gridH, pxPerDot, drawCallback) {
  if (!isLedFontReady()) return; // 字形が届いたら描き直される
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
