/**
 * 道路付属設備・トンネル非常用設備・換気照明設備ビルダー（法令・国交省・日本道路協会・JIS標準仕様準拠）
 * - 防護柵（ガードレール Gr-B-2E：φ114.3mm支柱・4m定尺8本ボルト継手・袖ビーム・φ100mmデリネーター）
 * - 道路標識（道路標識令別表第二準拠：規制323「最高速度50」φ600mm＋補助505-A「始まり」／警戒215「その他の危険」450mm角＋補助510「トンネル内点灯」）
 * - 道路照明灯（鋼製テーパーポール TS8B-S準拠：H=8m・φ165→85mm・点検口ハンドホール・アンカーベース・放熱フィンLED灯具）
 * - 路側制御盤（国交省標準 自立型ローカル制御盤 W640×H1400×D400mm・片流れ屋根・ガラリ・平面ハンドル・銘板・電線管）
 * - トンネル非常用設備（道路トンネル非常用施設設置基準・JIS Z 8210準拠：消火栓一体盤 / 非常電話116の2 / W1200×H400mm誘導表示板 / 坑口押ボタン）
 * - 路面標示（標識令別表第六・警察庁『交通規制基準』準拠：規制105「50」橙色、法定外「速度落せ」手前→奥縦1列・縦3倍原則、破線型減速マーク30×45cm）
 */

import * as THREE from "three";
import { SIGN_FONTS } from "../constants.js";

// ============================================================================
// 1. 法令・JIS準拠 標識・設備用 高精細 Canvas テクスチャ群
// ============================================================================

function applySignAging(ctx, w, h, strength = 1.0) {
  // 10〜15年経過した封入レンズ型標識の軽微な雨だれ・外縁くすみ
  const topGrime = ctx.createLinearGradient(0, 0, 0, h * 0.22);
  topGrime.addColorStop(0, `rgba(40, 38, 34, ${0.14 * strength})`);
  topGrime.addColorStop(1, "rgba(40, 38, 34, 0.0)");
  ctx.fillStyle = topGrime;
  ctx.fillRect(0, 0, w, h * 0.22);
}

function drawRoundedRectPath(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

/**
 * 規制標識「最高速度（323）」φ600mm（道路標識令 別表第二準拠）
 * - 外径600mm、外周白縁10mm、赤環幅60mm（内径460mm）
 * - 色彩：赤(マンセル7.5R 4/14 → #c0141a)、青数字(マンセル7.5PB 2.5/10 → #0a2a6b)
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
  ctx.strokeStyle = "#c0141a";
  ctx.lineWidth = 60 * mm;
  ctx.beginPath();
  ctx.arc(s / 2, s / 2, 260 * mm, 0, Math.PI * 2);
  ctx.stroke();

  // 正規ベクター数字「50」（中心基準・mm単位）
  ctx.save();
  ctx.translate(s / 2, s / 2);
  ctx.scale(mm, mm);
  ctx.fillStyle = "#0a2a6b";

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
  applySignAging(ctx, s, s, 0.9);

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

  // 標識令 505-A 赤色右向き矢印（マンセル7.5R 4/14）
  const cy = h / 2;
  ctx.fillStyle = "#c0141a";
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
  ctx.font = `800 76px ${SIGN_FONTS.naaru}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(line1, w / 2, h * 0.34);
  ctx.fillText(line2, w / 2, h * 0.71);
  applySignAging(ctx, w, h, 0.85);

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

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function createControlCabinetFaceTexture() {
  const w = 384;
  const h = 768;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d");

  // 5Y7/1 国交省標準塗装色（屋外盤ライトグレーベージュ）
  ctx.fillStyle = "#c2c1b8";
  ctx.fillRect(0, 0, w, h);

  // 扉のパッキン溝・外枠ライン
  ctx.strokeStyle = "#525450";
  ctx.lineWidth = 6;
  ctx.strokeRect(18, 22, w - 36, h - 44);
  ctx.strokeStyle = "rgba(255,255,255,0.45)";
  ctx.lineWidth = 2;
  ctx.strokeRect(23, 27, w - 46, h - 54);

  // 上部 銘板（「トンネル警報表示板 制御盤」）
  ctx.fillStyle = "#1c222a";
  ctx.fillRect(68, 76, w - 136, 62);
  ctx.strokeStyle = "#d8dce0";
  ctx.lineWidth = 2;
  ctx.strokeRect(72, 80, w - 144, 54);
  ctx.fillStyle = "#eef2f6";
  ctx.textAlign = "center";
  ctx.font = `700 17px ${SIGN_FONTS.gona}`;
  ctx.fillText("建設省 関東地方建設局", w / 2, 95);
  ctx.font = `700 19px ${SIGN_FONTS.gona}`;
  ctx.fillText("警報表示板 ローカル制御盤", w / 2, 122);

  // 中段 警告ステッカー（JIS Z 9101安全黄黒「高圧危険」）
  ctx.fillStyle = "#f0b400";
  ctx.fillRect(104, 168, w - 208, 42);
  ctx.strokeStyle = "#181a1c";
  ctx.lineWidth = 3;
  ctx.strokeRect(104, 168, w - 208, 42);
  ctx.fillStyle = "#181a1c";
  ctx.font = `700 20px ${SIGN_FONTS.naaru}`;
  ctx.fillText("⚡ 通電中 危険", w / 2, 196);

  // 下部 鎧戸ルーバー換気口（ガラリ）
  ctx.fillStyle = "#8a8a82";
  ctx.fillRect(58, 550, w - 116, 132);
  for (let y = 562; y < 674; y += 16) {
    ctx.fillStyle = "#2c2e2c";
    ctx.fillRect(68, y, w - 136, 7);
    ctx.fillStyle = "#d4d4cc";
    ctx.fillRect(68, y + 7, w - 136, 5);
  }

  // 国土交通省 管理番号プレート
  ctx.fillStyle = "#e4e6e8";
  ctx.fillRect(118, 700, w - 236, 26);
  ctx.fillStyle = "#222830";
  ctx.font = `700 13px ${SIGN_FONTS.specMono}`;
  ctx.fillText("MOC-TIB-LC01", w / 2, 718);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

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
  ctx.font = `800 46px ${SIGN_FONTS.naaru}`;
  ctx.fillText("消 火 栓", w * 0.30, 82);
  ctx.font = `700 36px ${SIGN_FONTS.naaru}`;
  ctx.fillText("消火器", w * 0.78, 80);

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
  ctx.font = `700 20px ${SIGN_FONTS.naaru}`;
  ctx.fillText("火災時の使い方", w * 0.29, 182);
  ctx.fillStyle = "#181a1c";
  ctx.font = `700 16px ${SIGN_FONTS.naaru}`;
  ctx.textAlign = "left";
  ctx.fillText("1. 扉を開けノズルを引出す", 56, 224);
  ctx.fillText("2. バルブを開いて放水", 56, 256);
  ctx.fillText("3. 押ボタンで自動通報", 56, 288);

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
  ctx.font = `700 24px ${SIGN_FONTS.naaru}`;
  ctx.fillText("非常通報", w * 0.785, 462);
  ctx.fillStyle = "#181a1c";
  ctx.font = `700 17px ${SIGN_FONTS.naaru}`;
  ctx.fillText("強く押す", w * 0.785, 490);
  ctx.fillStyle = "#d61f26";
  ctx.beginPath();
  ctx.arc(w * 0.785, 570, 44, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#181a1c";
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.fillStyle = "#f4f6f8";
  ctx.font = `800 34px ${SIGN_FONTS.naaru}`;
  ctx.fillText("押", w * 0.785, 582);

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
  ctx.font = `800 34px ${SIGN_FONTS.naaru}`;
  ctx.fillText("非常時", w / 2, 70);
  ctx.font = `800 32px ${SIGN_FONTS.naaru}`;
  ctx.fillText("押ボタン", w / 2, 114);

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
  ctx.font = `800 36px ${SIGN_FONTS.naaru}`;
  ctx.fillText("押", w / 2, 247);

  ctx.fillStyle = "#f4f6f8";
  ctx.font = `700 20px ${SIGN_FONTS.naaru}`;
  ctx.fillText("火災・事故通報", w / 2, 360);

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
  ctx.font = `800 46px ${SIGN_FONTS.naaru}`;
  ctx.fillText("出  口", tx, 60);
  ctx.font = `800 52px ${SIGN_FONTS.naaru}`;
  ctx.fillText(distanceText, tx, 124);

  // 蛍光灯内照ボックス上部の微細な排ガス煤汚れ（経年感）
  const dust = ctx.createLinearGradient(0, 0, 0, 44);
  dust.addColorStop(0, "rgba(16, 20, 16, 0.34)");
  dust.addColorStop(1, "rgba(16, 20, 16, 0.0)");
  ctx.fillStyle = dust;
  ctx.fillRect(0, 0, w, 44);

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
  ctx.font = `800 44px ${SIGN_FONTS.naaru}`;
  ctx.fillText("非常電話", 206, 72);

  // 上縁の微細な排ガス煤汚れ
  const pdust = ctx.createLinearGradient(0, 0, 0, 34);
  pdust.addColorStop(0, "rgba(14, 18, 14, 0.30)");
  pdust.addColorStop(1, "rgba(14, 18, 14, 0.0)");
  ctx.fillStyle = pdust;
  ctx.fillRect(0, 0, w, 34);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

// ============================================================================
// 2. 防護柵（ガードレール Gr-B-2E 準拠：φ114.3mm支柱・4m定尺スプライス・袖ビーム）
// ============================================================================

export function buildWBeamGuardrailRun(xPos, zStart, zEnd, faceDir, railMat, postMat, delinMat) {
  const g = new THREE.Group();
  const minZ = Math.min(zStart, zEnd);
  const maxZ = Math.max(zStart, zEnd);
  const len = maxZ - minZ;
  const zMid = (minZ + maxZ) / 2;

  // W型波型断面プロファイル（高さ350mm・奥行83mm・板厚4mm、常にCCW巻き＋右側はY軸180°回転）
  const profile = new THREE.Shape();
  const pts = [
    [0.0, -0.175],
    [0.080, -0.138],
    [0.080, -0.058],
    [0.014, 0.0],
    [0.080, 0.058],
    [0.080, 0.138],
    [0.0, 0.175],
    [-0.008, 0.175],
    [0.070, 0.134],
    [0.070, 0.062],
    [0.004, 0.0],
    [0.070, -0.062],
    [0.070, -0.134],
    [-0.008, -0.175],
  ];
  profile.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) profile.lineTo(pts[i][0], pts[i][1]);
  profile.closePath();

  const beamGeo = new THREE.ExtrudeGeometry(profile, { depth: len, bevelEnabled: false });
  beamGeo.translate(0, 0, -len / 2);
  const beam = new THREE.Mesh(beamGeo, railMat);
  beam.position.set(xPos + faceDir * 0.055, 0.62, zMid);
  if (faceDir < 0) beam.rotation.y = Math.PI;
  beam.castShadow = true;
  beam.receiveShadow = true;
  g.add(beam);

  // 標準袖ビーム端末（路肩外側へ R=200mm で緩やかに巻き込む曲線エンドピース）
  const sleeveCurve = new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(-faceDir * 0.04, 0, 0.22),
    new THREE.Vector3(-faceDir * 0.16, 0, 0.34)
  );
  [minZ, maxZ].forEach((ez, ei) => {
    const dirZ = ei === 0 ? -1 : 1;
    const endSleeve = new THREE.Group();
    const segs = 4;
    for (let s = 0; s < segs; s++) {
      const p0 = sleeveCurve.getPoint(s / segs);
      const p1 = sleeveCurve.getPoint((s + 1) / segs);
      const segLen = p0.distanceTo(p1);
      const plate = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.34, segLen + 0.01), railMat);
      plate.position.set((p0.x + p1.x) / 2, 0, ((p0.z + p1.z) / 2) * dirZ);
      plate.rotation.y = Math.atan2(p1.x - p0.x, (p1.z - p0.z) * dirZ);
      endSleeve.add(plate);
    }
    const endRoll = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.345, 12), railMat);
    endRoll.position.set(-faceDir * 0.17, 0, 0.35 * dirZ);
    endSleeve.add(endRoll);
    endSleeve.position.set(xPos + faceDir * 0.085, 0.62, ez);
    g.add(endSleeve);
  });

  // Gr-B-2E 鋼管支柱（外径φ114.3mm、2m間隔）＋根元カラー＋ブラケット＋4m定尺8本ボルトスプライス＋φ100mmデリネーター
  const postGeo = new THREE.CylinderGeometry(0.057, 0.057, 0.78, 14);
  const capGeo = new THREE.CylinderGeometry(0.062, 0.062, 0.018, 14);
  const collarGeo = new THREE.CylinderGeometry(0.072, 0.078, 0.03, 14);
  const bracketGeo = new THREE.BoxGeometry(0.075, 0.28, 0.095);
  const boltGeo = new THREE.SphereGeometry(0.011, 8, 6);
  const delinStemGeo = new THREE.CylinderGeometry(0.012, 0.012, 0.11, 8);
  const delinHousingGeo = new THREE.CylinderGeometry(0.055, 0.055, 0.022, 18).rotateX(Math.PI / 2);
  const delinReflectGeo = new THREE.CylinderGeometry(0.048, 0.048, 0.026, 18).rotateX(Math.PI / 2);

  let idx = 0;
  for (let z = minZ + 0.5; z <= maxZ - 0.3; z += 2.0) {
    const post = new THREE.Mesh(postGeo, postMat);
    post.position.set(xPos, 0.53, z); // 歩道面 y=0.14 から天端 y=0.92
    post.castShadow = true;
    const cap = new THREE.Mesh(capGeo, postMat);
    cap.position.set(xPos, 0.925, z);
    const collar = new THREE.Mesh(collarGeo, postMat);
    collar.position.set(xPos, 0.155, z);
    const brk = new THREE.Mesh(bracketGeo, postMat);
    brk.position.set(xPos + faceDir * 0.042, 0.62, z);
    // 支柱ブラケット締結ボルト（中央溝）
    const midBolt = new THREE.Mesh(boltGeo, postMat);
    midBolt.position.set(xPos + faceDir * 0.074, 0.62, z);
    g.add(post, cap, collar, brk, midBolt);

    // 4m定尺ごとのビーム重ね継手（8本丸頭ボルト）
    if (idx > 0 && idx % 2 === 0) {
      [-0.045, 0.045].forEach((dz) => {
        [-0.125, -0.048, 0.048, 0.125].forEach((dy) => {
          const sb = new THREE.Mesh(boltGeo, postMat);
          sb.position.set(xPos + faceDir * 0.136, 0.62 + dy, z + dz);
          g.add(sb);
        });
      });
    }

    // φ100mm 視線誘導標（デリネーター：6m間隔・白枠ハウジング＋反射体）
    if (idx % 3 === 0) {
      const stem = new THREE.Mesh(delinStemGeo, postMat);
      stem.position.set(xPos, 0.97, z);
      const housing = new THREE.Mesh(delinHousingGeo, railMat);
      housing.position.set(xPos + faceDir * 0.008, 1.03, z);
      const disc = new THREE.Mesh(delinReflectGeo, delinMat);
      disc.position.set(xPos + faceDir * 0.012, 1.03, z);
      g.add(stem, housing, disc);
    }
    idx++;
  }

  return g;
}

// ============================================================================
// 3. 道路標識（道路標識令準拠：規制323「最高速度50」＋補助505-A／警戒215「その他の危険」＋補助510）
// ============================================================================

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

export function buildRoadSigns(mats) {
  const g = new THREE.Group();
  const ribGeo46 = new THREE.BoxGeometry(0.46, 0.028, 0.016);
  const ribGeo34 = new THREE.BoxGeometry(0.34, 0.026, 0.016);
  const clampGeo = new THREE.CylinderGeometry(0.038, 0.038, 0.028, 14);
  const capGeo = new THREE.CylinderGeometry(0.034, 0.034, 0.018, 14);
  const collarGeo = new THREE.CylinderGeometry(0.065, 0.075, 0.04, 14);

  // -------------------------------------------------------------------------
  // 標識1（左路側・手前）：規制標識「最高速度 50」(323・φ600mm)
  //                       ＋ 補助標識「始まり」(505-A・W400×H180mm)
  // -------------------------------------------------------------------------
  const sign1 = new THREE.Group();
  sign1.position.set(-1.48, 0.14, 6.8);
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
    new THREE.MeshStandardMaterial({ map: createSpeed50Texture(), roughness: 0.42, metalness: 0.04 })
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
      roughness: 0.42,
      metalness: 0.04,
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
  g.add(sign1);

  // -------------------------------------------------------------------------
  // 標識2（左路側・坑口手前）：警戒標識「その他の危険」(215・450mm角 45°回転)
  //                          ＋ 補助標識「注意事項」(510・W450×H200mm「トンネル内 点灯」)
  // ※日本の道路標識令に「トンネル」の警戒標識(211は車線数減少)は存在せず、
  //   法令・設置基準どおり「その他の危険(215)＋補助標識(510)」を左側路肩へ配置。
  // -------------------------------------------------------------------------
  const sign2 = new THREE.Group();
  sign2.position.set(-1.48, 0.14, -4.8);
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
      roughness: 0.42,
      metalness: 0.04,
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
      roughness: 0.42,
      metalness: 0.04,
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
  g.add(sign2);

  return g;
}

// ============================================================================
// 4. 道路照明灯（鋼製テーパーポール TS8B-S 準拠：H=8.0m・φ165→85mm・ハンドホール）
// ============================================================================

export function buildStreetLamp(x, z, armDirX, poleMat, darkMat, stainlessMat, lensMat) {
  const g = new THREE.Group();
  g.position.set(x, 0.14, z);

  // 露出型ベースプレート（320×320×22mm）＋アンカーボルト4本＋補強ガセット4枚
  const flangeBase = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.024, 0.32), poleMat);
  flangeBase.position.y = 0.012;
  g.add(flangeBase);

  const boltGeo = new THREE.CylinderGeometry(0.014, 0.014, 0.048, 6);
  [[-0.115, -0.115], [0.115, -0.115], [-0.115, 0.115], [0.115, 0.115]].forEach(([bx, bz]) => {
    const ab = new THREE.Mesh(boltGeo, stainlessMat);
    ab.position.set(bx, 0.036, bz);
    g.add(ab);
  });
  for (let i = 0; i < 4; i++) {
    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.13, 0.065), poleMat);
    const ang = (i * Math.PI) / 2;
    rib.position.set(Math.sin(ang) * 0.095, 0.088, Math.cos(ang) * 0.095);
    rib.rotation.y = ang;
    g.add(rib);
  }

  // テーパー鋼管主柱（TS8B-S：地際径φ165mm → 先端径φ85mm、地上高H=8.0m）
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.0425, 0.0825, 7.65, 18), poleMat);
  pole.position.y = 3.845;
  pole.castShadow = true;
  g.add(pole);

  // 安定器・端子点検口（ハンドホール：地上高0.90m・蓋板＋上下ボルト2本）
  const handhole = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.26, 0.024), darkMat);
  handhole.position.set(0, 0.92, 0.072);
  const hhLid = new THREE.Mesh(new THREE.BoxGeometry(0.088, 0.244, 0.012), poleMat);
  hhLid.position.set(0, 0.92, 0.082);
  const hhBolt1 = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.016, 6).rotateX(Math.PI / 2), stainlessMat);
  hhBolt1.position.set(0, 1.01, 0.089);
  const hhBolt2 = hhBolt1.clone();
  hhBolt2.position.y = 0.83;
  g.add(handhole, hhLid, hhBolt1, hhBolt2);

  // 曲線ブラケットアーム（出幅 2,100mm）
  const armCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 7.62, 0),
    new THREE.Vector3(armDirX * 0.42, 8.06, 0),
    new THREE.Vector3(armDirX * 1.42, 8.22, 0),
    new THREE.Vector3(armDirX * 2.10, 8.20, 0),
  ]);
  const arm = new THREE.Mesh(new THREE.TubeGeometry(armCurve, 22, 0.034, 12, false), poleMat);
  arm.castShadow = true;
  g.add(arm);

  // 2000年時代 コブラヘッド型道路灯具（アルミダイキャスト流線フード＋安定器後部＋凸面プリズムガラスグローブ・高圧ナトリウム灯）
  const cobraHoodMat = new THREE.MeshStandardMaterial({ color: 0xa6acb2, roughness: 0.46, metalness: 0.52 });
  // 後部ネック（ポールアーム接続部＋安定器収容部）
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.095, 0.30, 12).rotateZ(Math.PI / 2), cobraHoodMat);
  neck.scale.set(1.0, 0.78, 1.05);
  neck.position.set(armDirX * 2.16, 8.21, 0);
  // コブラヘッド本体ドーム（丸みを帯びた流線形アルミ鋳造笠）
  const cobraBody = new THREE.Mesh(new THREE.SphereGeometry(0.24, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.54), cobraHoodMat);
  cobraBody.scale.set(1.75, 0.72, 0.92);
  cobraBody.position.set(armDirX * 2.48, 8.18, 0);
  // 下部アルミ固定リム（ラッチ金具付き枠）
  const rimRing = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.21, 0.032, 18), darkMat);
  rimRing.scale.set(1.68, 1.0, 0.88);
  rimRing.position.set(armDirX * 2.48, 8.17, 0);
  // 凸面プリズムガラスグローブ（高圧ナトリウム灯・黄金オレンジ発光）
  const globe = new THREE.Mesh(
    new THREE.SphereGeometry(0.20, 16, 10, 0, Math.PI * 2, Math.PI * 0.48, Math.PI * 0.52),
    lensMat
  );
  globe.scale.set(1.56, 0.58, 0.80);
  globe.position.set(armDirX * 2.48, 8.165, 0);
  g.add(neck, cobraBody, rimRing, globe);

  // 高圧ナトリウムランプ（HPS・約2100K 黄金オレンジ光）
  const light = new THREE.PointLight(0xffa434, 0.0, 18.0, 1.75);
  light.position.set(armDirX * 2.30, 7.85, 0);
  g.add(light);

  return { group: g, light };
}

// ============================================================================
// 5. 路側制御盤（国交省標準 自立型ローカル制御盤 W640×H1400×D400mm）
// ============================================================================

export function buildLocalControlCabinet(mats) {
  const g = new THREE.Group();
  // 左歩道（x∈[-2.52,-0.96]）、TIB基礎（z∈[-0.30,+0.30]）とガードレール端（z=-1.80）の間に配置
  g.position.set(-2.05, 0.14, -1.05);

  // コンクリート基礎台座（W780×H240×D520mm）＋アンカーボルト4本
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.24, 0.52), mats.concrete);
  plinth.position.y = 0.12;
  plinth.castShadow = true;
  plinth.receiveShadow = true;
  g.add(plinth);

  const anchorGeo = new THREE.CylinderGeometry(0.012, 0.012, 0.04, 6);
  [[-0.30, -0.18], [0.30, -0.18], [-0.30, 0.18], [0.30, 0.18]].forEach(([ax, az]) => {
    const ab = new THREE.Mesh(anchorGeo, mats.stainless);
    ab.position.set(ax, 0.26, az);
    g.add(ab);
  });

  // 盤本体（W640×H1380×D400mm、正面は銘板・ガラリ付き高精細テクスチャ）
  const bodySideMat = new THREE.MeshStandardMaterial({ color: 0xc0bfb6, roughness: 0.56, metalness: 0.22 });
  const bodyFaceMat = new THREE.MeshStandardMaterial({
    map: createControlCabinetFaceTexture(),
    roughness: 0.52,
    metalness: 0.20,
  });
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.64, 1.38, 0.40), [
    bodySideMat,
    bodySideMat,
    bodySideMat,
    bodySideMat,
    bodyFaceMat,
    bodySideMat,
  ]);
  body.position.y = 0.24 + 0.69;
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  // 片流れ水切り屋根（ひさし・前傾き）
  const roof = new THREE.Mesh(new THREE.BoxGeometry(0.70, 0.045, 0.48), mats.flange);
  roof.position.set(0, 1.645, 0.01);
  roof.rotation.x = 0.06;
  roof.castShadow = true;
  g.add(roof);

  // ステンレス平面ハンドル（鍵穴付き）＋右側面蝶番2個
  const handle = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.14, 0.022), mats.stainless);
  handle.position.set(0.24, 0.96, 0.208);
  g.add(handle);
  [0.54, 1.34].forEach((hy) => {
    const hinge = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.06, 8), mats.stainless);
    hinge.position.set(-0.324, hy, 0.185);
    g.add(hinge);
  });

  // 電源・信号用の厚鋼電線管（盤底面から基礎脇を経てTIB支柱方向へ地中埋設立ち上げ）
  [-0.08, 0.08].forEach((pz) => {
    const pipeVert = new THREE.Mesh(new THREE.CylinderGeometry(0.020, 0.020, 0.30, 10), mats.conduit);
    pipeVert.position.set(0.36, 0.15, pz);
    const elbow = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 8), mats.conduit);
    elbow.position.set(0.36, 0.30, pz);
    const pipeHoriz = new THREE.Mesh(new THREE.CylinderGeometry(0.020, 0.020, 0.08, 10).rotateZ(Math.PI / 2), mats.conduit);
    pipeHoriz.position.set(0.32, 0.30, pz);
    g.add(pipeVert, elbow, pipeHoriz);
  });

  return g;
}

// ============================================================================
// 6. トンネル非常用設備（坑口押ボタン / 消火栓一体盤 / 非常電話 / 誘導表示板）
// ============================================================================

export function buildPortalPushButtonBox(x, y, z, mats, sosLampMat) {
  const g = new THREE.Group();
  g.position.set(x, y, z);

  const redSideMat = new THREE.MeshStandardMaterial({ color: 0xb81d22, roughness: 0.42, metalness: 0.18 });
  const faceMat = new THREE.MeshStandardMaterial({
    map: createPortalPushButtonTexture(),
    roughness: 0.38,
    metalness: 0.12,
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
      redMat: new THREE.MeshStandardMaterial({ color: 0xb81d22, roughness: 0.44, metalness: 0.20 }),
      faceMat: new THREE.MeshStandardMaterial({
        map: createHydrantCabinetTexture(),
        roughness: 0.40,
        metalness: 0.14,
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

  const hoodMat = new THREE.MeshStandardMaterial({ color: 0xd4d8dc, roughness: 0.42, metalness: 0.25 });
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

// ============================================================================
// 7. トンネル換気設備（口径φ1030mm×全長3.6m ジェットファン＋消音器・動翼・安全ワイヤ）
// ============================================================================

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
  if (!buildJetFan._wireMat) {
    buildJetFan._wireMat = new THREE.MeshStandardMaterial({ color: 0x9aa2aa, roughness: 0.35, metalness: 0.80 });
  }
  const wireMat = buildJetFan._wireMat;
  [[-0.36, 1.35], [0.36, 1.35], [-0.36, -1.35], [0.36, -1.35]].forEach(([wx, wz]) => {
    const p0 = new THREE.Vector3(wx, 0.38, wz * 0.82);
    const p1 = new THREE.Vector3(wx * 1.45, 0.98, wz);
    const wireLen = p0.distanceTo(p1);
    const wire = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, wireLen, 6), wireMat);
    wire.position.copy(p0).add(p1).multiplyScalar(0.5);
    wire.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), p1.clone().sub(p0).normalize());
    g.add(wire);
  });

  // 側面電源端子箱＋フレキシブル電線管
  const termBox = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.20, 0.24), darkMat);
  termBox.position.set(r + 0.05, 0.04, 0);
  g.add(termBox);

  g.add(centerBody, silencerFront, silencerRear, bore, hub, noseFront, noseRear);
  return g;
}

// ============================================================================
// 8. トンネル内 監査歩廊手すり・ケーブルラック・ブラケット付き高圧ナトリウム灯具
// ============================================================================

export function buildTunnelGalleryAndLighting(portalGroup, archRx, tunnelLen, mats, sodiumMat) {
  // 左右監査歩廊の転落防止手すり（亜鉛メッキ鋼管2段手すり・ピッチ2.5m）
  const railBarGeo = new THREE.CylinderGeometry(0.018, 0.018, tunnelLen - 0.8, 8).rotateX(Math.PI / 2);
  const postGeo = new THREE.CylinderGeometry(0.020, 0.020, 0.88, 8);
  [-1, 1].forEach((side) => {
    const rx = side * (archRx - 0.72);
    [0.64, 1.06].forEach((ry) => {
      const bar = new THREE.Mesh(railBarGeo, mats.galvanized);
      bar.position.set(rx, ry, -tunnelLen / 2);
      portalGroup.add(bar);
    });
    for (let z = -0.8; z >= -tunnelLen + 0.8; z -= 2.5) {
      const p = new THREE.Mesh(postGeo, mats.galvanized);
      p.position.set(rx, 0.66, z);
      portalGroup.add(p);
    }
  });

  // 左右ハンチ部 亜鉛メッキ鋼製ケーブルラック（親桁2本＋0.6m間隔子桁）
  const rackRailGeo = new THREE.BoxGeometry(0.022, 0.055, tunnelLen - 0.8);
  const rackRungGeo = new THREE.BoxGeometry(0.24, 0.014, 0.024);
  [-1, 1].forEach((side) => {
    const cx = side * 2.78;
    const cy = 5.66;
    const r1 = new THREE.Mesh(rackRailGeo, mats.galvanized);
    r1.position.set(cx - 0.11, cy, -tunnelLen / 2);
    const r2 = new THREE.Mesh(rackRailGeo, mats.galvanized);
    r2.position.set(cx + 0.11, cy, -tunnelLen / 2);
    portalGroup.add(r1, r2);
    for (let z = -1.0; z >= -tunnelLen + 1.0; z -= 1.2) {
      const rung = new THREE.Mesh(rackRungGeo, mats.galvanized);
      rung.position.set(cx, cy - 0.02, z);
      portalGroup.add(rung);
    }
  });

  // 1970〜2000年 低圧ナトリウムランプ（SOX）トンネル照明灯具
  // 長尺アルミ防湿筐体（1.38m）＋かまぼこ型プリズム拡散グローブ（単色に近い深いオレンジ光）
  const lpsHousingMat = new THREE.MeshStandardMaterial({ color: 0x5c6268, roughness: 0.54, metalness: 0.48 });
  const fixtureBodyGeo = new THREE.BoxGeometry(0.26, 0.11, 1.38);
  const fixtureRimGeo = new THREE.BoxGeometry(0.28, 0.024, 1.41);
  // 半円筒かまぼこ型ディフューザーグローブ（低圧ナトリウム管のシルエット）
  const fixtureGlobeGeo = new THREE.CylinderGeometry(0.095, 0.095, 1.28, 12, 1, false, 0, Math.PI).rotateX(Math.PI / 2);
  const endCapGeo = new THREE.BoxGeometry(0.26, 0.14, 0.045);
  const bracketGeo = new THREE.BoxGeometry(0.04, 0.24, 0.06);
  // 入口緩和照明（密配置）＋基本照明
  const lampZs = [-1.6, -3.8, -6.2, -9.2, -12.6, -16.4, -20.6, -25.2];

  lampZs.forEach((lz) => {
    [-2.45, 2.45].forEach((lx) => {
      const unit = new THREE.Group();
      unit.position.set(lx, 5.86, lz);
      unit.rotation.z = lx < 0 ? 0.36 : -0.36;

      const body = new THREE.Mesh(fixtureBodyGeo, lpsHousingMat);
      const rim = new THREE.Mesh(fixtureRimGeo, mats.galvanized);
      rim.position.y = -0.052;
      const globe = new THREE.Mesh(fixtureGlobeGeo, sodiumMat);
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

// ============================================================================
// 9. 坑門上部排水溝（天端U型側溝・左右集水枡グレーチング・縦排水溝）
// ============================================================================

export function buildPortalUpperDrainage(portalW, portalH, portalThick, portalMat, mats) {
  const g = new THREE.Group();
  g.name = "Portal_Upper_Drainage";

  const topY = portalH + 0.16;
  const ditchZ = -portalThick - 0.18;
  const ditchW = portalW + 0.45;
  const wetChannelMat = new THREE.MeshStandardMaterial({ color: 0x3a3d3b, roughness: 0.65, metalness: 0.08 });

  // U型コンクリート排水溝（底盤＋山側側壁；道路側は笠コンクリートが前壁を兼ねる）
  const ditchFloor = new THREE.Mesh(new THREE.BoxGeometry(ditchW, 0.10, 0.46), wetChannelMat);
  ditchFloor.position.set(0, topY - 0.10, ditchZ);
  ditchFloor.receiveShadow = true;

  const rearWall = new THREE.Mesh(new THREE.BoxGeometry(ditchW, 0.42, 0.14), portalMat);
  rearWall.position.set(0, topY + 0.08, ditchZ - 0.28);
  rearWall.castShadow = true;
  rearWall.receiveShadow = true;

  g.add(ditchFloor, rearWall);

  // 左右端の集水枡（キャッチベイスン）＋落ち葉除けグレーチング蓋＋縦排水溝（ベンチフリューム）
  const basinGeo = new THREE.BoxGeometry(0.62, 0.48, 0.62);
  const grateBarGeo = new THREE.BoxGeometry(0.54, 0.018, 0.025);
  const chuteBackGeo = new THREE.BoxGeometry(0.36, 5.75, 0.12);
  const chuteSideGeo = new THREE.BoxGeometry(0.08, 5.75, 0.30);

  [-1, 1].forEach((side) => {
    const bx = side * (portalW / 2 + 0.12);
    const basin = new THREE.Mesh(basinGeo, portalMat);
    basin.position.set(bx, topY - 0.04, ditchZ);
    basin.castShadow = true;
    g.add(basin);

    // 集水枡上面の亜鉛メッキグレーチング格子
    for (let k = -3; k <= 3; k++) {
      const bar = new THREE.Mesh(grateBarGeo, mats.galvanized);
      bar.position.set(bx, topY + 0.21, ditchZ + k * 0.075);
      g.add(bar);
    }

    // 坑門両脇を法面小段（y=3.30m）まで下るコンクリート縦排水溝
    const cx = side * (portalW / 2 + 0.06);
    const cz = -0.58;
    const chuteMidY = (3.30 + portalH) / 2;
    const back = new THREE.Mesh(chuteBackGeo, wetChannelMat);
    back.position.set(cx, chuteMidY, cz - 0.08);
    const sIn = new THREE.Mesh(chuteSideGeo, portalMat);
    sIn.position.set(cx - side * 0.16, chuteMidY, cz);
    const sOut = new THREE.Mesh(chuteSideGeo, portalMat);
    sOut.position.set(cx + side * 0.16, chuteMidY, cz);
    g.add(back, sIn, sOut);
  });

  return g;
}

// ============================================================================
// 10. 落石防護柵（標準型 H形鋼支柱＋水平ワイヤロープ6段＋ひし形金網＋控え索）
// ============================================================================

function createDiamondWireMeshTexture() {
  const s = 256;
  const c = document.createElement("canvas");
  c.width = s;
  c.height = s;
  const ctx = c.getContext("2d");
  ctx.clearRect(0, 0, s, s);

  // 亜鉛メッキひし形金網（50mm目相当）
  ctx.strokeStyle = "#b8c0c8";
  ctx.lineWidth = 4.5;
  const step = 32;
  for (let i = -s; i <= s * 2; i += step) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + s, s);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i - s, s);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(22, 3.2);
  tex.anisotropy = 4;
  return tex;
}

export function buildRockfallProtectionFence(portalW, portalH, mats) {
  const g = new THREE.Group();
  g.name = "Portal_Rockfall_Fence";

  const baseY = portalH + 0.34; // 笠コンクリート天端（9.24m）
  const fenceZ = -0.58;
  const fenceH = 2.25;
  const halfSpan = portalW / 2 - 0.38; // 7.42m（全幅 14.84m）
  const numSpans = 6;                  // 支柱7本・約2.47mピッチ

  // H形鋼支柱（H-150×150相当）＋ベースプレート＋アンカーボルト
  const flangeGeo = new THREE.BoxGeometry(0.15, fenceH, 0.014);
  const webGeo = new THREE.BoxGeometry(0.012, fenceH, 0.13);
  const basePlateGeo = new THREE.BoxGeometry(0.28, 0.022, 0.28);
  const boltGeo = new THREE.CylinderGeometry(0.010, 0.010, 0.036, 6);
  const postMat = new THREE.MeshStandardMaterial({ color: 0x7a8086, roughness: 0.48, metalness: 0.65 });
  const wireMat = new THREE.MeshStandardMaterial({ color: 0x9aa2aa, roughness: 0.36, metalness: 0.78 });

  const postXs = [];
  for (let i = 0; i <= numSpans; i++) {
    const px = -halfSpan + (i / numSpans) * (halfSpan * 2);
    postXs.push(px);

    const post = new THREE.Group();
    post.position.set(px, baseY, fenceZ);

    const fFront = new THREE.Mesh(flangeGeo, postMat);
    fFront.position.set(0, fenceH / 2, 0.068);
    const fBack = new THREE.Mesh(flangeGeo, postMat);
    fBack.position.set(0, fenceH / 2, -0.068);
    const web = new THREE.Mesh(webGeo, postMat);
    web.position.set(0, fenceH / 2, 0);
    fFront.castShadow = true;

    const bp = new THREE.Mesh(basePlateGeo, postMat);
    bp.position.y = 0.011;
    [[-0.095, -0.095], [0.095, -0.095], [-0.095, 0.095], [0.095, 0.095]].forEach(([bx, bz]) => {
      const ab = new THREE.Mesh(boltGeo, mats.stainless);
      ab.position.set(bx, 0.03, bz);
      post.add(ab);
    });

    post.add(fFront, fBack, web, bp);
    g.add(post);

    // 山側への斜め控えワイヤーロープ（両端と中央の支柱に設置）
    if (i === 0 || i === 3 || i === numSpans) {
      const p0 = new THREE.Vector3(px, baseY + fenceH * 0.88, fenceZ - 0.07);
      const p1 = new THREE.Vector3(px, baseY + 0.10, fenceZ - 1.95);
      const wLen = p0.distanceTo(p1);
      const guy = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, wLen, 6), wireMat);
      guy.position.copy(p0).add(p1).multiplyScalar(0.5);
      guy.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), p1.clone().sub(p0).normalize());
      g.add(guy);
    }
  }

  // 上部鋼管ビーム（φ48.6mm）＋水平ワイヤロープ6段（φ18mm・山側張設）
  const fullLen = halfSpan * 2;
  const topPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, fullLen + 0.2, 10).rotateZ(Math.PI / 2), postMat);
  topPipe.position.set(0, baseY + fenceH, fenceZ);
  g.add(topPipe);

  const ropeGeo = new THREE.CylinderGeometry(0.011, 0.011, fullLen + 0.1, 8).rotateZ(Math.PI / 2);
  const clipGeo = new THREE.BoxGeometry(0.036, 0.036, 0.036);
  for (let r = 0; r < 6; r++) {
    const ry = baseY + 0.22 + (r / 5) * (fenceH - 0.34);
    const rope = new THREE.Mesh(ropeGeo, wireMat);
    rope.position.set(0, ry, fenceZ - 0.085);
    g.add(rope);
    // 両端ターンバックル／端末金具
    [-halfSpan - 0.08, halfSpan + 0.08].forEach((tx) => {
      const tb = new THREE.Mesh(clipGeo, mats.stainless);
      tb.position.set(tx, ry, fenceZ - 0.085);
      g.add(tb);
    });
  }

  // 亜鉛メッキひし形金網（透過アルファテクスチャ）
  const meshMat = new THREE.MeshStandardMaterial({
    map: createDiamondWireMeshTexture(),
    alphaTest: 0.32,
    transparent: false,
    roughness: 0.42,
    metalness: 0.65,
    side: THREE.DoubleSide,
  });
  const wireMesh = new THREE.Mesh(new THREE.PlaneGeometry(fullLen, fenceH - 0.08), meshMat);
  wireMesh.position.set(0, baseY + fenceH / 2, fenceZ - 0.095);
  g.add(wireMesh);

  return g;
}

// ============================================================================
// 11. 路面標示（法定外「速度落せ」手前→奥縦1列・縦3倍原則 / 規制105「50」橙色 / 減速ドットライン）
// ============================================================================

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
  textMesh.position.set(leftLaneCx, 0.008, 3.8);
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
  speedMesh.position.set(leftLaneCx, 0.008, -5.2);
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
  let z = 22.5;
  while (z >= portalZ + 1.4) {
    dotZList.push(z);
    // 手前（z=22.5m）でピッチ 2.1m → 坑口直前（z=-10m）でピッチ 1.15m へ漸減
    const t = Math.max(0, Math.min(1, (22.5 - z) / (22.5 - (portalZ + 1.4))));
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
