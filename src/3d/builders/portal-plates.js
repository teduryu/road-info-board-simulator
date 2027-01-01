/**
 * 坑口の2枚の板。1970年（昭和45年）3月の開通のときに付いたもの
 *
 * 角ゴシックの「ゴナ」は1975年の発表で、1970年にはまだない。どちらも筆文字を彫った板にする。
 */

import * as THREE from "three";
import { FUDE } from "../../data/sign-outlines-3d.js";
import { fillSignText } from "../canvas-text.js";
import { makePrng } from "../utils/random.js";

function makeCanvas(w, h) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return { c, ctx: c.getContext("2d") };
}

function toTexture(canvas, isColor) {
  const tex = new THREE.CanvasTexture(canvas);
  if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/** 上の縁から流れ落ちた汚れの筋 */
function drawRunoff(ctx, w, h, rand, count, rgb, maxAlpha) {
  for (let i = 0; i < count; i++) {
    const x = rand() * w;
    const len = h * (0.25 + rand() * 0.75);
    const sw = 2 + rand() * 12;
    const g = ctx.createLinearGradient(0, 0, 0, len);
    g.addColorStop(0, `rgba(${rgb},${(rand() * maxAlpha).toFixed(3)})`);
    g.addColorStop(1, `rgba(${rgb},0)`);
    ctx.fillStyle = g;
    ctx.fillRect(x - sw / 2, 0, sw, len);
  }
}

/** 彫った文字。右下の縁が明るく、底に残った墨が濃く見える */
function drawCarved(ctx, bump, size, text, x, y, ink, light) {
  const off = Math.max(0.8, size * 0.012);
  ctx.fillStyle = light;
  fillSignText(ctx, FUDE, size, text, x + off, y + off);
  ctx.fillStyle = ink;
  fillSignText(ctx, FUDE, size, text, x, y);
  bump.fillStyle = "#101010";
  fillSignText(bump, FUDE, size, text, x, y);
}

/** トンネル名の板。白い御影石に筆文字を彫り、墨を入れたもの */
function createNameStoneMaps() {
  const w = 1024;
  const h = 300;
  const { c, ctx } = makeCanvas(w, h);
  const { c: bc, ctx: bctx } = makeCanvas(w, h);
  const rand = makePrng(4517);

  ctx.fillStyle = "#a5a49d";
  ctx.fillRect(0, 0, w, h);
  bctx.fillStyle = "#b4b4b4";
  bctx.fillRect(0, 0, w, h);
  // 御影石の粒（白い長石、灰色の石英、黒い雲母）
  const grains = ["rgba(214,212,204,0.55)", "rgba(128,128,126,0.5)", "rgba(44,44,44,0.5)"];
  for (let i = 0; i < 30000; i++) {
    ctx.fillStyle = grains[rand() < 0.45 ? 0 : rand() < 0.72 ? 1 : 2];
    ctx.fillRect(rand() * w, rand() * h, 1 + rand() * 1.8, 1 + rand() * 1.8);
  }

  for (const ch of [ctx, bctx]) ch.textBaseline = "middle";
  ctx.textAlign = bctx.textAlign = "center";
  drawCarved(ctx, bctx, 158, "国見トンネル", w / 2, h / 2 + 2, "rgba(24,23,21,0.90)", "rgba(226,224,214,0.5)");

  // 30年分の雨だれと、墨の薄れ
  ctx.globalCompositeOperation = "source-atop";
  for (let i = 0; i < 900; i++) {
    ctx.fillStyle = `rgba(150,148,140,${0.05 + rand() * 0.16})`;
    ctx.fillRect(rand() * w, rand() * h, 2 + rand() * 7, 2 + rand() * 9);
  }
  drawRunoff(ctx, w, h, rand, 90, "28,27,23", 0.34);
  drawRunoff(ctx, w, h, rand, 14, "52,62,36", 0.30);
  const top = ctx.createLinearGradient(0, 0, 0, 40);
  top.addColorStop(0, "rgba(26,27,20,0.5)");
  top.addColorStop(1, "rgba(26,27,20,0)");
  ctx.fillStyle = top;
  ctx.fillRect(0, 0, w, 40);
  return { map: toTexture(c, true), bumpMap: toTexture(bc, false) };
}

/** 建設銘板。青銅の板に、名前と工事のあらましを彫ったもの。着工の年月と施工者は架空 */
function createConstructionPlaqueMaps() {
  const w = 512;
  const h = 448;
  const { c, ctx } = makeCanvas(w, h);
  const { c: bc, ctx: bctx } = makeCanvas(w, h);
  const rand = makePrng(8807);

  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, "#4a5045");
  grad.addColorStop(1, "#3b3c33");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);
  bctx.fillStyle = "#b0b0b0";
  bctx.fillRect(0, 0, w, h);
  // 緑青のむら
  for (let i = 0; i < 260; i++) {
    const r = 4 + rand() * 34;
    const x = rand() * w;
    const y = rand() * h;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(${92 + rand() * 24},${128 + rand() * 20},${108 + rand() * 16},${0.06 + rand() * 0.16})`);
    g.addColorStop(1, "rgba(96,130,110,0)");
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  ctx.strokeStyle = "rgba(18,18,14,0.75)";
  ctx.lineWidth = 3;
  ctx.strokeRect(18, 18, w - 36, h - 36);

  const ink = "rgba(206,198,164,0.92)"; // 彫った溝に残る、色のあせた白い塗料
  const edge = "rgba(14,14,10,0.7)";
  const carve = (size, text, x, y) => drawCarved(ctx, bctx, size, text, x, y, ink, edge);
  for (const ch of [ctx, bctx]) ch.textBaseline = "middle";
  ctx.textAlign = bctx.textAlign = "center";
  carve(54, "国見トンネル", w / 2, 68);
  ctx.textAlign = bctx.textAlign = "left";
  const rows = [
    ["延　長", "1,240 m"],
    ["幅　員", "7.0 m"],
    ["高　さ", "4.7 m"],
    ["着　工", "昭和42年10月"],
    ["竣　工", "昭和45年3月"],
    ["発注者", "建設省関東地方建設局"],
    ["施工者", "奥峰建設工業株式会社"],
  ];
  rows.forEach(([k, v], i) => {
    const y = 128 + i * 43;
    carve(28, k, 48, y);
    carve(28, v, 172, y);
  });
  drawRunoff(ctx, w, h, rand, 34, "20,22,16", 0.4);
  return { map: toTexture(c, true), bumpMap: toTexture(bc, false) };
}

/**
 * @param {{ nameY: number, plaqueX: number, plaqueY: number }} place 坑門の面（z = 0）での位置
 */
export function buildPortalPlates({ nameY, plaqueX, plaqueY }) {
  const g = new THREE.Group();
  g.name = "Portal_Plates_1970";

  const addPlate = (w, h, d, x, y, sideColor, maps, bumpScale, roughness, metalness) => {
    const side = new THREE.MeshStandardMaterial({ color: sideColor, roughness: 0.85, metalness });
    const face = new THREE.MeshStandardMaterial({ ...maps, bumpScale, roughness, metalness });
    // 文字は正面（+Z）だけに貼る
    const plate = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), [side, side, side, side, face, side]);
    plate.position.set(x, y, 0.04 + d / 2 - 0.02);
    plate.castShadow = true;
    plate.receiveShadow = true;
    g.add(plate);
  };
  addPlate(3.30, 0.967, 0.12, 0, nameY, 0x8d8c85, createNameStoneMaps(), 3.0, 0.78, 0);
  addPlate(0.56, 0.49, 0.03, plaqueX, plaqueY, 0x3c3f36, createConstructionPlaqueMaps(), 1.5, 0.62, 0.35);
  return g;
}
