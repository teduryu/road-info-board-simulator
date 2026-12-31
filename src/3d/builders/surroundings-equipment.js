/**
 * 道路付属設備・トンネル非常用設備・換気照明設備ビルダー（国交省・日本道路協会・JIS標準仕様準拠）
 * - 防護柵（ガードレール Gr-B-2E：φ114.3mm支柱・4m定尺8本ボルト継手・袖ビーム・φ100mmデリネーター）
 * - 道路標識（規制323「最高速度50」φ600mm＋補助「トンネル内点灯」／警戒211「トンネル」450mm角＋裏面平リブ・Uバンド）
 * - 道路照明灯（鋼製テーパーポール TS8B-S準拠：H=8m・φ165→85mm・点検口ハンドホール・アンカーベース・放熱フィンLED灯具）
 * - 路側制御盤（国交省標準 自立型ローカル制御盤 W640×H1400×D400mm・片流れ屋根・ガラリ・平面ハンドル・銘板・電線管）
 * - トンネル非常用設備（消火栓・消火器・押ボタン一体盤 / 非常電話ボックス / 国交省標準 W1200×H400mm 誘導表示板 / 坑口押ボタン）
 * - トンネル換気・照明設備（口径φ1030mm×全長3.6m ジェットファン＋消音器・動翼8枚・安全メッシュ・防振吊り金具・落下防止ワイヤー / ケーブルラック付きトンネル灯具）
 */

import * as THREE from "three";

// ============================================================================
// 1. 標識・設備用 高精細 Canvas テクスチャ群
// ============================================================================

function createSpeed50Texture() {
  const s = 512;
  const c = document.createElement("canvas");
  c.width = s;
  c.height = s;
  const ctx = c.getContext("2d");

  // 白地（高輝度反射シート）
  ctx.fillStyle = "#f2f4f7";
  ctx.beginPath();
  ctx.arc(s / 2, s / 2, s * 0.49, 0, Math.PI * 2);
  ctx.fill();

  // 赤枠（φ600mm に対し幅 60mm = 半径の20%）
  ctx.strokeStyle = "#c81e24";
  ctx.lineWidth = s * 0.102;
  ctx.beginPath();
  ctx.arc(s / 2, s / 2, s * 0.425, 0, Math.PI * 2);
  ctx.stroke();

  // 外周の細い白縁（実物標識の縁取り）
  ctx.strokeStyle = "#e8ecf0";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(s / 2, s / 2, s * 0.484, 0, Math.PI * 2);
  ctx.stroke();

  // 濃紺数字「50」（国交省標識書体風・やや縦長太字）
  ctx.fillStyle = "#103278";
  ctx.font = "bold 236px 'Helvetica Neue', Arial, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.save();
  ctx.translate(s / 2, s / 2 + 10);
  ctx.scale(0.88, 1.04);
  ctx.fillText("50", 0, 0);
  ctx.restore();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function createAuxSignTexture(line1, line2) {
  const w = 512;
  const h = 214;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d");

  ctx.fillStyle = "#f2f4f7";
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = "#141a22";
  ctx.lineWidth = 10;
  ctx.strokeRect(12, 12, w - 24, h - 24);

  ctx.fillStyle = "#121820";
  ctx.font = "bold 66px 'Hiragino Kaku Gothic ProN', 'Yu Gothic', sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(line1, w / 2, h * 0.34);
  ctx.fillText(line2, w / 2, h * 0.72);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function createWarningTunnelSignTexture() {
  const s = 512;
  const c = document.createElement("canvas");
  c.width = s;
  c.height = s;
  const ctx = c.getContext("2d");
  ctx.clearRect(0, 0, s, s);

  // 角丸菱形（450mm正方形を45度回転・角R40mm相当）
  const drawRoundRect = (hw, r) => {
    ctx.beginPath();
    ctx.moveTo(-hw + r, -hw);
    ctx.lineTo(hw - r, -hw);
    ctx.quadraticCurveTo(hw, -hw, hw, -hw + r);
    ctx.lineTo(hw, hw - r);
    ctx.quadraticCurveTo(hw, hw, hw - r, hw);
    ctx.lineTo(-hw + r, hw);
    ctx.quadraticCurveTo(-hw, hw, -hw, hw - r);
    ctx.lineTo(-hw, -hw + r);
    ctx.quadraticCurveTo(-hw, -hw, -hw + r, -hw);
    ctx.closePath();
  };

  ctx.save();
  ctx.translate(s / 2, s / 2);
  ctx.rotate(Math.PI / 4);
  drawRoundRect(174, 24);
  ctx.fillStyle = "#f2b20c";
  ctx.fill();
  drawRoundRect(156, 18);
  ctx.strokeStyle = "#141618";
  ctx.lineWidth = 18;
  ctx.stroke();
  ctx.restore();

  // 垂直正立のトンネル警戒ピクト（211：坑門アーチ＋中央道路奥行きシルエット）
  ctx.fillStyle = "#141618";
  ctx.beginPath();
  ctx.moveTo(156, 338);
  ctx.lineTo(156, 234);
  ctx.arc(256, 234, 100, Math.PI, 0, false);
  ctx.lineTo(356, 338);
  ctx.lineTo(314, 338);
  ctx.lineTo(314, 240);
  ctx.arc(256, 240, 58, 0, Math.PI, true);
  ctx.lineTo(198, 338);
  ctx.closePath();
  ctx.fill();

  // 坑門下部左右の道路張り出しライン
  ctx.fillRect(142, 326, 228, 16);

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
  ctx.font = "bold 21px sans-serif";
  ctx.fillText("トンネル警報表示板", w / 2, 102);
  ctx.font = "bold 19px sans-serif";
  ctx.fillText("ロ ー カ ル 制 御 盤", w / 2, 125);

  // 中段 警告ステッカー（黄黒「高圧危険 / 関係者以外立入禁止」）
  ctx.fillStyle = "#e6b414";
  ctx.fillRect(104, 168, w - 208, 42);
  ctx.strokeStyle = "#181a1c";
  ctx.lineWidth = 3;
  ctx.strokeRect(104, 168, w - 208, 42);
  ctx.fillStyle = "#181a1c";
  ctx.font = "bold 20px sans-serif";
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
  ctx.font = "bold 13px monospace";
  ctx.fillText("MLIT-TIB-LC01", w / 2, 718);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function createHydrantCabinetTexture() {
  const w = 512;
  const h = 720;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d");

  // 消防赤焼付塗装（マンセル 7.5R 4/14 相当）
  ctx.fillStyle = "#b81d22";
  ctx.fillRect(0, 0, w, h);

  // 外枠ベゼル
  ctx.strokeStyle = "#6c1014";
  ctx.lineWidth = 10;
  ctx.strokeRect(8, 8, w - 16, h - 16);

  // 上部ヘッダー帯（白文字「消火栓」「消火器」「押ボタン」）
  ctx.fillStyle = "#961418";
  ctx.fillRect(16, 18, w - 32, 96);
  ctx.fillStyle = "#f4f6f8";
  ctx.textAlign = "center";
  ctx.font = "bold 46px sans-serif";
  ctx.fillText("消 火 栓", w * 0.30, 82);
  ctx.font = "bold 36px sans-serif";
  ctx.fillText("消火器", w * 0.78, 80);

  // 左右扉分割ライン
  ctx.strokeStyle = "#4c0a0d";
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(w * 0.58, 18);
  ctx.lineTo(w * 0.58, h - 18);
  ctx.stroke();

  // 左側：消火栓ホース扉（操作手順白パネル＋扉枠）
  ctx.strokeStyle = "#7a1216";
  ctx.lineWidth = 4;
  ctx.strokeRect(28, 130, w * 0.58 - 44, h - 160);
  ctx.fillStyle = "#f2f4f6";
  ctx.fillRect(46, 160, w * 0.58 - 80, 150);
  ctx.fillStyle = "#181a1c";
  ctx.font = "bold 20px sans-serif";
  ctx.fillText("使い方（火災時）", w * 0.29, 194);
  ctx.font = "16px sans-serif";
  ctx.textAlign = "left";
  ctx.fillText("1. 扉を開けノズルを引出す", 58, 228);
  ctx.fillText("2. バルブを開いて放水", 58, 256);
  ctx.fillText("3. 押ボタンで自動通報", 58, 284);

  // 右上：消火器収納のぞき窓（ABC粉末消火器2本シルエット）
  ctx.fillStyle = "#202428";
  ctx.fillRect(w * 0.62, 140, w * 0.33, 250);
  ctx.strokeStyle = "#cfd4da";
  ctx.lineWidth = 5;
  ctx.strokeRect(w * 0.62, 140, w * 0.33, 250);
  // 窓内の消火器2本
  [w * 0.70, w * 0.86].forEach((ex) => {
    ctx.fillStyle = "#d42428";
    ctx.fillRect(ex - 22, 215, 44, 155);
    ctx.fillStyle = "#f2e240";
    ctx.fillRect(ex - 16, 245, 32, 42);
    ctx.fillStyle = "#222";
    ctx.fillRect(ex - 10, 192, 20, 24);
  });

  // 右下：押ボタン式通報装置（P）区画
  ctx.fillStyle = "#e8ecef";
  ctx.fillRect(w * 0.62, 425, w * 0.33, 240);
  ctx.strokeStyle = "#1a1c20";
  ctx.lineWidth = 4;
  ctx.strokeRect(w * 0.62, 425, w * 0.33, 240);
  ctx.fillStyle = "#b81d22";
  ctx.textAlign = "center";
  ctx.font = "bold 24px sans-serif";
  ctx.fillText("非常通報", w * 0.785, 464);
  ctx.fillStyle = "#181a1c";
  ctx.font = "bold 18px sans-serif";
  ctx.fillText("強く押す", w * 0.785, 494);
  // 押ボタン円
  ctx.fillStyle = "#d82026";
  ctx.beginPath();
  ctx.arc(w * 0.785, 570, 44, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#f4f6f8";
  ctx.lineWidth = 6;
  ctx.stroke();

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

  ctx.fillStyle = "#c01e24";
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = "#f2f4f6";
  ctx.lineWidth = 8;
  ctx.strokeRect(10, 10, w - 20, h - 20);

  ctx.fillStyle = "#f4f6f8";
  ctx.textAlign = "center";
  ctx.font = "bold 36px sans-serif";
  ctx.fillText("非常時", w / 2, 74);
  ctx.font = "bold 34px sans-serif";
  ctx.fillText("押ボタン", w / 2, 120);

  // 透明保護カバー＋赤丸ボタン
  ctx.fillStyle = "#e8ecef";
  ctx.fillRect(46, 154, w - 92, 166);
  ctx.fillStyle = "#d81e24";
  ctx.beginPath();
  ctx.arc(w / 2, 236, 52, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#1a1c20";
  ctx.lineWidth = 5;
  ctx.stroke();

  ctx.fillStyle = "#f4f6f8";
  ctx.font = "bold 20px sans-serif";
  ctx.fillText("火災・事故通報", w / 2, 360);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createExitGuideSignTexture(distanceText, arrowRight = false) {
  const w = 512;
  const h = 172;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d");

  // 誘導灯グリーン（JIS安全緑）
  ctx.fillStyle = "#0e8a48";
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = "#eef8f2";
  ctx.lineWidth = 8;
  ctx.strokeRect(8, 8, w - 16, h - 16);

  // 非常口ピクト（白地に緑の走る人）
  const px = arrowRight ? 378 : 26;
  ctx.fillStyle = "#f2fff6";
  ctx.fillRect(px, 24, 108, 124);
  ctx.fillStyle = "#0e8a48";
  // ドア枠
  ctx.fillRect(px + 26, 36, 56, 100);
  // 走る人シルエット（白）
  ctx.fillStyle = "#f2fff6";
  ctx.beginPath();
  ctx.arc(px + 54, 56, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 10;
  ctx.strokeStyle = "#f2fff6";
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(px + 54, 68);
  ctx.lineTo(px + 48, 98);
  ctx.lineTo(px + 34, 124);
  ctx.moveTo(px + 48, 98);
  ctx.lineTo(px + 70, 122);
  ctx.moveTo(px + 34, 82);
  ctx.lineTo(px + 52, 76);
  ctx.lineTo(px + 74, 88);
  ctx.stroke();

  // 矢印＋距離文字
  const tx = arrowRight ? 196 : 316;
  ctx.fillStyle = "#f4fff8";
  ctx.textAlign = "center";
  ctx.font = "bold 44px sans-serif";
  ctx.fillText(arrowRight ? "出口  →" : "←  出口", tx, 78);
  ctx.font = "bold 46px monospace";
  ctx.fillText(distanceText, tx, 136);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function createEmergencyPhoneHeaderTexture() {
  const w = 256;
  const h = 112;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d");

  ctx.fillStyle = "#0e8a48";
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = "#eef8f2";
  ctx.lineWidth = 6;
  ctx.strokeRect(6, 6, w - 12, h - 12);

  ctx.fillStyle = "#f4fff8";
  ctx.textAlign = "center";
  ctx.font = "bold 40px sans-serif";
  ctx.fillText("非常電話", w / 2, 54);
  ctx.font = "bold 24px sans-serif";
  ctx.fillText("SOS  TELEPHONE", w / 2, 92);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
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
// 3. 道路標識（規制323「最高速度50」＋補助 / 警戒211「トンネル」）
// ============================================================================

export function buildRoadSigns(mats) {
  const g = new THREE.Group();
  const ribGeoShort = new THREE.BoxGeometry(0.46, 0.028, 0.016);
  const clampGeo = new THREE.CylinderGeometry(0.038, 0.038, 0.028, 14);
  const capGeo = new THREE.CylinderGeometry(0.034, 0.034, 0.018, 14);
  const collarGeo = new THREE.CylinderGeometry(0.065, 0.075, 0.04, 14);

  // 標識1：規制標識「最高速度50」(323・φ600mm) ＋ 補助標識「トンネル内点灯」(W600×H250mm)
  const sign1 = new THREE.Group();
  sign1.position.set(-1.52, 0.14, 6.8);
  const s1Pole = new THREE.Mesh(new THREE.CylinderGeometry(0.0303, 0.0303, 3.16, 16), mats.galvanized);
  s1Pole.position.y = 1.58;
  s1Pole.castShadow = true;
  const s1Cap = new THREE.Mesh(capGeo, mats.galvanized);
  s1Cap.position.y = 3.165;
  const s1Collar = new THREE.Mesh(collarGeo, mats.concrete);
  s1Collar.position.y = 0.02;

  const s1Back = new THREE.Mesh(
    new THREE.CylinderGeometry(0.30, 0.30, 0.006, 36).rotateX(Math.PI / 2),
    mats.galvanized
  );
  s1Back.position.set(0, 2.75, 0.046);
  const s1Face = new THREE.Mesh(
    new THREE.CircleGeometry(0.299, 36),
    new THREE.MeshStandardMaterial({ map: createSpeed50Texture(), roughness: 0.28, metalness: 0.10 })
  );
  s1Face.position.set(0, 2.75, 0.050);

  const s1Aux = new THREE.Mesh(
    new THREE.BoxGeometry(0.60, 0.25, 0.008),
    [
      mats.galvanized,
      mats.galvanized,
      mats.galvanized,
      mats.galvanized,
      new THREE.MeshStandardMaterial({ map: createAuxSignTexture("トンネル内", "点灯"), roughness: 0.32 }),
      mats.galvanized,
    ]
  );
  s1Aux.position.set(0, 2.26, 0.046);

  // 裏面アルミ平リブ＋Uバンド取付金具
  [2.88, 2.62, 2.26].forEach((cy) => {
    const rib = new THREE.Mesh(ribGeoShort, mats.galvanized);
    rib.position.set(0, cy, 0.036);
    const clamp = new THREE.Mesh(clampGeo, mats.stainless);
    clamp.position.set(0, cy, 0);
    sign1.add(rib, clamp);
  });
  sign1.add(s1Pole, s1Cap, s1Collar, s1Back, s1Face, s1Aux);
  g.add(sign1);

  // 標識2：警戒標識「トンネル」(211・450mm×450mm 45°回転)
  const sign2 = new THREE.Group();
  sign2.position.set(7.05, 0.14, -7.2);
  const s2Pole = new THREE.Mesh(new THREE.CylinderGeometry(0.0303, 0.0303, 2.98, 16), mats.galvanized);
  s2Pole.position.y = 1.49;
  s2Pole.castShadow = true;
  const s2Cap = new THREE.Mesh(capGeo, mats.galvanized);
  s2Cap.position.y = 2.985;
  const s2Collar = new THREE.Mesh(collarGeo, mats.concrete);
  s2Collar.position.y = 0.02;

  const s2Back = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.45, 0.006), mats.galvanized);
  s2Back.rotation.z = Math.PI / 4;
  s2Back.position.set(0, 2.60, 0.044);
  const s2Face = new THREE.Mesh(
    new THREE.PlaneGeometry(0.66, 0.66),
    new THREE.MeshStandardMaterial({
      map: createWarningTunnelSignTexture(),
      transparent: true,
      alphaTest: 0.45,
      roughness: 0.30,
    })
  );
  s2Face.position.set(0, 2.60, 0.049);

  [2.72, 2.48].forEach((cy) => {
    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.026, 0.016), mats.galvanized);
    rib.position.set(0, cy, 0.034);
    const clamp = new THREE.Mesh(clampGeo, mats.stainless);
    clamp.position.set(0, cy, 0);
    sign2.add(rib, clamp);
  });
  sign2.add(s2Pole, s2Cap, s2Collar, s2Back, s2Face);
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

  // 薄型LED道路灯具（アルミダイキャスト筐体＋上部放熱フィン6枚＋多眼LEDレンズ面）
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.072, 0.27), darkMat);
  head.position.set(armDirX * 2.34, 8.19, 0);
  const cowl = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.135, 0.62, 14).rotateZ(Math.PI / 2), darkMat);
  cowl.scale.set(1, 0.40, 1.0);
  cowl.position.set(armDirX * 2.34, 8.235, 0);
  for (let f = -2; f <= 2; f++) {
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.018, 0.010), darkMat);
    fin.position.set(armDirX * 2.34, 8.268, f * 0.042);
    g.add(fin);
  }
  const lensFrame = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.012, 0.22), poleMat);
  lensFrame.position.set(armDirX * 2.34, 8.152, 0);
  const lens = new THREE.Mesh(new THREE.PlaneGeometry(0.50, 0.185), lensMat);
  lens.rotation.x = Math.PI / 2;
  lens.position.set(armDirX * 2.34, 8.144, 0);
  g.add(head, cowl, lensFrame, lens);

  const light = new THREE.PointLight(0xffcb82, 0.0, 16.0, 1.8);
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

  // ブラケット付きトンネル照明灯具（入口緩和照明＋基本照明）
  const fixtureBodyGeo = new THREE.BoxGeometry(0.30, 0.11, 1.15);
  const fixtureRimGeo = new THREE.BoxGeometry(0.32, 0.024, 1.18);
  const fixtureLensGeo = new THREE.PlaneGeometry(0.23, 1.02);
  const bracketGeo = new THREE.BoxGeometry(0.04, 0.24, 0.06);
  const lampZs = [-1.8, -4.2, -6.8, -10.2, -14.0, -18.2, -22.8, -26.5];

  lampZs.forEach((lz) => {
    [-2.45, 2.45].forEach((lx) => {
      const unit = new THREE.Group();
      unit.position.set(lx, 5.86, lz);
      unit.rotation.z = lx < 0 ? 0.36 : -0.36;

      const body = new THREE.Mesh(fixtureBodyGeo, mats.darkMetal);
      const rim = new THREE.Mesh(fixtureRimGeo, mats.galvanized);
      rim.position.y = -0.052;
      const lens = new THREE.Mesh(fixtureLensGeo, sodiumMat);
      lens.rotation.x = Math.PI / 2;
      lens.position.y = -0.066;

      [-0.42, 0.42].forEach((bz) => {
        const brk = new THREE.Mesh(bracketGeo, mats.galvanized);
        brk.position.set(0, 0.14, bz);
        unit.add(brk);
      });

      unit.add(body, rim, lens);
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
// 11. 路面標示「速度落とせ」（縦長白文字・タイヤ摩耗付き）＆ 漸減減速ドットライン
// ============================================================================

function createSlowDownPavementTexture() {
  const w = 512;
  const h = 1024;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d");
  ctx.clearRect(0, 0, w, h);

  // 溶融式白色路面標示（やや経年したオフホワイト）
  ctx.fillStyle = "rgba(226, 230, 234, 0.90)";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  // 上段（奥・トンネル側）：「速  度」
  ctx.save();
  ctx.translate(w / 2, h * 0.25);
  ctx.scale(1.0, 2.05);
  ctx.font = "900 185px 'Hiragino Kaku Gothic ProN', 'Yu Gothic', sans-serif";
  ctx.fillText("速 度", 0, 0);
  ctx.restore();

  // 下段（手前・ドライバー側）：「落 と せ」
  ctx.save();
  ctx.translate(w / 2, h * 0.74);
  ctx.scale(0.86, 2.05);
  ctx.font = "900 165px 'Hiragino Kaku Gothic ProN', 'Yu Gothic', sans-serif";
  ctx.fillText("落とせ", 0, 0);
  ctx.restore();

  // タイヤ通過帯の微細な擦れ・舗装骨材抜け（CGのベタ塗り感を消す）
  ctx.globalCompositeOperation = "destination-out";
  let seed = 9187;
  const rnd = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < 4200; i++) {
    const px = rnd() * w;
    const py = rnd() * h;
    // タイヤ走行帯付近（u ≈ 0.26, 0.74）で摩耗を強める
    const wheelWear = Math.exp(-((px / w - 0.26) ** 2) / 0.015) + Math.exp(-((px / w - 0.74) ** 2) / 0.015);
    const alpha = 0.08 + wheelWear * 0.24;
    ctx.fillStyle = `rgba(0,0,0,${alpha.toFixed(2)})`;
    ctx.fillRect(px, py, 2 + rnd() * 5, 2 + rnd() * 8);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export function buildRoadDecelerationMarkings(roadCx, portalZ) {
  const g = new THREE.Group();
  g.name = "Road_Deceleration_Markings";

  const leftLaneCx = roadCx - 1.75; // 1.03m（左進入車線中心）

  // 1. 路面標示「速度 / 落とせ」（TIB手前 z = +5.0m 付近、全長 7.4m × 幅 2.3m）
  const textMat = new THREE.MeshStandardMaterial({
    map: createSlowDownPavementTexture(),
    transparent: true,
    roughness: 0.84,
    metalness: 0.02,
    depthWrite: false,
  });
  const textMesh = new THREE.Mesh(new THREE.PlaneGeometry(2.35, 7.20), textMat);
  textMesh.rotation.x = -Math.PI / 2;
  textMesh.position.set(leftLaneCx, 0.008, 4.8);
  textMesh.receiveShadow = true;
  g.add(textMesh);

  // 2. 減速ドットライン（左進入車線の両縁に沿って坑口へ近づくほど間隔が狭まる漸減破線マーク）
  const dotMat = new THREE.MeshStandardMaterial({
    color: 0xd8dce0,
    roughness: 0.84,
    metalness: 0.02,
  });
  const dotGeo = new THREE.PlaneGeometry(0.28, 0.44);
  dotGeo.rotateX(-Math.PI / 2);

  const dotZList = [];
  let z = 22.5;
  while (z >= portalZ + 1.4) {
    dotZList.push(z);
    // 手前（z=22m）でピッチ 2.1m → 坑口直前（z=-10m）でピッチ 1.15m へ漸減
    const t = Math.max(0, Math.min(1, (22.5 - z) / (22.5 - (portalZ + 1.4))));
    const pitch = 2.10 - t * 0.95;
    z -= pitch;
  }

  const dotXs = [leftLaneCx - 1.38, leftLaneCx + 1.38]; // 左外側線内側 -0.35m / 中央線内側 +2.41m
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
