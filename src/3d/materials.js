/**
 * 第3世代 横型TIB 3Dモデル用 プロシージャルPBRマテリアル・テクスチャ生成
 */

import * as THREE from "three";
import { PAINT_PALETTES } from "./constants.js";

/**
 * 塗装鋼板の微細な梨地（オレンジピール）バンプマップを生成
 */
function createPowderCoatBumpTexture() {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  const img = ctx.createImageData(size, size);
  let seed = 1337;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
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
 * 黄色点滅灯の縦プリズムリブ（Fluted Prism）バンプマップを生成
 */
function createYellowFlutedBumpTexture() {
  const size = 512;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  const stripes = 34;
  for (let x = 0; x < size; x++) {
    const phase = (x / size) * stripes * Math.PI * 2;
    const v = Math.floor(128 + 110 * Math.sin(phase));
    ctx.fillStyle = `rgb(${v},${v},${v})`;
    ctx.fillRect(x, 0, 1, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}

/**
 * 赤色点滅灯の同心円フレネルリングバンプマップを生成
 */
function createRedFresnelBumpTexture() {
  const size = 512;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  const img = ctx.createImageData(size, size);
  const half = size / 2;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = (x - half) / half;
      const dy = (y - half) / half;
      const r = Math.sqrt(dx * dx + dy * dy);
      const ring = Math.sin(r * 16 * Math.PI * 2) * 0.5 + 0.5;
      const saw = ((r * 12) % 1);
      const v = Math.floor(60 + 180 * (0.55 * saw + 0.45 * ring));
      const idx = (y * size + x) * 4;
      img.data[idx] = v;
      img.data[idx + 1] = v;
      img.data[idx + 2] = v;
      img.data[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  return tex;
}

/**
 * 背面アルミ銘板テクスチャを生成
 */
function createNameplateTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");

  // ヘアラインアルミ地
  ctx.fillStyle = "#1c1f24";
  ctx.fillRect(0, 0, 512, 256);
  ctx.strokeStyle = "#cfd5dd";
  ctx.lineWidth = 8;
  ctx.strokeRect(10, 10, 492, 236);
  ctx.lineWidth = 2;
  ctx.strokeRect(20, 20, 472, 216);

  // ヘッダ帯
  ctx.fillStyle = "#d5dbe3";
  ctx.fillRect(20, 20, 472, 52);
  ctx.fillStyle = "#16191e";
  ctx.font = "bold 26px sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("道路トンネル非常用設備 警報表示板", 256, 55);

  // 仕様項目
  ctx.fillStyle = "#e2e6ec";
  ctx.font = "20px monospace";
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

/**
 * プリカチューブ（耐候性フレキシブル電線管）の蛇腹バンプマップを生成
 */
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

/**
 * コンクリート基礎テクスチャを生成
 */
function createConcreteTexture() {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#8d8e8a";
  ctx.fillRect(0, 0, size, size);
  let seed = 4242;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < 4500; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 0.6 + rand() * 2.2;
    const g = Math.floor(115 + rand() * 55);
    ctx.fillStyle = `rgba(${g},${g},${g - 2},0.32)`;
    ctx.fillRect(x, y, r, r);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  return tex;
}

export function createMaterialLibrary() {
  const powderBump = createPowderCoatBumpTexture();
  const yellowFlutedBump = createYellowFlutedBumpTexture();
  const redFresnelBump = createRedFresnelBumpTexture();
  const nameplateTex = createNameplateTexture();
  const conduitBump = createConduitBumpTexture();
  const concreteTex = createConcreteTexture();

  const p = PAINT_PALETTES.brown;

  const mats = {
    // 塗装切替対象（景観ブラウン / 国交省N7.0）
    shell: new THREE.MeshStandardMaterial({
      color: p.shell,
      roughness: 0.54,
      metalness: 0.28,
      bumpMap: powderBump,
      bumpScale: 0.0012,
    }),
    face: new THREE.MeshStandardMaterial({
      color: p.face,
      roughness: 0.56,
      metalness: 0.22,
      bumpMap: powderBump,
      bumpScale: 0.001,
    }),
    upperBox: new THREE.MeshStandardMaterial({
      color: p.upperBox,
      roughness: 0.50,
      metalness: 0.25,
      bumpMap: powderBump,
      bumpScale: 0.001,
    }),
    divider: new THREE.MeshStandardMaterial({
      color: p.divider,
      roughness: 0.58,
      metalness: 0.20,
    }),
    visorInner: new THREE.MeshStandardMaterial({
      color: p.visorInner,
      roughness: 0.85,
      metalness: 0.12,
    }),
    mast: new THREE.MeshStandardMaterial({
      color: p.mast,
      roughness: 0.52,
      metalness: 0.36,
      bumpMap: powderBump,
      bumpScale: 0.0014,
    }),
    arm: new THREE.MeshStandardMaterial({
      color: p.arm,
      roughness: 0.50,
      metalness: 0.38,
      bumpMap: powderBump,
      bumpScale: 0.0014,
    }),
    flange: new THREE.MeshStandardMaterial({
      color: p.flange,
      roughness: 0.48,
      metalness: 0.44,
    }),
    rearDoor: new THREE.MeshStandardMaterial({
      color: p.rearDoor,
      roughness: 0.54,
      metalness: 0.28,
      bumpMap: powderBump,
      bumpScale: 0.0012,
    }),
    paintChip: new THREE.MeshStandardMaterial({
      color: 0xb6b3b3,
      roughness: 0.42,
      metalness: 0.68,
      transparent: true,
      opacity: p.chipOpacity,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    }),

    // 固定金属・部材マテリアル
    stainless: new THREE.MeshStandardMaterial({
      color: 0xcfd4da,
      roughness: 0.26,
      metalness: 0.88,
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
      roughness: 0.72,
      metalness: 0.18,
      bumpMap: conduitBump,
      bumpScale: 0.004,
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

    // 点滅灯レンズ用マテリアル（ランプモジュールからエミッシブ強度を動的制御）
    yellowLens: new THREE.MeshPhysicalMaterial({
      color: 0xd98a00,
      emissive: new THREE.Color(0xff9c00),
      emissiveIntensity: 0.0,
      roughness: 0.16,
      metalness: 0.02,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08,
      transparent: true,
      opacity: 0.84,
      bumpMap: yellowFlutedBump,
      bumpScale: 0.0045,
    }),
    redLens: new THREE.MeshPhysicalMaterial({
      color: 0xa80b18,
      emissive: new THREE.Color(0xff1828),
      emissiveIntensity: 0.0,
      roughness: 0.14,
      metalness: 0.02,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08,
      transparent: true,
      opacity: 0.82,
      bumpMap: redFresnelBump,
      bumpScale: 0.004,
    }),
  };

  function applyPaint(paintKey) {
    const pal = PAINT_PALETTES[paintKey] || PAINT_PALETTES.brown;
    mats.shell.color.setHex(pal.shell);
    mats.face.color.setHex(pal.face);
    mats.upperBox.color.setHex(pal.upperBox);
    mats.divider.color.setHex(pal.divider);
    mats.visorInner.color.setHex(pal.visorInner);
    mats.mast.color.setHex(pal.mast);
    mats.arm.color.setHex(pal.arm);
    mats.flange.color.setHex(pal.flange);
    mats.rearDoor.color.setHex(pal.rearDoor);
    mats.paintChip.opacity = pal.chipOpacity;
  }

  return { mats, applyPaint };
}
