/**
 * 坑口まわりの道路標識（最高速度50、その他の危険、補助標識）
 */

import * as THREE from "three";
import { SIGN_SPEED_Z, SIGN_TUNNEL_Z } from "../../layout.js";
import { GONA_700, NAARU_800 } from "../../../data/sign-outlines-3d.js";
import { fillSignText } from "../../canvas-text.js";
import { agePlate, drawRoundedRectPath } from "./sign-canvas.js";

/**
 * 規制標識「最高速度（323）」φ600mm（道路標識令 別表第二準拠）
 * - 外径600mm、外周白縁10mm、赤環幅60mm（内径460mm）
 * - 色彩：赤はマンセル7.5R 4/14、青数字は7.5PB 2.5/10。ここでは12年の日焼けで、赤が先に抜けている
 * - 数字「50」：標識令別表第二の正規角切りプロポーション（高さ266mm・線幅38mm）をベクター描画
 */
function createSpeed50Texture() {
  const s = 512;
  const c = document.createElement("canvas");
  c.width = s;
  c.height = s;
  const ctx = c.getContext("2d");
  const mm = s / 600;

  // 白地（再帰反射シート）
  ctx.fillStyle = "#f2f4f6";
  ctx.beginPath();
  ctx.arc(s / 2, s / 2, 300 * mm, 0, Math.PI * 2);
  ctx.fill();

  // 赤環（外径580mm・内径460mm → 中心半径260mm・線幅60mm）
  ctx.strokeStyle = "#bb4238";
  ctx.lineWidth = 60 * mm;
  ctx.beginPath();
  ctx.arc(s / 2, s / 2, 260 * mm, 0, Math.PI * 2);
  ctx.stroke();

  // 正規ベクター数字「50」（中心基準・mm単位）
  ctx.save();
  ctx.translate(s / 2, s / 2);
  ctx.scale(mm, mm);
  ctx.fillStyle = "#243a6e";

  // 「5」（x: -162 .. -16, y: -133 .. +133, 線幅 38mm・端面角切り）
  ctx.beginPath();
  // 上横棒〜左縦棒の外周（時計回り）
  ctx.moveTo(-148, -133);
  ctx.lineTo(-22, -133);
  ctx.lineTo(-22, -95);
  ctx.lineTo(-112, -95);
  ctx.lineTo(-116, -24);
  // 中腹の膨らみ（内側上カーブ）
  ctx.bezierCurveTo(-102, -38, -86, -44, -68, -44);
  ctx.bezierCurveTo(-30, -44, -14, -10, -14, 42);
  ctx.bezierCurveTo(-14, 102, -44, 136, -92, 136);
  ctx.bezierCurveTo(-126, 136, -150, 120, -162, 92);
  ctx.lineTo(-128, 74);
  ctx.bezierCurveTo(-120, 92, -108, 100, -92, 100);
  ctx.bezierCurveTo(-66, 100, -52, 78, -52, 42);
  ctx.bezierCurveTo(-52, 10, -66, -8, -88, -8);
  ctx.bezierCurveTo(-102, -8, -114, 0, -122, 12);
  ctx.lineTo(-154, 4);
  ctx.closePath();
  ctx.fill();

  // 「0」（x: +16 .. +158, y: -133 .. +133, 外幅142mm・線幅38mm・直線側壁＋半円上下）
  drawRoundedRectPath(ctx, 16, -133, 142, 266, 71);
  ctx.fill();
  ctx.fillStyle = "#f2f4f6";
  drawRoundedRectPath(ctx, 54, -95, 66, 190, 33);
  ctx.fill();

  ctx.restore();
  agePlate(ctx, s, s, { seed: 631, fade: 0.34, grime: 0.55, rust: 0.12 });

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/**
 * 補助標識「始まり（505-A）」（道路標識令 別表第二準拠：W400×H120mm・角R15mm）
 * - 標準1.0倍は文字なし・中央の赤色右向き矢印のみ（180°回転で507-A「終わり」と共用される構造）
 * - 外縁余白10mm・黒縁線幅10mm
 */
function createAuxBegin505ATexture() {
  const w = 512;
  const h = 154; // 400:120 比率
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d");
  const mm = w / 400;

  ctx.clearRect(0, 0, w, h);
  drawRoundedRectPath(ctx, 1, 1, w - 2, h - 2, 15 * mm);
  ctx.fillStyle = "#f2f4f6";
  ctx.fill();

  // 外縁余白10mm・黒枠線幅10mm（中心15mm内側）
  drawRoundedRectPath(ctx, 15 * mm, 15 * mm, w - 30 * mm, h - 30 * mm, 9 * mm);
  ctx.strokeStyle = "#121417";
  ctx.lineWidth = 10 * mm;
  ctx.stroke();

  // 標識令 505-A 赤色右向き矢印（マンセル7.5R 4/14。日焼けで色が抜けている）
  const cy = h / 2;
  ctx.fillStyle = "#c05a4e";
  ctx.beginPath();
  ctx.moveTo(48 * mm, cy - 13 * mm);
  ctx.lineTo(276 * mm, cy - 13 * mm);
  ctx.lineTo(256 * mm, cy - 35 * mm);
  ctx.lineTo(352 * mm, cy);
  ctx.lineTo(256 * mm, cy + 35 * mm);
  ctx.lineTo(276 * mm, cy + 13 * mm);
  ctx.lineTo(48 * mm, cy + 13 * mm);
  ctx.closePath();
  ctx.fill();
  agePlate(ctx, w, h, { seed: 632, fade: 0.3, grime: 0.5, rust: 0.1 });

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/**
 * 補助標識「注意事項（510）」（道路標識令 別表第二準拠：W450×H200mm・角R15mm）
 * 警戒標識「その他の危険（215）」に必須付置する理由表示板（ナール系太字・高コントラスト黒）
 */
function createAuxCaution510Texture(line1, line2) {
  const w = 512;
  const h = 228;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d");
  const mm = w / 450;

  ctx.clearRect(0, 0, w, h);
  drawRoundedRectPath(ctx, 1, 1, w - 2, h - 2, 15 * mm);
  ctx.fillStyle = "#f2f4f6";
  ctx.fill();

  drawRoundedRectPath(ctx, 15 * mm, 15 * mm, w - 30 * mm, h - 30 * mm, 9 * mm);
  ctx.strokeStyle = "#121417";
  ctx.lineWidth = 10 * mm;
  ctx.stroke();

  ctx.fillStyle = "#111315";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  fillSignText(ctx, NAARU_800, 76, line1, w / 2, h * 0.34);
  fillSignText(ctx, NAARU_800, 76, line2, w / 2, h * 0.71);
  agePlate(ctx, w, h, { seed: 633, fade: 0.28, grime: 0.6, rust: 0.14 });

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/**
 * 警戒標識「その他の危険（215）」（道路標識令 別表第二準拠）
 * - 一辺450mm正方形を45°回転（対角636mm）、角R40mm
 * - 色彩：JIS安全黄・山吹色（マンセル10YR 7/14 → #eca000）、外縁余白10mm、黒縁線幅15mm
 * - 中央に実物準拠の太く存在感のある正規感嘆符「！」
 */
function createWarningOtherDanger215Texture() {
  const s = 512;
  const c = document.createElement("canvas");
  c.width = s;
  c.height = s;
  const ctx = c.getContext("2d");
  ctx.clearRect(0, 0, s, s);

  const mm = (s * 0.97) / 636.4;
  const halfSide = 225 * mm;

  ctx.save();
  ctx.translate(s / 2, s / 2);
  ctx.rotate(Math.PI / 4);

  // 黄地（山吹色・マンセル10YR 7/14）
  drawRoundedRectPath(ctx, -halfSide, -halfSide, halfSide * 2, halfSide * 2, 40 * mm);
  ctx.fillStyle = "#eca000";
  ctx.fill();

  // 黒縁線（外縁から10mm内側、線幅15mm → 中心は17.5mm内側）
  const inset = 17.5 * mm;
  drawRoundedRectPath(
    ctx,
    -halfSide + inset,
    -halfSide + inset,
    (halfSide - inset) * 2,
    (halfSide - inset) * 2,
    26 * mm
  );
  ctx.strokeStyle = "#111315";
  ctx.lineWidth = 15 * mm;
  ctx.stroke();
  ctx.restore();

  // 正立の正規感嘆符「！」（標識令215実物比率：太く堂々とした上部丸頭テーパー棒＋大型正円ドット）
  ctx.fillStyle = "#111315";
  const cx = s / 2;
  const topY = s * 0.215;
  const barBotY = s * 0.575;
  const topR = 34 * mm;
  const botR = 17 * mm;

  ctx.beginPath();
  ctx.arc(cx, topY + topR, topR, Math.PI, 0, false);
  ctx.lineTo(cx + botR, barBotY);
  ctx.arc(cx, barBotY, botR, 0, Math.PI, false);
  ctx.closePath();
  ctx.fill();

  const dotR = 29 * mm;
  ctx.beginPath();
  ctx.arc(cx, s * 0.72, dotR, 0, Math.PI * 2);
  ctx.fill();
  agePlate(ctx, s, s, { seed: 634, fade: 0.36, grime: 0.55, rust: 0.14 });

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/** 標識の裏に貼る、設置した年月と管理者の札 */
function createInstallLabelTexture() {
  const w = 256;
  const h = 160;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#dcd8c8";
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = "#2c3a58";
  ctx.lineWidth = 4;
  ctx.strokeRect(6, 6, w - 12, h - 12);
  ctx.fillStyle = "#2c3a58";
  ctx.textAlign = "center";
  fillSignText(ctx, GONA_700, 26, "設置年月", w / 2, 44);
  fillSignText(ctx, GONA_700, 32, "昭和63年3月", w / 2, 90);
  fillSignText(ctx, GONA_700, 24, "建設省", w / 2, 134);
  agePlate(ctx, w, h, { seed: 635, fade: 0.3, grime: 0.7, rust: 0.2 });
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function createRoundedPlateGeometry(w, h, r, depth) {
  const shape = new THREE.Shape();
  const hw = w / 2;
  const hh = h / 2;
  shape.moveTo(-hw + r, -hh);
  shape.lineTo(hw - r, -hh);
  shape.quadraticCurveTo(hw, -hh, hw, -hh + r);
  shape.lineTo(hw, hh - r);
  shape.quadraticCurveTo(hw, hh, hw - r, hh);
  shape.lineTo(-hw + r, hh);
  shape.quadraticCurveTo(-hw, hh, -hw, hh - r);
  shape.lineTo(-hw, -hh + r);
  shape.quadraticCurveTo(-hw, -hh, -hw + r, -hh);
  const geo = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false });
  geo.translate(0, 0, -depth / 2);
  return geo;
}

/** 道路標識（道路標識令準拠：規制323「最高速度50」＋補助505-A／警戒215「その他の危険」＋補助510） */
export function buildRoadSigns(mats) {
  const g = new THREE.Group();
  const ribGeo46 = new THREE.BoxGeometry(0.46, 0.028, 0.016);
  const ribGeo34 = new THREE.BoxGeometry(0.34, 0.026, 0.016);
  const clampGeo = new THREE.CylinderGeometry(0.038, 0.038, 0.028, 14);
  const capGeo = new THREE.CylinderGeometry(0.034, 0.034, 0.018, 14);
  const collarGeo = new THREE.CylinderGeometry(0.065, 0.075, 0.04, 14);
  const labelMat = new THREE.MeshStandardMaterial({ map: createInstallLabelTexture(), roughness: 0.8 });
  const addLabel = (sign, x, y) => {
    const label = new THREE.Mesh(new THREE.PlaneGeometry(0.1, 0.0625), labelMat);
    label.position.set(x, y, 0.040);
    label.rotation.y = Math.PI;
    sign.add(label);
  };

  // -------------------------------------------------------------------------
  // 標識1（左路側・手前）：規制標識「最高速度 50」(323・φ600mm)
  //                       ＋ 補助標識「始まり」(505-A・W400×H180mm)
  // -------------------------------------------------------------------------
  const sign1 = new THREE.Group();
  sign1.position.set(-1.48, 0.14, SIGN_SPEED_Z);
  const s1Pole = new THREE.Mesh(new THREE.CylinderGeometry(0.03025, 0.03025, 3.24, 16), mats.galvanized);
  s1Pole.position.y = 1.62;
  s1Pole.castShadow = true;
  const s1Cap = new THREE.Mesh(capGeo, mats.galvanized);
  s1Cap.position.y = 3.245;
  const s1Collar = new THREE.Mesh(collarGeo, mats.concrete);
  s1Collar.position.y = 0.02;

  const s1Back = new THREE.Mesh(
    new THREE.CylinderGeometry(0.30, 0.30, 0.006, 36).rotateX(Math.PI / 2),
    mats.galvanized
  );
  s1Back.position.set(0, 2.86, 0.046);
  const s1Face = new THREE.Mesh(
    new THREE.CircleGeometry(0.299, 36),
    new THREE.MeshStandardMaterial({ map: createSpeed50Texture(), roughness: 0.78, metalness: 0.0 })
  );
  s1Face.position.set(0, 2.86, 0.050);

  // 補助標識 505-A 標準1.0倍寸法：W400×H120mm
  const s1AuxBack = new THREE.Mesh(createRoundedPlateGeometry(0.40, 0.12, 0.015, 0.006), mats.galvanized);
  s1AuxBack.position.set(0, 2.45, 0.046);
  const s1AuxFace = new THREE.Mesh(
    new THREE.PlaneGeometry(0.40, 0.12),
    new THREE.MeshStandardMaterial({
      map: createAuxBegin505ATexture(),
      transparent: true,
      alphaTest: 0.45,
      roughness: 0.78,
      metalness: 0.0,
    })
  );
  s1AuxFace.position.set(0, 2.45, 0.050);

  [2.99, 2.73].forEach((cy) => {
    const rib = new THREE.Mesh(ribGeo46, mats.galvanized);
    rib.position.set(0, cy, 0.036);
    const clamp = new THREE.Mesh(clampGeo, mats.stainless);
    clamp.position.set(0, cy, 0);
    sign1.add(rib, clamp);
  });
  const s1AuxRib = new THREE.Mesh(ribGeo34, mats.galvanized);
  s1AuxRib.position.set(0, 2.45, 0.036);
  const s1AuxClamp = new THREE.Mesh(clampGeo, mats.stainless);
  s1AuxClamp.position.set(0, 2.45, 0);
  sign1.add(s1Pole, s1Cap, s1Collar, s1Back, s1Face, s1AuxBack, s1AuxFace, s1AuxRib, s1AuxClamp);
  addLabel(sign1, 0.14, 2.86);
  sign1.rotation.z = 0.012; // わずかに傾いた柱
  g.add(sign1);

  // -------------------------------------------------------------------------
  // 標識2（左路側・坑口手前）：警戒標識「その他の危険」(215・450mm角 45°回転)
  //                          ＋ 補助標識「注意事項」(510・W450×H200mm「トンネル内 点灯」)
  // ※日本の道路標識令に「トンネル」の警戒標識(211は車線数減少)は存在せず、
  //   法令・設置基準どおり「その他の危険(215)＋補助標識(510)」を左側路肩へ配置。
  // -------------------------------------------------------------------------
  const sign2 = new THREE.Group();
  sign2.position.set(-1.48, 0.14, SIGN_TUNNEL_Z);
  const s2Pole = new THREE.Mesh(new THREE.CylinderGeometry(0.03025, 0.03025, 3.24, 16), mats.galvanized);
  s2Pole.position.y = 1.62;
  s2Pole.castShadow = true;
  const s2Cap = new THREE.Mesh(capGeo, mats.galvanized);
  s2Cap.position.y = 3.245;
  const s2Collar = new THREE.Mesh(collarGeo, mats.concrete);
  s2Collar.position.y = 0.02;

  const s2Back = new THREE.Mesh(createRoundedPlateGeometry(0.45, 0.45, 0.04, 0.006), mats.galvanized);
  s2Back.rotation.z = Math.PI / 4;
  s2Back.position.set(0, 2.84, 0.044);
  const s2Face = new THREE.Mesh(
    new THREE.PlaneGeometry(0.656, 0.656),
    new THREE.MeshStandardMaterial({
      map: createWarningOtherDanger215Texture(),
      transparent: true,
      alphaTest: 0.45,
      roughness: 0.78,
      metalness: 0.0,
    })
  );
  s2Face.position.set(0, 2.84, 0.049);

  const s2AuxBack = new THREE.Mesh(createRoundedPlateGeometry(0.45, 0.20, 0.015, 0.006), mats.galvanized);
  s2AuxBack.position.set(0, 2.34, 0.044);
  const s2AuxFace = new THREE.Mesh(
    new THREE.PlaneGeometry(0.45, 0.20),
    new THREE.MeshStandardMaterial({
      map: createAuxCaution510Texture("トンネル内", "点灯"),
      transparent: true,
      alphaTest: 0.45,
      roughness: 0.78,
      metalness: 0.0,
    })
  );
  s2AuxFace.position.set(0, 2.34, 0.049);

  [2.96, 2.72, 2.34].forEach((cy) => {
    const rib = new THREE.Mesh(ribGeo34, mats.galvanized);
    rib.position.set(0, cy, 0.034);
    const clamp = new THREE.Mesh(clampGeo, mats.stainless);
    clamp.position.set(0, cy, 0);
    sign2.add(rib, clamp);
  });
  sign2.add(s2Pole, s2Cap, s2Collar, s2Back, s2Face, s2AuxBack, s2AuxFace);
  addLabel(sign2, 0.13, 2.34);
  sign2.rotation.z = -0.016;
  g.add(sign2);

  return g;
}
