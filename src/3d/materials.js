/**
 * 第3世代 横型TIB 3Dモデル用 プロシージャルPBRマテリアル・ウェザリングマップ生成
 * - 雨だれ・排ガス煤・紫外線チョーキングの複合 Albedo / Roughness / Metalness マップ
 * - 部位固有ピンポイント雨だれ帯（バイザー下・上段ボックス下・パネルシーム用）
 * - ボルト・蝶番・フランジ下の錆汁（ラストストリーク）デカールテクスチャ
 * - 亜鉛メッキ下地＋赤錆エッジ＋塗膜段差バンプ付きの塗装剥離テクスチャ
 * - 螺旋ねじ山バンプ付きステンレスボルト材・溶接ビード用リップルバンプ材
 */

import * as THREE from "three";
import { PAINT_PALETTES, SIGN_FONTS } from "./constants.js";

function makePrng(seedInit) {
  let s = seedInit;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function createPowderCoatBumpTexture() {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  const img = ctx.createImageData(size, size);
  const rand = makePrng(1337);
  for (let i = 0; i < img.data.length; i += 4) {
    const v = Math.floor(118 + rand() * 20);
    img.data[i] = v;
    img.data[i + 1] = v;
    img.data[i + 2] = v;
    img.data[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 5);
  return tex;
}

/**
 * 屋外経年ウェザリング用 Albedo / Roughness / Metalness 複合マップ（512×512）
 */
function createWeatheringMaps() {
  const size = 512;
  const albCanvas = document.createElement("canvas");
  albCanvas.width = size;
  albCanvas.height = size;
  const actx = albCanvas.getContext("2d");

  const roughCanvas = document.createElement("canvas");
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rctx = roughCanvas.getContext("2d");

  const metalCanvas = document.createElement("canvas");
  metalCanvas.width = size;
  metalCanvas.height = size;
  const mctx = metalCanvas.getContext("2d");

  actx.fillStyle = "#f2f0ee";
  actx.fillRect(0, 0, size, size);

  rctx.fillStyle = "rgb(143,143,143)";
  rctx.fillRect(0, 0, size, size);

  // ベースメタリック度：0.36 (rgb 92)
  mctx.fillStyle = "rgb(92,92,92)";
  mctx.fillRect(0, 0, size, size);

  // 1. 上端の紫外線チョーキング（白化・高ラフネス・低メタリック）
  const chalkGrad = actx.createLinearGradient(0, 0, 0, size * 0.24);
  chalkGrad.addColorStop(0, "rgba(255,253,248,0.16)");
  chalkGrad.addColorStop(1, "rgba(255,253,248,0.0)");
  actx.fillStyle = chalkGrad;
  actx.fillRect(0, 0, size, size * 0.24);

  const chalkRough = rctx.createLinearGradient(0, 0, 0, size * 0.26);
  chalkRough.addColorStop(0, "rgba(218,218,218,0.75)");
  chalkRough.addColorStop(1, "rgba(218,218,218,0.0)");
  rctx.fillStyle = chalkRough;
  rctx.fillRect(0, 0, size, size * 0.26);

  const chalkMetal = mctx.createLinearGradient(0, 0, 0, size * 0.24);
  chalkMetal.addColorStop(0, "rgba(26,26,26,0.72)");
  chalkMetal.addColorStop(1, "rgba(26,26,26,0.0)");
  mctx.fillStyle = chalkMetal;
  mctx.fillRect(0, 0, size, size * 0.24);

  // 2. 下端の排ガス煤堆積（暗み・高ラフネス・低メタリック）
  const sootGrad = actx.createLinearGradient(0, size * 0.72, 0, size);
  sootGrad.addColorStop(0, "rgba(26,22,20,0.0)");
  sootGrad.addColorStop(1, "rgba(26,22,20,0.28)");
  actx.fillStyle = sootGrad;
  actx.fillRect(0, size * 0.72, size, size * 0.28);

  const sootRough = rctx.createLinearGradient(0, size * 0.72, 0, size);
  sootRough.addColorStop(0, "rgba(212,212,212,0.0)");
  sootRough.addColorStop(1, "rgba(212,212,212,0.68)");
  rctx.fillStyle = sootRough;
  rctx.fillRect(0, size * 0.72, size, size * 0.28);

  const sootMetal = mctx.createLinearGradient(0, size * 0.72, 0, size);
  sootMetal.addColorStop(0, "rgba(22,22,22,0.0)");
  sootMetal.addColorStop(1, "rgba(22,22,22,0.75)");
  mctx.fillStyle = sootMetal;
  mctx.fillRect(0, size * 0.72, size, size * 0.28);

  // 3. 縦方向の雨だれ・排ガス煤ストリーク
  const rand = makePrng(8821);
  for (let i = 0; i < 85; i++) {
    const x = rand() * size;
    const yStart = rand() * size * 0.35;
    const len = size * (0.20 + rand() * 0.65);
    const w = 1.5 + rand() * 6.5;
    const alpha = 0.04 + rand() * 0.13;

    const sg = actx.createLinearGradient(x, yStart, x, yStart + len);
    sg.addColorStop(0, `rgba(28,24,22,${alpha})`);
    sg.addColorStop(0.55, `rgba(38,33,30,${alpha * 0.65})`);
    sg.addColorStop(1, "rgba(38,33,30,0.0)");
    actx.fillStyle = sg;
    actx.fillRect(x - w / 2, yStart, w, len);

    const isWashed = rand() > 0.45;
    const rv = isWashed ? 96 : 196;
    const rg = rctx.createLinearGradient(x, yStart, x, yStart + len);
    rg.addColorStop(0, `rgba(${rv},${rv},${rv},0.45)`);
    rg.addColorStop(1, `rgba(${rv},${rv},${rv},0.0)`);
    rctx.fillStyle = rg;
    rctx.fillRect(x - w / 2, yStart, w, len);

    // 雨で洗われた筋は金属光沢がやや残り、煤筋はメタリック低下
    const mv = isWashed ? 132 : 36;
    const mg = mctx.createLinearGradient(x, yStart, x, yStart + len);
    mg.addColorStop(0, `rgba(${mv},${mv},${mv},0.42)`);
    mg.addColorStop(1, `rgba(${mv},${mv},${mv},0.0)`);
    mctx.fillStyle = mg;
    mctx.fillRect(x - w / 2, yStart, w, len);
  }

  for (let i = 0; i < 2400; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 0.7 + rand() * 2.0;
    const dark = rand() > 0.3;
    actx.fillStyle = dark ? "rgba(25,22,20,0.06)" : "rgba(235,232,226,0.05)";
    actx.fillRect(x, y, r, r);
    const rv = dark ? 185 : 120;
    rctx.fillStyle = `rgba(${rv},${rv},${rv},0.14)`;
    rctx.fillRect(x, y, r * 1.4, r * 1.4);
  }

  const albedoMap = new THREE.CanvasTexture(albCanvas);
  albedoMap.colorSpace = THREE.SRGBColorSpace;
  albedoMap.wrapS = THREE.RepeatWrapping;
  albedoMap.wrapT = THREE.RepeatWrapping;

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;

  const metalnessMap = new THREE.CanvasTexture(metalCanvas);
  metalnessMap.wrapS = THREE.RepeatWrapping;
  metalnessMap.wrapT = THREE.RepeatWrapping;

  return { albedoMap, roughnessMap, metalnessMap };
}

/**
 * 部位固有ピンポイント雨だれ帯テクスチャ（バイザー直下・上段ボックス直下・パネルシーム用）
 */
function createRainDripBandTexture() {
  const w = 512;
  const h = 128;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");

  // 上端の隙間影・煤帯
  const topBand = ctx.createLinearGradient(0, 0, 0, h * 0.25);
  topBand.addColorStop(0, "rgba(22, 18, 16, 0.42)");
  topBand.addColorStop(1, "rgba(22, 18, 16, 0.0)");
  ctx.fillStyle = topBand;
  ctx.fillRect(0, 0, w, h * 0.25);

  const rand = makePrng(31415);
  for (let i = 0; i < 64; i++) {
    const x = rand() * w;
    const dripW = 2 + rand() * 8;
    const dripH = h * (0.25 + rand() * 0.72);
    const alpha = 0.08 + rand() * 0.24;
    const g = ctx.createLinearGradient(x, 0, x, dripH);
    g.addColorStop(0, `rgba(26, 21, 18, ${alpha})`);
    g.addColorStop(0.55, `rgba(38, 32, 26, ${alpha * 0.55})`);
    g.addColorStop(1, "rgba(38, 32, 26, 0.0)");
    ctx.fillStyle = g;
    ctx.fillRect(x - dripW / 2, 0, dripW, dripH);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * ボルト・蝶番・フランジ下の縦方向「錆汁（ラストストリーク）」デカールテクスチャ
 */
function createRustStreakTexture() {
  const w = 64;
  const h = 192;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");

  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0.0, "rgba(112, 46, 16, 0.72)");
  grad.addColorStop(0.22, "rgba(128, 56, 20, 0.48)");
  grad.addColorStop(0.60, "rgba(92, 44, 18, 0.22)");
  grad.addColorStop(1.0, "rgba(70, 36, 16, 0.0)");

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(w * 0.34, 0);
  ctx.bezierCurveTo(w * 0.24, h * 0.3, w * 0.36, h * 0.7, w * 0.44, h);
  ctx.lineTo(w * 0.58, h);
  ctx.bezierCurveTo(w * 0.64, h * 0.68, w * 0.76, h * 0.28, w * 0.66, 0);
  ctx.closePath();
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.restore();

  const ring = ctx.createRadialGradient(w / 2, 10, 4, w / 2, 10, 26);
  ring.addColorStop(0, "rgba(96, 38, 14, 0.55)");
  ring.addColorStop(1, "rgba(96, 38, 14, 0.0)");
  ctx.fillStyle = ring;
  ctx.fillRect(0, 0, w, 40);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * 塗装剥離（亜鉛メッキスパングル下地＋赤錆エッジ＋塗膜段差バンプマップ）
 */
function createPaintChipMaps() {
  const size = 256;
  const colCanvas = document.createElement("canvas");
  colCanvas.width = size;
  colCanvas.height = size;
  const cctx = colCanvas.getContext("2d");

  const alphaCanvas = document.createElement("canvas");
  alphaCanvas.width = size;
  alphaCanvas.height = size;
  const actx = alphaCanvas.getContext("2d");

  const bumpCanvas = document.createElement("canvas");
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bctx = bumpCanvas.getContext("2d");

  actx.fillStyle = "#000000";
  actx.fillRect(0, 0, size, size);

  // 塗膜面は高く(225)、剥離した下地は一段低く(90)、剥離エッジのめくれは最高(255)
  bctx.fillStyle = "rgb(225,225,225)";
  bctx.fillRect(0, 0, size, size);

  cctx.fillStyle = "#b4b9be";
  cctx.fillRect(0, 0, size, size);
  const rand = makePrng(5512);
  for (let i = 0; i < 420; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const s = 4 + rand() * 14;
    const v = Math.floor(155 + rand() * 62);
    cctx.fillStyle = `rgb(${v},${v + 2},${v + 5})`;
    cctx.fillRect(x, y, s, s * 0.7);
  }

  const drawBlob = (ctx, cx, cy, rx, ry, fill, jitterSeed, stroke = null, lw = 0) => {
    const r2 = makePrng(jitterSeed);
    ctx.beginPath();
    const pts = 22;
    for (let i = 0; i <= pts; i++) {
      const a = (i / pts) * Math.PI * 2;
      const j = 0.78 + r2() * 0.42;
      const px = cx + Math.cos(a) * rx * j;
      const py = cy + Math.sin(a) * ry * j;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill();
    }
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = lw;
      ctx.stroke();
    }
  };

  drawBlob(cctx, 128, 128, 92, 68, "#6f3314", 910);
  drawBlob(cctx, 128, 128, 82, 58, "#b8bdc2", 910);
  drawBlob(actx, 128, 128, 92, 68, "#ffffff", 910);

  // 塗膜段差バンプ（エッジのめくれ盛り上がり＋内部窪み）
  drawBlob(bctx, 128, 128, 92, 68, "rgb(88,88,88)", 910, "rgb(255,255,255)", 7);

  const map = new THREE.CanvasTexture(colCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  const alphaMap = new THREE.CanvasTexture(alphaCanvas);
  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  return { map, alphaMap, bumpMap };
}

/**
 * ボルトねじ軸の螺旋ねじ山バンプマップ
 */
function createThreadBumpTexture() {
  const w = 128;
  const h = 128;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  const img = ctx.createImageData(w, h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      // わずかに傾斜した螺旋ねじ山（M16並目ピッチ風）
      const phase = ((y / h) * 14.0 + (x / w) * 1.0) * Math.PI * 2;
      const v = Math.floor(128 + 120 * Math.sin(phase));
      const idx = (y * w + x) * 4;
      img.data[idx] = v;
      img.data[idx + 1] = v;
      img.data[idx + 2] = v;
      img.data[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

/**
 * 溶接ビード特有のうろこ状リップルバンプマップ
 */
function createWeldBumpTexture() {
  const w = 64;
  const h = 256;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  for (let y = 0; y < h; y++) {
    const ripple = Math.sin((y / h) * 26 * Math.PI * 2) * 0.65 + Math.sin((y / h) * 52 * Math.PI * 2) * 0.25;
    const v = Math.floor(128 + ripple * 110);
    ctx.fillStyle = `rgb(${v},${v},${v})`;
    ctx.fillRect(0, y, w, 1);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function createNameplateTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");

  ctx.fillStyle = "#1c1f24";
  ctx.fillRect(0, 0, 512, 256);
  ctx.strokeStyle = "#cfd5dd";
  ctx.lineWidth = 8;
  ctx.strokeRect(10, 10, 492, 236);
  ctx.lineWidth = 2;
  ctx.strokeRect(20, 20, 472, 216);

  ctx.fillStyle = "#d5dbe3";
  ctx.fillRect(20, 20, 472, 52);
  ctx.fillStyle = "#16191e";
  ctx.font = `700 26px ${SIGN_FONTS.gona}`;
  ctx.textAlign = "center";
  ctx.fillText("道路トンネル非常用設備 警報表示板", 256, 55);

  ctx.font = `700 19px ${SIGN_FONTS.specMono}`;
  ctx.textAlign = "left";
  const rows = [
    ["形　　式", "TIB-H3 (LED横型・白熱点滅灯付)"],
    ["定格電圧", "AC 100V / 200V  50/60Hz"],
    ["表示構成", "上段6×5固定 / 下段15×13×4窓"],
    ["点滅周期", "80回/分 (国交省統一仕様準拠)"],
    ["管 理 者", "国土交通省 道路管理設備仕様"],
  ];
  rows.forEach(([k, v], i) => {
    const y = 104 + i * 28;
    ctx.fillStyle = "#9aa4b2";
    ctx.fillText(k, 38, y);
    ctx.fillStyle = "#eef2f6";
    ctx.fillText(v, 152, y);
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function createConduitBumpTexture() {
  const w = 64;
  const h = 256;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  for (let y = 0; y < h; y++) {
    const v = Math.floor(128 + 115 * Math.sin((y / h) * 32 * Math.PI * 2));
    ctx.fillStyle = `rgb(${v},${v},${v})`;
    ctx.fillRect(0, y, w, 1);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 3);
  return tex;
}

function createConcreteTexture() {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  const img = ctx.createImageData(size, size);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    d[i] = 138; d[i + 1] = 139; d[i + 2] = 134; d[i + 3] = 255;
  }
  const rand = makePrng(4242);
  const af = 0.34, inv = 1 - af;
  for (let i = 0; i < 5000; i++) {
    const x0 = (rand() * size) | 0;
    const y0 = (rand() * size) | 0;
    const sz = Math.max(1, (0.6 + rand() * 2.2) | 0);
    const g = (108 + rand() * 58) | 0;
    const y1 = Math.min(size, y0 + sz);
    const x1 = Math.min(size, x0 + sz);
    for (let y = y0; y < y1; y++) {
      for (let x = x0; x < x1; x++) {
        const idx = (y * size + x) * 4;
        d[idx] = (g * af + d[idx] * inv) | 0;
        d[idx + 1] = (g * af + d[idx + 1] * inv) | 0;
        d[idx + 2] = ((g - 3) * af + d[idx + 2] * inv) | 0;
      }
    }
  }
  ctx.putImageData(img, 0, 0);

  const baseStain = ctx.createLinearGradient(0, size * 0.62, 0, size);
  baseStain.addColorStop(0, "rgba(42, 46, 36, 0.0)");
  baseStain.addColorStop(1, "rgba(38, 44, 32, 0.42)");
  ctx.fillStyle = baseStain;
  ctx.fillRect(0, size * 0.62, size, size * 0.38);

  for (let i = 0; i < 24; i++) {
    const x = rand() * size;
    const h = 40 + rand() * 140;
    const g = ctx.createLinearGradient(x, 0, x, h);
    g.addColorStop(0, "rgba(215,216,210,0.20)");
    g.addColorStop(1, "rgba(215,216,210,0.0)");
    ctx.fillStyle = g;
    ctx.fillRect(x, 0, 2 + rand() * 4, h);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

export function createMaterialLibrary() {
  const powderBump = createPowderCoatBumpTexture();
  const weathering = createWeatheringMaps();
  const rainDripTex = createRainDripBandTexture();
  const rustStreakTex = createRustStreakTexture();
  const chipMaps = createPaintChipMaps();
  const threadBump = createThreadBumpTexture();
  const weldBump = createWeldBumpTexture();
  const nameplateTex = createNameplateTexture();
  const conduitBump = createConduitBumpTexture();
  const concreteTex = createConcreteTexture();

  const p = PAINT_PALETTES.brown;

  const weatheredPaintTargets = [];
  const makePaintedMat = (hex, roughness, metalness, bumpScale) => {
    const m = new THREE.MeshStandardMaterial({
      color: hex,
      map: weathering.albedoMap,
      roughnessMap: weathering.roughnessMap,
      metalnessMap: weathering.metalnessMap,
      roughness,
      metalness,
      bumpMap: powderBump,
      bumpScale,
    });
    weatheredPaintTargets.push(m);
    return m;
  };

  const mats = {
    shell: makePaintedMat(p.shell, 0.62, 0.38, 0.0014),
    face: makePaintedMat(p.face, 0.64, 0.32, 0.0012),
    upperBox: makePaintedMat(p.upperBox, 0.58, 0.34, 0.0012),
    divider: makePaintedMat(p.divider, 0.64, 0.28, 0.0010),
    visorInner: new THREE.MeshStandardMaterial({
      color: p.visorInner,
      roughness: 0.88,
      metalness: 0.10,
    }),
    mast: makePaintedMat(p.mast, 0.60, 0.44, 0.0015),
    arm: makePaintedMat(p.arm, 0.58, 0.46, 0.0015),
    flange: makePaintedMat(p.flange, 0.56, 0.50, 0.0014),
    rearDoor: makePaintedMat(p.rearDoor, 0.62, 0.38, 0.0014),

    // 溶接ビード（うろこ状リップルバンプ付き・塗装色連動）
    weldBead: new THREE.MeshStandardMaterial({
      color: p.flange,
      roughness: 0.62,
      metalness: 0.46,
      bumpMap: weldBump,
      bumpScale: 0.0035,
    }),

    // 亜鉛メッキスパングル＋赤錆エッジ＋塗膜段差バンプ
    paintChip: new THREE.MeshStandardMaterial({
      map: chipMaps.map,
      alphaMap: chipMaps.alphaMap,
      bumpMap: chipMaps.bumpMap,
      bumpScale: 0.0045,
      roughness: 0.36,
      metalness: 0.84,
      transparent: true,
      opacity: p.chipOpacity,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    }),

    rustStreak: new THREE.MeshStandardMaterial({
      map: rustStreakTex,
      roughness: 0.86,
      metalness: 0.06,
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    }),

    rainDrip: new THREE.MeshStandardMaterial({
      map: rainDripTex,
      roughness: 0.78,
      metalness: 0.04,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    }),

    stainless: new THREE.MeshStandardMaterial({
      color: 0xcfd4da,
      roughness: 0.26,
      metalness: 0.88,
    }),
    stainlessThreaded: new THREE.MeshStandardMaterial({
      color: 0xc4cad0,
      roughness: 0.32,
      metalness: 0.86,
      bumpMap: threadBump,
      bumpScale: 0.0032,
    }),
    galvanized: new THREE.MeshStandardMaterial({
      color: 0x9aa0a6,
      roughness: 0.42,
      metalness: 0.72,
    }),
    darkMetal: new THREE.MeshStandardMaterial({
      color: 0x222023,
      roughness: 0.55,
      metalness: 0.55,
    }),
    rubber: new THREE.MeshStandardMaterial({
      color: 0x181719,
      roughness: 0.90,
      metalness: 0.05,
    }),
    louverBlack: new THREE.MeshStandardMaterial({
      color: 0x111215,
      roughness: 0.82,
      metalness: 0.14,
    }),
    backplaneBlack: new THREE.MeshStandardMaterial({
      color: 0x090a0c,
      roughness: 0.92,
      metalness: 0.08,
    }),
    conduit: new THREE.MeshStandardMaterial({
      color: 0x1e2422,
      roughness: 0.74,
      metalness: 0.16,
      bumpMap: conduitBump,
      bumpScale: 0.0025,
    }),
    concrete: new THREE.MeshStandardMaterial({
      map: concreteTex,
      roughness: 0.92,
      metalness: 0.02,
    }),
    reflector: new THREE.MeshStandardMaterial({
      color: 0xe6eaf0,
      roughness: 0.14,
      metalness: 0.96,
      side: THREE.DoubleSide,
    }),
    nameplate: new THREE.MeshStandardMaterial({
      map: nameplateTex,
      roughness: 0.34,
      metalness: 0.65,
    }),
    pcbGreen: new THREE.MeshStandardMaterial({
      color: 0x1b5e36,
      roughness: 0.48,
      metalness: 0.18,
    }),
    psuAluminum: new THREE.MeshStandardMaterial({
      color: 0xb5bcc4,
      roughness: 0.36,
      metalness: 0.82,
    }),
    copperWire: new THREE.MeshStandardMaterial({
      color: 0xc86428,
      roughness: 0.45,
      metalness: 0.45,
    }),
  };

  let currentPaint = "brown";
  let weatheringEnabled = true;

  function applyPaint(paintKey) {
    currentPaint = paintKey;
    const pal = PAINT_PALETTES[paintKey] || PAINT_PALETTES.brown;
    mats.shell.color.setHex(pal.shell);
    mats.face.color.setHex(pal.face);
    mats.upperBox.color.setHex(pal.upperBox);
    mats.divider.color.setHex(pal.divider);
    mats.visorInner.color.setHex(pal.visorInner);
    mats.mast.color.setHex(pal.mast);
    mats.arm.color.setHex(pal.arm);
    mats.flange.color.setHex(pal.flange);
    mats.weldBead.color.setHex(pal.flange);
    mats.rearDoor.color.setHex(pal.rearDoor);
    mats.paintChip.opacity = weatheringEnabled ? pal.chipOpacity : 0.0;
  }

  function setWeathering(enabled) {
    weatheringEnabled = Boolean(enabled);
    weatheredPaintTargets.forEach((m) => {
      m.map = weatheringEnabled ? weathering.albedoMap : null;
      m.roughnessMap = weatheringEnabled ? weathering.roughnessMap : null;
      m.metalnessMap = weatheringEnabled ? weathering.metalnessMap : null;
      m.needsUpdate = true;
    });
    const pal = PAINT_PALETTES[currentPaint] || PAINT_PALETTES.brown;
    mats.paintChip.opacity = weatheringEnabled ? pal.chipOpacity : 0.0;
    mats.rustStreak.opacity = weatheringEnabled ? 0.78 : 0.0;
    mats.rainDrip.opacity = weatheringEnabled ? 0.72 : 0.0;
  }

  return { mats, applyPaint, setWeathering };
}
