/**
 * Phase B: 周辺環境用 高精細プロシージャル PBR マップ（Albedo / Roughness / Sobel NormalMap）＆接地 AO・非反復デカール群
 * - ImageData 直接書き込み＋高速 Sobel フィルタで起動時のテクスチャ生成を大幅高速化
 * - 同一ベーステクスチャ（縁石・コンクリートスラブ・水抜きシミ等）をキャッシュ／共有して VRAM・GPU テクスチャ数を削減
 */

import * as THREE from "three";
import {
  APPROACH_LEN,
  APPROACH_CENTER_Z,
  WALL_LEN,
  GUARDRAIL_RUNS,
  LAMP_BOARD,
  LAMP_PORTAL,
  SIGN_SPEED_Z,
  SIGN_TUNNEL_Z,
} from "../layout.js";

function makePrng(seedInit) {
  let s = seedInit;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

/**
 * ImageData 上に矩形粒状ノイズを直接書き込む高速ヘルパー（fillRect 大量発行を回避）
 */
function fillImageDataRect(data, w, h, x0, y0, rw, rh, r, g, b, a = 255) {
  const ix0 = x0 | 0;
  const iy0 = y0 | 0;
  const ix1 = Math.min(w, (x0 + rw) | 0);
  const iy1 = Math.min(h, (y0 + rh) | 0);
  if (a >= 255) {
    for (let y = iy0 < 0 ? 0 : iy0; y < iy1; y++) {
      let idx = (y * w + (ix0 < 0 ? 0 : ix0)) * 4;
      for (let x = ix0 < 0 ? 0 : ix0; x < ix1; x++) {
        data[idx] = r;
        data[idx + 1] = g;
        data[idx + 2] = b;
        data[idx + 3] = 255;
        idx += 4;
      }
    }
  } else {
    const af = a / 255;
    const inv = 1 - af;
    for (let y = iy0 < 0 ? 0 : iy0; y < iy1; y++) {
      let idx = (y * w + (ix0 < 0 ? 0 : ix0)) * 4;
      for (let x = ix0 < 0 ? 0 : ix0; x < ix1; x++) {
        data[idx] = (r * af + data[idx] * inv) | 0;
        data[idx + 1] = (g * af + data[idx + 1] * inv) | 0;
        data[idx + 2] = (b * af + data[idx + 2] * inv) | 0;
        data[idx + 3] = 255;
        idx += 4;
      }
    }
  }
}

/**
 * グレースケール高さキャンバスからタンジェント空間 NormalMap を高速生成（Sobelフィルタ）
 */
export function heightCanvasToNormalTexture(heightCanvas, strength = 2.2, repeatX = 1, repeatY = 1) {
  const w = heightCanvas.width;
  const h = heightCanvas.height;
  const srcCtx = heightCanvas.getContext("2d");
  const srcData = srcCtx.getImageData(0, 0, w, h).data;

  // Rチャンネルのみ 0..1 相当の Float32Array へ事前抽出（除算と乗算をループ外へ）
  const inv255 = 1.0 / 255.0;
  const hField = new Float32Array(w * h);
  for (let i = 0, p = 0; i < hField.length; i++, p += 4) {
    hField[i] = srcData[p] * inv255;
  }

  const outCanvas = document.createElement("canvas");
  outCanvas.width = w;
  outCanvas.height = h;
  const outCtx = outCanvas.getContext("2d");
  const outImg = outCtx.createImageData(w, h);
  const dst = outImg.data;

  const isPow2W = (w & (w - 1)) === 0;
  const isPow2H = (h & (h - 1)) === 0;
  const maskW = w - 1;
  const maskH = h - 1;

  for (let y = 0; y < h; y++) {
    const ym1 = isPow2H ? (y - 1) & maskH : (y === 0 ? h - 1 : y - 1);
    const yp1 = isPow2H ? (y + 1) & maskH : (y === h - 1 ? 0 : y + 1);
    const rowM = ym1 * w;
    const row0 = y * w;
    const rowP = yp1 * w;

    for (let x = 0; x < w; x++) {
      const xm1 = isPow2W ? (x - 1) & maskW : (x === 0 ? w - 1 : x - 1);
      const xp1 = isPow2W ? (x + 1) & maskW : (x === w - 1 ? 0 : x + 1);

      const tl = hField[rowM + xm1];
      const t = hField[rowM + x];
      const tr = hField[rowM + xp1];
      const l = hField[row0 + xm1];
      const r = hField[row0 + xp1];
      const bl = hField[rowP + xm1];
      const b = hField[rowP + x];
      const br = hField[rowP + xp1];

      const dX = (tr + 2 * r + br - (tl + 2 * l + bl)) * strength;
      const dY = (bl + 2 * b + br - (tl + 2 * t + tr)) * strength;
      const invLen = 1.0 / Math.sqrt(dX * dX + dY * dY + 1.0);

      const idx = (row0 + x) * 4;
      dst[idx] = ((-dX * invLen * 0.5 + 0.5) * 255 + 0.5) | 0;
      dst[idx + 1] = ((-dY * invLen * 0.5 + 0.5) * 255 + 0.5) | 0;
      dst[idx + 2] = ((invLen * 0.5 + 0.5) * 255 + 0.5) | 0;
      dst[idx + 3] = 255;
    }
  }
  outCtx.putImageData(outImg, 0, 0);

  const tex = new THREE.CanvasTexture(outCanvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 4;
  return tex;
}

/**
 * 1. シームレス非反復ベース・アスファルト PBR（補修パッチ・クラックを分離し、骨材とわだち研磨のみ）
 */
export function createSeamlessAsphaltPBR(repeatLen = 10) {
  const w = 512;
  const h = 512;

  const albCanvas = document.createElement("canvas");
  albCanvas.width = w;
  albCanvas.height = h;
  const actx = albCanvas.getContext("2d");

  const roughCanvas = document.createElement("canvas");
  roughCanvas.width = w;
  roughCanvas.height = h;
  const rctx = roughCanvas.getContext("2d");

  const heightCanvas = document.createElement("canvas");
  heightCanvas.width = w;
  heightCanvas.height = h;
  const hctx = heightCanvas.getContext("2d");

  // 細密な砕石骨材粒状を ImageData に一括書き込み
  const albImg = actx.createImageData(w, h);
  const hgtImg = hctx.createImageData(w, h);
  const ad = albImg.data;
  const hd = hgtImg.data;
  for (let i = 0; i < ad.length; i += 4) {
    ad[i] = 48; ad[i + 1] = 50; ad[i + 2] = 54; ad[i + 3] = 255;
    hd[i] = 128; hd[i + 1] = 128; hd[i + 2] = 128; hd[i + 3] = 255;
  }

  const rand = makePrng(4099);
  for (let i = 0; i < 32000; i++) {
    const x = rand() * w;
    const y = rand() * h;
    const s = 1.0 + rand() * 1.4;
    const v = (28 + rand() * 44) | 0;
    fillImageDataRect(ad, w, h, x, y, s, s, v, v, v + 2);
    const hv = (82 + rand() * 92) | 0;
    fillImageDataRect(hd, w, h, x, y, s, s, hv, hv, hv);
  }
  actx.putImageData(albImg, 0, 0);
  hctx.putImageData(hgtImg, 0, 0);

  rctx.fillStyle = "rgb(228,228,228)";
  rctx.fillRect(0, 0, w, h);

  // タイヤ走行帯（わだち）：長手方向シームレスに研磨され低ラフネス化
  [0.18, 0.34, 0.66, 0.82].forEach((u) => {
    const cx = u * w;
    const ag = actx.createLinearGradient(cx - 34, 0, cx + 34, 0);
    ag.addColorStop(0.0, "rgba(18,19,22,0.0)");
    ag.addColorStop(0.5, "rgba(16,17,20,0.28)");
    ag.addColorStop(1.0, "rgba(18,19,22,0.0)");
    actx.fillStyle = ag;
    actx.fillRect(cx - 34, 0, 68, h);

    const rg = rctx.createLinearGradient(cx - 32, 0, cx + 32, 0);
    rg.addColorStop(0.0, "rgba(140,140,140,0.0)");
    rg.addColorStop(0.5, "rgba(128,128,128,0.72)");
    rg.addColorStop(1.0, "rgba(140,140,140,0.0)");
    rctx.fillStyle = rg;
    rctx.fillRect(cx - 32, 0, 64, h);
  });

  // 路肩側の微細な砂埃・汚れグラデーション
  const shoulderDustL = actx.createLinearGradient(0, 0, w * 0.08, 0);
  shoulderDustL.addColorStop(0.0, "rgba(90,86,78,0.22)");
  shoulderDustL.addColorStop(1.0, "rgba(90,86,78,0.0)");
  actx.fillStyle = shoulderDustL;
  actx.fillRect(0, 0, w * 0.08, h);

  const shoulderDustR = actx.createLinearGradient(w, 0, w * 0.92, 0);
  shoulderDustR.addColorStop(0.0, "rgba(90,86,78,0.22)");
  shoulderDustR.addColorStop(1.0, "rgba(90,86,78,0.0)");
  actx.fillStyle = shoulderDustR;
  actx.fillRect(w * 0.92, 0, w * 0.08, h);

  const wrap = (c, isColor) => {
    const t = new THREE.CanvasTexture(c);
    if (isColor) t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(1, repeatLen);
    t.anisotropy = 4;
    return t;
  };

  return {
    map: wrap(albCanvas, true),
    roughnessMap: wrap(roughCanvas, false),
    normalMap: heightCanvasToNormalTexture(heightCanvas, 1.8, 1, 10),
  };
}

/**
 * 2. 非反復ランダム路面デカール群（補修パッチ3箇所・クラック補修4箇所・坑口暗がりAO遷移）
 */
function createAsphaltPatchTexture(seed) {
  const w = 256;
  const h = 256;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d");
  ctx.clearRect(0, 0, w, h);

  ctx.fillStyle = "rgba(22, 24, 27, 0.72)";
  ctx.fillRect(18, 18, w - 36, h - 36);

  const rand = makePrng(seed);
  for (let i = 0; i < 3200; i++) {
    const x = 18 + rand() * (w - 36);
    const y = 18 + rand() * (h - 36);
    const v = (18 + rand() * 28) | 0;
    ctx.fillStyle = `rgba(${v},${v},${v + 2},0.55)`;
    ctx.fillRect(x, y, 2, 2);
  }

  ctx.strokeStyle = "rgba(10, 11, 13, 0.85)";
  ctx.lineWidth = 5;
  ctx.strokeRect(18, 18, w - 36, h - 36);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createRoadCrackTexture(seed) {
  const w = 256;
  const h = 512;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d");
  ctx.clearRect(0, 0, w, h);

  const rand = makePrng(seed);
  ctx.strokeStyle = "rgba(14, 15, 17, 0.78)";
  ctx.lineCap = "round";

  for (let b = 0; b < 3; b++) {
    let x = w * (0.25 + rand() * 0.5);
    let y = 12 + rand() * 60;
    ctx.lineWidth = b === 0 ? 3.2 : 1.8;
    ctx.beginPath();
    ctx.moveTo(x, y);
    for (let s = 0; s < 18; s++) {
      x += (rand() - 0.5) * 34;
      y += 14 + rand() * 22;
      if (y > h - 10) break;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function buildRoadWearDecals(roadCx, portalZ) {
  const g = new THREE.Group();
  g.name = "Road_NonRepeating_Wear_Decals";

  // ランダム位置の個別補修パッチ（絶対に反復しない）
  const patches = [
    { x: roadCx - 1.55, z: 11.4, w: 1.85, l: 3.1, rot: 0.02, seed: 3011 },
    { x: roadCx + 1.85, z: -2.6, w: 1.55, l: 2.4, rot: -0.015, seed: 4421 },
    { x: roadCx - 0.85, z: -7.8, w: 2.10, l: 2.8, rot: 0.01, seed: 5903 },
    { x: roadCx + 1.45, z: portalZ + 9.0, w: 1.55, l: 2.6, rot: -0.01, seed: 6217 },
    { x: roadCx - 1.60, z: 46.0, w: 1.70, l: 3.0, rot: 0.015, seed: 6551 },
  ];
  patches.forEach((p) => {
    const mat = new THREE.MeshStandardMaterial({
      map: createAsphaltPatchTexture(p.seed),
      transparent: true,
      roughness: 0.76,
      metalness: 0.04,
      depthWrite: false,
    });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(p.w, p.l), mat);
    m.rotation.x = -Math.PI / 2;
    m.rotation.z = p.rot;
    m.position.set(p.x, 0.0045, p.z);
    m.receiveShadow = true;
    g.add(m);
  });

  // ランダム位置のタール補修ひび割れ4箇所
  const cracks = [
    { x: roadCx - 1.9, z: 16.5, w: 1.4, l: 4.5, seed: 7001 },
    { x: roadCx + 1.2, z: 7.2, w: 1.5, l: 4.8, seed: 7019 },
    { x: roadCx - 0.4, z: -4.2, w: 1.6, l: 4.2, seed: 7043 },
    { x: roadCx + 2.1, z: -9.0, w: 1.2, l: 3.6, seed: 7079 },
  ];
  cracks.forEach((ck) => {
    const mat = new THREE.MeshBasicMaterial({
      map: createRoadCrackTexture(ck.seed),
      transparent: true,
      depthWrite: false,
    });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(ck.w, ck.l), mat);
    m.rotation.x = -Math.PI / 2;
    m.position.set(ck.x, 0.0048, ck.z);
    g.add(m);
  });

  // 坑口直前〜坑内入口の路面暗がり遷移グラデーション（屋外光→坑内陰の自然なAO）
  const c = document.createElement("canvas");
  c.width = 64;
  c.height = 256;
  const ctx = c.getContext("2d");
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0.0, "rgba(0,0,0,0.42)");
  grad.addColorStop(0.45, "rgba(0,0,0,0.20)");
  grad.addColorStop(1.0, "rgba(0,0,0,0.0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 256);
  const aoTex = new THREE.CanvasTexture(c);
  const portalRoadAO = new THREE.Mesh(
    new THREE.PlaneGeometry(8.6, 5.5),
    new THREE.MeshBasicMaterial({ map: aoTex, transparent: true, depthWrite: false })
  );
  portalRoadAO.rotation.x = -Math.PI / 2;
  portalRoadAO.position.set(roadCx, 0.009, portalZ + 1.8);
  g.add(portalRoadAO);

  return g;
}

/**
 * 3. 白線・オレンジ中央線の経年かすれ・ひび割れテクスチャ
 */
export function createWeatheredRoadLineTexture(baseHex, seed = 8123, repeatLen = 14) {
  const w = 64;
  const h = 512;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d");

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, w, h);

  const rand = makePrng(seed);
  for (let i = 0; i < 1600; i++) {
    const x = rand() * w;
    const y = rand() * h;
    const edgeWear = x < 8 || x > w - 8 ? 0.35 : 0.14;
    ctx.fillStyle = `rgba(38, 40, 44, ${(rand() * edgeWear).toFixed(2)})`;
    ctx.fillRect(x, y, 1.5 + rand() * 3.5, 1.5 + rand() * 5.0);
  }
  ctx.strokeStyle = "rgba(32, 34, 38, 0.45)";
  ctx.lineWidth = 1.2;
  for (let y = 24; y < h; y += 38 + rand() * 44) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y + (rand() - 0.5) * 6);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, repeatLen);
  tex.anisotropy = 4;
  return tex;
}

/**
 * 4. 歩道・街渠コンクリート PBR（ベースキャンバス＋Sobel NormalMap を1度だけ生成しキャッシュ共有）
 */
let _concreteSlabBase = null;
function getConcreteSlabBase() {
  if (_concreteSlabBase) return _concreteSlabBase;
  const w = 256;
  const h = 256;
  const alb = document.createElement("canvas");
  alb.width = w;
  alb.height = h;
  const actx = alb.getContext("2d");

  const hgt = document.createElement("canvas");
  hgt.width = w;
  hgt.height = h;
  const hctx = hgt.getContext("2d");

  const albImg = actx.createImageData(w, h);
  const hgtImg = hctx.createImageData(w, h);
  const ad = albImg.data;
  const hd = hgtImg.data;
  for (let i = 0; i < ad.length; i += 4) {
    ad[i] = 130; ad[i + 1] = 132; ad[i + 2] = 128; ad[i + 3] = 255;
    hd[i] = 148; hd[i + 1] = 148; hd[i + 2] = 148; hd[i + 3] = 255;
  }

  const rand = makePrng(5107);
  for (let i = 0; i < 9000; i++) {
    const x = rand() * w;
    const y = rand() * h;
    const v = (105 + rand() * 46) | 0;
    fillImageDataRect(ad, w, h, x, y, 2, 2, v, v, v - 2, 97);
    const hv = (116 + rand() * 58) | 0;
    fillImageDataRect(hd, w, h, x, y, 2, 2, hv, hv, hv);
  }
  actx.putImageData(albImg, 0, 0);
  hctx.putImageData(hgtImg, 0, 0);

  // 伸縮目地（黒色瀝青目地材）
  actx.fillStyle = "rgba(28,30,30,0.72)";
  actx.fillRect(0, 0, w, 4);
  hctx.fillStyle = "rgb(35,35,35)";
  hctx.fillRect(0, 0, w, 5);

  const g = actx.createLinearGradient(0, 4, 0, 26);
  g.addColorStop(0, "rgba(32,34,32,0.22)");
  g.addColorStop(1, "rgba(32,34,32,0.0)");
  actx.fillStyle = g;
  actx.fillRect(0, 4, w, 22);

  const baseMap = new THREE.CanvasTexture(alb);
  baseMap.colorSpace = THREE.SRGBColorSpace;
  baseMap.wrapS = THREE.RepeatWrapping;
  baseMap.wrapT = THREE.RepeatWrapping;
  baseMap.anisotropy = 4;

  const baseNormal = heightCanvasToNormalTexture(hgt, 2.0, 1, 1);
  _concreteSlabBase = { baseMap, baseNormal };
  return _concreteSlabBase;
}

export function createConcreteSlabPBR(repeatX = 1, repeatY = 18) {
  const { baseMap, baseNormal } = getConcreteSlabBase();
  const map = baseMap.clone();
  map.repeat.set(repeatX, repeatY);
  map.needsUpdate = true;

  const normalMap = baseNormal.clone();
  normalMap.repeat.set(repeatX, repeatY);
  normalMap.needsUpdate = true;
  return { map, normalMap };
}

/**
 * 5. プレキャストL型縁石ブロック PBR（repeatLen ごとにキャッシュ共有）
 */
const _curbCache = new Map();
export function createCurbBlockPBR(repeatLen = 62) {
  if (_curbCache.has(repeatLen)) return _curbCache.get(repeatLen);

  const w = 128;
  const h = 128;
  const alb = document.createElement("canvas");
  alb.width = w;
  alb.height = h;
  const actx = alb.getContext("2d");

  const hgt = document.createElement("canvas");
  hgt.width = w;
  hgt.height = h;
  const hctx = hgt.getContext("2d");

  const albImg = actx.createImageData(w, h);
  const hgtImg = hctx.createImageData(w, h);
  const ad = albImg.data;
  const hd = hgtImg.data;
  for (let i = 0; i < ad.length; i += 4) {
    ad[i] = 148; ad[i + 1] = 150; ad[i + 2] = 146; ad[i + 3] = 255;
    hd[i] = 150; hd[i + 1] = 150; hd[i + 2] = 150; hd[i + 3] = 255;
  }

  const rand = makePrng(6217);
  for (let i = 0; i < 3200; i++) {
    const x = rand() * w;
    const y = rand() * h;
    const v = (124 + rand() * 44) | 0;
    fillImageDataRect(ad, w, h, x, y, 2, 2, v, v, v - 2, 89);
    const hv = (122 + rand() * 52) | 0;
    fillImageDataRect(hd, w, h, x, y, 2, 2, hv, hv, hv);
  }
  actx.putImageData(albImg, 0, 0);
  hctx.putImageData(hgtImg, 0, 0);

  actx.fillStyle = "rgba(32,34,34,0.68)";
  actx.fillRect(0, 0, 5, h);
  hctx.fillStyle = "rgb(36,36,36)";
  hctx.fillRect(0, 0, 6, h);

  const grime = actx.createLinearGradient(0, h * 0.55, 0, h);
  grime.addColorStop(0, "rgba(34,32,28,0.0)");
  grime.addColorStop(1, "rgba(34,32,28,0.34)");
  actx.fillStyle = grime;
  actx.fillRect(0, h * 0.55, w, h * 0.45);

  const map = new THREE.CanvasTexture(alb);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(repeatLen, 1);
  map.anisotropy = 4;

  const normalMap = heightCanvasToNormalTexture(hgt, 2.2, repeatLen, 1);
  const res = { map, normalMap };
  _curbCache.set(repeatLen, res);
  return res;
}

/**
 * 6. 打放しコンクリート用 Sobel NormalMap（坑門・擁壁の型枠目地＆Pコン窪み立体化）
 */
let _formworkNormalCache = null;
export function createFormworkNormalMap() {
  if (_formworkNormalCache) return _formworkNormalCache;
  const w = 512;
  const h = 512;
  const hgt = document.createElement("canvas");
  hgt.width = w;
  hgt.height = h;
  const ctx = hgt.getContext("2d");

  const img = ctx.createImageData(w, h);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    d[i] = 142; d[i + 1] = 142; d[i + 2] = 142; d[i + 3] = 255;
  }

  const rand = makePrng(7711);
  for (let i = 0; i < 16000; i++) {
    const x = rand() * w;
    const y = rand() * h;
    const v = (118 + rand() * 48) | 0;
    fillImageDataRect(d, w, h, x, y, 2, 2, v, v, v);
  }
  ctx.putImageData(img, 0, 0);

  ctx.strokeStyle = "rgb(62,62,62)";
  ctx.lineWidth = 2.4;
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
  ctx.fillStyle = "rgb(48,48,48)";
  for (let y = 32; y < h; y += 64) {
    for (let x = 32; x < w; x += 64) {
      ctx.beginPath();
      ctx.arc(x, y, 3.0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  _formworkNormalCache = heightCanvasToNormalTexture(hgt, 2.4, 2, 1.5);
  return _formworkNormalCache;
}

/**
 * 7. トンネル覆工コンクリート PBR（煤汚れ＋型枠肌 NormalMap）
 */
export function createTunnelLiningPBR() {
  const w = 256;
  const h = 256;
  const alb = document.createElement("canvas");
  alb.width = w;
  alb.height = h;
  const actx = alb.getContext("2d");

  const hgt = document.createElement("canvas");
  hgt.width = w;
  hgt.height = h;
  const hctx = hgt.getContext("2d");

  const albImg = actx.createImageData(w, h);
  const hgtImg = hctx.createImageData(w, h);
  const ad = albImg.data;
  const hd = hgtImg.data;
  for (let i = 0; i < ad.length; i += 4) {
    ad[i] = 41; ad[i + 1] = 44; ad[i + 2] = 48; ad[i + 3] = 255;
    hd[i] = 130; hd[i + 1] = 130; hd[i + 2] = 130; hd[i + 3] = 255;
  }

  const rand = makePrng(3319);
  for (let i = 0; i < 10000; i++) {
    const x = rand() * w;
    const y = rand() * h;
    const v = (28 + rand() * 30) | 0;
    fillImageDataRect(ad, w, h, x, y, 2.5, 2.5, v, v + 1, v + 3);
    const hv = (96 + rand() * 68) | 0;
    fillImageDataRect(hd, w, h, x, y, 2.5, 2.5, hv, hv, hv);
  }
  actx.putImageData(albImg, 0, 0);
  hctx.putImageData(hgtImg, 0, 0);

  const map = new THREE.CanvasTexture(alb);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(6, 6);

  const normalMap = heightCanvasToNormalTexture(hgt, 2.2, 6, 6);
  return { map, normalMap };
}

/**
 * 8. 山岳地形・切土岩肌用 層理・節理 Sobel NormalMap
 */
export function createTerrainRockNormalMap() {
  const w = 256;
  const h = 256;
  const hgt = document.createElement("canvas");
  hgt.width = w;
  hgt.height = h;
  const ctx = hgt.getContext("2d");

  const img = ctx.createImageData(w, h);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    d[i] = 128; d[i + 1] = 128; d[i + 2] = 128; d[i + 3] = 255;
  }

  const rand = makePrng(9413);
  for (let i = 0; i < 12000; i++) {
    const x = rand() * w;
    const y = rand() * h;
    const v = (88 + rand() * 88) | 0;
    fillImageDataRect(d, w, h, x, y, 2 + rand() * 2, 1.5 + rand() * 2, v, v, v);
  }
  ctx.putImageData(img, 0, 0);

  for (let k = 0; k < 28; k++) {
    let x = rand() * w;
    let y = rand() * h;
    ctx.strokeStyle = rand() > 0.5 ? "rgba(55,55,55,0.65)" : "rgba(195,195,195,0.55)";
    ctx.lineWidth = 1.5 + rand() * 2.5;
    ctx.beginPath();
    ctx.moveTo(x, y);
    for (let s = 0; s < 6; s++) {
      x += 12 + rand() * 22;
      y += (rand() - 0.5) * 18;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  return heightCanvasToNormalTexture(hgt, 2.6, 22, 22);
}

/**
 * 9. 擁壁水抜きパイプ直下の縦シミ（白華・茶黒汚れ・緑苔ストリーク）テクスチャ（キャッシュ共有）
 */
let _weepHoleStainCache = null;
export function createWeepHoleStainTexture() {
  if (_weepHoleStainCache) return _weepHoleStainCache;
  const w = 64;
  const h = 192;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d");
  ctx.clearRect(0, 0, w, h);

  const g1 = ctx.createLinearGradient(0, 0, 0, h);
  g1.addColorStop(0.0, "rgba(38, 42, 26, 0.62)");
  g1.addColorStop(0.35, "rgba(44, 48, 30, 0.36)");
  g1.addColorStop(0.75, "rgba(42, 40, 34, 0.14)");
  g1.addColorStop(1.0, "rgba(42, 40, 34, 0.0)");
  ctx.fillStyle = g1;
  ctx.beginPath();
  ctx.moveTo(w * 0.32, 0);
  ctx.quadraticCurveTo(w * 0.18, h * 0.45, w * 0.30, h);
  ctx.lineTo(w * 0.70, h);
  ctx.quadraticCurveTo(w * 0.82, h * 0.45, w * 0.68, 0);
  ctx.closePath();
  ctx.fill();

  const g2 = ctx.createLinearGradient(0, 0, 0, h * 0.65);
  g2.addColorStop(0.0, "rgba(218, 220, 214, 0.38)");
  g2.addColorStop(1.0, "rgba(218, 220, 214, 0.0)");
  ctx.fillStyle = g2;
  ctx.fillRect(w * 0.44, 0, w * 0.12, h * 0.65);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  _weepHoleStainCache = tex;
  return tex;
}

/**
 * 10. 全設備・縁石際・擁壁付け根のソフト接地 AO＆汚れ溜まり帯
 */
function createEdgeStripAOTexture(strength = 0.42) {
  const w = 128;
  const h = 32;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d");
  const g = ctx.createLinearGradient(0, 0, w, 0);
  g.addColorStop(0.0, "rgba(14,14,12,0.0)");
  g.addColorStop(0.5, `rgba(14,14,12,${strength})`);
  g.addColorStop(1.0, "rgba(14,14,12,0.0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  return new THREE.CanvasTexture(c);
}

function createSoftBlobAOTexture(strength = 0.48) {
  const s = 128;
  const c = document.createElement("canvas");
  c.width = s;
  c.height = s;
  const ctx = c.getContext("2d");
  const g = ctx.createRadialGradient(s / 2, s / 2, 10, s / 2, s / 2, s / 2);
  g.addColorStop(0.0, `rgba(0,0,0,${strength})`);
  g.addColorStop(0.55, `rgba(0,0,0,${(strength * 0.42).toFixed(2)})`);
  g.addColorStop(1.0, "rgba(0,0,0,0.0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, s, s);
  return new THREE.CanvasTexture(c);
}

export function buildGroundContactAOs(portalZ) {
  const g = new THREE.Group();
  g.name = "Ground_Contact_AOs";

  const approachLen = APPROACH_LEN;
  const approachCz = APPROACH_CENTER_Z;

  const curbStripMat = new THREE.MeshBasicMaterial({
    map: createEdgeStripAOTexture(0.40),
    transparent: true,
    depthWrite: false,
  });
  [-0.86, 6.42].forEach((x) => {
    const strip = new THREE.Mesh(new THREE.PlaneGeometry(0.42, approachLen), curbStripMat);
    strip.rotation.x = -Math.PI / 2;
    strip.position.set(x, 0.0085, approachCz);
    g.add(strip);
  });

  const wallBaseMat = new THREE.MeshBasicMaterial({
    map: createEdgeStripAOTexture(0.50),
    transparent: true,
    depthWrite: false,
  });
  [-2.38, 7.94].forEach((x) => {
    const strip = new THREE.Mesh(new THREE.PlaneGeometry(0.48, WALL_LEN), wallBaseMat);
    strip.rotation.x = -Math.PI / 2;
    strip.position.set(x, 0.145, portalZ + WALL_LEN / 2);
    g.add(strip);
  });

  const blobMat = new THREE.MeshBasicMaterial({
    map: createSoftBlobAOTexture(0.50),
    transparent: true,
    depthWrite: false,
  });
  const blobs = [
    { x: -1.98, y: 0.146, z: -0.32, w: 1.35, l: 1.60 },
    { x: LAMP_PORTAL.x, y: 0.146, z: LAMP_PORTAL.z, w: 0.72, l: 0.72 },
    { x: LAMP_BOARD.x, y: 0.146, z: LAMP_BOARD.z, w: 0.72, l: 0.72 },
    { x: -1.48, y: 0.146, z: SIGN_SPEED_Z, w: 0.44, l: 0.44 },
    { x: -1.48, y: 0.146, z: SIGN_TUNNEL_Z, w: 0.44, l: 0.44 },
  ];
  blobs.forEach((b) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(b.w, b.l), blobMat);
    m.rotation.x = -Math.PI / 2;
    m.position.set(b.x, b.y, b.z);
    g.add(m);
  });

  const postSpots = [];
  GUARDRAIL_RUNS.forEach(({ x, z0, z1, step }) => {
    for (let z = z0 + 0.5; z <= z1 - 0.3; z += step) postSpots.push([x, z]);
  });

  const postAoGeo = new THREE.PlaneGeometry(0.36, 0.36);
  postAoGeo.rotateX(-Math.PI / 2);
  const postAoInst = new THREE.InstancedMesh(postAoGeo, blobMat, postSpots.length);
  const dummy = new THREE.Object3D();
  postSpots.forEach(([px, pz], i) => {
    dummy.position.set(px, 0.145, pz);
    dummy.updateMatrix();
    postAoInst.setMatrixAt(i, dummy.matrix);
  });
  postAoInst.instanceMatrix.needsUpdate = true;
  g.add(postAoInst);

  return g;
}
