/**
 * 第3世代 横型TIB 周辺環境ビルダー（超精細 2車線アプローチ道路・道路付属設備・NATMトンネル坑口・山岳地形）
 * - 3マップPBRアスファルト（わだち艶むら・ひび割れ・補修パッチ・骨材バンプ）＋街渠エプロン＋U字溝グレーチング
 * - equipment/ による国交省・道路協会準拠の道路付属設備・トンネル非常用設備・換気照明設備
 * - 実寸NATM馬蹄形コンクリート坑門・タイル目地腰壁・覆工打継目地・監査歩廊手すり・ケーブルラック
 * - surroundings-terrain.js による連続fBm山岳地形・実体3D法枠・もたれ式擁壁・多層有機樹木群
 */

import * as THREE from "three";
import { GONA_700, GONA_900 } from "../../data/sign-outlines-3d.js";
import { fillSignText } from "../canvas-text.js";
import {
  BORE,
  PORTAL_Z,
  TUNNEL_LEN,
  TUNNEL_DEPTH,
  HYDRANT_PITCH,
  HYDRANT_FIRST,
  GUIDE_SIGN_PITCH,
  ROAD_LEN,
  ROAD_CENTER_Z,
  APPROACH_LEN,
  APPROACH_CENTER_Z,
  GUARDRAIL_RUNS,
  LAMP_BOARD,
  LAMP_PORTAL,
} from "../layout.js";
import { buildTerrainAndVegetation } from "./surroundings-terrain.js";
import {
  createSeamlessAsphaltPBR,
  buildRoadWearDecals,
  createWeatheredRoadLineTexture,
  createConcreteSlabPBR,
  createCurbBlockPBR,
  createFormworkNormalMap,
  createTunnelLiningPBR,
  buildGroundContactAOs,
} from "./surroundings-pbr.js";
import { buildTunnelDepth } from "./tunnel-depth.js";
import { createTunnelLight } from "./tunnel-light.js";
import { buildRoadSigns } from "./equipment/road-signs.js";
import {
  buildPortalPushButtonBox,
  buildTunnelHydrantCabinet,
  buildTunnelEmergencyPhone,
  buildTunnelExitGuideSign,
  buildJetFan,
  buildTunnelGalleryAndLighting,
} from "./equipment/tunnel-equipment.js";
import {
  buildWBeamGuardrailRun,
  buildStreetLamp,
  buildPortalUpperDrainage,
  buildRockfallProtectionFence,
} from "./equipment/roadside.js";
import { buildPavementMarkings } from "./equipment/pavement-markings.js";
import { makePrng } from "../utils/random.js";

// 左外側線 -0.72m 〜 右外側線 +6.28m、車道幅7.0m
const { cx: ROAD_CX, rx: ARCH_RX, wallH: ARCH_WALL_H, ry: ARCH_RY } = BORE;

function createGratingTexture() {
  const w = 128;
  const h = 256;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#141618";
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = "#7a8086";
  ctx.fillRect(0, 0, 8, h);
  ctx.fillRect(w - 8, 0, 8, h);
  for (let y = 0; y < h; y += 14) {
    ctx.fillRect(6, y, w - 12, 6);
  }
  ctx.fillStyle = "#62686e";
  ctx.fillRect(w * 0.34, 0, 4, h);
  ctx.fillRect(w * 0.66, 0, 4, h);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createPortalConcreteTexture() {
  const w = 512;
  const h = 512;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");

  const img = ctx.createImageData(w, h);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    d[i] = 138; d[i + 1] = 140; d[i + 2] = 136; d[i + 3] = 255;
  }
  const rand = makePrng(7711);
  const af = 0.34, inv = 1 - af;
  for (let i = 0; i < 14000; i++) {
    const x0 = (rand() * w) | 0;
    const y0 = (rand() * h) | 0;
    const g = (110 + rand() * 48) | 0;
    for (let dy = 0; dy < 2; dy++) {
      const yy = y0 + dy;
      if (yy >= h) break;
      for (let dx = 0; dx < 2; dx++) {
        const xx = x0 + dx;
        if (xx >= w) break;
        const idx = (yy * w + xx) * 4;
        d[idx] = (g * af + d[idx] * inv) | 0;
        d[idx + 1] = (g * af + d[idx + 1] * inv) | 0;
        d[idx + 2] = ((g - 2) * af + d[idx + 2] * inv) | 0;
      }
    }
  }
  ctx.putImageData(img, 0, 0);

  ctx.strokeStyle = "rgba(44,46,44,0.42)";
  ctx.lineWidth = 1.6;
  for (let y = 0; y < h; y += 64) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }
  for (let x = 0; x < w; x += 128) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }
  ctx.fillStyle = "rgba(40,42,40,0.55)";
  for (let y = 32; y < h; y += 64) {
    for (let x = 32; x < w; x += 64) {
      ctx.beginPath();
      ctx.arc(x, y, 2.3, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // 1970年打設から30年分の雨だれ・黒ずみ筋
  for (let i = 0; i < 130; i++) {
    const x = rand() * w;
    const len = 90 + rand() * 380;
    const sw = 2 + rand() * 12;
    const a = 0.07 + rand() * 0.21;
    const grad = ctx.createLinearGradient(x, 0, x, len);
    grad.addColorStop(0, `rgba(22,21,19,${a})`);
    grad.addColorStop(1, "rgba(22,21,19,0.0)");
    ctx.fillStyle = grad;
    ctx.fillRect(x - sw / 2, 0, sw, len);
  }
  // 水平打継目地からの白華（エフロレッセンス・白いカルシウム垂れ）
  for (let i = 0; i < 34; i++) {
    const x = rand() * w;
    const y0 = Math.floor(rand() * 8) * 64;
    const len = 24 + rand() * 72;
    const sw = 2 + rand() * 5;
    const eg = ctx.createLinearGradient(x, y0, x, y0 + len);
    eg.addColorStop(0, `rgba(232,230,224,${0.18 + rand() * 0.18})`);
    eg.addColorStop(1, "rgba(232,230,224,0.0)");
    ctx.fillStyle = eg;
    ctx.fillRect(x - sw / 2, y0, sw, len);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 1.5);
  return tex;
}

function createTunnelTileTexture() {
  const w = 256;
  const h = 256;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");

  // 1970年代陶磁器タイル腰壁（30年経過によるわずかな黄ばみ・黒ずんだ目地）
  ctx.fillStyle = "#adafa6";
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = "rgba(42,40,36,0.56)";
  ctx.lineWidth = 1.6;
  for (let y = 0; y < h; y += 16) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }
  for (let x = 0; x < w; x += 32) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }

  // 2000年（ディーゼル排ガス規制前）特有の濃厚な下部煤汚れ・泥跳ねグラデーション
  const soot = ctx.createLinearGradient(0, h * 0.25, 0, h);
  soot.addColorStop(0, "rgba(22,20,18,0.0)");
  soot.addColorStop(0.55, "rgba(22,20,18,0.34)");
  soot.addColorStop(1, "rgba(18,16,14,0.76)");
  ctx.fillStyle = soot;
  ctx.fillRect(0, h * 0.25, w, h * 0.75);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.repeat.set(12, 1);
  return tex;
}

function createTunnelNameplatePBR() {
  // 実物の国道・自動車専用道路 坑口扁額（鋳造アルミ／ブロンズ梨地＋浮き彫り文字＋雨だれ経年）
  const w = 1024;
  const h = 288;
  const colorCanvas = document.createElement("canvas");
  colorCanvas.width = w;
  colorCanvas.height = h;
  const ctx = colorCanvas.getContext("2d");

  const bumpCanvas = document.createElement("canvas");
  bumpCanvas.width = w;
  bumpCanvas.height = h;
  const bctx = bumpCanvas.getContext("2d");

  // 1. 鋳造梨地（ダークブロンズ・スレート地）ベース
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, "#2d312e");
  grad.addColorStop(0.45, "#252927");
  grad.addColorStop(1, "#1e2220");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  bctx.fillStyle = "#484848";
  bctx.fillRect(0, 0, w, h);

  // 細かな鋳肌（梨地）ノイズ
  let seed = 4729;
  const rnd = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let i = 0; i < 16000; i++) {
    const px = rnd() * w;
    const py = rnd() * h;
    const v = rnd() > 0.5 ? 255 : 0;
    ctx.fillStyle = `rgba(${v},${v},${v},${0.025 + rnd() * 0.035})`;
    ctx.fillRect(px, py, 2, 2);
    bctx.fillStyle = `rgba(${v},${v},${v},${0.12 + rnd() * 0.14})`;
    bctx.fillRect(px, py, 2, 2);
  }

  // 1970年（昭和45年）竣工から30年分の雨だれ・排気煤・わずかな緑青くすみ
  const patGrad = ctx.createLinearGradient(0, 0, 0, h);
  patGrad.addColorStop(0, "rgba(42, 62, 52, 0.22)");
  patGrad.addColorStop(0.25, "rgba(32, 42, 36, 0.08)");
  patGrad.addColorStop(1, "rgba(18, 22, 20, 0.16)");
  ctx.fillStyle = patGrad;
  ctx.fillRect(0, 0, w, h);

  for (let i = 0; i < 42; i++) {
    const sx = 30 + rnd() * (w - 60);
    const sw = 4 + rnd() * 14;
    const sh = 40 + rnd() * 150;
    const sg = ctx.createLinearGradient(sx, 0, sx, sh);
    sg.addColorStop(0, `rgba(18, 20, 18, ${0.14 + rnd() * 0.14})`);
    sg.addColorStop(1, "rgba(18, 20, 18, 0)");
    ctx.fillStyle = sg;
    ctx.fillRect(sx, 0, sw, sh);
  }

  // 2. 内側装飾リブ（鋳造浮き彫り細線・控えめなマットアルミ銀）
  const drawEmbossedRect = (x, y, rw, rh, lw) => {
    ctx.strokeStyle = "rgba(10, 12, 11, 0.72)";
    ctx.lineWidth = lw;
    ctx.strokeRect(x + 2, y + 3, rw, rh);
    ctx.strokeStyle = "#b5bcc2";
    ctx.lineWidth = lw;
    ctx.strokeRect(x, y, rw, rh);
    ctx.strokeStyle = "rgba(245, 248, 250, 0.45)";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(x - 1, y - 1, rw, rh);

    bctx.strokeStyle = "#e6e6e6";
    bctx.lineWidth = lw + 2;
    bctx.strokeRect(x, y, rw, rh);
  };
  drawEmbossedRect(24, 22, w - 48, h - 44, 5);

  // 3. 浮き彫り文字描画ヘルパー（鋳造アルミ研磨面の立体感）
  const drawCastText = (text, x, y, face, size, scaleX, faceGradTop, faceGradBot) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scaleX, 1.0);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    // 下側への鋳造ドロップシャドウ
    ctx.fillStyle = "rgba(8, 10, 9, 0.78)";
    fillSignText(ctx, face, size, text, 3, 4.5);
    // 上縁のわずかな金属ハイライト
    ctx.fillStyle = "rgba(245, 248, 252, 0.55)";
    fillSignText(ctx, face, size, text, -1.2, -1.5);
    // 表面マットアルミ研磨グラデーション
    const fg = ctx.createLinearGradient(0, -45, 0, 45);
    fg.addColorStop(0, faceGradTop);
    fg.addColorStop(1, faceGradBot);
    ctx.fillStyle = fg;
    fillSignText(ctx, face, size, text, 0, 0);
    ctx.restore();

    // 対応するバンプマップ（浮き彫り高さ）
    bctx.save();
    bctx.translate(x, y);
    bctx.scale(scaleX, 1.0);
    bctx.textAlign = "center";
    bctx.textBaseline = "middle";
    bctx.fillStyle = "#f2f2f2";
    fillSignText(bctx, face, size, text, 0, 0);
    bctx.restore();
  };

  // 主表記：「新 国 見 ト ン ネ ル」（ゴナ系極太角ゴシック・ゆとりある字間）
  drawCastText(
    "国 見 ト ン ネ ル",
    w / 2,
    114,
    GONA_900,
    84,
    1.04,
    "#e4e8ec",
    "#c2c8ce"
  );

  // 副表記：「延 長  1,240 m」（実物の国道トンネル扁額どおり延長のみを端正に配置）
  drawCastText(
    "延 長  1,240 m",
    w / 2,
    214,
    GONA_700,
    42,
    1.02,
    "#cfd5db",
    "#aeb5bc"
  );

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.anisotropy = 4;

  return { map, bumpMap };
}

function createConstructionPlaque1970Texture() {
  // 昭和45年（1970年）3月竣工 トンネル建設銘板（諸元銘板・鋳造ブロンズ30年経年）
  const w = 512;
  const h = 384;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d");

  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, "#31362f");
  grad.addColorStop(0.5, "#262a25");
  grad.addColorStop(1, "#1e211d");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // 30年分の緑青・くすみ
  const pat = ctx.createLinearGradient(0, 0, 0, h * 0.6);
  pat.addColorStop(0, "rgba(58, 92, 74, 0.30)");
  pat.addColorStop(1, "rgba(58, 92, 74, 0.0)");
  ctx.fillStyle = pat;
  ctx.fillRect(0, 0, w, h * 0.6);

  ctx.strokeStyle = "#a9a38c";
  ctx.lineWidth = 8;
  ctx.strokeRect(14, 14, w - 28, h - 28);
  ctx.strokeStyle = "rgba(180,174,150,0.5)";
  ctx.lineWidth = 2;
  ctx.strokeRect(24, 24, w - 48, h - 48);

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#d4ceb8";
  fillSignText(ctx, GONA_900, 44, "国 見 ト ン ネ ル", w / 2, 78);

  ctx.fillStyle = "#bfb8a0";
  fillSignText(ctx, GONA_700, 28, "昭和45年3月 竣工", w / 2, 142);

  ctx.textAlign = "left";
  fillSignText(ctx, GONA_700, 26, "延　　長　　1,240 m", 86, 206);
  fillSignText(ctx, GONA_700, 26, "幅　　員　　7.0 m", 86, 252);

  ctx.textAlign = "center";
  ctx.fillStyle = "#cfc8b0";
  fillSignText(ctx, GONA_700, 26, "建 設 省 関 東 地 方 建 設 局", w / 2, 322);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function createPortalSootPlumeTexture() {
  // 2000年（ディーゼル排ガス規制強化前）の30年分・坑口アーチ頂部黒煙煤プルーム
  const w = 512;
  const h = 256;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d");
  ctx.clearRect(0, 0, w, h);

  const rg = ctx.createRadialGradient(w * 0.5, h * 0.96, 24, w * 0.5, h * 0.85, w * 0.48);
  rg.addColorStop(0, "rgba(18, 17, 16, 0.58)");
  rg.addColorStop(0.42, "rgba(22, 21, 19, 0.34)");
  rg.addColorStop(0.75, "rgba(26, 25, 23, 0.10)");
  rg.addColorStop(1, "rgba(26, 25, 23, 0.0)");
  ctx.fillStyle = rg;
  ctx.fillRect(0, 0, w, h);

  // 煤の上昇筋ムラ
  let seed = 7711;
  const rnd = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let i = 0; i < 45; i++) {
    const px = w * 0.18 + rnd() * w * 0.64;
    const sw = 6 + rnd() * 24;
    const sh = 60 + rnd() * 140;
    const g = ctx.createLinearGradient(px, h, px, h - sh);
    g.addColorStop(0, `rgba(14, 13, 12, ${0.12 + rnd() * 0.14})`);
    g.addColorStop(1, "rgba(14, 13, 12, 0.0)");
    ctx.fillStyle = g;
    ctx.fillRect(px - sw / 2, h - sh, sw, sh);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createHazardStripeTexture(slopeDownTowardRight = true) {
  // 坑口障害物標示（ゼブラ反射板）：JIS安全色黄(#f0b800)＋黒の45度交互縞
  // 物理寸法 0.28m × 1.15m と同一比率（500 px/m）で描き、実空間で正確に45度・車道側下向き（ハの字）にする
  const w = 140;
  const h = 575;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");

  ctx.fillStyle = "#f0b800";
  ctx.fillRect(0, 0, w, h);

  // 縞幅 100mm（垂直ピッチ 100*sqrt(2) ≒ 71px × 2 = 142px）
  const bandY = 71;
  const pitchY = bandY * 2;
  ctx.fillStyle = "#141618";
  for (let y = -w - pitchY; y < h + w + pitchY; y += pitchY) {
    ctx.beginPath();
    if (slopeDownTowardRight) {
      // 左側壁：左上→右下（車道側へ下向き45度）
      ctx.moveTo(0, y);
      ctx.lineTo(w, y + w);
      ctx.lineTo(w, y + w + bandY);
      ctx.lineTo(0, y + bandY);
    } else {
      // 右側壁：右上→左下（車道側へ下向き45度）
      ctx.moveTo(0, y + w);
      ctx.lineTo(w, y);
      ctx.lineTo(w, y + bandY);
      ctx.lineTo(0, y + w + bandY);
    }
    ctx.closePath();
    ctx.fill();
  }

  // 外周の微細なアルミ額縁影
  ctx.strokeStyle = "rgba(20,22,24,0.35)";
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, w - 4, h - 4);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function getTunnelArchPoints(segments = 28) {
  const pts = [];
  pts.push(new THREE.Vector2(-ARCH_RX, 0));
  for (let i = 0; i <= segments; i++) {
    const theta = Math.PI - (i / segments) * Math.PI;
    const x = Math.cos(theta) * ARCH_RX;
    const y = ARCH_WALL_H + Math.sin(theta) * ARCH_RY;
    pts.push(new THREE.Vector2(x, y));
  }
  pts.push(new THREE.Vector2(ARCH_RX, 0));
  return pts;
}

export function buildSurroundings(mats) {
  const root = new THREE.Group();
  root.name = "Road_And_Tunnel_Surroundings";

  const portalConcreteTex = createPortalConcreteTexture();
  const portalMat = new THREE.MeshStandardMaterial({
    map: portalConcreteTex,
    normalMap: createFormworkNormalMap(),
    normalScale: new THREE.Vector2(0.85, 0.85),
    roughness: 0.88,
    metalness: 0.04,
  });
  const tunnelLiningPBR = createTunnelLiningPBR();
  const tunnelLiningMat = new THREE.MeshStandardMaterial({
    map: tunnelLiningPBR.map,
    normalMap: tunnelLiningPBR.normalMap,
    normalScale: new THREE.Vector2(0.9, 0.9),
    roughness: 0.94,
    metalness: 0.02,
    side: THREE.DoubleSide,
  });
  const tunnelTileMat = new THREE.MeshStandardMaterial({
    map: createTunnelTileTexture(),
    roughness: 0.46,
    metalness: 0.08,
    side: THREE.DoubleSide,
  });
  const guardrailMat = new THREE.MeshStandardMaterial({
    color: 0xd8dce0,
    roughness: 0.40,
    metalness: 0.42,
  });
  // 日本の道路規格：左側路肩＝白色反射体、右側（対向側）＝橙色反射体
  const delinWhiteMat = new THREE.MeshStandardMaterial({
    color: 0xf2f6fa,
    emissive: 0x556068,
    emissiveIntensity: 0.30,
    roughness: 0.22,
    metalness: 0.18,
  });
  const delinAmberMat = new THREE.MeshStandardMaterial({
    color: 0xff9810,
    emissive: 0x663400,
    emissiveIntensity: 0.35,
    roughness: 0.22,
    metalness: 0.18,
  });

  // =========================================================================
  // 1. 対面2車線アプローチ道路（3マップPBRアスファルト＋街渠エプロン＋排水グレーチング）
  // =========================================================================
  const roadLen = ROAD_LEN;
  const roadCenterZ = ROAD_CENTER_Z;
  // 長い1枚板のままだと路面と区画線の奥行きの誤差がずれてちらつくので、同じ位置で刻む
  const roadSegs = Math.round(roadLen / 4);
  // 帯状のもの（路面、区画線、排水帯）を敷く。トンネルの奥へは、模様が続くように同じ材質を継ぎ足す
  const layStrip = (x, y, width, mat) => {
    const strip = new THREE.Mesh(new THREE.PlaneGeometry(width, roadLen, 1, roadSegs), mat);
    strip.position.set(x, y, roadCenterZ);
    strip.receiveShadow = true;
    const deepGeo = new THREE.PlaneGeometry(width, TUNNEL_DEPTH, 1, Math.round(TUNNEL_DEPTH / 4));
    const uv = deepGeo.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setY(i, 1 + uv.getY(i) * (TUNNEL_DEPTH / roadLen));
    const deep = new THREE.Mesh(deepGeo, mat);
    deep.position.set(x, y, PORTAL_Z - TUNNEL_LEN - TUNNEL_DEPTH / 2);
    [strip, deep].forEach((m) => {
      m.rotation.x = -Math.PI / 2;
      root.add(m);
    });
  };
  const asphaltMaps = createSeamlessAsphaltPBR(Math.round(roadLen / 6.55));
  const roadMat = new THREE.MeshStandardMaterial({
    map: asphaltMaps.map,
    roughnessMap: asphaltMaps.roughnessMap,
    normalMap: asphaltMaps.normalMap,
    normalScale: new THREE.Vector2(0.85, 0.85),
    roughness: 0.92,
    metalness: 0.06,
  });
  layStrip(ROAD_CX, 0.002, 7.6, roadMat);
  root.add(buildRoadWearDecals(ROAD_CX, PORTAL_Z), buildGroundContactAOs(PORTAL_Z));

  // 左右コンクリート街渠エプロン（外側線と縁石の間の排水帯）
  const apronPBR = createConcreteSlabPBR(1, Math.round(roadLen / 2.05));
  const apronMat = new THREE.MeshStandardMaterial({
    map: apronPBR.map,
    normalMap: apronPBR.normalMap,
    normalScale: new THREE.Vector2(0.7, 0.7),
    roughness: 0.86,
  });
  [-0.84, 6.40].forEach((ax) => layStrip(ax, 0.004, 0.24, apronMat));

  // U字溝スチール製グレーチング排水枡（8m間隔・左右）
  const grateMat = new THREE.MeshStandardMaterial({
    map: createGratingTexture(),
    roughness: 0.48,
    metalness: 0.65,
  });
  const grateGeo = new THREE.PlaneGeometry(0.28, 0.88);
  for (let z = 58; z >= PORTAL_Z + 1.5; z -= 8.0) {
    [-0.84, 6.40].forEach((gx) => {
      const gr = new THREE.Mesh(grateGeo, grateMat);
      gr.rotation.x = -Math.PI / 2;
      gr.position.set(gx, 0.006, z);
      root.add(gr);
    });
  }

  // 左右の管理用歩道・路肩コンクリート（アプローチ区間のみ）
  const approachLen = APPROACH_LEN;
  const approachCz = APPROACH_CENTER_Z;
  const walkPBR = createConcreteSlabPBR(1, Math.round(approachLen / 2.08));
  const walkMat = new THREE.MeshStandardMaterial({
    map: walkPBR.map,
    normalMap: walkPBR.normalMap,
    normalScale: new THREE.Vector2(0.75, 0.75),
    roughness: 0.88,
  });
  const leftWalk = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.14, approachLen), walkMat);
  leftWalk.position.set(-1.74, 0.07, approachCz);
  leftWalk.receiveShadow = true;
  const rightWalk = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.14, approachLen), walkMat);
  rightWalk.position.set(7.30, 0.07, approachCz);
  rightWalk.receiveShadow = true;
  root.add(leftWalk, rightWalk);

  // トンネル内部の左右監査廊（内空幅9.0mに厳密収容：幅0.76m・高さ0.22m）
  const inspectLen = TUNNEL_LEN + TUNNEL_DEPTH;
  const inspectGeo = new THREE.BoxGeometry(0.76, 0.22, inspectLen);
  const inspectUv = inspectGeo.attributes.uv;
  for (let i = 0; i < inspectUv.count; i++) inspectUv.setY(i, inspectUv.getY(i) * (inspectLen / approachLen));
  const leftInspect = new THREE.Mesh(inspectGeo, walkMat);
  leftInspect.position.set(ROAD_CX - ARCH_RX + 0.38, 0.11, PORTAL_Z - inspectLen / 2);
  const rightInspect = new THREE.Mesh(inspectGeo, walkMat);
  rightInspect.position.set(ROAD_CX + ARCH_RX - 0.38, 0.11, PORTAL_Z - inspectLen / 2);
  root.add(leftInspect, rightInspect);

  // 区画線 103「車道外側線」（白実線150mm）＆ 規制標示 102「追越しのための右側部分はみ出し通行禁止」（黄実線150mm・JIS K 5665準拠）
  const whiteLineMat = new THREE.MeshStandardMaterial({ map: createWeatheredRoadLineTexture("#dfe3e7", 8123, Math.round(roadLen / 4.68)), roughness: 0.84, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 });
  [-0.72, 6.28].forEach((lx) => layStrip(lx, 0.005, 0.15, whiteLineMat));

  const centerLineMat = new THREE.MeshStandardMaterial({ map: createWeatheredRoadLineTexture("#e89b14", 8231, Math.round(roadLen / 4.68)), roughness: 0.80, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 });
  layStrip(ROAD_CX, 0.006, 0.15, centerLineMat);
  root.add(buildPavementMarkings(ROAD_CX, PORTAL_Z));

  // 3D反射式道路鋲（キャッツアイ：アルミ鋳造台座＋両面アンバー反射レンズ・4m間隔）
  const studBaseGeo = new THREE.BoxGeometry(0.13, 0.022, 0.13);
  const studLensGeo = new THREE.BoxGeometry(0.095, 0.014, 0.142);
  const studLensMat = new THREE.MeshStandardMaterial({
    color: 0xffb830,
    emissive: 0xff8800,
    emissiveIntensity: 0.30,
    roughness: 0.20,
    metalness: 0.35,
  });
  const studZList = [];
  for (let z = 148; z > PORTAL_Z - TUNNEL_LEN - TUNNEL_DEPTH; z -= 4.0) studZList.push(z);
  const studBases = new THREE.InstancedMesh(studBaseGeo, mats.galvanized, studZList.length);
  const studLenses = new THREE.InstancedMesh(studLensGeo, studLensMat, studZList.length);
  const dummy = new THREE.Object3D();
  studZList.forEach((z, i) => {
    dummy.position.set(ROAD_CX, 0.013, z);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    studBases.setMatrixAt(i, dummy.matrix);
    dummy.position.set(ROAD_CX, 0.018, z);
    dummy.updateMatrix();
    studLenses.setMatrixAt(i, dummy.matrix);
  });
  studBases.instanceMatrix.needsUpdate = true;
  studLenses.instanceMatrix.needsUpdate = true;
  root.add(studBases, studLenses);

  // 右側L型縁石
  const curbPBR = createCurbBlockPBR(Math.round(approachLen / 0.605));
  const rightCurb = new THREE.Mesh(
    new THREE.BoxGeometry(0.18, 0.14, approachLen),
    new THREE.MeshStandardMaterial({
      map: curbPBR.map,
      normalMap: curbPBR.normalMap,
      normalScale: new THREE.Vector2(0.85, 0.85),
      roughness: 0.86,
    })
  );
  rightCurb.position.set(6.52, 0.07, approachCz);
  rightCurb.receiveShadow = true;
  root.add(rightCurb);

  // =========================================================================
  // 2. 実物仕様 道路付属設備（Gr-B-2Eガードレール・標識2基・TS8B-S照明灯2基）
  // =========================================================================
  GUARDRAIL_RUNS.forEach(({ x, z0, z1, face, step, delin }) => {
    const delinMat = delin === "amber" ? delinAmberMat : delinWhiteMat;
    root.add(buildWBeamGuardrailRun(x, z0, z1, face, guardrailMat, mats.galvanized, delinMat, step));
  });

  root.add(buildRoadSigns(mats));

  const streetLensMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.55, 0.55, 0.55), toneMapped: false });
  const lampR = buildStreetLamp(LAMP_PORTAL.x, LAMP_PORTAL.z, -1, mats.galvanized, mats.darkMetal, mats.stainless, streetLensMat);
  const lampL = buildStreetLamp(LAMP_BOARD.x, LAMP_BOARD.z, 1, mats.galvanized, mats.darkMetal, mats.stainless, streetLensMat);
  root.add(lampR.group, lampL.group);

  // =========================================================================
  // 3. 実寸NATM 2車線コンクリート・トンネル坑門（at z = PORTAL_Z）
  // =========================================================================
  const portalGroup = new THREE.Group();
  portalGroup.name = "Tunnel_Portal";
  portalGroup.position.set(ROAD_CX, 0, PORTAL_Z);

  const portalW = 15.6;
  const portalH = 8.9;
  const portalThick = 1.4;
  // 単一の門型外周輪郭で坑門壁を生成（holes による y=0 車道横断シルの発生を防止）
  const archPts = getTunnelArchPoints(32);
  const wallShape = new THREE.Shape();
  wallShape.moveTo(-portalW / 2, -0.25);
  wallShape.lineTo(-ARCH_RX, -0.25);
  for (let i = 0; i < archPts.length; i++) {
    wallShape.lineTo(archPts[i].x, archPts[i].y);
  }
  wallShape.lineTo(ARCH_RX, -0.25);
  wallShape.lineTo(portalW / 2, -0.25);
  wallShape.lineTo(portalW / 2, portalH);
  wallShape.lineTo(-portalW / 2, portalH);
  wallShape.closePath();

  const portalWallGeo = new THREE.ExtrudeGeometry(wallShape, {
    depth: portalThick,
    bevelEnabled: true,
    bevelThickness: 0.04,
    bevelSize: 0.04,
    bevelSegments: 2,
  });
  portalWallGeo.translate(0, 0, -portalThick);
  const portalWall = new THREE.Mesh(portalWallGeo, portalMat);
  portalWall.castShadow = true;
  portalWall.receiveShadow = true;
  portalGroup.add(portalWall);

  // 笠コンクリート（パラペットコーピング）＋アーチ縁取り化粧リング
  const coping = new THREE.Mesh(new THREE.BoxGeometry(portalW + 0.55, 0.36, portalThick + 0.50), portalMat);
  coping.position.set(0, portalH + 0.16, -portalThick / 2 + 0.06);
  coping.castShadow = true;
  coping.receiveShadow = true;
  portalGroup.add(coping);
  portalGroup.add(buildPortalUpperDrainage(portalW, portalH, portalThick, portalMat, mats));
  portalGroup.add(buildRockfallProtectionFence(portalW, portalH, mats));

  const ringShape = new THREE.Shape();
  const outerPts = [];
  for (let i = 0; i <= 32; i++) {
    const theta = Math.PI - (i / 32) * Math.PI;
    outerPts.push(new THREE.Vector2(Math.cos(theta) * (ARCH_RX + 0.34), ARCH_WALL_H + Math.sin(theta) * (ARCH_RY + 0.34)));
  }
  ringShape.moveTo(-(ARCH_RX + 0.34), 0);
  outerPts.forEach((p) => ringShape.lineTo(p.x, p.y));
  ringShape.lineTo(ARCH_RX + 0.34, 0);
  ringShape.lineTo(ARCH_RX, 0);
  for (let i = archPts.length - 1; i >= 0; i--) ringShape.lineTo(archPts[i].x, archPts[i].y);
  ringShape.closePath();
  const archRing = new THREE.Mesh(new THREE.ExtrudeGeometry(ringShape, { depth: 0.15, bevelEnabled: false }), portalMat);
  portalGroup.add(archRing);

  // 坑門扁額（鋳造ブロンズ地＋浮き彫り文字＋立体アルミ鋳造額縁＋四隅化粧ナット）
  const npW = 3.24;
  const npH = 0.92;
  const npY = 7.62;
  const npPBR = createTunnelNameplatePBR();
  const npSideMat = new THREE.MeshStandardMaterial({
    color: 0x262928,
    roughness: 0.68,
    metalness: 0.35,
  });
  const npFrontMat = new THREE.MeshStandardMaterial({
    map: npPBR.map,
    bumpMap: npPBR.bumpMap,
    bumpScale: 0.018,
    roughness: 0.56,
    metalness: 0.32,
  });
  // 6面配列マテリアルにより、文字テクスチャは正面(+Z: index 4)のみに貼り天面への回り込みを完全に防止
  const nameplate = new THREE.Mesh(
    new THREE.BoxGeometry(npW, npH, 0.07),
    [npSideMat, npSideMat, npSideMat, npSideMat, npFrontMat, npSideMat]
  );
  nameplate.position.set(0, npY, 0.045);
  nameplate.castShadow = true;
  nameplate.receiveShadow = true;
  portalGroup.add(nameplate);

  // 立体鋳造外枠ベゼル（上下左右4本のアルミ鋳造縁枠）
  const npFrameMat = new THREE.MeshStandardMaterial({
    color: 0x7b8288,
    roughness: 0.48,
    metalness: 0.55,
  });
  const frameT = 0.048;
  const frameD = 0.095;
  const topRail = new THREE.Mesh(new THREE.BoxGeometry(npW + frameT * 2, frameT, frameD), npFrameMat);
  topRail.position.set(0, npY + npH / 2 + frameT / 2 - 0.008, 0.055);
  const botRail = new THREE.Mesh(new THREE.BoxGeometry(npW + frameT * 2, frameT, frameD), npFrameMat);
  botRail.position.set(0, npY - npH / 2 - frameT / 2 + 0.008, 0.055);
  const leftRail = new THREE.Mesh(new THREE.BoxGeometry(frameT, npH, frameD), npFrameMat);
  leftRail.position.set(-npW / 2 - frameT / 2 + 0.008, npY, 0.055);
  const rightRail = new THREE.Mesh(new THREE.BoxGeometry(frameT, npH, frameD), npFrameMat);
  rightRail.position.set(npW / 2 + frameT / 2 - 0.008, npY, 0.055);
  [topRail, botRail, leftRail, rightRail].forEach((r) => {
    r.castShadow = true;
    r.receiveShadow = true;
    portalGroup.add(r);
  });

  // 四隅の化粧キャップナット＋座金
  const npWasherGeo = new THREE.CylinderGeometry(0.032, 0.032, 0.012, 16).rotateX(Math.PI / 2);
  const npBoltGeo = new THREE.CylinderGeometry(0.020, 0.020, 0.028, 6).rotateX(Math.PI / 2);
  [[-1.44, 0.31], [1.44, 0.31], [-1.44, -0.31], [1.44, -0.31]].forEach(([bx, by]) => {
    const nw = new THREE.Mesh(npWasherGeo, mats.stainless);
    nw.position.set(bx, npY + by, 0.084);
    const nb = new THREE.Mesh(npBoltGeo, mats.stainless);
    nb.position.set(bx, npY + by, 0.096);
    portalGroup.add(nw, nb);
  });

  // 左右ゼブラ反射板（坑口障害物標示：車道側へ下向き45度の「ハの字」・アルミ枠付き）
  const hazardLeftMat = new THREE.MeshStandardMaterial({
    map: createHazardStripeTexture(true),
    roughness: 0.34,
    metalness: 0.16,
  });
  const hazardRightMat = new THREE.MeshStandardMaterial({
    map: createHazardStripeTexture(false),
    roughness: 0.34,
    metalness: 0.16,
  });
  [
    [-ARCH_RX - 0.18, hazardLeftMat],
    [ARCH_RX + 0.18, hazardRightMat],
  ].forEach(([hx, mat]) => {
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.32, 1.20, 0.035), mats.galvanized);
    frame.position.set(hx, 1.25, 0.15);
    const hz = new THREE.Mesh(new THREE.BoxGeometry(0.28, 1.15, 0.042), mat);
    hz.position.set(hx, 1.25, 0.16);
    portalGroup.add(frame, hz);
  });

  // 1970→2000年（30年分・ディーゼル排ガス規制前）アーチ頂部黒煙煤プルームデカール
  const sootPlume = new THREE.Mesh(
    new THREE.PlaneGeometry(5.8, 2.2),
    new THREE.MeshStandardMaterial({
      map: createPortalSootPlumeTexture(),
      transparent: true,
      depthWrite: false,
      roughness: 0.96,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    })
  );
  sootPlume.position.set(0, 7.25, 0.046);
  portalGroup.add(sootPlume);

  // 昭和45年（1970年）竣工 建設銘板（諸元銘板・坑口左壁）
  const plaqueFrame = new THREE.Mesh(
    new THREE.BoxGeometry(0.56, 0.42, 0.028),
    new THREE.MeshStandardMaterial({ color: 0x3b3d36, roughness: 0.65, metalness: 0.45 })
  );
  plaqueFrame.position.set(-ARCH_RX - 0.78, 2.68, 0.054);
  const plaqueFace = new THREE.Mesh(
    new THREE.PlaneGeometry(0.52, 0.38),
    new THREE.MeshStandardMaterial({
      map: createConstructionPlaque1970Texture(),
      roughness: 0.58,
      metalness: 0.38,
    })
  );
  plaqueFace.position.set(-ARCH_RX - 0.78, 2.68, 0.070);
  portalGroup.add(plaqueFrame, plaqueFace);

  // 左坑口脇 押ボタン式通報装置（P）＋赤色位置表示灯
  const sosLampMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 0.22, 0.15), toneMapped: false });
  portalGroup.add(buildPortalPushButtonBox(-ARCH_RX - 0.72, 1.62, 0.10, mats, sosLampMat));

  // =========================================================================
  // 4. トンネル内部（覆工・打継目地・タイル腰壁・ジェットファン・非常用設備・照明）
  // =========================================================================
  const boreLen = TUNNEL_LEN + TUNNEL_DEPTH;
  const liningPts = getTunnelArchPoints(28);
  const liningPos = [];
  const liningUV = [];
  const liningIdx = [];
  const segZ = 24;
  const liningZ0 = portalThick - 0.02; // 坑門の厚みの分は、坑門の内面が見える
  for (let iz = 0; iz <= segZ; iz++) {
    const depth = liningZ0 + (iz / segZ) * (boreLen - liningZ0);
    for (let ip = 0; ip < liningPts.length; ip++) {
      liningPos.push(liningPts[ip].x, liningPts[ip].y, -depth);
      liningUV.push(ip / (liningPts.length - 1), depth / TUNNEL_LEN);
    }
  }
  const stride = liningPts.length;
  for (let iz = 0; iz < segZ; iz++) {
    for (let ip = 0; ip < stride - 1; ip++) {
      const a = iz * stride + ip;
      const b = (iz + 1) * stride + ip;
      const c = (iz + 1) * stride + (ip + 1);
      const d = iz * stride + (ip + 1);
      liningIdx.push(a, b, d, b, c, d);
    }
  }
  const liningGeo = new THREE.BufferGeometry();
  liningGeo.setIndex(liningIdx);
  liningGeo.setAttribute("position", new THREE.Float32BufferAttribute(liningPos, 3));
  liningGeo.setAttribute("uv", new THREE.Float32BufferAttribute(liningUV, 2));
  liningGeo.computeVertexNormals();
  portalGroup.add(new THREE.Mesh(liningGeo, tunnelLiningMat));

  // 覆工コンクリート打継目地（セントル1スパン10.5mピッチ）
  const jointMat = new THREE.MeshStandardMaterial({ color: 0x16181a, roughness: 0.95 });
  [-10.5, -21.0].forEach((jz) => {
    const jointCurvePts = liningPts.map((p) => new THREE.Vector3(p.x * 0.994, p.y * 0.996, jz));
    const jCurve = new THREE.CatmullRomCurve3(jointCurvePts);
    portalGroup.add(new THREE.Mesh(new THREE.TubeGeometry(jCurve, 32, 0.024, 6, false), jointMat));
  });

  // 坑内左右の白色タイル腰壁（目地＆下部排ガス汚れ付き）
  const tileWallGeo = new THREE.PlaneGeometry(boreLen, ARCH_WALL_H - 0.22);
  const tileUv = tileWallGeo.attributes.uv;
  for (let i = 0; i < tileUv.count; i++) tileUv.setX(i, tileUv.getX(i) * (boreLen / TUNNEL_LEN));
  const leftTile = new THREE.Mesh(tileWallGeo, tunnelTileMat);
  leftTile.rotation.y = Math.PI / 2;
  leftTile.position.set(-ARCH_RX + 0.03, 0.22 + (ARCH_WALL_H - 0.22) / 2, -boreLen / 2);
  const rightTile = new THREE.Mesh(tileWallGeo, tunnelTileMat);
  rightTile.rotation.y = -Math.PI / 2;
  rightTile.position.set(ARCH_RX - 0.03, 0.22 + (ARCH_WALL_H - 0.22) / 2, -boreLen / 2);
  portalGroup.add(leftTile, rightTile);

  // 口径φ1,030mm×全長3.6m 大型ジェットファン2基（防振吊り金具＋落下防止ワイヤー付き）
  const fanCasingMat = new THREE.MeshStandardMaterial({ color: 0x4e545c, roughness: 0.45, metalness: 0.65 });
  portalGroup.add(buildJetFan(-1.35, 5.45, -7.2, fanCasingMat, mats.darkMetal, mats.galvanized, mats.stainless));
  portalGroup.add(buildJetFan(1.35, 5.45, -7.2, fanCasingMat, mats.darkMetal, mats.galvanized, mats.stainless));

  // 坑内非常用設備（左壁：消火栓・消火器・押ボタン一体盤 / 右壁：非常電話＋国交省標準W1200×H400誘導表示板）
  for (let d = HYDRANT_FIRST; d < boreLen - 10; d += HYDRANT_PITCH) {
    portalGroup.add(buildTunnelHydrantCabinet(-ARCH_RX + 0.14, -d, mats, sosLampMat));
  }
  portalGroup.add(buildTunnelEmergencyPhone(ARCH_RX - 0.19, -12.5, mats));
  for (let d = GUIDE_SIGN_PITCH; d < boreLen - 10; d += GUIDE_SIGN_PITCH) {
    portalGroup.add(buildTunnelExitGuideSign(ARCH_RX - 0.08, 2.02, -d, `${d} m`, false, mats));
  }

  // 監査歩廊手すり＋ケーブルラック＋低圧ナトリウムランプ（SOX）トンネル照明灯具
  // 低圧ナトリウム特有の単色に近い深い橙光（589nm・約1800K）
  const sodiumMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(2.5, 0.92, 0.08),
    toneMapped: false,
  });
  buildTunnelGalleryAndLighting(portalGroup, ARCH_RX, TUNNEL_LEN, boreLen, mats, sodiumMat);
  portalGroup.add(buildTunnelDepth(liningPts, { lamp: sodiumMat, joint: jointMat }));

  // 坑口から外へ漏れる光。坑内の明るさは tunnel-light.js が決めるので、坑外だけを照らす
  const portalSpillLight = new THREE.PointLight(0xff8a18, 2.2, 15.0, 1.75);
  portalSpillLight.position.set(0, 4.6, 1.4);
  const portalSodiumLight = new THREE.PointLight(0xff7f0e, 12.0, 18.0, 1.7);
  portalSodiumLight.position.set(0, 5.2, -2.8);
  portalGroup.add(portalSpillLight, portalSodiumLight);

  root.add(portalGroup);

  const tunnelLight = createTunnelLight(THREE);
  tunnelLight.apply(root);

  // =========================================================================
  // 5. 連続fBm山岳地形・立体3D法枠・もたれ式擁壁・多層有機樹木群
  // =========================================================================
  const terrain = buildTerrainAndVegetation({
    roadCx: ROAD_CX,
    portalZ: PORTAL_Z,
    portalMat,
    mats,
  });
  root.add(terrain.group);

  // =========================================================================
  // 6. 昼夜連動更新
  // =========================================================================
  function setTimeMode(isNight) {
    // 低圧ナトリウムランプ（SOX）：昼間も入口緩和照明が深いオレンジで点灯、夜間は坑口外へ温かく漏れ出す
    tunnelLight.setTimeMode(isNight);
    portalSpillLight.intensity = isNight ? 9.5 : 2.2;
    portalSodiumLight.intensity = isNight ? 20.0 : 12.0;
    sodiumMat.color.setRGB(
      isNight ? 2.9 : 2.4,
      isNight ? 1.05 : 0.88,
      isNight ? 0.10 : 0.08
    );
    studLensMat.emissiveIntensity = isNight ? 1.45 : 0.25;
    delinWhiteMat.emissiveIntensity = isNight ? 1.10 : 0.25;
    delinAmberMat.emissiveIntensity = isNight ? 1.15 : 0.25;
    // コブラヘッド型高圧ナトリウムランプ（HPS）：夜間は黄金オレンジ発光、昼間は乳白ガラスグローブ
    streetLensMat.color.setRGB(
      isNight ? 2.6 : 0.62,
      isNight ? 1.45 : 0.60,
      isNight ? 0.32 : 0.54
    );
    lampR.light.intensity = isNight ? 17.0 : 0.0;
    lampL.light.intensity = isNight ? 15.0 : 0.0;
  }

  /** 坑口と坑内の赤色表示灯（通報があると点滅する） */
  function setAlarmLamps(on) {
    if (on) sosLampMat.color.setRGB(2.2, 0.22, 0.15);
    else sosLampMat.color.setRGB(0.16, 0.016, 0.012);
  }

  return { group: root, setTimeMode, setAlarmLamps };
}
