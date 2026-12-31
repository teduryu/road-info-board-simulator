/**
 * 路面標示（速度落せ、50、減速の点）
 */

import * as THREE from "three";

function applyPavementAbrasion(ctx, w, h, seedInit, count) {
  ctx.save();
  ctx.globalCompositeOperation = "destination-out";
  let seed = seedInit;
  const rnd = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < count; i++) {
    const px = rnd() * w;
    const py = rnd() * h;
    const wheelWear = Math.exp(-((px / w - 0.24) ** 2) / 0.018) + Math.exp(-((px / w - 0.76) ** 2) / 0.018);
    const alpha = 0.07 + wheelWear * 0.22;
    ctx.fillStyle = `rgba(0,0,0,${alpha.toFixed(2)})`;
    ctx.fillRect(px, py, 2 + rnd() * 5, 2 + rnd() * 8);
  }
  ctx.restore();
}

/**
 * 道路標示標準文字（角ばった溶融式手引き・スリット施工文字）の直線ポリゴン描画ヘルパー
 * - すべての画を角切り（butt/miter）の直線帯で描画し、横画を縦画よりやや太めにして
 *   運転者視点（低仰角）から見た際の視認性と懐の広さを実物どおりに再現する。
 */
function drawAngularStroke(ctx, x1, y1, x2, y2, w) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy);
  if (len < 1e-4) return;
  const nx = (-dy / len) * (w * 0.5);
  const ny = (dx / len) * (w * 0.5);
  ctx.beginPath();
  ctx.moveTo(x1 + nx, y1 + ny);
  ctx.lineTo(x2 + nx, y2 + ny);
  ctx.lineTo(x2 - nx, y2 - ny);
  ctx.lineTo(x1 - nx, y1 - ny);
  ctx.closePath();
  ctx.fill();
}

function drawAngularRect(ctx, x, y, w, h) {
  ctx.fillRect(x, y, w, h);
}

/**
 * 正規化 [0..100] × [0..100] 座標で描く道路標示標準文字「速」「度」「落」「せ」
 * 縦線幅 V=10、横線幅 H=8（実路面の縦3倍長体投影時に視角バランスが最適になる比率）
 */
function drawRoadMarkingChar(ctx, ch, boxX, boxY, boxW, boxH) {
  ctx.save();
  ctx.translate(boxX, boxY);
  ctx.scale(boxW / 100, boxH / 100);
  const V = 10;
  const H = 8;

  if (ch === "せ") {
    // 道路標示特有の角ばった「せ」
    drawAngularRect(ctx, 8, 30, 84, H);         // 横棒
    drawAngularRect(ctx, 64, 6, V, 54);         // 右縦棒
    drawAngularRect(ctx, 50, 52, 24, H);        // 右下ハネ（角ばった左向き折れ）
    drawAngularRect(ctx, 26, 6, V, 84);         // 左縦棒
    drawAngularRect(ctx, 26, 82, 58, H);        // 下横棒（角90度折れ）
  } else if (ch === "落") {
    // 艹（くさかんむり）
    drawAngularRect(ctx, 8, 12, 84, H);
    drawAngularRect(ctx, 30, 4, V, 22);
    drawAngularRect(ctx, 62, 4, V, 22);
    // 氵（さんずい・角ばった3点）
    drawAngularStroke(ctx, 10, 32, 26, 40, 8);
    drawAngularStroke(ctx, 8, 52, 24, 60, 8);
    drawAngularStroke(ctx, 12, 92, 26, 70, 9);
    // 夂（ふゆがしら）
    drawAngularStroke(ctx, 54, 28, 32, 52, 9);
    drawAngularRect(ctx, 48, 34, 38, H);
    drawAngularStroke(ctx, 82, 38, 32, 66, 9);
    drawAngularStroke(ctx, 44, 44, 92, 64, 9);
    // 口（角ばった矩形・広い懐）
    drawAngularRect(ctx, 38, 68, 48, H);
    drawAngularRect(ctx, 38, 88, 48, H);
    drawAngularRect(ctx, 38, 68, V, 28);
    drawAngularRect(ctx, 76, 68, V, 28);
  } else if (ch === "度") {
    // 广（まだれ）
    drawAngularRect(ctx, 48, 4, V, 14);
    drawAngularRect(ctx, 14, 14, 78, H);
    drawAngularRect(ctx, 14, 14, V, 60);
    drawAngularStroke(ctx, 19, 72, 10, 94, 10);
    // 廿
    drawAngularRect(ctx, 28, 34, 62, H);
    drawAngularRect(ctx, 40, 24, V, 32);
    drawAngularRect(ctx, 68, 24, V, 32);
    drawAngularRect(ctx, 40, 50, 38, H);
    // 又
    drawAngularRect(ctx, 32, 64, 52, H);
    drawAngularStroke(ctx, 80, 68, 28, 94, 9);
    drawAngularStroke(ctx, 38, 68, 90, 94, 9);
  } else if (ch === "速") {
    // 辶（しんにょう・角ばった直線折れ）
    drawAngularStroke(ctx, 10, 12, 26, 22, 8);
    drawAngularRect(ctx, 8, 42, 20, H);
    drawAngularRect(ctx, 18, 42, V, 38);
    drawAngularStroke(ctx, 8, 88, 24, 76, 9);
    drawAngularStroke(ctx, 20, 78, 44, 90, 9);
    drawAngularRect(ctx, 40, 86, 54, H);
    // 束
    drawAngularRect(ctx, 34, 14, 56, H);
    drawAngularRect(ctx, 38, 28, 48, H);
    drawAngularRect(ctx, 38, 48, 48, H);
    drawAngularRect(ctx, 38, 28, V, 28);
    drawAngularRect(ctx, 76, 28, V, 28);
    drawAngularRect(ctx, 57, 6, V, 74);
    drawAngularStroke(ctx, 60, 54, 34, 78, 9);
    drawAngularStroke(ctx, 64, 54, 90, 76, 9);
  }

  ctx.restore();
}

/**
 * 法定外表示「速度落せ」（警察庁『交通規制基準』・標識令別表第六備考三「縦3倍原則」準拠）
 * - 進行方向（手前→奥：+Z → -Z）に読む縦1列配置（canvas下端＝手前が「速」、上端＝奥が「せ」）
 * - 角ばった標準道路標示書体（細身で懐の広い直線ストローク・溶融式白色塗料）
 */
function createSlowDownPavementTexture() {
  const w = 256;
  const h = 1024;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d");
  ctx.clearRect(0, 0, w, h);

  ctx.fillStyle = "rgba(228, 232, 236, 0.92)";

  // 上（奥：canvas上部 y=0）から下（手前：canvas下部 y=h）へ「速」「度」「落」「せ」
  const padX = 28;
  const charW = w - padX * 2;
  const charH = 204;
  const chars = [
    { ch: "速", y: 26 },
    { ch: "度", y: 282 },
    { ch: "落", y: 538 },
    { ch: "せ", y: 794 },
  ];
  for (const { ch, y } of chars) {
    drawRoadMarkingChar(ctx, ch, padX, y, charW, charH);
  }

  applyPavementAbrasion(ctx, w, h, 9187, 5200);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/**
 * 規制標示「最高速度 50（105）」（道路標識令 別表第六準拠）
 * - 法定色：橙色（JIS K 5665 黄色系 #e69110）
 * - 角ばった直線基調の標準路面標示数字（縦長・細身縦画・やや厚い横画・角切り端面）
 */
function createSpeed50PavementTexture() {
  const w = 512;
  const h = 1024;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d");
  ctx.clearRect(0, 0, w, h);

  ctx.fillStyle = "rgba(232, 146, 18, 0.92)";

  // 正規化 [0..512] × [0..1024] 上で角ばった道路標示「50」を描画
  // 実寸 1.85m × 3.80m（縦横比 ≈ 1:2.05）→ 縦画幅 36px(≈13cm), 横画高 74px(≈27cm)
  const VW = 36;
  const HH = 74;
  const topY = 52;
  const botY = 972;

  // 左側「5」（x: 34 .. 232）
  const fL = 34;
  const fR = 232;
  const midY = 428;
  // 上横棒（角切り）
  ctx.fillRect(fL, topY, fR - fL - 8, HH);
  // 左縦棒（角切り）
  ctx.fillRect(fL, topY, VW, midY - topY + HH);
  // 中央横棒＋右肩の角ばった面取り
  ctx.beginPath();
  ctx.moveTo(fL, midY);
  ctx.lineTo(fR - 34, midY);
  ctx.lineTo(fR, midY + 56);
  ctx.lineTo(fR, botY - 64);
  ctx.lineTo(fR - 38, botY);
  ctx.lineTo(fL + 32, botY);
  ctx.lineTo(fL, botY - 64);
  ctx.lineTo(fL, botY - 160);
  ctx.lineTo(fL + VW, botY - 160);
  ctx.lineTo(fL + VW, botY - 88);
  ctx.lineTo(fL + VW + 18, botY - HH);
  ctx.lineTo(fR - VW - 18, botY - HH);
  ctx.lineTo(fR - VW, botY - 94);
  ctx.lineTo(fR - VW, midY + HH + 22);
  ctx.lineTo(fR - VW - 18, midY + HH);
  ctx.lineTo(fL, midY + HH);
  ctx.closePath();
  ctx.fill();

  // 右側「0」（x: 280 .. 478・八角面取り長方形＝日本の路面標示の標準0形状）
  const zL = 280;
  const zR = 478;
  const cX = 38;
  const cY = 72;
  ctx.beginPath();
  ctx.moveTo(zL + cX, topY);
  ctx.lineTo(zR - cX, topY);
  ctx.lineTo(zR, topY + cY);
  ctx.lineTo(zR, botY - cY);
  ctx.lineTo(zR - cX, botY);
  ctx.lineTo(zL + cX, botY);
  ctx.lineTo(zL, botY - cY);
  ctx.lineTo(zL, topY + cY);
  ctx.closePath();
  // 内側くり抜き（逆回り）
  const iL = zL + VW;
  const iR = zR - VW;
  const iT = topY + HH;
  const iB = botY - HH;
  const icX = 18;
  const icY = 34;
  ctx.moveTo(iL + icX, iT);
  ctx.lineTo(iL, iT + icY);
  ctx.lineTo(iL, iB - icY);
  ctx.lineTo(iL + icX, iB);
  ctx.lineTo(iR - icX, iB);
  ctx.lineTo(iR, iB - icY);
  ctx.lineTo(iR, iT + icY);
  ctx.lineTo(iR - icX, iT);
  ctx.closePath();
  ctx.fill("evenodd");

  applyPavementAbrasion(ctx, w, h, 9311, 4800);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function createDecelDotTexture() {
  const w = 64;
  const h = 96;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#dce0e4";
  ctx.fillRect(0, 0, w, h);
  applyPavementAbrasion(ctx, w, h, 9419, 180);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** 路面標示（法定外「速度落せ」手前→奥縦1列・縦3倍原則 / 規制105「50」橙色 / 減速ドットライン） */
export function buildRoadDecelerationMarkings(roadCx, portalZ) {
  const g = new THREE.Group();
  g.name = "Road_Deceleration_Markings";

  const leftLaneCx = roadCx - 1.75; // 1.03m（左進入車線中心）

  // 1. 法定外表示「速度落せ」（縦1列・手前から奥へ読む配置：幅0.92m × 全長8.6m）
  const textMat = new THREE.MeshStandardMaterial({
    map: createSlowDownPavementTexture(),
    transparent: true,
    roughness: 0.84,
    metalness: 0.02,
    depthWrite: false,
  });
  const textMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.92, 8.60), textMat);
  textMesh.rotation.x = -Math.PI / 2;
  textMesh.position.set(leftLaneCx, 0.008, portalZ + 50);
  textMesh.receiveShadow = true;
  g.add(textMesh);

  // 2. 規制標示「最高速度 50（105）」（橙色・標識令別表第六準拠：幅1.85m × 縦3.8m）
  const speedMat = new THREE.MeshStandardMaterial({
    map: createSpeed50PavementTexture(),
    transparent: true,
    roughness: 0.82,
    metalness: 0.02,
    depthWrite: false,
  });
  const speedMesh = new THREE.Mesh(new THREE.PlaneGeometry(1.85, 3.80), speedMat);
  speedMesh.rotation.x = -Math.PI / 2;
  speedMesh.position.set(leftLaneCx, 0.008, portalZ + 40);
  speedMesh.receiveShadow = true;
  g.add(speedMesh);

  // 3. 破線型減速マーク（ドットライン：警察庁『法定外表示等の設置指針』標準 30cm × 45cm・漸減ピッチ）
  const dotMat = new THREE.MeshStandardMaterial({
    map: createDecelDotTexture(),
    transparent: true,
    roughness: 0.84,
    metalness: 0.02,
    depthWrite: false,
  });
  const dotGeo = new THREE.PlaneGeometry(0.30, 0.45);
  dotGeo.rotateX(-Math.PI / 2);

  const dotZList = [];
  const zFirst = portalZ + 34.0;
  let z = zFirst;
  while (z >= portalZ + 1.4) {
    dotZList.push(z);
    // 手前（坑口の34m手前）でピッチ 2.1m → 坑口直前でピッチ 1.15m へ漸減
    const t = Math.max(0, Math.min(1, (zFirst - z) / (zFirst - (portalZ + 1.4))));
    const pitch = 2.10 - t * 0.95;
    z -= pitch;
  }

  // 外側線(-0.72)および中央線(+2.78)から約18cm内側へ配置
  const dotXs = [leftLaneCx - 1.35, leftLaneCx + 1.35];
  const dotMesh = new THREE.InstancedMesh(dotGeo, dotMat, dotZList.length * dotXs.length);
  dotMesh.receiveShadow = true;
  const dummy = new THREE.Object3D();
  let idx = 0;
  for (const dz of dotZList) {
    for (const dx of dotXs) {
      dummy.position.set(dx, 0.007, dz);
      dummy.updateMatrix();
      dotMesh.setMatrixAt(idx++, dummy.matrix);
    }
  }
  dotMesh.instanceMatrix.needsUpdate = true;
  g.add(dotMesh);

  return g;
}
