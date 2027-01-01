/**
 * Phase C: 植生の完全実写化ビルダー（アルファカット枝葉カード樹木・樹皮PBR・放射状草束クラスター）
 * - 樹皮 PBR（縦皺アルベド＋Sobelノーマルマップ）＋根元フレア付きテーパー幹
 * - 針葉樹（杉・ヒノキ）：5段放射状枝垂れフロンズ＋頂部クロスカードの統合アルファカット InstancedMesh（頂点AO付き）
 * - 広葉樹（ブナ・ミズナラ）：3サブクラウン28枚ランダム交差葉群カード＋分岐枝幹の統合 InstancedMesh（放射状頂点AO付き）
 * - 路肩・法枠内 雑草＆ススキ：3方向交差アーチ草ブレードのアルファカット InstancedMesh
 */

import * as THREE from "three";
import { ROAD_START_Z, WALK_END_Z, YARD } from "../layout.js";
import { heightCanvasToNormalTexture } from "./surroundings-pbr.js";
import { DISTURBED } from "./board-works.js";
import { makePrng } from "../utils/random.js";

/**
 * 同一属性（position, normal, uv, color）を持つ BufferGeometry 配列を1本に統合
 */
function mergeGeometriesWithColor(geos) {
  let totalVerts = 0;
  let totalIdx = 0;
  for (const g of geos) {
    totalVerts += g.attributes.position.count;
    totalIdx += g.index ? g.index.count : g.attributes.position.count;
  }

  const pos = new Float32Array(totalVerts * 3);
  const norm = new Float32Array(totalVerts * 3);
  const uv = new Float32Array(totalVerts * 2);
  const col = new Float32Array(totalVerts * 3);
  const idx = new Uint32Array(totalIdx);

  let vOff = 0;
  let iOff = 0;
  for (const g of geos) {
    const pAttr = g.attributes.position;
    const nAttr = g.attributes.normal;
    const uAttr = g.attributes.uv;
    const cAttr = g.attributes.color;
    const vc = pAttr.count;

    pos.set(pAttr.array, vOff * 3);
    norm.set(nAttr.array, vOff * 3);
    uv.set(uAttr.array, vOff * 2);
    if (cAttr) {
      col.set(cAttr.array, vOff * 3);
    } else {
      col.fill(1.0, vOff * 3, (vOff + vc) * 3);
    }

    if (g.index) {
      const srcIdx = g.index.array;
      for (let k = 0; k < srcIdx.length; k++) {
        idx[iOff + k] = srcIdx[k] + vOff;
      }
      iOff += srcIdx.length;
    } else {
      for (let k = 0; k < vc; k++) {
        idx[iOff + k] = k + vOff;
      }
      iOff += vc;
    }
    vOff += vc;
  }

  const out = new THREE.BufferGeometry();
  out.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  out.setAttribute("normal", new THREE.BufferAttribute(norm, 3));
  out.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  out.setAttribute("color", new THREE.BufferAttribute(col, 3));
  out.setIndex(new THREE.BufferAttribute(idx, 1));
  for (const g of geos) g.dispose();
  return out;
}

// ============================================================================
// 1. 樹皮 PBR テクスチャ（縦皺・地衣類斑点＋Sobel NormalMap）
// ============================================================================

function createBarkPBR() {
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

  actx.fillStyle = "#3c2d22";
  actx.fillRect(0, 0, w, h);
  hctx.fillStyle = "rgb(128,128,128)";
  hctx.fillRect(0, 0, w, h);

  const rand = makePrng(3109);
  // 杉・ヒノキ特有の縦裂け樹皮筋
  for (let i = 0; i < 160; i++) {
    const x = rand() * w;
    const bw = 2 + rand() * 7;
    const dark = rand() > 0.45;
    actx.fillStyle = dark ? "rgba(26,18,12,0.55)" : "rgba(84,66,50,0.42)";
    actx.fillRect(x, 0, bw, h);
    const hv = dark ? 68 : 190;
    hctx.fillStyle = `rgb(${hv},${hv},${hv})`;
    hctx.fillRect(x, 0, bw, h);
  }
  // わずかな苔・地衣類の斑点
  for (let i = 0; i < 90; i++) {
    const x = rand() * w;
    const y = rand() * h;
    const r = 2 + rand() * 6;
    actx.fillStyle = "rgba(68,84,56,0.28)";
    actx.beginPath();
    actx.arc(x, y, r, 0, Math.PI * 2);
    actx.fill();
  }

  const map = new THREE.CanvasTexture(alb);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(2, 3);

  const normalMap = heightCanvasToNormalTexture(hgt, 2.6, 2, 3);
  return { map, normalMap };
}

// ============================================================================
// 2. 針葉樹（杉・ヒノキ）枝葉フロンズ アルファカットテクスチャ（512×512）
// ============================================================================

function createConiferBoughTexture() {
  const s = 512;
  const c = document.createElement("canvas");
  c.width = s;
  c.height = s;
  const ctx = c.getContext("2d");
  ctx.clearRect(0, 0, s, s);

  const rand = makePrng(7741);

  // 中央の主枝（下部＝幹側から上部＝枝先へ細くなる）
  ctx.strokeStyle = "#3a2b1e";
  ctx.lineWidth = 10;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(s * 0.5, s * 0.96);
  ctx.lineTo(s * 0.5, s * 0.12);
  ctx.stroke();

  // 左右へ扇状に広がる小枝＋微細な杉・ヒノキ針葉ファン群
  for (let row = 0; row < 28; row++) {
    const t = row / 27; // 0 (base) .. 1 (tip)
    const cy = s * (0.90 - t * 0.78);
    const maxSpread = s * (0.44 * Math.sin(t * Math.PI * 0.85 + 0.28));

    [-1, 1].forEach((side) => {
      const subLen = maxSpread * (0.75 + rand() * 0.35);
      const ex = s * 0.5 + side * subLen;
      const ey = cy - subLen * (0.28 + rand() * 0.22);

      // 小枝軸
      ctx.strokeStyle = "#3b3022";
      ctx.lineWidth = 3.2 * (1.0 - t * 0.5);
      ctx.beginPath();
      ctx.moveTo(s * 0.5, cy);
      ctx.lineTo(ex, ey);
      ctx.stroke();

      // 小枝に沿う針葉クラスター
      const needles = 18;
      for (let n = 0; n < needles; n++) {
        const nt = n / (needles - 1);
        const nx = s * 0.5 + (ex - s * 0.5) * nt;
        const ny = cy + (ey - cy) * nt;
        const nLen = (18 + rand() * 24) * (1.0 - nt * 0.35);
        const baseAng = Math.atan2(ey - cy, ex - s * 0.5);

        [-1, 1].forEach((ns) => {
          const ang = baseAng + ns * (0.45 + rand() * 0.45);
          // 枝元は暗め、枝先はやや明るい緑（自然な明暗差）
          const gVal = Math.floor(66 + (nt * 0.6 + t * 0.4) * 48 + rand() * 20);
          const rVal = Math.floor(gVal * 0.56);
          const bVal = Math.floor(gVal * 0.44);
          ctx.strokeStyle = `rgb(${rVal},${gVal},${bVal})`;
          ctx.lineWidth = 3.6 + rand() * 2.4;
          ctx.beginPath();
          ctx.moveTo(nx, ny);
          ctx.lineTo(nx + Math.cos(ang) * nLen, ny + Math.sin(ang) * nLen);
          ctx.stroke();
        });
      }
    });
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

// ============================================================================
// 3. 広葉樹（ブナ・ミズナラ）葉群クラスター アルファカットテクスチャ（512×512）
// ============================================================================

function createBroadleafClusterTexture() {
  const s = 512;
  const c = document.createElement("canvas");
  c.width = s;
  c.height = s;
  const ctx = c.getContext("2d");
  ctx.clearRect(0, 0, s, s);

  const rand = makePrng(8837);

  // 内部の細い小枝シルエット
  ctx.strokeStyle = "#3f3023";
  ctx.lineWidth = 5;
  ctx.lineCap = "round";
  for (let b = 0; b < 5; b++) {
    const ang = -Math.PI * 0.85 + (b / 4) * Math.PI * 0.7;
    ctx.beginPath();
    ctx.moveTo(s * 0.5, s * 0.88);
    ctx.quadraticCurveTo(
      s * 0.5 + Math.cos(ang) * 90,
      s * 0.55,
      s * 0.5 + Math.cos(ang) * 170,
      s * 0.5 + Math.sin(ang) * 170
    );
    ctx.stroke();
  }

  // 重なり合う約95枚の尖頭楕円葉（中心は暗く外周はやや明るく）
  for (let i = 0; i < 95; i++) {
    const rad = Math.sqrt(rand()) * (s * 0.39);
    const theta = rand() * Math.PI * 2;
    const lx = s * 0.5 + Math.cos(theta) * rad;
    const ly = s * 0.5 + Math.sin(theta) * rad;
    const leafLen = 26 + rand() * 26;
    const leafW = leafLen * (0.44 + rand() * 0.16);
    const rot = theta + (rand() - 0.5) * 1.1;

    const rimLight = rad / (s * 0.39);
    const g = Math.floor(74 + rimLight * 54 + rand() * 24);
    const r = Math.floor(g * (0.58 + rand() * 0.14));
    const b = Math.floor(g * (0.38 + rand() * 0.08));

    ctx.save();
    ctx.translate(lx, ly);
    ctx.rotate(rot);
    ctx.fillStyle = `rgb(${r},${g},${b})`;
    ctx.beginPath();
    ctx.moveTo(-leafLen * 0.5, 0);
    ctx.quadraticCurveTo(0, -leafW, leafLen * 0.5, 0);
    ctx.quadraticCurveTo(0, leafW, -leafLen * 0.5, 0);
    ctx.closePath();
    ctx.fill();

    // 葉脈ハイライト
    ctx.strokeStyle = `rgba(${Math.min(255, r + 28)},${Math.min(255, g + 32)},${b},0.35)`;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-leafLen * 0.42, 0);
    ctx.lineTo(leafLen * 0.40, 0);
    ctx.stroke();
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

// ============================================================================
// 4. 路肩・法面 雑草＆ススキ束 アルファカットテクスチャ（256×256）
// ============================================================================

function createGrassTuftTexture() {
  const s = 256;
  const c = document.createElement("canvas");
  c.width = s;
  c.height = s;
  const ctx = c.getContext("2d");
  ctx.clearRect(0, 0, s, s);

  const rand = makePrng(5521);
  for (let i = 0; i < 42; i++) {
    const bx = s * (0.18 + rand() * 0.64);
    const lean = (bx - s * 0.5) * (0.65 + rand() * 0.85) + (rand() - 0.5) * 45;
    const h = s * (0.42 + rand() * 0.50);
    const isDry = rand() < 0.22;

    const g = isDry ? Math.floor(118 + rand() * 28) : Math.floor(78 + rand() * 58);
    const r = isDry ? Math.floor(136 + rand() * 32) : Math.floor(g * 0.64);
    const b = isDry ? Math.floor(70 + rand() * 20) : Math.floor(g * 0.36);

    const grad = ctx.createLinearGradient(bx, s, bx + lean, s - h);
    grad.addColorStop(0.0, `rgb(${Math.floor(r * 0.55)},${Math.floor(g * 0.55)},${Math.floor(b * 0.55)})`);
    grad.addColorStop(1.0, `rgb(${r},${g},${b})`);

    ctx.strokeStyle = grad;
    ctx.lineWidth = 3.2 + rand() * 3.0;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(bx, s);
    ctx.quadraticCurveTo(bx + lean * 0.35, s - h * 0.62, bx + lean, s - h);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

// ============================================================================
// 5. 統合ジオメトリビルダー（針葉樹クラウン / 広葉樹クラウン / 草束）
// ============================================================================

function buildConiferCrownGeometry() {
  const parts = [];
  const tiers = [
    { y: 1.9, r: 1.65, count: 7, pitch: 0.92, len: 1.95, w: 1.55, ao: 0.68 },
    { y: 3.0, r: 1.40, count: 7, pitch: 0.85, len: 1.75, w: 1.38, ao: 0.78 },
    { y: 4.1, r: 1.12, count: 6, pitch: 0.78, len: 1.48, w: 1.20, ao: 0.86 },
    { y: 5.1, r: 0.82, count: 6, pitch: 0.68, len: 1.20, w: 0.98, ao: 0.94 },
    { y: 6.0, r: 0.48, count: 5, pitch: 0.54, len: 0.92, w: 0.76, ao: 1.00 },
  ];

  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const euler = new THREE.Euler();
  const posV = new THREE.Vector3();
  const sclV = new THREE.Vector3(1, 1, 1);

  tiers.forEach((tier, ti) => {
    for (let i = 0; i < tier.count; i++) {
      const ang = (i / tier.count) * Math.PI * 2 + ti * 0.52;
      const card = new THREE.PlaneGeometry(tier.w, tier.len, 1, 2);
      // 枝元を原点に合わせ、わずかに下へしならせる（杉・ヒノキの枝垂れ）
      const p = card.attributes.position;
      const cols = new Float32Array(p.count * 3);
      for (let v = 0; v < p.count; v++) {
        const py = p.getY(v) + tier.len * 0.5; // 0 (base) .. len (tip)
        const t = py / tier.len;
        const droop = -t * t * 0.24;
        p.setY(v, py);
        p.setZ(v, droop);
        // 枝元は暗く、外周先端は明るく（擬似AO）
        const shade = tier.ao * (0.62 + 0.38 * t);
        cols[v * 3] = shade;
        cols[v * 3 + 1] = shade;
        cols[v * 3 + 2] = shade;
      }
      card.setAttribute("color", new THREE.BufferAttribute(cols, 3));
      card.computeVertexNormals();

      euler.set(tier.pitch, ang, 0, "YXZ");
      q.setFromEuler(euler);
      posV.set(Math.sin(ang) * 0.14, tier.y, Math.cos(ang) * 0.14);
      m4.compose(posV, q, sclV);
      card.applyMatrix4(m4);
      parts.push(card);
    }
  });

  // 樹冠頂部の3枚垂直クロスカード（上から見下ろしても尖塔シルエットを保持）
  for (let i = 0; i < 3; i++) {
    const topCard = new THREE.PlaneGeometry(1.05, 1.85);
    const cols = new Float32Array(topCard.attributes.position.count * 3).fill(0.98);
    topCard.setAttribute("color", new THREE.BufferAttribute(cols, 3));
    topCard.rotateY((i * Math.PI) / 3);
    topCard.translate(0, 6.75, 0);
    parts.push(topCard);
  }

  return mergeGeometriesWithColor(parts);
}

function buildBroadleafCrownGeometry() {
  const parts = [];
  const rand = makePrng(6421);
  const clusters = [
    { cx: 0.0, cy: 3.65, cz: 0.0, r: 1.35, cards: 12 },
    { cx: 0.92, cy: 2.95, cz: 0.52, r: 1.02, cards: 8 },
    { cx: -0.88, cy: 3.05, cz: -0.48, r: 1.06, cards: 8 },
  ];

  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const euler = new THREE.Euler();
  const posV = new THREE.Vector3();
  const sclV = new THREE.Vector3(1, 1, 1);

  clusters.forEach((cl) => {
    for (let i = 0; i < cl.cards; i++) {
      const sz = cl.r * (1.15 + rand() * 0.55);
      const card = new THREE.PlaneGeometry(sz, sz);

      // 球状クラスタ内に散らした交差葉カード
      const u = rand() * Math.PI * 2;
      const v = Math.acos(2 * rand() - 1);
      const dist = cl.r * (0.25 + rand() * 0.65);
      const px = cl.cx + Math.sin(v) * Math.cos(u) * dist;
      const py = cl.cy + Math.cos(v) * dist * 0.78;
      const pz = cl.cz + Math.sin(v) * Math.sin(u) * dist;

      // 上部・外周ほど明るく、樹冠下部・内側は暗く（擬似球面AO）
      const heightFactor = Math.max(0.55, Math.min(1.05, (py - 1.8) / 2.6));
      const cols = new Float32Array(card.attributes.position.count * 3);
      for (let k = 0; k < card.attributes.position.count; k++) {
        cols[k * 3] = heightFactor;
        cols[k * 3 + 1] = heightFactor;
        cols[k * 3 + 2] = heightFactor;
      }
      card.setAttribute("color", new THREE.BufferAttribute(cols, 3));

      euler.set((rand() - 0.5) * 1.4, rand() * Math.PI * 2, (rand() - 0.5) * 0.9);
      q.setFromEuler(euler);
      posV.set(px, py, pz);
      m4.compose(posV, q, sclV);
      card.applyMatrix4(m4);
      parts.push(card);
    }
  });

  return mergeGeometriesWithColor(parts);
}

function buildFlaredTrunkGeometry(topR, botR, height) {
  const pts = [
    new THREE.Vector2(botR * 1.48, 0.0),
    new THREE.Vector2(botR * 1.08, height * 0.14),
    new THREE.Vector2(botR * 0.88, height * 0.45),
    new THREE.Vector2(topR, height),
  ];
  return new THREE.LatheGeometry(pts, 9);
}

function buildGrassTuftGeometry() {
  const parts = [];
  for (let i = 0; i < 3; i++) {
    const card = new THREE.PlaneGeometry(0.62, 0.52);
    card.translate(0, 0.25, 0);
    card.rotateY((i * Math.PI) / 3);
    const cols = new Float32Array(card.attributes.position.count * 3);
    const p = card.attributes.position;
    for (let v = 0; v < p.count; v++) {
      const shade = p.getY(v) > 0.2 ? 1.0 : 0.62;
      cols[v * 3] = shade;
      cols[v * 3 + 1] = shade;
      cols[v * 3 + 2] = shade;
    }
    card.setAttribute("color", new THREE.BufferAttribute(cols, 3));
    parts.push(card);
  }
  return mergeGeometriesWithColor(parts);
}

// ============================================================================
// 6. 公開エントリポイント（全樹木＋路肩・法面草束をInstancedMeshで構築）
// ============================================================================

/** 電気室の敷地と、そのまわり margin[m] の中か */
const isInYard = (x, z, margin) => x > YARD.x0 && x < YARD.x1 + margin && z > YARD.z0 - margin && z < YARD.z1 + margin;

export function buildPhotorealFoliage({ roadCx, portalZ, sampleH }) {
  const g = new THREE.Group();
  g.name = "Photoreal_AlphaCut_Foliage";

  const rand = makePrng(20269);
  const barkPBR = createBarkPBR();
  const trunkMat = new THREE.MeshStandardMaterial({
    map: barkPBR.map,
    normalMap: barkPBR.normalMap,
    normalScale: new THREE.Vector2(1.2, 1.2),
    roughness: 0.94,
    metalness: 0.0,
  });

  const coniferMat = new THREE.MeshStandardMaterial({
    map: createConiferBoughTexture(),
    alphaTest: 0.40,
    vertexColors: true,
    roughness: 0.86,
    metalness: 0.0,
    side: THREE.DoubleSide,
  });

  const broadleafMat = new THREE.MeshStandardMaterial({
    map: createBroadleafClusterTexture(),
    alphaTest: 0.42,
    vertexColors: true,
    roughness: 0.82,
    metalness: 0.0,
    side: THREE.DoubleSide,
  });

  const grassMat = new THREE.MeshStandardMaterial({
    map: createGrassTuftTexture(),
    alphaTest: 0.38,
    vertexColors: true,
    roughness: 0.88,
    metalness: 0.0,
    side: THREE.DoubleSide,
  });

  const coniferSpots = [];
  const broadSpots = [];

  for (let i = 0; i < 135; i++) {
    const tx = roadCx + (rand() - 0.5) * 70;
    const tz = portalZ - 26 + rand() * 46;
    const dx = Math.abs(tx - roadCx);

    // 道路・擁壁・法枠・坑門直上（落石防護柵）と干渉しない配置
    if (tz > portalZ - 1.8 && dx < 13.0) continue;
    if (tz > portalZ - 3.6 && tz <= portalZ - 1.8 && dx < 7.6) continue;

    const ty = sampleH(tx, tz);
    if (ty < 4.5) continue;
    const sc = 0.78 + rand() * 0.78;
    if (rand() < 0.62) {
      coniferSpots.push({ x: tx, y: ty - 0.25, z: tz, sc, rot: rand() * Math.PI * 2 });
    } else {
      broadSpots.push({ x: tx, y: ty - 0.22, z: tz, sc, rot: rand() * Math.PI * 2 });
    }
  }

  // 擁壁のない区間の山側と谷側
  for (let i = 0; i < 300; i++) {
    const side = rand() < 0.62 ? -1 : 1;
    const near = side < 0 ? 12.5 : 15.0;
    const tx = roadCx + side * (near + Math.pow(rand(), 1.35) * 52);
    const tz = portalZ + 42 + rand() * (ROAD_START_Z + 40 - (portalZ + 42));
    const ty = sampleH(tx, tz);
    if (isInYard(tx, tz, 3)) continue;
    const spot = { x: tx, y: ty - 0.25, z: tz, sc: 0.85 + rand() * 0.95, rot: rand() * Math.PI * 2 };
    (rand() < 0.66 ? coniferSpots : broadSpots).push(spot);
  }
  // 道路の起点側を閉じる林
  for (let i = 0; i < 26; i++) {
    const tx = roadCx + (rand() - 0.5) * 26;
    const tz = ROAD_START_Z + 9 + rand() * 24;
    (rand() < 0.6 ? coniferSpots : broadSpots).push({
      x: tx, y: sampleH(tx, tz) - 0.25, z: tz, sc: 0.9 + rand() * 0.7, rot: rand() * Math.PI * 2,
    });
  }

  const dummy = new THREE.Object3D();
  const tint = new THREE.Color();

  // 1. 針葉樹（杉・ヒノキ）
  if (coniferSpots.length > 0) {
    const cTrunkGeo = buildFlaredTrunkGeometry(0.08, 0.24, 5.4);
    const cCrownGeo = buildConiferCrownGeometry();
    const cTrunks = new THREE.InstancedMesh(cTrunkGeo, trunkMat, coniferSpots.length);
    const cCrowns = new THREE.InstancedMesh(cCrownGeo, coniferMat, coniferSpots.length);
    cTrunks.castShadow = true;
    cTrunks.receiveShadow = true;
    cCrowns.castShadow = true;
    cCrowns.receiveShadow = true;

    coniferSpots.forEach((t, i) => {
      dummy.position.set(t.x, t.y, t.z);
      dummy.rotation.set((rand() - 0.5) * 0.05, t.rot, (rand() - 0.5) * 0.05);
      dummy.scale.setScalar(t.sc);
      dummy.updateMatrix();
      cTrunks.setMatrixAt(i, dummy.matrix);
      cCrowns.setMatrixAt(i, dummy.matrix);

      // 個体ごとの微妙な色相・明度差（テクスチャ色に乗算されるため高明度寄りで乗算）
      tint.setHSL(0.30 + (rand() - 0.5) * 0.05, 0.16 + rand() * 0.14, 0.80 + rand() * 0.24);
      cCrowns.setColorAt(i, tint);
    });
    cTrunks.instanceMatrix.needsUpdate = true;
    cCrowns.instanceMatrix.needsUpdate = true;
    if (cCrowns.instanceColor) cCrowns.instanceColor.needsUpdate = true;
    g.add(cTrunks, cCrowns);
  }

  // 2. 広葉樹（ブナ・ミズナラ）
  if (broadSpots.length > 0) {
    const bTrunkGeo = buildFlaredTrunkGeometry(0.11, 0.26, 3.0);
    const bCrownGeo = buildBroadleafCrownGeometry();
    const bTrunks = new THREE.InstancedMesh(bTrunkGeo, trunkMat, broadSpots.length);
    const bCrowns = new THREE.InstancedMesh(bCrownGeo, broadleafMat, broadSpots.length);
    bTrunks.castShadow = true;
    bTrunks.receiveShadow = true;
    bCrowns.castShadow = true;
    bCrowns.receiveShadow = true;

    broadSpots.forEach((t, i) => {
      dummy.position.set(t.x, t.y, t.z);
      dummy.rotation.set((rand() - 0.5) * 0.06, t.rot, (rand() - 0.5) * 0.06);
      dummy.scale.setScalar(t.sc);
      dummy.updateMatrix();
      bTrunks.setMatrixAt(i, dummy.matrix);
      bCrowns.setMatrixAt(i, dummy.matrix);

      tint.setHSL(0.26 + (rand() - 0.5) * 0.08, 0.18 + rand() * 0.18, 0.82 + rand() * 0.24);
      bCrowns.setColorAt(i, tint);
    });
    bTrunks.instanceMatrix.needsUpdate = true;
    bCrowns.instanceMatrix.needsUpdate = true;
    if (bCrowns.instanceColor) bCrowns.instanceColor.needsUpdate = true;
    g.add(bTrunks, bCrowns);
  }

  // 3. 路肩・擁壁際・法枠内の放射状雑草＆ススキ束（140箇所）
  const grassGeo = buildGrassTuftGeometry();
  const grassSpots = [];
  for (let i = 0; i < 140; i++) {
    const side = rand() > 0.5 ? 1 : -1;
    const z = portalZ + 0.8 + rand() * 24.5;
    const onSlope = rand() > 0.32;
    if (onSlope && side > 0 && rand() < 0.86) continue; // 右はモルタル吹付け。割れ目の草だけ
    let x, y;
    if (onSlope) {
      x = roadCx + side * (6.4 + rand() * 6.8);
      y = sampleH(x, z);
    } else {
      // 歩道の擁壁際（ガードレール外側）の雑草
      x = side < 0 ? -2.36 + (rand() - 0.5) * 0.18 : 7.92 + (rand() - 0.5) * 0.18;
      if (side < 0 && z > -1.7 && z < 1.2) continue; // TIB基礎・制御盤と非干渉
      y = 0.14;
    }
    grassSpots.push({ x, y, z, sc: 0.65 + rand() * 0.95, rot: rand() * Math.PI * 2 });
  }

  // 擁壁のない区間の路肩ぎわと斜面の裾
  for (let i = 0; i < 300; i++) {
    const side = rand() < 0.6 ? -1 : 1;
    const z = portalZ + 40 + Math.pow(rand(), 0.9) * 150;
    const d = 5.55 + Math.pow(rand(), 1.6) * 7.5;
    const x = roadCx + side * d;
    if (side < 0 && d < 8 && z > DISTURBED.z0 && z < DISTURBED.z1) continue; // 表示板の工事で荒れた所
    if (isInYard(x, z, 0.4)) continue;
    grassSpots.push({ x, y: sampleH(x, z), z, sc: 0.6 + rand() * 0.95, rot: rand() * Math.PI * 2 });
  }

  // 歩道のない区間の路肩。柵の外側に寄って生える
  for (let i = 0; i < 260; i++) {
    const side = rand() < 0.5 ? -1 : 1;
    const z = WALK_END_Z + 1 + rand() * (ROAD_START_Z - WALK_END_Z - 4);
    if (side < 0 && z > DISTURBED.z0 && z < DISTURBED.z1) continue;
    grassSpots.push({ x: roadCx + side * (4.85 + Math.pow(rand(), 0.8) * 0.65), y: 0.12, z, sc: 0.28 + rand() * 0.42, rot: rand() * Math.PI * 2 });
  }

  const grassInst = new THREE.InstancedMesh(grassGeo, grassMat, grassSpots.length);
  grassInst.castShadow = true;
  grassInst.receiveShadow = true;
  grassSpots.forEach((s, i) => {
    dummy.position.set(s.x, s.y - 0.02, s.z);
    dummy.rotation.set(0, s.rot, 0);
    dummy.scale.set(s.sc, s.sc * (0.85 + rand() * 0.35), s.sc);
    dummy.updateMatrix();
    grassInst.setMatrixAt(i, dummy.matrix);
    tint.setHSL(0.26 + (rand() - 0.5) * 0.07, 0.14 + rand() * 0.16, 0.82 + rand() * 0.24);
    grassInst.setColorAt(i, tint);
  });
  grassInst.instanceMatrix.needsUpdate = true;
  if (grassInst.instanceColor) grassInst.instanceColor.needsUpdate = true;
  g.add(grassInst);

  return g;
}
