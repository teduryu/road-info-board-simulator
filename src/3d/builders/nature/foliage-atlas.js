/**
 * 4月下旬の木と草の絵。全部を1枚にまとめ、材質を1つで済ませる
 *
 * - 杉: 植えて30年の細い木。葉は濃い緑に、花粉を飛ばし終えた雄花の茶色が少し残る。幹の下半分は枝が枯れ上がっている
 * - 広葉樹: 開いたばかりの明るい黄緑の葉。枝がまだ透けて見える。赤茶の新芽の木も混じる
 * - 山桜: 花と赤茶の若葉が同時に出る
 * - 草: 伸び始めた緑と、去年の枯れ草、枯れすすき
 */

import * as THREE from "three";
import { makePrng } from "../../utils/random.js";

const SIZE = 2048;
/** 画素を読み返すので、GPUを使わずに描く。使うと、読み返しを待つ間だけ開くのが遅れる */
const CPU = { willReadFrequently: true };

/** 名前 → [x, y, 幅, 高さ]。左上が原点 */
const CELLS = {
  cedarA: [0, 0, 336, 1024],
  cedarB: [336, 0, 336, 1024],
  cedarC: [672, 0, 352, 1024],
  freshA: [1024, 0, 512, 512],
  freshB: [1536, 0, 512, 512],
  bronze: [1024, 512, 512, 512],
  cherry: [1536, 512, 512, 512],
  bough: [0, 1024, 512, 512],
  leaves: [512, 1024, 512, 512],
  blossom: [1024, 1024, 512, 512],
  buds: [1536, 1024, 512, 512],
  susuki: [0, 1536, 512, 512],
  grassNew: [512, 1536, 256, 256],
  grassDry: [768, 1536, 256, 256],
  fern: [512, 1792, 256, 256],
  sprout: [768, 1792, 256, 256],
  shrub: [1024, 1536, 512, 512],
  yamabuki: [1536, 1536, 512, 512],
};

const TAU = Math.PI * 2;
const rgb = (c, k) => `rgb(${(c[0] * k) | 0},${(c[1] * k) | 0},${(c[2] * k) | 0})`;
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

function stroke(ctx, x0, y0, x1, y1, width, style) {
  ctx.strokeStyle = style;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1, y1);
  ctx.stroke();
}

// ---------------------------------------------------------------- 杉

const CEDAR_DARK = [34, 50, 30];
const CEDAR_LIGHT = [104, 126, 66];
const CEDAR_BROWN = [138, 108, 56];

/** 先の跳ね上がった、房のような杉の葉のかたまり */
function cedarTuft(ctx, rand, x, y, r, dir, light) {
  const brown = rand() < 0.13;
  for (let i = 0; i < 15; i++) {
    const a = dir + (rand() - 0.5) * 2.5;
    const len = r * (0.5 + rand() * 0.6);
    const ex = x + Math.cos(a) * len;
    const ey = y + Math.sin(a) * len * 0.75 - len * 0.1;
    // 上を向いた房の先ほど明るい
    const up = Math.max(0, (y - ey) / r + 0.35);
    const k = light * (0.55 + 0.6 * up) * (0.8 + rand() * 0.4);
    const c = mix(CEDAR_DARK, brown && rand() < 0.6 ? CEDAR_BROWN : CEDAR_LIGHT, Math.min(1, k * 0.85));
    stroke(ctx, x, y, ex, ey, 1.6 + rand() * 2.2, rgb(c, 1));
  }
}

/** 1本の杉。高さ18m、幅6mの絵 */
function drawCedar(ctx, w, h, seed, crownBase, spread) {
  const rand = makePrng(seed);
  const cx = w / 2;
  ctx.lineCap = "round";
  // 幹。下ほど太く、縦に裂けた樹皮
  for (let y = h; y > h * 0.1; y -= 4) {
    const half = 2 + 6.5 * (y / h);
    for (let i = -3; i <= 3; i++) {
      const edge = 1 - Math.abs(i) / 4;
      const k = (0.55 + 0.5 * edge) * (0.75 + rand() * 0.5);
      ctx.fillStyle = rgb([104, 80, 62], k);
      ctx.fillRect(cx + (i / 3.5) * half - half / 7, y - 5, half / 3.2, 6);
    }
  }
  // 枯れ上がった細い枝
  for (let i = 0; i < 46; i++) {
    const y = h * (crownBase - 0.05 + rand() * (0.9 - crownBase));
    const s = rand() < 0.5 ? -1 : 1;
    const len = w * (0.05 + rand() * 0.16);
    stroke(ctx, cx, y, cx + s * len, y + len * (rand() * 0.5 - 0.05), 1.1 + rand(), rgb([92, 82, 72], 0.7 + rand() * 0.4));
  }
  const halfWidth = (t) => w * spread * Math.pow(t, 0.72) * (1 - 0.35 * Math.max(0, (t - 0.82) / 0.18)) + 3;
  const top = h * 0.012;
  const len = h * crownBase - top;
  // 下の枝から上の枝へ重ねる
  const LEVELS = 54;
  for (let i = LEVELS; i >= 0; i--) {
    const t = i / LEVELS;
    const y = top + t * len;
    const hw = halfWidth(t) * (0.82 + rand() * 0.34);
    const n = 3 + Math.round(t * 8);
    for (let k = 0; k < n; k++) {
      const u = n === 1 ? 0 : (k / (n - 1)) * 2 - 1 + (rand() - 0.5) * 0.3;
      if (rand() < 0.07) continue; // 幹の透ける所
      const x = cx + u * hw;
      const ty = y + Math.abs(u) * hw * 0.34 + (rand() - 0.5) * 9;
      const light = (0.5 + 0.55 * Math.abs(u)) * (1.06 - 0.35 * t);
      cedarTuft(ctx, rand, x, ty, 12 + 13 * Math.min(1, t * 2.2), Math.PI / 2 - u * 1.15, light);
    }
  }
}

/** 手前の杉に足す1本の枝。下が付け根、上が枝先 */
function drawBough(ctx, w, h) {
  const rand = makePrng(7741);
  ctx.lineCap = "round";
  stroke(ctx, w / 2, h * 0.98, w / 2, h * 0.1, 7, "#4b3a2b");
  for (let i = 0; i < 17; i++) {
    const t = i / 16;
    const y = h * (0.9 - t * 0.78);
    const reach = w * 0.44 * Math.sin(t * Math.PI * 0.78 + 0.42);
    [-1, 1].forEach((s) => {
      const ex = w / 2 + s * reach * (0.75 + rand() * 0.35);
      const ey = y - reach * 0.55;
      stroke(ctx, w / 2, y, ex, ey, 3.2, "#4a3e2c");
      for (let k = 0; k < 7; k++) {
        const u = (k + 1) / 7;
        cedarTuft(ctx, rand, w / 2 + (ex - w / 2) * u, y + (ey - y) * u, 30, s > 0 ? -0.5 : Math.PI + 0.5, 0.45 + 0.5 * (u * 0.5 + t * 0.5));
      }
    });
  }
}

// ---------------------------------------------------------------- 広葉樹

/** 葉のかたまり。中は暗く、上と縁は明るい。葉の間から向こうが透ける */
function leafBlob(ctx, rand, cx, cy, r, n, size, palette, shadeFrom) {
  for (let i = 0; i < n; i++) {
    const a = rand() * TAU;
    const q = Math.sqrt(rand());
    const x = cx + Math.cos(a) * q * r;
    const y = cy + Math.sin(a) * q * r * 0.8;
    const lit = 0.62 + 0.26 * ((cy - y) / r) + 0.2 * (shadeFrom - y / ctx.canvas.height) + 0.22 * rand();
    const c = palette[(rand() * palette.length) | 0];
    ctx.fillStyle = rgb(c, Math.max(0.42, Math.min(1.08, lit + 0.1)));
    const s = size * (0.65 + rand() * 0.7);
    ctx.beginPath();
    ctx.ellipse(x, y, s, s * (0.5 + rand() * 0.25), rand() * Math.PI, 0, TAU);
    ctx.fill();
  }
}

function branches(ctx, rand, x, y, a, len, width, depth, tips, color) {
  const ex = x + Math.cos(a) * len;
  const ey = y + Math.sin(a) * len;
  stroke(ctx, x, y, ex, ey, width, rgb(color, 0.75 + rand() * 0.4));
  if (depth === 0) {
    tips.push([ex, ey]);
    return;
  }
  const n = depth > 2 ? 3 : 2;
  for (let i = 0; i < n; i++) {
    const turn = (i - (n - 1) / 2) * (0.75 - depth * 0.05) + (rand() - 0.5) * 0.35;
    branches(ctx, rand, ex, ey, a + turn, len * (0.66 + rand() * 0.16), width * 0.6, depth - 1, tips, color);
  }
}

/** 1本の広葉樹。幅も高さも10mの絵 */
function drawBroad(ctx, w, h, { seed, palette, leaf, perTip, bark = [112, 102, 90] }) {
  const rand = makePrng(seed);
  ctx.lineCap = "round";
  const tips = [];
  branches(ctx, rand, w / 2, h, -Math.PI / 2, h * 0.27, 13, 4, tips, bark);
  tips.sort((a, b) => b[1] - a[1]);
  tips.forEach(([x, y]) => {
    // 絵の端で切れないよう、内側へ寄せる
    const r = h * (0.055 + rand() * 0.03);
    leafBlob(ctx, rand, Math.max(r + 6, Math.min(w - r - 6, x)), Math.max(r + 4, Math.min(h * 0.8, y)), r, perTip, leaf, palette, 0.55);
  });
}

/** 手前の木の、葉のかたまり1つ */
function drawCluster(ctx, w, h, { seed, palette, leaf, n }) {
  const rand = makePrng(seed);
  ctx.lineCap = "round";
  const tips = [];
  for (let i = 0; i < 6; i++) branches(ctx, rand, w / 2, h / 2, rand() * TAU, w * 0.14, 5, 2, tips, [100, 88, 74]);
  tips.forEach(([x, y]) => leafBlob(ctx, rand, Math.max(50, Math.min(w - 50, x)), Math.max(44, Math.min(h - 44, y)), 42, n, leaf, palette, 0.5));
}

/** 株立ちの低木。根元から枝が分かれ、葉は低い所まで付く */
function drawShrub(ctx, w, h) {
  const rand = makePrng(15);
  ctx.lineCap = "round";
  const tips = [];
  for (let i = 0; i < 9; i++) branches(ctx, rand, w / 2 + (i - 4) * 9, h, -Math.PI / 2 + (i - 4) * 0.24, h * (0.3 - Math.abs(i - 4) * 0.02), 5, 2, tips, [104, 90, 74]);
  for (let i = 0; i < 16; i++) tips.push([w * (0.18 + rand() * 0.64), h * (0.62 + rand() * 0.3)]);
  tips.sort((a, b) => b[1] - a[1]).forEach(([x, y]) => {
    leafBlob(ctx, rand, Math.max(44, Math.min(w - 44, x)), Math.max(44, Math.min(h - 26, y)), 36, 30, 6, [...FRESH, [96, 122, 54]], 0.7);
  });
}

const FRESH = [[142, 164, 78], [126, 152, 68], [160, 176, 98], [112, 140, 62]];
const FRESH_OAK = [[168, 174, 98], [146, 158, 78], [184, 184, 120], [128, 146, 66]];
const BRONZE = [[152, 130, 88], [144, 136, 82], [160, 140, 104], [134, 140, 76]];
const CHERRY = [[246, 224, 224], [240, 212, 214], [250, 236, 234], [242, 220, 218], [186, 120, 92], [170, 128, 82]];

// ---------------------------------------------------------------- 草

function blades(ctx, w, h, { seed, n, tall, colors, width, lean = 0.5 }) {
  const rand = makePrng(seed);
  ctx.lineCap = "round";
  for (let i = 0; i < n; i++) {
    const x = w * (0.22 + rand() * 0.56);
    const len = h * tall * (0.45 + rand() * 0.55);
    const dx = ((x - w / 2) * 0.9 + (rand() - 0.5) * w * 0.3) * lean * 2;
    const c = colors[(rand() * colors.length) | 0];
    const grad = ctx.createLinearGradient(0, h, 0, h - len);
    grad.addColorStop(0, rgb(c, 0.5));
    grad.addColorStop(0.5, rgb(c, 0.9));
    grad.addColorStop(1, rgb(c, 1.05));
    ctx.strokeStyle = grad;
    ctx.lineWidth = width * (0.7 + rand() * 0.6);
    ctx.beginPath();
    ctx.moveTo(x, h);
    ctx.quadraticCurveTo(x + dx * 0.2, h - len * 0.75, Math.max(5, Math.min(w - 5, x + dx)), h - len + 4);
    ctx.stroke();
  }
}

const GREEN_NEW = [[126, 158, 62], [108, 142, 54], [146, 170, 78]];
const STRAW = [[196, 176, 124], [180, 158, 108], [208, 190, 142], [162, 140, 96]];

/** 枯れすすき。冬を越して穂の綿は飛び、茎は折れ、根元から新しい葉が出ている */
function drawSusuki(ctx, w, h) {
  blades(ctx, w, h, { seed: 31, n: 70, tall: 0.72, colors: STRAW, width: 4.2, lean: 0.75 });
  const rand = makePrng(32);
  ctx.lineCap = "round";
  for (let i = 0; i < 17; i++) {
    const x = w * (0.34 + rand() * 0.32);
    const tx = Math.max(30, Math.min(w - 30, x + (x - w / 2) * (0.9 + rand()) + (rand() - 0.5) * 60));
    const ty = h * (0.05 + rand() * 0.24);
    const c = STRAW[(rand() * 4) | 0];
    const broken = rand() < 0.3;
    stroke(ctx, x, h, broken ? (x + tx) / 2 : tx, broken ? h * 0.5 : ty, 3, rgb(c, 0.86));
    if (broken) {
      stroke(ctx, (x + tx) / 2, h * 0.5, tx + (tx - x) * 0.5, h * 0.62, 2.6, rgb(c, 0.8));
      continue;
    }
    for (let k = 0; k < 9; k++) {
      const a = -Math.PI / 2 + (tx - x) / 220 + (rand() - 0.5) * 0.9;
      stroke(ctx, tx, ty + 4, tx + Math.cos(a) * (18 + rand() * 26), ty + 12 + Math.sin(a) * (12 + rand() * 22), 1.8, rgb([204, 192, 164], 0.85 + rand() * 0.2));
    }
  }
  blades(ctx, w, h, { seed: 33, n: 34, tall: 0.34, colors: GREEN_NEW, width: 4.4 });
}

function drawFern(ctx, w, h) {
  const rand = makePrng(77);
  ctx.lineCap = "round";
  for (let i = 0; i < 9; i++) {
    const a = -Math.PI / 2 + (i - 4) * 0.3 + (rand() - 0.5) * 0.15;
    const len = h * (0.55 + rand() * 0.3);
    const old = rand() < 0.35; // 越冬した葉は色が濃い
    const c = old ? [72, 98, 46] : [116, 152, 62];
    for (let k = 1; k < 16; k++) {
      const t = k / 16;
      const x = w / 2 + Math.cos(a) * len * t;
      const y = h + Math.sin(a) * len * t + t * t * h * 0.16;
      const leaf = w * 0.1 * Math.sin(Math.PI * Math.min(1, t + 0.1));
      [-1, 1].forEach((s) => stroke(ctx, x, y, x + Math.cos(a + s * 1.2) * leaf, y + Math.sin(a + s * 1.2) * leaf, 4.4, rgb(c, 0.66 + 0.4 * t + rand() * 0.1)));
    }
  }
}

function drawYamabuki(ctx, w, h) {
  const rand = makePrng(91);
  ctx.lineCap = "round";
  for (let i = 0; i < 34; i++) {
    const s = (rand() - 0.5) * 2;
    const tx = w / 2 + s * w * 0.43;
    const ty = h * (0.16 + Math.abs(s) * 0.4 + rand() * 0.2);
    for (let k = 0; k <= 22; k++) {
      const t = k / 22;
      const x = w / 2 + (tx - w / 2) * t * t * 0.9 + s * w * 0.06 * t;
      const y = h - (h - ty) * Math.sin(t * Math.PI * 0.58) * 1.03;
      const flower = t > 0.35 && rand() < 0.42;
      ctx.fillStyle = flower ? rgb([240, 186, 34], 0.86 + rand() * 0.18) : rgb(GREEN_NEW[k % 3], 0.55 + 0.45 * t);
      ctx.beginPath();
      ctx.ellipse(x + (rand() - 0.5) * 16, y + (rand() - 0.5) * 14, flower ? 7 : 10, flower ? 6.5 : 4.5, rand() * Math.PI, 0, TAU);
      ctx.fill();
    }
  }
}

const DRAW = {
  cedarA: (c, w, h) => drawCedar(c, w, h, 101, 0.56, 0.30),
  cedarB: (c, w, h) => drawCedar(c, w, h, 202, 0.66, 0.33),
  cedarC: (c, w, h) => drawCedar(c, w, h, 303, 0.5, 0.26),
  freshA: (c, w, h) => drawBroad(c, w, h, { seed: 11, palette: FRESH, leaf: 6, perTip: 34 }),
  freshB: (c, w, h) => drawBroad(c, w, h, { seed: 12, palette: FRESH_OAK, leaf: 5, perTip: 30 }),
  bronze: (c, w, h) => drawBroad(c, w, h, { seed: 13, palette: BRONZE, leaf: 4, perTip: 22 }),
  cherry: (c, w, h) => drawBroad(c, w, h, { seed: 14, palette: CHERRY, leaf: 4.6, perTip: 42, bark: [84, 68, 62] }),
  bough: drawBough,
  leaves: (c, w, h) => drawCluster(c, w, h, { seed: 21, palette: FRESH, leaf: 9.5, n: 17 }),
  blossom: (c, w, h) => drawCluster(c, w, h, { seed: 22, palette: CHERRY, leaf: 5.5, n: 46 }),
  buds: (c, w, h) => drawCluster(c, w, h, { seed: 23, palette: FRESH_OAK, leaf: 7, n: 17 }),
  susuki: drawSusuki,
  grassNew: (c, w, h) => blades(c, w, h, { seed: 41, n: 54, tall: 0.82, colors: [...GREEN_NEW, ...GREEN_NEW, STRAW[0]], width: 3.6 }),
  grassDry: (c, w, h) => blades(c, w, h, { seed: 42, n: 58, tall: 0.86, colors: [...STRAW, GREEN_NEW[1]], width: 3.2, lean: 0.75 }),
  fern: drawFern,
  sprout: (c, w, h) => blades(c, w, h, { seed: 43, n: 26, tall: 0.55, colors: GREEN_NEW, width: 5 }),
  shrub: drawShrub,
  yamabuki: drawYamabuki,
};

/**
 * 透明な所の色を、その絵の平均の色で埋める。埋めないと、遠くで絵が縮んだときに葉の縁が黒ずむ
 */
function fillTransparent(data) {
  Object.values(CELLS).forEach(([x0, y0, w, h]) => {
    const sum = [0, 0, 0];
    let n = 0;
    for (let y = y0; y < y0 + h; y += 3) {
      for (let x = x0; x < x0 + w; x += 3) {
        const i = (y * SIZE + x) * 4;
        if (data[i + 3] < 200) continue;
        for (let k = 0; k < 3; k++) sum[k] += data[i + k];
        n++;
      }
    }
    const mean = sum.map((v) => v / Math.max(1, n));
    for (let y = y0; y < y0 + h; y++) {
      for (let x = x0; x < x0 + w; x++) {
        const i = (y * SIZE + x) * 4;
        if (data[i + 3] > 40) continue;
        data[i] = mean[0];
        data[i + 1] = mean[1];
        data[i + 2] = mean[2];
      }
    }
  });
}

/** @returns {{ tex: THREE.Texture, uv: Record<string, [number, number, number, number]> }} uv は [左, 下, 右, 上] */
export function createFoliageAtlas() {
  const canvas = document.createElement("canvas");
  canvas.width = SIZE;
  canvas.height = SIZE;
  const ctx = canvas.getContext("2d", CPU);
  const uv = {};
  Object.entries(CELLS).forEach(([name, [x, y, w, h]]) => {
    const own = document.createElement("canvas");
    own.width = w;
    own.height = h;
    DRAW[name](own.getContext("2d", CPU), w, h);
    ctx.drawImage(own, x, y);
    uv[name] = [(x + 2) / SIZE, (y + h - 1) / SIZE, (x + w - 2) / SIZE, (y + 2) / SIZE];
  });
  const { data } = ctx.getImageData(0, 0, SIZE, SIZE);
  fillTransparent(data);
  const tex = new THREE.DataTexture(new Uint8Array(data.buffer), SIZE, SIZE, THREE.RGBAFormat);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return { tex, uv };
}

/** 木と草の材質。板の裏表で明るさを変えず、遠くで絵が縮んでも葉が痩せないようにする */
export function createFoliageMaterial(tex) {
  const mat = new THREE.MeshLambertMaterial({
    map: tex,
    vertexColors: true,
    alphaTest: 0.42,
    alphaToCoverage: true,
    side: THREE.DoubleSide,
  });
  mat.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <normal_fragment_begin>", "#include <normal_fragment_begin>\nnormal = normalize(vNormal);")
      .replace(
        "#include <map_fragment>",
        `#include <map_fragment>
        vec2 texel = vMapUv * ${SIZE.toFixed(1)};
        float lod = 0.5 * log2(max(dot(dFdx(texel), dFdx(texel)), dot(dFdy(texel), dFdy(texel))));
        diffuseColor.a *= 1.0 + max(0.0, lod) * 0.28;`
      );
  };
  return mat;
}
