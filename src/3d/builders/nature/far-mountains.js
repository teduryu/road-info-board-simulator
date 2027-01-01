/**
 * 道路を囲む遠くの山並み。手前の山と奥の山の2重で、杉の植林と新緑の雑木林をまだらに描く
 *
 * 植林と伐採の跡は、境がまっすぐな区画になる。雑木林には山桜が点々と混じる。奥の山の尾根を送電線が越える。
 * 山の形と、区画や鉄塔の場所は架空
 */

import * as THREE from "three";
import { BORE, PORTAL_Z, ROAD_START_Z } from "../../layout.js";
import { makePrng } from "../../utils/random.js";

const TAU = Math.PI * 2;
const CENTER_Z = (PORTAL_Z + ROAD_START_Z) / 2;
/** 絵の縦の長さ[m]。尾根から下へ測る */
const TEX_DEPTH = 96;

const PINE = [[44, 62, 42], [52, 72, 46], [38, 56, 40], [60, 78, 48]];
const YOUNG = [[96, 118, 62], [84, 108, 58]];
const WOOD = [[138, 156, 78], [120, 144, 70], [154, 168, 94], [108, 132, 66], [146, 140, 84], [128, 122, 78]];
const CHERRY = [[232, 210, 206], [224, 196, 192]];
const CUT = [[146, 126, 92], [132, 114, 84], [158, 140, 104]];

const shade = (c, k) => `rgb(${Math.min(255, c[0] * k) | 0},${Math.min(255, c[1] * k) | 0},${Math.min(255, c[2] * k) | 0})`;

/** 山の上での区画。a は回りの向きの割合（0〜1）、d は尾根からの深さ（0〜1） */
function plotOf(plots, a, d) {
  for (const p of plots) {
    let da = a - p.a;
    da -= Math.round(da);
    // 斜めの、まっすぐな境
    if (Math.abs(da - (d - p.d) * p.lean) < p.w && Math.abs(d - p.d) < p.h) return p.kind;
  }
  return "wood";
}

/**
 * 木の頭を、尾根から手前へ重ねて描く。いちばん上は木の形に切り抜く
 * @param {{ width: number, seed: number, crown: number, circumference: number, plots: object[] }} o crown は木の頭の幅[m]
 */
function createCanopyTexture({ width, seed, crown, circumference, plots }) {
  const height = width / 8;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  const rand = makePrng(seed);
  const px = width / circumference; // 横 1m
  const py = height / TEX_DEPTH; // 縦 1m
  const cw = crown * px;
  const rowStep = crown * 0.62 * py;
  ctx.fillStyle = shade(PINE[0], 0.7);
  ctx.fillRect(0, crown * 1.9 * py, width, height);

  const tall = py / px; // 絵の縦と横で、1mの画素数が違う
  const blob = (x, y, w, size, c, pointed) => {
    const h = size * tall;
    for (const ox of [0, -width, width]) {
      if (x + ox < -w || x + ox > width + w) continue;
      const g = ctx.createLinearGradient(0, y - h, 0, y + h * 0.7);
      g.addColorStop(0, shade(c, 1.12));
      g.addColorStop(1, shade(c, 0.56));
      ctx.fillStyle = g;
      ctx.beginPath();
      if (pointed) {
        ctx.moveTo(x + ox, y - h);
        ctx.quadraticCurveTo(x + ox + w * 0.42, y - h * 0.1, x + ox + w * 0.55, y + h);
        ctx.lineTo(x + ox - w * 0.55, y + h);
        ctx.quadraticCurveTo(x + ox - w * 0.42, y - h * 0.1, x + ox, y - h);
      } else {
        ctx.ellipse(x + ox, y, w * 0.62, h * 0.8, 0, 0, TAU);
      }
      ctx.fill();
    }
  };

  let row = 0;
  for (let y = crown * 1.35 * py; y < height + rowStep * 2; y += rowStep, row++) {
    const depth = y / height;
    const step = cw * 0.72;
    for (let x = (row % 2) * step * 0.5; x < width; x += step) {
      const kind = plotOf(plots, x / width, depth);
      const c = (list) => list[(rand() * list.length) | 0];
      if (kind === "cut" && row > 1) {
        // 伐採の跡。切り株と枝の残る地面に、ところどころ苗木
        ctx.fillStyle = shade(c(CUT), 0.8 + rand() * 0.35);
        ctx.fillRect(x - step, y - rowStep, step * 2.2, rowStep * 2.4);
        if (rand() < 0.18) blob(x, y, cw * 0.28, cw * 0.3, c(YOUNG), true);
      } else if (kind === "cedar") {
        blob(x + (rand() - 0.5) * cw * 0.3, y + (rand() - 0.5) * rowStep * 0.7, cw * (0.74 + rand() * 0.2), cw * (0.85 + rand() * 0.3), c(PINE), true);
      } else if (kind === "young") {
        blob(x, y, cw * 0.56, cw * 0.55, c(YOUNG), true);
      } else {
        const bloom = rand() < 0.035;
        const evergreen = !bloom && rand() < 0.12;
        const s = 0.85 + rand() * 0.6;
        blob(x + (rand() - 0.5) * cw * 0.5, y + (rand() - 0.5) * rowStep, cw * s, cw * s * 0.74, bloom ? c(CHERRY) : evergreen ? c(PINE) : c(WOOD), false);
      }
    }
  }
  // 伐採の跡へ上がる作業道
  plots.filter((p) => p.kind === "cut").forEach((p) => {
    ctx.strokeStyle = "rgb(178,160,124)";
    ctx.lineWidth = Math.max(1.2, 1.1 * py);
    ctx.beginPath();
    for (let i = 0; i <= 5; i++) {
      const d = p.d + p.h * (0.95 - i * 0.36);
      const a = p.a + (d - p.d) * p.lean + p.w * (i % 2 ? 0.75 : -0.75);
      ctx.lineTo(a * width, d * height);
    }
    ctx.stroke();
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.anisotropy = 4;
  return tex;
}

/** 山1重。上の縁が尾根で、木の形に切り抜く */
function buildRing({ radius, baseY, minH, maxH, seedOff, segs, noise, texture, cut }) {
  const ridge = (angle) => {
    // 道路手前（+Z）は谷間として低くする。区間のつなぎ目は ±π（トンネルの奥）
    const valley = 1 - 0.55 * Math.exp(-(angle * angle) / 0.24);
    const n1 = noise(Math.cos(angle) * 2.1 + seedOff, Math.sin(angle) * 2.1 - seedOff) * 0.5 + 0.5;
    const n2 = Math.sin(angle * 3 + seedOff) * 0.16 + Math.cos(angle * 7 - seedOff * 0.7) * 0.08;
    return { h: (minH + (maxH - minH) * Math.max(0.05, Math.min(1, n1 + n2))) * valley, lean: (n1 - 0.5) * 0.10 };
  };
  const at = (angle, t) => {
    const { h, lean } = ridge(angle);
    const r = radius * (1 + lean * t + (1 - t) * 0.04);
    return new THREE.Vector3(BORE.cx + Math.sin(angle) * r, baseY + t * h, CENTER_Z + Math.cos(angle) * r);
  };

  const ROWS = 3;
  const pos = [];
  const uv = [];
  const col = [];
  const idx = [];
  for (let i = 0; i <= segs; i++) {
    const a = -Math.PI + (i / segs) * TAU;
    const top = at(a, 1).y;
    for (let j = 0; j <= ROWS; j++) {
      const p = at(a, j / ROWS);
      pos.push(p.x, p.y, p.z);
      uv.push(i / segs, 1 - (top - p.y) / TEX_DEPTH);
      // 尾根と谷の起伏を、向きによる明るさの差で見せる
      const k = 0.86 + 0.28 * noise(a * 5.3 + seedOff, (j / ROWS) * 0.8 + seedOff * 2);
      col.push(k, k, k);
      if (i < segs && j < ROWS) {
        const q = i * (ROWS + 1) + j;
        idx.push(q, q + 1, q + ROWS + 1, q + 1, q + ROWS + 2, q + ROWS + 1);
      }
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geo.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  geo.setIndex(idx);
  // 木の頭に当たる光として、少し上を向かせる
  const nor = [];
  for (let i = 0; i < pos.length; i += 3) {
    const n = new THREE.Vector3(BORE.cx - pos[i], radius * 0.9, CENTER_Z - pos[i + 2]).normalize();
    nor.push(n.x, n.y, n.z);
  }
  geo.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  const mat = new THREE.MeshLambertMaterial({ map: texture, vertexColors: true, alphaTest: 0.5, alphaToCoverage: true, side: THREE.DoubleSide });
  mat.customProgramCacheKey = () => "far-mountain";
  cut(mat, { upwardNormal: true });
  return { mesh: new THREE.Mesh(geo, mat), at };
}

/** 送電線の鉄塔。四角錐の骨組みに、左右へ3段の腕。線だけで描く */
function pylon(pts, foot, height, facing) {
  const side = new THREE.Vector3(Math.cos(facing), 0, -Math.sin(facing));
  const fwd = new THREE.Vector3(Math.sin(facing), 0, Math.cos(facing));
  const P = (s, f, y) => foot.clone().addScaledVector(side, s).addScaledVector(fwd, f).setY(foot.y + y);
  const line = (a, b) => pts.push(a.x, a.y, a.z, b.x, b.y, b.z);
  const half = (y) => height * (0.10 * Math.pow(1 - y / height, 1.5) + 0.018);
  const LV = 8;
  for (let i = 0; i < LV; i++) {
    const [y0, y1] = [(i / LV) * height, ((i + 1) / LV) * height];
    const [w0, w1] = [half(y0), half(y1)];
    [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([s, f], k, all) => {
      const [s2, f2] = all[(k + 1) % 4];
      line(P(s * w0, f * w0, y0), P(s * w1, f * w1, y1));
      line(P(s * w0, f * w0, y0), P(s2 * w1, f2 * w1, y1));
      line(P(s2 * w0, f2 * w0, y0), P(s * w1, f * w1, y1));
    });
  }
  const tips = [];
  [0.66, 0.79, 0.92].forEach((t, i) => {
    const y = height * t;
    const arm = height * (0.17 - i * 0.012);
    [-1, 1].forEach((s) => {
      const tip = P(s * arm, 0, y);
      line(P(0, 0, y + height * 0.035), tip);
      line(P(0, 0, y - height * 0.02), tip);
      tips.push(P(s * arm, 0, y - height * 0.045));
    });
  });
  tips.push(P(0, 0, height));
  return tips;
}

/**
 * @param {(x: number, z: number) => number} noise -1〜1 のなめらかな乱れ
 * @param {(mat: THREE.Material, opt?: object) => void} cut トンネルの中に入った部分を描かない細工
 */
export function buildFarMountains(noise, cut) {
  const g = new THREE.Group();
  g.name = "Far_Mountains";
  const front = buildRing({
    radius: 215, baseY: -10, minH: 42, maxH: 84, seedOff: 1.8, segs: 120, noise, cut,
    texture: createCanopyTexture({
      width: 4096, seed: 4201, crown: 6.2, circumference: TAU * 215,
      plots: [
        { kind: "cut", a: 0.965, d: 0.27, w: 0.016, h: 0.15, lean: 0.03 },
        { kind: "young", a: 0.935, d: 0.33, w: 0.013, h: 0.16, lean: 0.03 },
        { kind: "cedar", a: 0.02, d: 0.25, w: 0.032, h: 0.5, lean: 0.06 },
        { kind: "cedar", a: 0.885, d: 0.6, w: 0.035, h: 0.52, lean: -0.05 },
        { kind: "cedar", a: 0.11, d: 0.62, w: 0.03, h: 0.44, lean: 0.05 },
        { kind: "cedar", a: 0.24, d: 0.4, w: 0.045, h: 0.5, lean: -0.04 },
        { kind: "cut", a: 0.33, d: 0.3, w: 0.014, h: 0.17, lean: 0.05 },
        { kind: "cedar", a: 0.43, d: 0.5, w: 0.035, h: 0.5, lean: 0.03 },
        // 道路の起点側。表示板の裏から正面に見える
        { kind: "cut", a: 0.597, d: 0.15, w: 0.015, h: 0.13, lean: 0.06 },
        { kind: "young", a: 0.620, d: 0.19, w: 0.009, h: 0.14, lean: 0.06 },
        { kind: "cedar", a: 0.566, d: 0.3, w: 0.016, h: 0.3, lean: 0.06 },
        { kind: "cedar", a: 0.655, d: 0.35, w: 0.022, h: 0.35, lean: -0.03 },
        { kind: "cedar", a: 0.73, d: 0.5, w: 0.05, h: 0.4, lean: 0.04 },
      ],
    }),
  });
  const back = buildRing({
    radius: 300, baseY: -12, minH: 76, maxH: 146, seedOff: 5.4, segs: 120, noise, cut,
    texture: createCanopyTexture({
      width: 2048, seed: 4202, crown: 6.4, circumference: TAU * 300,
      plots: [
        { kind: "cedar", a: 0.0, d: 0.3, w: 0.028, h: 0.42, lean: 0.04 },
        { kind: "cedar", a: 0.09, d: 0.5, w: 0.03, h: 0.5, lean: -0.05 },
        { kind: "cedar", a: 0.91, d: 0.35, w: 0.03, h: 0.4, lean: 0.06 },
        { kind: "cedar", a: 0.3, d: 0.4, w: 0.06, h: 0.5, lean: 0.03 },
        { kind: "cedar", a: 0.6, d: 0.4, w: 0.07, h: 0.5, lean: -0.03 },
        { kind: "cut", a: 0.05, d: 0.2, w: 0.01, h: 0.1, lean: 0.05 },
      ],
    }),
  });
  g.add(back.mesh, front.mesh);

  // 送電線。奥の山の尾根を越え、手前の山を横切る
  const pts = [];
  const towers = [
    [back, -2.62], [back, -2.86], [front, -3.02], [front, 2.86], [front, 2.56], [back, 2.42],
  ].map(([ring, a]) => pylon(pts, ring.at(a, 0.97), ring === back ? 23 : 19, a + Math.PI / 2));
  for (let i = 1; i < towers.length; i++) {
    towers[i].forEach((b, k) => {
      const a = towers[i - 1][k];
      const N = 14;
      const sag = a.distanceTo(b) * 0.035;
      const q = (t) => a.clone().lerp(b, t).setY(a.y + (b.y - a.y) * t - 4 * sag * t * (1 - t));
      for (let n = 0; n < N; n++) pts.push(...q(n / N), ...q((n + 1) / N));
    });
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
  const lines = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: 0x565c60, transparent: true, opacity: 0.75 }));
  lines.name = "Transmission_Line";
  g.add(lines);
  return {
    group: g,
    /** 線は照らされないので、夜は色を暗くする */
    setTimeMode: (isNight) => lines.material.color.setHex(isNight ? 0x04060a : 0x565c60),
  };
}
