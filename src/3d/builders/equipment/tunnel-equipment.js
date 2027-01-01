/**
 * 坑内と坑口の設備（消火栓、押ボタン通報装置、非常電話、誘導表示板、ジェットファン、照明）
 *
 * 付いた時期で古さを変える。1970年の開通時は灯とケーブルラックと開閉器箱、1981年の基準を受けた80年代前半は
 * 消火栓、通報装置、送風機、90年代は非常電話と誘導表示板（年代の割り振りは推定）。
 */

import * as THREE from "three";
import { NAARU_700, NAARU_800 } from "../../../data/sign-outlines-3d.js";
import { fillSignText } from "../../canvas-text.js";
import { weather } from "../weathering.js";
import { agePlate, drawRoundedRectPath } from "./sign-canvas.js";

/**
 * トンネル消火栓・消火器・押ボタン一体盤（道路トンネル非常用施設設置基準・消防法準拠）
 * 消防赤（マンセル7.5R 4/14相当）＋白帯・ピクト・押ボタン通報装置「P」
 */
function createHydrantCabinetTexture() {
  const w = 512;
  const h = 720;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d");

  // 消防赤焼付塗装（マンセル 7.5R 4/14 相当）
  ctx.fillStyle = "#c21d23";
  ctx.fillRect(0, 0, w, h);

  // 外枠ベゼル
  ctx.strokeStyle = "#6c1014";
  ctx.lineWidth = 10;
  ctx.strokeRect(8, 8, w - 16, h - 16);

  // 上部ヘッダー帯（白文字「消火栓」「消火器」）
  ctx.fillStyle = "#981419";
  ctx.fillRect(16, 18, w - 32, 96);
  ctx.fillStyle = "#f4f6f8";
  ctx.textAlign = "center";
  fillSignText(ctx, NAARU_800, 46, "消 火 栓", w * 0.30, 82);
  fillSignText(ctx, NAARU_700, 36, "消火器", w * 0.78, 80);

  // 左右扉分割ライン
  ctx.strokeStyle = "#4c0a0d";
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(w * 0.58, 18);
  ctx.lineTo(w * 0.58, h - 18);
  ctx.stroke();

  // 左側：消火栓ホース扉（操作手順白パネル＋消火栓ピクト）
  ctx.strokeStyle = "#7a1216";
  ctx.lineWidth = 4;
  ctx.strokeRect(28, 130, w * 0.58 - 44, h - 160);
  ctx.fillStyle = "#f4f6f8";
  ctx.fillRect(46, 156, w * 0.58 - 80, 170);
  ctx.fillStyle = "#c21d23";
  ctx.fillRect(46, 156, w * 0.58 - 80, 38);
  ctx.fillStyle = "#f4f6f8";
  fillSignText(ctx, NAARU_700, 20, "火災時の使い方", w * 0.29, 182);
  ctx.fillStyle = "#181a1c";
  ctx.textAlign = "left";
  fillSignText(ctx, NAARU_700, 16, "1. 扉を開けノズルを引出す", 56, 224);
  fillSignText(ctx, NAARU_700, 16, "2. バルブを開いて放水", 56, 256);
  fillSignText(ctx, NAARU_700, 16, "3. 押ボタンで自動通報", 56, 288);

  // 左下：消火栓ホースリール記号（白抜き）
  ctx.strokeStyle = "rgba(244,246,248,0.85)";
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.arc(w * 0.29, 490, 58, 0, Math.PI * 2);
  ctx.stroke();
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(w * 0.29, 490, 32, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = "#f4f6f8";
  ctx.fillRect(w * 0.29 + 34, 434, 44, 14);

  // 右上：消火器収納のぞき窓（ABC粉末消火器2本シルエット）
  ctx.fillStyle = "#202428";
  ctx.fillRect(w * 0.62, 140, w * 0.33, 250);
  ctx.strokeStyle = "#cfd4da";
  ctx.lineWidth = 5;
  ctx.strokeRect(w * 0.62, 140, w * 0.33, 250);
  [w * 0.70, w * 0.86].forEach((ex) => {
    ctx.fillStyle = "#d42428";
    ctx.fillRect(ex - 22, 215, 44, 155);
    ctx.fillStyle = "#f2e240";
    ctx.fillRect(ex - 16, 245, 32, 42);
    ctx.fillStyle = "#222";
    ctx.fillRect(ex - 10, 192, 20, 24);
  });

  // 右下：押ボタン式通報装置（P）区画
  ctx.fillStyle = "#eef1f4";
  ctx.fillRect(w * 0.62, 425, w * 0.33, 240);
  ctx.strokeStyle = "#1a1c20";
  ctx.lineWidth = 4;
  ctx.strokeRect(w * 0.62, 425, w * 0.33, 240);
  ctx.fillStyle = "#c21d23";
  ctx.textAlign = "center";
  fillSignText(ctx, NAARU_700, 24, "非常通報", w * 0.785, 462);
  ctx.fillStyle = "#181a1c";
  fillSignText(ctx, NAARU_700, 17, "強く押す", w * 0.785, 490);
  ctx.fillStyle = "#d61f26";
  ctx.beginPath();
  ctx.arc(w * 0.785, 570, 44, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#181a1c";
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.fillStyle = "#f4f6f8";
  fillSignText(ctx, NAARU_800, 34, "押", w * 0.785, 582);
  agePlate(ctx, w, h, { seed: 1983, fade: 0.14, grime: 0.9, rust: 0.8 });

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function createPortalPushButtonTexture() {
  const w = 256;
  const h = 400;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d");

  ctx.fillStyle = "#c21d23";
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = "#f4f6f8";
  ctx.lineWidth = 8;
  ctx.strokeRect(10, 10, w - 20, h - 20);

  ctx.fillStyle = "#f4f6f8";
  ctx.textAlign = "center";
  fillSignText(ctx, NAARU_800, 34, "非常時", w / 2, 70);
  fillSignText(ctx, NAARU_800, 32, "押ボタン", w / 2, 114);

  // 透明保護カバー＋赤丸ボタン
  ctx.fillStyle = "#eef1f4";
  ctx.fillRect(46, 148, w - 92, 170);
  ctx.fillStyle = "#d61f26";
  ctx.beginPath();
  ctx.arc(w / 2, 234, 50, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#181a1c";
  ctx.lineWidth = 5;
  ctx.stroke();
  ctx.fillStyle = "#f4f6f8";
  fillSignText(ctx, NAARU_800, 36, "押", w / 2, 247);

  ctx.fillStyle = "#f4f6f8";
  fillSignText(ctx, NAARU_700, 20, "火災・事故通報", w / 2, 360);
  agePlate(ctx, w, h, { seed: 1984, fade: 0.72, grime: 0.7, rust: 0.7 }); // 外にあるので日焼けが強い

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * 誘導表示板（道路トンネル非常用施設設置基準 W1200×H400mm・JIS Z 8210準拠）
 * - JIS安全緑地＋白枠
 * - JIS Z 8210 正規「非常口」ピクトグラム（開口部＋走る人シルエット）
 * - JIS規格45°山形矢印＋「出口」「EXIT」＋距離
 */
function createExitGuideSignTexture(distanceText, arrowRight = false) {
  const w = 512;
  const h = 172;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d");

  // JIS安全緑（マンセル 2.5G 4/10 相当）
  ctx.fillStyle = "#008a45";
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = "#f2fff6";
  ctx.lineWidth = 7;
  ctx.strokeRect(7, 7, w - 14, h - 14);

  // JIS Z 8210 非常口ピクト（白矩形内に緑ドア開口＋白の走る人）
  const px = arrowRight ? 380 : 24;
  ctx.fillStyle = "#f4fff8";
  ctx.fillRect(px, 24, 108, 124);
  ctx.fillStyle = "#008a45";
  ctx.fillRect(px + 22, 34, 64, 104);

  // 進行方向に合わせて走る人を左右反転
  ctx.save();
  ctx.translate(px + 54, 86);
  if (!arrowRight) ctx.scale(-1, 1);
  ctx.fillStyle = "#f4fff8";
  // 頭部
  ctx.beginPath();
  ctx.arc(8, -32, 9.5, 0, Math.PI * 2);
  ctx.fill();
  // 胴体・腕・脚（JIS Z 8210 幾何シルエット）
  ctx.strokeStyle = "#f4fff8";
  ctx.lineWidth = 10;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();
  // 胴体
  ctx.moveTo(4, -18);
  ctx.lineTo(-4, 10);
  // 前脚（右へ踏み出し）
  ctx.lineTo(14, 24);
  ctx.lineTo(12, 46);
  // 後脚（蹴り出し）
  ctx.moveTo(-4, 10);
  ctx.lineTo(-22, 34);
  ctx.lineTo(-30, 32);
  // 前腕
  ctx.moveTo(2, -12);
  ctx.lineTo(22, -6);
  ctx.lineTo(30, -14);
  // 後腕
  ctx.moveTo(2, -12);
  ctx.lineTo(-16, -8);
  ctx.lineTo(-24, 4);
  ctx.stroke();
  ctx.restore();

  // JIS Z 8210 正規矢印
  const arrowCx = arrowRight ? 326 : 184;
  ctx.save();
  ctx.translate(arrowCx, 86);
  if (!arrowRight) ctx.scale(-1, 1);
  ctx.fillStyle = "#f4fff8";
  ctx.beginPath();
  ctx.moveTo(-34, -12);
  ctx.lineTo(4, -12);
  ctx.lineTo(-10, -30);
  ctx.lineTo(10, -30);
  ctx.lineTo(36, 0);
  ctx.lineTo(10, 30);
  ctx.lineTo(-10, 30);
  ctx.lineTo(4, 12);
  ctx.lineTo(-34, 12);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // 2000年当時の国道トンネル誘導表示板（英語EXIT併記普及前：日本語「出 口」＋距離）
  const tx = arrowRight ? 156 : 356;
  ctx.fillStyle = "#f0faf2";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  fillSignText(ctx, NAARU_800, 46, "出  口", tx, 60);
  fillSignText(ctx, NAARU_800, 52, distanceText, tx, 124);

  // 蛍光灯内照ボックス上部の微細な排ガス煤汚れ（経年感）
  const dust = ctx.createLinearGradient(0, 0, 0, 44);
  dust.addColorStop(0, "rgba(16, 20, 16, 0.34)");
  dust.addColorStop(1, "rgba(16, 20, 16, 0.0)");
  ctx.fillStyle = dust;
  ctx.fillRect(0, 0, w, 44);
  agePlate(ctx, w, h, { seed: 1993, fade: 0.06, grime: 0.55 });

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/**
 * 非常電話表示灯（案内標識116の2・道路トンネル非常用施設設置基準準拠）
 * JIS安全緑地＋白枠＋正規受話器ピクトグラム＋「非常電話」「SOS」
 */
function createEmergencyPhoneHeaderTexture() {
  const w = 320;
  const h = 140;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d");

  ctx.fillStyle = "#008a45";
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = "#f2fff6";
  ctx.lineWidth = 6;
  ctx.strokeRect(7, 7, w - 14, h - 14);

  // 左側：JIS Z 8210 / 案内標識116の2 受話器ピクトグラム（白抜き）
  ctx.save();
  ctx.translate(64, 70);
  ctx.rotate(-0.62);
  ctx.fillStyle = "#f4fff8";
  // 受話器本体カーブ
  ctx.beginPath();
  ctx.arc(0, 0, 34, Math.PI * 0.72, Math.PI * 1.28, false);
  ctx.arc(0, 0, 20, Math.PI * 1.28, Math.PI * 0.72, true);
  ctx.closePath();
  ctx.fill();
  // 上下の送受話部
  drawRoundedRectPath(ctx, -26, -38, 22, 18, 6);
  ctx.fill();
  drawRoundedRectPath(ctx, -26, 20, 22, 18, 6);
  ctx.fill();
  ctx.restore();

  // 2000年当時の非常電話表示灯（SOS併記前：日本語「非常電話」＋受話器記号）
  ctx.fillStyle = "#effaf2";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  fillSignText(ctx, NAARU_800, 44, "非常電話", 206, 72);

  // 上縁の微細な排ガス煤汚れ
  const pdust = ctx.createLinearGradient(0, 0, 0, 34);
  pdust.addColorStop(0, "rgba(14, 18, 14, 0.30)");
  pdust.addColorStop(1, "rgba(14, 18, 14, 0.0)");
  ctx.fillStyle = pdust;
  ctx.fillRect(0, 0, w, 34);
  agePlate(ctx, w, h, { seed: 1991, fade: 0.08, grime: 0.6 });

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export function buildPortalPushButtonBox(x, y, z, mats, sosLampMat) {
  const g = new THREE.Group();
  g.position.set(x, y, z);

  const redSideMat = weather(new THREE.MeshStandardMaterial({ color: 0xb2504a, roughness: 0.7 }), "sooty");
  const faceMat = new THREE.MeshStandardMaterial({
    map: createPortalPushButtonTexture(),
    roughness: 0.72,
  });
  const box = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.54, 0.16), [
    redSideMat,
    redSideMat,
    redSideMat,
    redSideMat,
    faceMat,
    redSideMat,
  ]);
  box.castShadow = true;

  // 雨除けひさし
  const hood = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.025, 0.22), redSideMat);
  hood.position.set(0, 0.28, 0.02);

  // 上部ドーム型赤色位置表示灯＋保護ガードリング
  const lampBase = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.075, 0.045, 14), mats.darkMetal);
  lampBase.position.set(0, 0.315, 0.01);
  const lampDome = new THREE.Mesh(new THREE.SphereGeometry(0.060, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.65), sosLampMat);
  lampDome.position.set(0, 0.335, 0.01);
  const lampGuard = new THREE.Mesh(new THREE.TorusGeometry(0.068, 0.005, 6, 16).rotateX(Math.PI / 2), mats.stainless);
  lampGuard.position.set(0, 0.365, 0.01);

  // 壁面立ち上げ電線管
  const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 1.45, 8), mats.conduit);
  pipe.position.set(0, -0.96, -0.05);

  g.add(box, hood, lampBase, lampDome, lampGuard, pipe);
  return g;
}

export function buildTunnelHydrantCabinet(x, z, mats, sosLampMat) {
  // 左壁面設置（+X方向を向く）：W1,000 × H1,450 × D240mm
  const g = new THREE.Group();
  g.position.set(x, 0.26, z);

  if (!buildTunnelHydrantCabinet._mats) {
    buildTunnelHydrantCabinet._mats = {
      redMat: weather(new THREE.MeshStandardMaterial({ color: 0xa82a2a, roughness: 0.7 }), "sooty"),
      faceMat: new THREE.MeshStandardMaterial({
        map: createHydrantCabinetTexture(),
        roughness: 0.68,
      }),
    };
  }
  const { redMat, faceMat } = buildTunnelHydrantCabinet._mats;
  const box = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.45, 1.00), [
    faceMat, // +X（車道側正面）
    redMat,
    redMat,
    redMat,
    redMat,
    redMat,
  ]);
  box.position.y = 0.725;
  g.add(box);

  // 扉ハンドル（ステンレス）
  const handle = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.14, 0.024), mats.stainless);
  handle.position.set(0.13, 0.80, -0.04);
  g.add(handle);

  // 上部赤色位置表示灯（消火ポンプ連動点滅灯＋保護ガード）
  const lampBase = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.085, 0.05, 14), mats.darkMetal);
  lampBase.position.set(0.04, 1.475, 0);
  const lampDome = new THREE.Mesh(new THREE.SphereGeometry(0.068, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.65), sosLampMat);
  lampDome.position.set(0.04, 1.50, 0);
  g.add(lampBase, lampDome);

  return g;
}

export function buildTunnelEmergencyPhone(x, z, mats) {
  // 右壁面設置（-X方向を向く）：防音フード型非常電話ボックス（W560×H1150×D340mm）
  const g = new THREE.Group();
  g.position.set(x, 0.65, z);

  const hoodMat = weather(new THREE.MeshStandardMaterial({ color: 0xd6d2c2, roughness: 0.6 }), "film");
  const headerMat = new THREE.MeshStandardMaterial({
    map: createEmergencyPhoneHeaderTexture(),
    emissive: 0x0a5a2c,
    emissiveIntensity: 0.55,
    roughness: 0.30,
  });

  // 上部緑色「非常電話 SOS」照明ヘッダー
  const header = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.24, 0.56), [
    hoodMat,
    headerMat, // -X（車道側正面）
    hoodMat,
    hoodMat,
    hoodMat,
    hoodMat,
  ]);
  header.position.y = 1.02;

  // 防音フード本体（背面＋左右側板＋天板）
  const back = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.90, 0.56), hoodMat);
  back.position.set(0.15, 0.45, 0);
  const sideL = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.90, 0.03), hoodMat);
  sideL.position.set(0, 0.45, 0.265);
  const sideR = sideL.clone();
  sideR.position.z = -0.265;

  // 内部電話機本体（橙色ハンドセットユニット）
  const phoneUnit = new THREE.Mesh(
    new THREE.BoxGeometry(0.11, 0.32, 0.24),
    new THREE.MeshStandardMaterial({ color: 0xd86018, roughness: 0.38 })
  );
  phoneUnit.position.set(0.08, 0.48, 0);

  g.add(header, back, sideL, sideR, phoneUnit);
  return g;
}

export function buildTunnelExitGuideSign(x, y, z, distanceText, faceRight, mats) {
  // 国交省標準 誘導表示板（W1,200 × H400 × D90mm アルミ筐体＋内照式高輝度緑パネル）
  const g = new THREE.Group();
  g.position.set(x, y, z);

  const faceTex = createExitGuideSignTexture(distanceText, !faceRight);
  const faceMat = new THREE.MeshBasicMaterial({ map: faceTex, toneMapped: false });
  const housing = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.40, 1.20), [
    faceRight ? faceMat : mats.galvanized,
    faceRight ? mats.galvanized : faceMat,
    mats.galvanized,
    mats.galvanized,
    mats.galvanized,
    mats.galvanized,
  ]);
  g.add(housing);
  return g;
}

/** 換気設備（口径φ1030mm×全長3.6m ジェットファン＋消音器・動翼・安全ワイヤ） */
export function buildJetFan(x, y, z, casingMat, darkMat, galvMat, stainlessMat) {
  const g = new THREE.Group();
  g.position.set(x, y, z);

  const r = 0.515; // 口径 φ1,030mm
  const totalLen = 3.60;

  // 中央ファン本体ケーシング（1.20m）＋前後サイレンサー消音器（各1.20m）
  const centerBody = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 1.20, 28).rotateX(Math.PI / 2), casingMat);
  const silencerFront = new THREE.Mesh(new THREE.CylinderGeometry(r + 0.01, r + 0.01, 1.20, 28).rotateX(Math.PI / 2), casingMat);
  silencerFront.position.z = 1.20;
  const silencerRear = silencerFront.clone();
  silencerRear.position.z = -1.20;

  // 消音器フランジ締結リング（2箇所）
  const flangeGeo = new THREE.TorusGeometry(r + 0.02, 0.026, 8, 28);
  [-0.60, 0.60].forEach((fz) => {
    const fl = new THREE.Mesh(flangeGeo, galvMat);
    fl.position.z = fz;
    g.add(fl);
  });

  // 前後ベルマウス＆安全ワイヤーメッシュガード
  const lipGeo = new THREE.TorusGeometry(r + 0.015, 0.048, 10, 28);
  [-totalLen / 2, totalLen / 2].forEach((ez) => {
    const lip = new THREE.Mesh(lipGeo, galvMat);
    lip.position.z = ez;
    g.add(lip);
    // 防鳥・異物混入防止ワイヤーリング（同心円2重＋十字バー）
    [0.22, 0.38].forEach((mr) => {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(mr, 0.006, 6, 20), stainlessMat);
      ring.position.z = ez;
      g.add(ring);
    });
    for (let a = 0; a < 4; a++) {
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, r * 1.94, 6), stainlessMat);
      bar.rotation.z = (a * Math.PI) / 4;
      bar.position.z = ez;
      g.add(bar);
    }
  });

  // 内部ボア・ノーズコーン＋動翼ブレード8枚
  const bore = new THREE.Mesh(new THREE.CylinderGeometry(r - 0.055, r - 0.055, totalLen + 0.04, 24).rotateX(Math.PI / 2), darkMat);
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 1.30, 16).rotateX(Math.PI / 2), darkMat);
  const noseFront = new THREE.Mesh(new THREE.SphereGeometry(0.17, 14, 10), darkMat);
  noseFront.scale.set(1, 1, 1.4);
  noseFront.position.z = 0.65;
  const noseRear = noseFront.clone();
  noseRear.position.z = -0.65;
  for (let b = 0; b < 8; b++) {
    const ang = (b / 8) * Math.PI * 2;
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.30, 0.14), galvMat);
    blade.position.set(Math.cos(ang) * 0.30, Math.sin(ang) * 0.30, 0.0);
    blade.rotation.z = ang + Math.PI / 2;
    blade.rotation.y = 0.42;
    g.add(blade);
  }

  // 防振スプリング付き天井吊り金具（前後2組）＋対角4本の落下防止ワイヤーロープ
  const strutGeo = new THREE.BoxGeometry(0.065, 0.62, 0.085);
  const springGeo = new THREE.CylinderGeometry(0.042, 0.042, 0.12, 10);
  const anchorPlateGeo = new THREE.BoxGeometry(0.24, 0.025, 0.24);
  [-0.95, 0.95].forEach((sz) => {
    [-0.30, 0.30].forEach((sx) => {
      const strut = new THREE.Mesh(strutGeo, galvMat);
      strut.position.set(sx, 0.68, sz);
      const spring = new THREE.Mesh(springGeo, darkMat);
      spring.position.set(sx, 0.56, sz);
      const plate = new THREE.Mesh(anchorPlateGeo, galvMat);
      plate.position.set(sx, 0.98, sz);
      g.add(strut, spring, plate);
    });
  });

  // 落下防止ワイヤーロープ（安全ワイヤ4本：ケーシング上部→天井アンカーへ斜め張り）
  [[-0.36, 1.35], [0.36, 1.35], [-0.36, -1.35], [0.36, -1.35]].forEach(([wx, wz]) => {
    const p0 = new THREE.Vector3(wx, 0.38, wz * 0.82);
    const p1 = new THREE.Vector3(wx * 1.45, 0.98, wz);
    const wireLen = p0.distanceTo(p1);
    const wire = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, wireLen, 6), galvMat);
    wire.position.copy(p0).add(p1).multiplyScalar(0.5);
    wire.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), p1.clone().sub(p0).normalize());
    g.add(wire);
  });

  // 側面電源端子箱と、後から付けた電線管。壁のケーブルラックまで、たるませて渡す
  const termBox = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.20, 0.24), darkMat);
  const out = Math.sign(x) || 1;
  termBox.position.set(out * (r + 0.05), 0.04, 0);
  g.add(termBox);
  [[-0.05, 0.22], [0.05, 0.30]].forEach(([dz, sag]) => {
    const cable = new THREE.CatmullRomCurve3([
      new THREE.Vector3(out * (r + 0.10), 0.0, dz),
      new THREE.Vector3(out * (r + 0.34), -sag, dz * 2.2),
      new THREE.Vector3(out * (r + 0.66), -0.02, dz * 3),
      new THREE.Vector3(out * (2.78 - Math.abs(x)), 5.66 - y, dz * 4),
    ]);
    g.add(new THREE.Mesh(new THREE.TubeGeometry(cable, 18, 0.016, 6), darkMat));
  });

  g.add(centerBody, silencerFront, silencerRear, bore, hub, noseFront, noseRear);
  return g;
}

/** 開通のときから残る開閉器箱。塗装が浮いて錆び、今は使われていない（形と位置は推定）。右の壁に付く */
export function buildOldSwitchBox(x, z, mats) {
  const g = new THREE.Group();
  g.position.set(x, 1.5, z);
  const paint = weather(new THREE.MeshStandardMaterial({ color: 0x7c8a78, roughness: 0.75 }), "galvanized");
  const box = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.58, 0.42), paint);
  const lid = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.54, 0.38), paint);
  lid.position.x = -0.09;
  const hood = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.014, 0.46), paint);
  hood.position.set(-0.02, 0.297, 0);
  const latch = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.08, 0.03), mats.stainless);
  latch.position.set(-0.105, 0, -0.15);
  g.add(box, lid, hood, latch);
  [-0.17, 0.17].forEach((dy) => {
    const hinge = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.07, 8), mats.stainless);
    hinge.position.set(-0.098, dy, 0.195);
    g.add(hinge);
  });
  // 切り離された管が、途中まで残っている
  const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.017, 0.62, 8), mats.galvanized);
  pipe.position.set(0.02, 0.60, 0.08);
  g.add(pipe);
  return g;
}

/**
 * ケーブルラックと、ブラケット付きのナトリウム灯具
 * @param {number} tunnelLen 灯具まで作り込む区間の長さ
 * @param {number} boreLen ケーブルラックを通す長さ
 * @param {Record<"bright" | "dim" | "dying" | "dead", THREE.Material>} lampMats 灯の具合ごとの、光る覆いの材質
 */
export function buildCableRackAndLighting(portalGroup, tunnelLen, boreLen, mats, lampMats) {
  // 左右ハンチ部 亜鉛メッキ鋼製ケーブルラック（親桁2本＋0.6m間隔子桁）
  const rackRailGeo = new THREE.BoxGeometry(0.022, 0.055, boreLen - 0.8);
  const rackRungGeo = new THREE.BoxGeometry(0.24, 0.014, 0.024);
  [-1, 1].forEach((side) => {
    const cx = side * 2.78;
    const cy = 5.66;
    const r1 = new THREE.Mesh(rackRailGeo, mats.galvanized);
    r1.position.set(cx - 0.11, cy, -boreLen / 2);
    const r2 = new THREE.Mesh(rackRailGeo, mats.galvanized);
    r2.position.set(cx + 0.11, cy, -boreLen / 2);
    portalGroup.add(r1, r2);
    for (let z = -1.0; z >= -tunnelLen + 1.0; z -= 1.2) {
      const rung = new THREE.Mesh(rackRungGeo, mats.galvanized);
      rung.position.set(cx, cy - 0.02, z);
      portalGroup.add(rung);
    }
  });

  // 1970〜2000年 低圧ナトリウムランプ（SOX）トンネル照明灯具
  // 長尺アルミ防湿筐体（1.38m）＋かまぼこ型プリズム拡散グローブ（単色に近い深いオレンジ光）
  const lpsHousingMat = weather(new THREE.MeshStandardMaterial({ color: 0x767c80, roughness: 0.6, metalness: 0.4 }), "sooty");
  const fixtureBodyGeo = new THREE.BoxGeometry(0.26, 0.11, 1.38);
  const fixtureRimGeo = new THREE.BoxGeometry(0.28, 0.024, 1.41);
  // 半円筒かまぼこ型ディフューザーグローブ（低圧ナトリウム管のシルエット）
  const fixtureGlobeGeo = new THREE.CylinderGeometry(0.095, 0.095, 1.28, 12, 1, false, 0, Math.PI).rotateX(Math.PI / 2);
  const endCapGeo = new THREE.BoxGeometry(0.26, 0.14, 0.045);
  const bracketGeo = new THREE.BoxGeometry(0.04, 0.24, 0.06);
  // 入口は、外の明るさに目を慣らすために灯を密に並べ、奥へ行くほど間を空ける
  const lampZs = [-1.5, -3.1, -4.7, -6.3, -7.9, -9.6, -11.5, -13.8, -16.6, -20.2, -24.6];
  // 左右それぞれ、手前から数えた灯の具合（書いていないものは普通）
  const worn = { "-1": { 3: "dim", 6: "dead", 9: "dim" }, 1: { 1: "dim", 4: "dying", 8: "dead", 10: "dim" } };

  lampZs.forEach((lz, i) => {
    [-2.45, 2.45].forEach((lx) => {
      const unit = new THREE.Group();
      unit.position.set(lx, 5.86, lz);
      unit.rotation.z = lx < 0 ? 0.36 : -0.36;

      const body = new THREE.Mesh(fixtureBodyGeo, lpsHousingMat);
      const rim = new THREE.Mesh(fixtureRimGeo, mats.galvanized);
      rim.position.y = -0.052;
      const globe = new THREE.Mesh(fixtureGlobeGeo, lampMats[worn[Math.sign(lx)][i] ?? "bright"]);
      globe.rotation.z = Math.PI;
      globe.position.y = -0.056;
      const capF = new THREE.Mesh(endCapGeo, mats.darkMetal);
      capF.position.set(0, -0.01, 0.69);
      const capB = capF.clone();
      capB.position.z = -0.69;

      [-0.48, 0.48].forEach((bz) => {
        const brk = new THREE.Mesh(bracketGeo, mats.galvanized);
        brk.position.set(0, 0.14, bz);
        unit.add(brk);
      });

      unit.add(body, rim, globe, capF, capB);
      portalGroup.add(unit);
    });
  });
}
