/**
 * 第3世代 横型TIB 周辺環境ビルダー（超精細 2車線アプローチ道路・道路付属設備・NATMトンネル坑口・山岳地形）
 * - 3マップPBRアスファルト（わだち艶むら・ひび割れ・補修パッチ・骨材バンプ）＋街渠エプロン＋U字溝グレーチング
 * - 正確なW字波型断面ExtrudeGeometryガードレール（オフセットブラケット・端部袖ビーム・デリネーター）
 * - 3Dアルミ台座キャッツアイ・道路標識2基（最高速度50＋補助「トンネル内点灯」／警戒「トンネル」）・道路照明灯2基
 * - 実寸NATM馬蹄形コンクリート坑門・タイル目地腰壁・覆工打継目地・大型ジェットファン2基・ナトリウム灯・非常設備
 * - surroundings-terrain.js による連続fBm山岳地形・実体3D法枠・もたれ式擁壁・多層有機樹木群
 */

import * as THREE from "three";
import { buildTerrainAndVegetation } from "./surroundings-terrain.js";

const ROAD_CX = 2.78;     // 中央線X（左外側線 -0.72m 〜 右外側線 +6.28m、車道幅7.0m）
const PORTAL_Z = -11.5;   // トンネル坑門前面Z
const TUNNEL_LEN = 28.0;  // 坑内奥行（-11.5m 〜 -39.5m）
const ARCH_RX = 4.50;     // トンネル内空半幅（全幅9.0m）
const ARCH_WALL_H = 2.30; // 側壁立上がり高さ
const ARCH_RY = 4.30;     // アーチ半径Y（頂部高さ 6.60m）

function makePrng(seedInit) {
  let s = seedInit;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

/**
 * 3マップ PBR アスファルト舗装（Albedo / Roughness / Bump：わだち艶むら・クラック・補修パッチ）
 */
function createRoadAsphaltMaps() {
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

  const bumpCanvas = document.createElement("canvas");
  bumpCanvas.width = w;
  bumpCanvas.height = h;
  const bctx = bumpCanvas.getContext("2d");

  actx.fillStyle = "#313337";
  actx.fillRect(0, 0, w, h);
  rctx.fillStyle = "rgb(225,225,225)";
  rctx.fillRect(0, 0, w, h);
  bctx.fillStyle = "rgb(128,128,128)";
  bctx.fillRect(0, 0, w, h);

  // 骨材粒状ノイズ（Albedo & Bump）
  const rand = makePrng(4099);
  for (let i = 0; i < 24000; i++) {
    const x = rand() * w;
    const y = rand() * h;
    const v = Math.floor(30 + rand() * 42);
    actx.fillStyle = `rgb(${v},${v},${v + 2})`;
    actx.fillRect(x, y, 1.4, 1.4);

    const bv = Math.floor(92 + rand() * 72);
    bctx.fillStyle = `rgb(${bv},${bv},${bv})`;
    bctx.fillRect(x, y, 1.5, 1.5);
  }

  // タイヤ走行帯（わだち）：暗く研磨されてラフネス低下
  [0.18, 0.34, 0.66, 0.82].forEach((u) => {
    const cx = u * w;
    const ag = actx.createLinearGradient(cx - 32, 0, cx + 32, 0);
    ag.addColorStop(0.0, "rgba(18,19,21,0.0)");
    ag.addColorStop(0.5, "rgba(16,17,19,0.28)");
    ag.addColorStop(1.0, "rgba(18,19,21,0.0)");
    actx.fillStyle = ag;
    actx.fillRect(cx - 32, 0, 64, h);

    const rg = rctx.createLinearGradient(cx - 30, 0, cx + 30, 0);
    rg.addColorStop(0.0, "rgba(155,155,155,0.0)");
    rg.addColorStop(0.5, "rgba(148,148,148,0.68)");
    rg.addColorStop(1.0, "rgba(155,155,155,0.0)");
    rctx.fillStyle = rg;
    rctx.fillRect(cx - 30, 0, 60, h);
  });

  // 舗装補修パッチ（色の濃い新アスファルト継ぎ当て）
  actx.fillStyle = "rgba(22,23,26,0.45)";
  actx.fillRect(w * 0.14, h * 0.28, w * 0.22, h * 0.16);
  actx.strokeStyle = "rgba(12,13,15,0.65)";
  actx.lineWidth = 2;
  actx.strokeRect(w * 0.14, h * 0.28, w * 0.22, h * 0.16);

  // 微細な路面ひび割れ（クラック）
  actx.strokeStyle = "rgba(15,16,18,0.55)";
  bctx.strokeStyle = "rgb(45,45,45)";
  actx.lineWidth = 1.1;
  bctx.lineWidth = 1.3;
  for (let c = 0; c < 6; c++) {
    let cx = rand() * w;
    let cy = rand() * h;
    actx.beginPath();
    bctx.beginPath();
    actx.moveTo(cx, cy);
    bctx.moveTo(cx, cy);
    for (let s = 0; s < 14; s++) {
      cx += (rand() - 0.5) * 26;
      cy += 10 + rand() * 16;
      actx.lineTo(cx, cy);
      bctx.lineTo(cx, cy);
    }
    actx.stroke();
    bctx.stroke();
  }

  const wrap = (c, isColor) => {
    const t = new THREE.CanvasTexture(c);
    if (isColor) t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(1, 10);
    t.anisotropy = 4;
    return t;
  };
  return {
    map: wrap(albCanvas, true),
    roughnessMap: wrap(roughCanvas, false),
    bumpMap: wrap(bumpCanvas, false),
  };
}

/**
 * U字溝グレーチング（排水溝スチール格子蓋）テクスチャ
 */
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

/**
 * トンネル坑門 打放しコンクリートテクスチャ（型枠目地・Pコン穴・雨だれ煤）
 */
function createPortalConcreteTexture() {
  const w = 512;
  const h = 512;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");

  ctx.fillStyle = "#8a8c88";
  ctx.fillRect(0, 0, w, h);

  const rand = makePrng(7711);
  for (let i = 0; i < 14000; i++) {
    const x = rand() * w;
    const y = rand() * h;
    const g = Math.floor(110 + rand() * 48);
    ctx.fillStyle = `rgba(${g},${g},${g - 2},0.34)`;
    ctx.fillRect(x, y, 1.8, 1.8);
  }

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

  for (let i = 0; i < 95; i++) {
    const x = rand() * w;
    const len = 80 + rand() * 340;
    const sw = 2 + rand() * 10;
    const a = 0.05 + rand() * 0.17;
    const grad = ctx.createLinearGradient(x, 0, x, len);
    grad.addColorStop(0, `rgba(24,23,21,${a})`);
    grad.addColorStop(1, "rgba(24,23,21,0.0)");
    ctx.fillStyle = grad;
    ctx.fillRect(x - sw / 2, 0, sw, len);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 1.5);
  return tex;
}

/**
 * トンネル内 白色タイル腰壁テクスチャ（タイル目地＋下部排ガス汚れグラデーション）
 */
function createTunnelTileTexture() {
  const w = 256;
  const h = 256;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");

  ctx.fillStyle = "#b4b8b4";
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = "rgba(65,68,66,0.42)";
  ctx.lineWidth = 1.5;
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

  // 下部（路面付近）の排ガス・跳ね泥汚損グラデーション
  const soot = ctx.createLinearGradient(0, h * 0.45, 0, h);
  soot.addColorStop(0, "rgba(26,25,24,0.0)");
  soot.addColorStop(1, "rgba(24,23,22,0.58)");
  ctx.fillStyle = soot;
  ctx.fillRect(0, h * 0.45, w, h * 0.55);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.repeat.set(12, 1);
  return tex;
}

function createTunnelNameplateTexture() {
  const w = 512;
  const h = 144;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");

  ctx.fillStyle = "#1c2026";
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = "#cfd4da";
  ctx.lineWidth = 6;
  ctx.strokeRect(8, 8, w - 16, h - 16);

  ctx.fillStyle = "#eef2f6";
  ctx.textAlign = "center";
  ctx.font = "bold 44px sans-serif";
  ctx.fillText("新 国 見 ト ン ネ ル", w / 2, 74);
  ctx.fillStyle = "#c4ccd6";
  ctx.font = "bold 24px monospace";
  ctx.fillText("延 長  1,240 m", w / 2, 114);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function createHazardStripeTexture() {
  const w = 128;
  const h = 256;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");

  ctx.fillStyle = "#e6b818";
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = "#181a1d";
  for (let y = -w; y < h + w; y += 44) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y + w * 0.75);
    ctx.lineTo(w, y + w * 0.75 + 22);
    ctx.lineTo(0, y + 22);
    ctx.closePath();
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * 規制標識「50」＋補助標識「トンネル内点灯」テクスチャ
 */
function createSpeed50Texture() {
  const size = 256;
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#f2f4f6";
  ctx.beginPath();
  ctx.arc(128, 128, 124, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#c82026";
  ctx.lineWidth = 26;
  ctx.beginPath();
  ctx.arc(128, 128, 108, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = "#123478";
  ctx.font = "bold 116px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("50", 128, 134);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createAuxSignTexture(line1, line2) {
  const w = 256;
  const h = 112;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#f0f2f4";
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = "#182028";
  ctx.lineWidth = 6;
  ctx.strokeRect(5, 5, w - 10, h - 10);
  ctx.fillStyle = "#141920";
  ctx.font = "bold 34px sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(line1, w / 2, 48);
  ctx.fillText(line2, w / 2, 92);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createWarningTunnelSignTexture() {
  const size = 256;
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const ctx = c.getContext("2d");
  ctx.clearRect(0, 0, size, size);

  // 正立菱形プレート（角丸風）
  ctx.save();
  ctx.translate(128, 128);
  ctx.rotate(Math.PI / 4);
  ctx.fillStyle = "#f2b414";
  ctx.fillRect(-86, -86, 172, 172);
  ctx.strokeStyle = "#181a1c";
  ctx.lineWidth = 10;
  ctx.strokeRect(-76, -76, 152, 152);
  ctx.restore();

  // 垂直正立のトンネル警戒ピクト（アーチシルエット）
  ctx.fillStyle = "#181a1c";
  ctx.beginPath();
  ctx.moveTo(82, 172);
  ctx.lineTo(82, 120);
  ctx.arc(128, 120, 46, Math.PI, 0, false);
  ctx.lineTo(174, 172);
  ctx.lineTo(154, 172);
  ctx.lineTo(154, 124);
  ctx.arc(128, 124, 26, 0, Math.PI, true);
  ctx.lineTo(102, 172);
  ctx.closePath();
  ctx.fill();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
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

/**
 * 本物のW字波型断面（ExtrudeGeometry）ガードレール＋オフセットブラケット＋袖ビーム＋デリネーター
 */
function buildWBeamGuardrailRun(xPos, zStart, zEnd, faceDir, railMat, postMat, delinMat) {
  const g = new THREE.Group();
  const len = Math.abs(zEnd - zStart);
  const zMid = (zStart + zEnd) / 2;

  // W型波型断面プロファイル（常にCCW巻き方向で生成し、右側はY軸180度回転で法線反転を防止）
  const profile = new THREE.Shape();
  const pts = [
    [0.0, -0.175],
    [0.075, -0.140],
    [0.075, -0.060],
    [0.015, 0.0],
    [0.075, 0.060],
    [0.075, 0.140],
    [0.0, 0.175],
    [-0.008, 0.175],
    [0.065, 0.136],
    [0.065, 0.064],
    [0.005, 0.0],
    [0.065, -0.064],
    [0.065, -0.136],
    [-0.008, -0.175],
  ];
  profile.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) profile.lineTo(pts[i][0], pts[i][1]);
  profile.closePath();

  const beamGeo = new THREE.ExtrudeGeometry(profile, {
    depth: len,
    bevelEnabled: false,
  });
  beamGeo.translate(0, 0, -len / 2);
  const beam = new THREE.Mesh(beamGeo, railMat);
  beam.position.set(xPos + faceDir * 0.045, 0.62, zMid);
  if (faceDir < 0) beam.rotation.y = Math.PI;
  beam.castShadow = true;
  beam.receiveShadow = true;
  g.add(beam);

  // 両端の丸み付き袖ビーム端末
  const endCapGeo = new THREE.CylinderGeometry(0.052, 0.052, 0.35, 14, 1, false, 0, Math.PI);
  [Math.min(zStart, zEnd), Math.max(zStart, zEnd)].forEach((ez, ei) => {
    const cap = new THREE.Mesh(endCapGeo, railMat);
    cap.position.set(xPos + faceDir * 0.06, 0.62, ez);
    cap.rotation.y = ei === 0 ? Math.PI : 0;
    g.add(cap);
  });

  // 2m間隔の鋼管支柱＋オフセットブラケット＋6m間隔デリネーター
  const postGeo = new THREE.CylinderGeometry(0.052, 0.052, 0.90, 12);
  const capGeo = new THREE.CylinderGeometry(0.057, 0.057, 0.016, 12);
  const bracketGeo = new THREE.BoxGeometry(0.07, 0.24, 0.09);
  const delinStemGeo = new THREE.CylinderGeometry(0.012, 0.012, 0.10, 8);
  const delinDiscGeo = new THREE.CylinderGeometry(0.045, 0.045, 0.018, 16).rotateX(Math.PI / 2);
  const minZ = Math.min(zStart, zEnd);
  const maxZ = Math.max(zStart, zEnd);
  let idx = 0;
  for (let z = minZ + 0.5; z <= maxZ - 0.3; z += 2.0) {
    const post = new THREE.Mesh(postGeo, postMat);
    post.position.set(xPos, 0.45, z);
    post.castShadow = true;
    const cap = new THREE.Mesh(capGeo, postMat);
    cap.position.set(xPos, 0.905, z);
    const brk = new THREE.Mesh(bracketGeo, postMat);
    brk.position.set(xPos + faceDir * 0.035, 0.62, z);
    g.add(post, cap, brk);

    if (idx % 3 === 0) {
      const stem = new THREE.Mesh(delinStemGeo, postMat);
      stem.position.set(xPos, 0.95, z);
      const disc = new THREE.Mesh(delinDiscGeo, delinMat);
      disc.position.set(xPos + faceDir * 0.01, 1.00, z);
      g.add(stem, disc);
    }
    idx++;
  }

  return g;
}

/**
 * 道路照明灯（曲線アーム付きテーパー鋼管柱・高さ8.2m＋灯具）
 */
function buildStreetLamp(x, z, armDirX, poleMat, darkMat, lensMat) {
  const g = new THREE.Group();
  g.position.set(x, 0.14, z);

  const flangeBase = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.03, 0.32), poleMat);
  flangeBase.position.y = 0.015;
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.13, 0.24, 14), poleMat);
  base.position.y = 0.14;
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.054, 0.095, 7.6, 16), poleMat);
  pole.position.y = 3.94;
  pole.castShadow = true;

  const armCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 7.55, 0),
    new THREE.Vector3(armDirX * 0.45, 8.05, 0),
    new THREE.Vector3(armDirX * 1.45, 8.22, 0),
    new THREE.Vector3(armDirX * 2.10, 8.20, 0),
  ]);
  const arm = new THREE.Mesh(new THREE.TubeGeometry(armCurve, 20, 0.036, 10, false), poleMat);
  arm.castShadow = true;

  // 流線形LED道路灯具（アルミダイキャスト筐体＋放熱フィン＋発光面）
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.085, 0.26), darkMat);
  head.position.set(armDirX * 2.32, 8.19, 0);
  const cowl = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.62, 12).rotateZ(Math.PI / 2), darkMat);
  cowl.scale.set(1, 0.45, 1.0);
  cowl.position.set(armDirX * 2.32, 8.24, 0);
  const lens = new THREE.Mesh(new THREE.PlaneGeometry(0.50, 0.19), lensMat);
  lens.rotation.x = Math.PI / 2;
  lens.position.set(armDirX * 2.32, 8.145, 0);
  g.add(flangeBase, cowl);

  const light = new THREE.PointLight(0xffcb82, 0.0, 15.0, 1.8);
  light.position.set(armDirX * 2.25, 7.85, 0);

  g.add(base, pole, arm, head, lens, light);
  return { group: g, light };
}

/**
 * トンネル内 大型ジェットファン（換気機：円筒ケーシング・吸排気ベルマウス・吊り金具）
 */
function buildJetFan(x, y, z, casingMat, darkMat, galvMat) {
  const g = new THREE.Group();
  g.position.set(x, y, z);

  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.52, 2.8, 24).rotateX(Math.PI / 2), casingMat);
  const frontLip = new THREE.Mesh(new THREE.TorusGeometry(0.52, 0.045, 10, 24), galvMat);
  frontLip.position.z = 1.40;
  const backLip = new THREE.Mesh(new THREE.TorusGeometry(0.52, 0.045, 10, 24), galvMat);
  backLip.position.z = -1.40;
  const bore = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 2.84, 20).rotateX(Math.PI / 2), darkMat);
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 1.1, 12).rotateX(Math.PI / 2), darkMat);

  // 天井からの吊り金具（前後2組）
  const strutGeo = new THREE.BoxGeometry(0.06, 0.55, 0.08);
  [-0.95, 0.95].forEach((sz) => {
    const sL = new THREE.Mesh(strutGeo, galvMat);
    sL.position.set(-0.28, 0.65, sz);
    const sR = new THREE.Mesh(strutGeo, galvMat);
    sR.position.set(0.28, 0.65, sz);
    g.add(sL, sR);
  });

  g.add(body, frontLip, backLip, bore, hub);
  return g;
}

export function buildSurroundings(mats) {
  const root = new THREE.Group();
  root.name = "Road_And_Tunnel_Surroundings";

  const portalConcreteTex = createPortalConcreteTexture();
  const portalMat = new THREE.MeshStandardMaterial({
    map: portalConcreteTex,
    roughness: 0.90,
    metalness: 0.03,
  });
  const tunnelLiningMat = new THREE.MeshStandardMaterial({
    color: 0x25272b,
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
  const delinMat = new THREE.MeshStandardMaterial({
    color: 0xff9810,
    emissive: 0x663400,
    emissiveIntensity: 0.40,
    roughness: 0.24,
    metalness: 0.20,
  });

  // =========================================================================
  // 1. 対面2車線アプローチ道路（3マップPBRアスファルト＋街渠エプロン＋排水グレーチング）
  // =========================================================================
  const roadLen = 65.5;
  const roadCenterZ = (26.0 + (PORTAL_Z - TUNNEL_LEN)) / 2;
  const asphaltMaps = createRoadAsphaltMaps();
  const roadMat = new THREE.MeshStandardMaterial({
    map: asphaltMaps.map,
    roughnessMap: asphaltMaps.roughnessMap,
    bumpMap: asphaltMaps.bumpMap,
    bumpScale: 0.012,
    roughness: 0.92,
    metalness: 0.06,
  });
  const carriageway = new THREE.Mesh(new THREE.PlaneGeometry(7.6, roadLen), roadMat);
  carriageway.rotation.x = -Math.PI / 2;
  carriageway.position.set(ROAD_CX, 0.002, roadCenterZ);
  carriageway.receiveShadow = true;
  root.add(carriageway);

  // 左右コンクリート街渠エプロン（外側線と縁石の間の排水帯）
  const apronMat = new THREE.MeshStandardMaterial({ color: 0x7b7e7c, roughness: 0.88 });
  [-0.84, 6.40].forEach((ax) => {
    const apron = new THREE.Mesh(new THREE.PlaneGeometry(0.24, roadLen), apronMat);
    apron.rotation.x = -Math.PI / 2;
    apron.position.set(ax, 0.004, roadCenterZ);
    apron.receiveShadow = true;
    root.add(apron);
  });

  // U字溝スチール製グレーチング排水枡（8m間隔・左右）
  const grateMat = new THREE.MeshStandardMaterial({
    map: createGratingTexture(),
    roughness: 0.48,
    metalness: 0.65,
  });
  const grateGeo = new THREE.PlaneGeometry(0.28, 0.88);
  for (let z = 18; z >= PORTAL_Z + 1.5; z -= 8.0) {
    [-0.84, 6.40].forEach((gx) => {
      const gr = new THREE.Mesh(grateGeo, grateMat);
      gr.rotation.x = -Math.PI / 2;
      gr.position.set(gx, 0.006, z);
      root.add(gr);
    });
  }

  // 左右の管理用歩道・路肩コンクリート（アプローチ区間 z = PORTAL_Z 〜 +26m のみ、トンネル内は監査廊へ切替）
  const approachLen = 26.0 - PORTAL_Z;
  const approachCz = (26.0 + PORTAL_Z) / 2;
  const walkMat = new THREE.MeshStandardMaterial({ color: 0x7e807d, roughness: 0.90 });
  const leftWalk = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.14, approachLen), walkMat);
  leftWalk.position.set(-1.74, 0.07, approachCz);
  leftWalk.receiveShadow = true;
  const rightWalk = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.14, approachLen), walkMat);
  rightWalk.position.set(7.30, 0.07, approachCz);
  rightWalk.receiveShadow = true;
  root.add(leftWalk, rightWalk);

  // トンネル内部の左右監査廊（内空幅9.0mに厳密収容：幅0.76m・高さ0.22m＋安全手すり）
  const inspectGeo = new THREE.BoxGeometry(0.76, 0.22, TUNNEL_LEN);
  const leftInspect = new THREE.Mesh(inspectGeo, walkMat);
  leftInspect.position.set(ROAD_CX - ARCH_RX + 0.38, 0.11, PORTAL_Z - TUNNEL_LEN / 2);
  const rightInspect = new THREE.Mesh(inspectGeo, walkMat);
  rightInspect.position.set(ROAD_CX + ARCH_RX - 0.38, 0.11, PORTAL_Z - TUNNEL_LEN / 2);
  root.add(leftInspect, rightInspect);

  // 外側白線（150mm）＆ 追越禁止オレンジ中央実線（150mm）
  const whiteLineMat = new THREE.MeshStandardMaterial({ color: 0xd6dade, roughness: 0.84 });
  [-0.72, 6.28].forEach((lx) => {
    const line = new THREE.Mesh(new THREE.PlaneGeometry(0.15, roadLen), whiteLineMat);
    line.rotation.x = -Math.PI / 2;
    line.position.set(lx, 0.005, roadCenterZ);
    line.receiveShadow = true;
    root.add(line);
  });

  const centerLineMat = new THREE.MeshStandardMaterial({ color: 0xd98a18, roughness: 0.80 });
  const centerLine = new THREE.Mesh(new THREE.PlaneGeometry(0.15, roadLen), centerLineMat);
  centerLine.rotation.x = -Math.PI / 2;
  centerLine.position.set(ROAD_CX, 0.006, roadCenterZ);
  centerLine.receiveShadow = true;
  root.add(centerLine);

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
  for (let z = 20; z >= PORTAL_Z - TUNNEL_LEN + 4; z -= 4.0) studZList.push(z);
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
  const rightCurb = new THREE.Mesh(
    new THREE.BoxGeometry(0.18, 0.14, approachLen),
    new THREE.MeshStandardMaterial({ color: 0x929490, roughness: 0.88 })
  );
  rightCurb.position.set(6.52, 0.07, approachCz);
  rightCurb.receiveShadow = true;
  root.add(rightCurb);

  // =========================================================================
  // 2. W字断面ガードレール（TIB基礎と非干渉）・道路標識2基・道路照明灯2基
  // =========================================================================
  root.add(buildWBeamGuardrailRun(-1.84, 1.8, 22.0, 1, guardrailMat, mats.galvanized, delinMat));
  root.add(buildWBeamGuardrailRun(-1.84, -10.8, -1.8, 1, guardrailMat, mats.galvanized, delinMat));
  root.add(buildWBeamGuardrailRun(7.38, -10.8, 22.0, -1, guardrailMat, mats.galvanized, delinMat));

  // 標識1：最高速度「50」＋補助標識「トンネル内点灯」（左路肩 z = +6.8m・UV正立＋裏面Uバンド金具）
  const sign1 = new THREE.Group();
  sign1.position.set(-1.52, 0.14, 6.8);
  const s1Pole = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 3.15, 14), mats.galvanized);
  s1Pole.position.y = 1.575;
  s1Pole.castShadow = true;
  const s1Back = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.012, 32).rotateX(Math.PI / 2), mats.galvanized);
  s1Back.position.set(0, 2.75, 0.040);
  const s1Face = new THREE.Mesh(
    new THREE.CircleGeometry(0.318, 32),
    new THREE.MeshStandardMaterial({ map: createSpeed50Texture(), roughness: 0.30, metalness: 0.12 })
  );
  s1Face.position.set(0, 2.75, 0.048);
  const s1Aux = new THREE.Mesh(
    new THREE.BoxGeometry(0.56, 0.24, 0.012),
    [mats.galvanized, mats.galvanized, mats.galvanized, mats.galvanized, new THREE.MeshStandardMaterial({ map: createAuxSignTexture("トンネル内", "点灯"), roughness: 0.34 }), mats.galvanized]
  );
  s1Aux.position.set(0, 2.24, 0.042);
  [2.86, 2.64, 2.24].forEach((cy) => {
    const clamp = new THREE.Mesh(new THREE.CylinderGeometry(0.040, 0.040, 0.026, 12), mats.stainless);
    clamp.position.set(0, cy, 0);
    sign1.add(clamp);
  });
  sign1.add(s1Pole, s1Back, s1Face, s1Aux);
  root.add(sign1);

  // 標識2：警戒標識「トンネル」（右路肩坑口手前 z = -7.2m・垂直正立ピクトグラム＋菱形アルミ背板）
  const sign2 = new THREE.Group();
  sign2.position.set(7.05, 0.14, -7.2);
  const s2Pole = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 2.95, 14), mats.galvanized);
  s2Pole.position.y = 1.475;
  s2Pole.castShadow = true;
  const s2Back = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.45, 0.012), mats.galvanized);
  s2Back.rotation.z = Math.PI / 4;
  s2Back.position.set(0, 2.60, 0.038);
  const s2Face = new THREE.Mesh(
    new THREE.PlaneGeometry(0.66, 0.66),
    new THREE.MeshStandardMaterial({ map: createWarningTunnelSignTexture(), transparent: true, alphaTest: 0.5, roughness: 0.32 })
  );
  s2Face.position.set(0, 2.60, 0.046);
  [2.72, 2.48].forEach((cy) => {
    const clamp = new THREE.Mesh(new THREE.CylinderGeometry(0.040, 0.040, 0.026, 12), mats.stainless);
    clamp.position.set(0, cy, 0);
    sign2.add(clamp);
  });
  sign2.add(s2Pole, s2Back, s2Face);
  root.add(sign2);

  // TIB支柱脇の現場制御盤・電源端子箱（国交省標準自立キャビネット＋基礎＋ケーブル管）
  const ctrlCab = new THREE.Group();
  ctrlCab.position.set(-1.92, 0.14, -0.62);
  const cabBase = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.22, 0.40), mats.concrete);
  cabBase.position.y = 0.11;
  const cabBody = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.78, 0.32), mats.shell);
  cabBody.position.y = 0.61;
  cabBody.castShadow = true;
  cabBody.receiveShadow = true;
  const cabRoof = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.035, 0.36), mats.flange);
  cabRoof.position.y = 1.015;
  const cabHandle = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.09, 0.022), mats.stainless);
  cabHandle.position.set(0.14, 0.62, 0.17);
  const cabPipe = new THREE.Mesh(
    new THREE.CylinderGeometry(0.018, 0.018, 0.58, 10).rotateZ(Math.PI / 2),
    mats.conduit
  );
  cabPipe.position.set(0.32, 0.16, 0.38);
  cabPipe.rotation.y = -0.65;
  ctrlCab.add(cabBase, cabBody, cabRoof, cabHandle, cabPipe);
  root.add(ctrlCab);

  // 道路照明灯2基（アプローチ部）
  const streetLensMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.55, 0.55, 0.55), toneMapped: false });
  const lampR = buildStreetLamp(7.10, 4.8, -1, mats.galvanized, mats.darkMetal, streetLensMat);
  const lampL = buildStreetLamp(-1.55, 14.5, 1, mats.galvanized, mats.darkMetal, streetLensMat);
  root.add(lampR.group, lampL.group);

  // =========================================================================
  // 3. 実寸NATM 2車線コンクリート・トンネル坑門（at z = -11.5m）
  // =========================================================================
  const portalGroup = new THREE.Group();
  portalGroup.name = "Tunnel_Portal";
  portalGroup.position.set(ROAD_CX, 0, PORTAL_Z);

  const portalW = 15.6;
  const portalH = 8.9;
  const portalThick = 1.4;
  const wallShape = new THREE.Shape();
  wallShape.moveTo(-portalW / 2, 0);
  wallShape.lineTo(portalW / 2, 0);
  wallShape.lineTo(portalW / 2, portalH);
  wallShape.lineTo(-portalW / 2, portalH);
  wallShape.closePath();

  const archPts = getTunnelArchPoints(32);
  const archHole = new THREE.Path();
  archHole.moveTo(archPts[0].x, archPts[0].y);
  for (let i = 1; i < archPts.length; i++) archHole.lineTo(archPts[i].x, archPts[i].y);
  archHole.closePath();
  wallShape.holes.push(archHole);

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

  // 坑門銘板（「新国見トンネル 延長 1,240m」）
  const nameplate = new THREE.Mesh(
    new THREE.BoxGeometry(3.2, 0.88, 0.09),
    new THREE.MeshStandardMaterial({
      map: createTunnelNameplateTexture(),
      roughness: 0.42,
      metalness: 0.25,
    })
  );
  nameplate.position.set(0, 7.62, 0.08);
  portalGroup.add(nameplate);

  // 左右ゼブラ反射板（ハザードマーカー）
  const hazardMat = new THREE.MeshStandardMaterial({
    map: createHazardStripeTexture(),
    roughness: 0.35,
    metalness: 0.15,
  });
  [-ARCH_RX - 0.18, ARCH_RX + 0.18].forEach((hx) => {
    const hz = new THREE.Mesh(new THREE.BoxGeometry(0.28, 1.15, 0.04), hazardMat);
    hz.position.set(hx, 1.25, 0.16);
    portalGroup.add(hz);
  });

  // 左坑口脇 非常警報装置（押しボタン箱＋赤色位置表示灯）
  const sosBox = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.42, 0.14), mats.darkMetal);
  sosBox.position.set(-ARCH_RX - 0.65, 1.65, 0.08);
  const sosLampMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 0.22, 0.15), toneMapped: false });
  const sosLamp = new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 10), sosLampMat);
  sosLamp.position.set(-ARCH_RX - 0.65, 2.02, 0.10);
  portalGroup.add(sosBox, sosLamp);

  // =========================================================================
  // 4. トンネル内部（覆工・打継目地・タイル腰壁・ジェットファン2基・ナトリウム灯・非常設備）
  // =========================================================================
  const liningPts = getTunnelArchPoints(28);
  const liningPos = [];
  const liningIdx = [];
  const segZ = 10;
  for (let iz = 0; iz <= segZ; iz++) {
    const z = -(iz / segZ) * TUNNEL_LEN;
    for (let ip = 0; ip < liningPts.length; ip++) {
      liningPos.push(liningPts[ip].x, liningPts[ip].y, z);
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
  liningGeo.computeVertexNormals();
  portalGroup.add(new THREE.Mesh(liningGeo, tunnelLiningMat));

  // 坑内左右の白色タイル腰壁（目地＆下部排ガス汚れ付き）
  const tileWallGeo = new THREE.PlaneGeometry(TUNNEL_LEN, ARCH_WALL_H - 0.14);
  const leftTile = new THREE.Mesh(tileWallGeo, tunnelTileMat);
  leftTile.rotation.y = Math.PI / 2;
  leftTile.position.set(-ARCH_RX + 0.03, 0.14 + (ARCH_WALL_H - 0.14) / 2, -TUNNEL_LEN / 2);
  const rightTile = new THREE.Mesh(tileWallGeo, tunnelTileMat);
  rightTile.rotation.y = -Math.PI / 2;
  rightTile.position.set(ARCH_RX - 0.03, 0.14 + (ARCH_WALL_H - 0.14) / 2, -TUNNEL_LEN / 2);
  portalGroup.add(leftTile, rightTile);

  // トンネル最奥の暗闇エンドキャップ
  const backCap = new THREE.Mesh(
    new THREE.PlaneGeometry(ARCH_RX * 2.2, ARCH_WALL_H + ARCH_RY + 0.5),
    new THREE.MeshBasicMaterial({ color: 0x050608 })
  );
  backCap.position.set(0, (ARCH_WALL_H + ARCH_RY) / 2, -TUNNEL_LEN + 0.1);
  portalGroup.add(backCap);

  // 大型ジェットファン2基（天井懸架・z = -6.5m 坑内）
  const fanCasingMat = new THREE.MeshStandardMaterial({ color: 0x4e545c, roughness: 0.45, metalness: 0.65 });
  portalGroup.add(buildJetFan(-1.35, 5.45, -7.2, fanCasingMat, mats.darkMetal, mats.galvanized));
  portalGroup.add(buildJetFan(1.35, 5.45, -7.2, fanCasingMat, mats.darkMetal, mats.galvanized));

  // 坑内壁面の消火栓・非常設備（赤色表示灯）＆緑色非常口誘導灯
  const exitGreenMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.25, 1.85, 0.55), toneMapped: false });
  [-8.5, -20.5].forEach((ez) => {
    const hydrantBox = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.95, 0.62), new THREE.MeshStandardMaterial({ color: 0xa82020, roughness: 0.45 }));
    hydrantBox.position.set(-ARCH_RX + 0.10, 1.15, ez);
    const redDot = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), sosLampMat);
    redDot.position.set(-ARCH_RX + 0.16, 1.92, ez);
    const exitSign = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.22, 0.42), exitGreenMat);
    exitSign.position.set(ARCH_RX - 0.08, 1.85, ez - 3.0);
    portalGroup.add(hydrantBox, redDot, exitSign);
  });

  // 坑内高圧ナトリウム灯（入口緩和照明＋基本照明）
  const fixtureBodyGeo = new THREE.BoxGeometry(0.28, 0.10, 1.05);
  const fixtureLensGeo = new THREE.PlaneGeometry(0.22, 0.94);
  const sodiumMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(2.2, 1.15, 0.25),
    toneMapped: false,
  });
  const lampZs = [-1.8, -4.2, -6.8, -10.2, -14.0, -18.2, -22.8, -26.5];
  lampZs.forEach((lz) => {
    [-2.45, 2.45].forEach((lx) => {
      const body = new THREE.Mesh(fixtureBodyGeo, mats.darkMetal);
      body.position.set(lx, 5.88, lz);
      body.rotation.z = lx < 0 ? 0.36 : -0.36;
      const lens = new THREE.Mesh(fixtureLensGeo, sodiumMat);
      lens.rotation.x = Math.PI / 2;
      lens.position.set(0, -0.055, 0);
      body.add(lens);
      portalGroup.add(body);
    });
  });

  const portalSodiumLight = new THREE.PointLight(0xff9c30, 9.0, 17.0, 1.8);
  portalSodiumLight.position.set(0, 5.2, -2.5);
  const deepSodiumLight = new THREE.PointLight(0xff9426, 7.0, 18.0, 1.8);
  deepSodiumLight.position.set(0, 5.2, -12.5);
  portalGroup.add(portalSodiumLight, deepSodiumLight);

  root.add(portalGroup);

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
    portalSodiumLight.intensity = isNight ? 18.0 : 9.0;
    deepSodiumLight.intensity = isNight ? 14.0 : 7.0;
    sodiumMat.color.setRGB(
      isNight ? 2.6 : 2.1,
      isNight ? 1.35 : 1.10,
      isNight ? 0.30 : 0.24
    );
    studLensMat.emissiveIntensity = isNight ? 1.45 : 0.25;
    delinMat.emissiveIntensity = isNight ? 1.15 : 0.25;
    streetLensMat.color.setRGB(
      isNight ? 2.4 : 0.55,
      isNight ? 1.85 : 0.55,
      isNight ? 1.10 : 0.55
    );
    lampR.light.intensity = isNight ? 14.0 : 0.0;
    lampL.light.intensity = isNight ? 12.0 : 0.0;
  }

  return { group: root, setTimeMode };
}
