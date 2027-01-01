/**
 * 道路ぎわの設備（ガードレール、道路照明、坑門の排水、落石防護柵）
 */

import * as THREE from "three";
import { weather } from "../weathering.js";

/** 接触でへこんだ所。区間の始まりからの距離と深さ[m] */
const DENTS = [[6.3, 0.05], [17.2, 0.09], [47.5, 0.06], [71.8, 0.11], [104.6, 0.05], [139.0, 0.08], [171.5, 0.06]];
const DENT_HALF = 0.75;

/** 防護柵（ガードレール Gr-B-2E 準拠：φ114.3mm支柱・4m定尺スプライス・袖ビーム・φ100mmデリネーター） */
export function buildWBeamGuardrailRun(xPos, zStart, zEnd, faceDir, railMat, postMat, delinMat, postStep = 2.0, isOld = false) {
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

  // へこみのまわりだけ、長さ方向を細かく割る
  const dents = isOld ? DENTS.filter(([at]) => at < len - 2) : [];
  const cuts = [0, ...dents.flatMap(([at]) => [-1, -0.6, -0.3, 0, 0.3, 0.6, 1].map((k) => at + k * DENT_HALF)), len];
  const beamGeo = new THREE.ExtrudeGeometry(profile, { depth: len, steps: cuts.length - 1, bevelEnabled: false });
  if (dents.length) {
    const bp = beamGeo.attributes.position;
    for (let i = 0; i < bp.count; i++) {
      const z = cuts[Math.round((bp.getZ(i) / len) * (cuts.length - 1))];
      let push = 0;
      for (const [at, depth] of dents) push += depth * Math.max(0, 1 - ((z - at) / DENT_HALF) ** 2) ** 1.5;
      bp.setXYZ(i, bp.getX(i) - push, bp.getY(i) - push * 0.25, z);
    }
    beamGeo.computeVertexNormals();
  }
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
  for (let z = minZ + 0.5; z <= maxZ - 0.3; z += postStep) {
    const post = new THREE.Mesh(postGeo, postMat);
    post.position.set(xPos, 0.53, z); // 歩道面 y=0.14 から天端 y=0.92
    // 30年のうちに少しずつ傾いた
    if (isOld) post.rotation.set(Math.sin(z * 12.9) * 0.018, 0, Math.sin(z * 7.7) * 0.03);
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
    if (postStep <= 2.0 && idx > 0 && idx % 2 === 0) {
      [-0.045, 0.045].forEach((dz) => {
        [-0.125, -0.048, 0.048, 0.125].forEach((dy) => {
          const sb = new THREE.Mesh(boltGeo, postMat);
          sb.position.set(xPos + faceDir * 0.136, 0.62 + dy, z + dz);
          g.add(sb);
        });
      });
    }

    // φ100mm 視線誘導標（デリネーター：6m間隔・白枠ハウジング＋反射体）
    if (postStep > 2.0 ? idx % 2 === 0 : idx % 3 === 0) {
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

/** 道路照明灯（鋼製テーパーポール TS8B-S 準拠：H=8.0m・φ165→85mm・ハンドホール） */
export function buildStreetLamp(x, z, armDirX, poleMat, darkMat, stainlessMat, lensMat, lightColor = 0xffa434) {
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
  const cobraHoodMat = weather(new THREE.MeshStandardMaterial({ color: 0xa6acb2, roughness: 0.46, metalness: 0.52 }), "galvanized");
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

  // 高圧ナトリウム灯（約2100K の黄金オレンジ）か、水銀灯の青白い光
  const light = new THREE.PointLight(lightColor, 0.0, 18.0, 1.75);
  light.position.set(armDirX * 2.30, 7.85, 0);
  g.add(light);

  return { group: g, light };
}

/** 坑門上部の排水溝（天端U型側溝・左右集水枡グレーチング・縦排水溝） */
export function buildPortalUpperDrainage(portalW, portalH, portalThick, portalMat, mats) {
  const g = new THREE.Group();
  g.name = "Portal_Upper_Drainage";

  const topY = portalH + 0.16;
  const ditchZ = -portalThick - 0.18;
  const ditchW = portalW + 0.45;
  const wetChannelMat = weather(new THREE.MeshStandardMaterial({ color: 0x565a56, roughness: 0.65, metalness: 0.08 }), "sooty");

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

/** 落石防護柵（標準型 H形鋼支柱＋水平ワイヤロープ6段＋ひし形金網＋控え索） */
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
  const postMat = mats.galvanized;
  const wireMat = mats.galvanized;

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
  const meshMat = weather(new THREE.MeshStandardMaterial({
    map: createDiamondWireMeshTexture(),
    alphaTest: 0.32,
    transparent: false,
    roughness: 0.42,
    metalness: 0.65,
    side: THREE.DoubleSide,
  }), "galvanized");
  const wireMesh = new THREE.Mesh(new THREE.PlaneGeometry(fullLen, fenceH - 0.08), meshMat);
  wireMesh.position.set(0, baseY + fenceH / 2, fenceZ - 0.095);
  g.add(wireMesh);

  return g;
}
