/**
 * 1970年に造られたトンネルの、壁と舗装
 *
 * NATM が国内で初めて使われたのは1976年で、それまでの道路トンネルは矢板工法で掘っていた。
 * 側壁とアーチを分けて打つので、その境に横の継ぎ目が走る。防水シートがなく、継ぎ目やひびから水がしみ出す。
 */

import * as THREE from "three";
import { heightCanvasToNormalTexture } from "./surroundings-pbr.js";
import { makePrng } from "../utils/random.js";

/** 覆工を1回に打つ長さ */
const SPAN = 10.5;
/** 壁の模様が一回りする長さ（4スパン） */
export const LINING_PERIOD = SPAN * 4;
/** 舗装の版の長さ（目地の間隔）と、模様が一回りする長さ */
const SLAB = 8;
export const PAVEMENT_PERIOD = SLAB * 2;

const canvasOf = (w, h) => {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return c;
};

/** 中心を通る帯状の濃淡 */
function fillBand(ctx, x, w, y0, y1, rgb, alpha) {
  const g = ctx.createLinearGradient(x - w / 2, 0, x + w / 2, 0);
  g.addColorStop(0, `rgba(${rgb},0)`);
  g.addColorStop(0.5, `rgba(${rgb},${alpha})`);
  g.addColorStop(1, `rgba(${rgb},0)`);
  ctx.fillStyle = g;
  ctx.fillRect(x - w / 2, y0, w, y1 - y0);
}

function fillBlob(ctx, x, y, rx, ry, rgb, alpha) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(rx, ry);
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
  g.addColorStop(0, `rgba(${rgb},${alpha})`);
  g.addColorStop(1, `rgba(${rgb},0)`);
  ctx.fillStyle = g;
  ctx.fillRect(-1, -1, 2, 2);
  ctx.restore();
}

/**
 * 覆工の絵。横が坑内の断面に沿った長さ（左の足元から右の足元まで）、縦が奥行き
 * @param {number} perimeter 断面に沿った長さ[m]
 * @param {number} springline 側壁とアーチの境の高さ[m]
 */
export function createLiningPBR(perimeter, springline) {
  const W = 1024;
  const H = 2048;
  const c = canvasOf(W, H);
  const ctx = c.getContext("2d");
  const hc = canvasOf(W / 2, H / 2);
  const hctx = hc.getContext("2d");
  const rand = makePrng(1970);
  const X = (m) => (m / perimeter) * W;
  const Y = (m) => (m / LINING_PERIOD) * H;
  /** 奥行きの端をまたぐものが途切れないよう、前後の一回りにも描く */
  const wrapped = (draw) => [-H, 0, H].forEach((dy) => {
    for (const k of [ctx, hctx]) k.save();
    ctx.translate(0, dy);
    hctx.scale(0.5, 0.5);
    hctx.translate(0, dy);
    draw();
    for (const k of [ctx, hctx]) k.restore();
  });
  /** 左右どちらかの壁で、天井の中心から下へ m 進んだ位置 */
  const downFromCrown = (side, m) => X(perimeter / 2 + side * m);

  ctx.fillStyle = "#8e8a7f";
  ctx.fillRect(0, 0, W, H);
  hctx.fillStyle = "#909090";
  hctx.fillRect(0, 0, W / 2, H / 2);
  for (let i = 0; i < 26000; i++) {
    const v = 112 + rand() * 62;
    ctx.fillStyle = `rgba(${v | 0},${(v - 2) | 0},${(v - 9) | 0},0.35)`;
    ctx.fillRect(rand() * W, rand() * H, 1 + rand() * 3, 1 + rand() * 3);
  }
  for (let i = 0; i < 9000; i++) {
    const v = (126 + rand() * 36) | 0;
    hctx.fillStyle = `rgb(${v},${v},${v})`;
    hctx.fillRect(rand() * W / 2, rand() * H / 2, 1 + rand() * 2, 1 + rand() * 2);
  }
  // 打ち込みのむら
  for (let i = 0; i < 150; i++) {
    const [x, y, rx, ry] = [rand() * W, rand() * H, 40 + rand() * 130, 30 + rand() * 120];
    const tone = rand() < 0.5 ? "40,38,33" : "158,154,142";
    const a = 0.05 + rand() * 0.09;
    wrapped(() => fillBlob(ctx, x, y, rx, ry, tone, a));
  }

  // 型枠の継ぎ目の跡。奥行き1.5mごとと、断面に沿って約0.9mごと
  ctx.fillStyle = "rgba(48,45,39,0.22)";
  hctx.fillStyle = "#a2a2a2";
  for (let m = 0; m < LINING_PERIOD; m += 1.5) {
    ctx.fillRect(0, Y(m), W, 1.5);
    hctx.fillRect(0, Y(m) / 2, W / 2, 1);
  }
  for (let m = springline; m < perimeter - springline; m += 0.9) {
    ctx.fillRect(X(m), 0, 1.2, H);
    hctx.fillRect(X(m) / 2, 0, 1, H / 2);
  }

  // 排気の煤。天井ほど黒い
  const soot = ctx.createLinearGradient(0, 0, W, 0);
  [[0, 0.14], [0.14, 0.04], [0.3, 0.12], [0.5, 0.34], [0.7, 0.12], [0.86, 0.04], [1, 0.14]].forEach(([p, a]) => soot.addColorStop(p, `rgba(20,18,15,${a})`));
  ctx.fillStyle = soot;
  ctx.fillRect(0, 0, W, H);

  // 水の跡。濡れて黒い筋の両側に、白い析出物が残る
  const seep = (side, fromCrown, depth, width, white) => {
    const y = Y(depth);
    const sw = Y(width);
    const x0 = downFromCrown(side, fromCrown);
    const x1 = side < 0 ? 0 : W;
    const strips = 9;
    const parts = Array.from({ length: strips }, (_, i) => ({
      y: y + (i / (strips - 1) - 0.5) * sw + (rand() - 0.5) * 5,
      w: 3 + rand() * 9,
      end: x0 + (x1 - x0) * (0.45 + rand() * 0.55),
      white: Math.min(0.85, (i < 2 || i > strips - 3 ? 1.5 : 0.4) * white * (0.5 + rand() * 0.5)),
      ww: 2.5 + rand() * 6,
      dark: 0.2 + rand() * 0.34,
    }));
    wrapped(() => parts.forEach((p) => {
      const g = ctx.createLinearGradient(x0, 0, p.end, 0);
      g.addColorStop(0, `rgba(24,22,18,${p.dark})`);
      g.addColorStop(1, "rgba(24,22,18,0)");
      ctx.fillStyle = g;
      ctx.fillRect(Math.min(x0, p.end), p.y - p.w / 2, Math.abs(p.end - x0), p.w);
      const e = ctx.createLinearGradient(x0, 0, p.end, 0);
      e.addColorStop(0, `rgba(206,202,188,${p.white})`);
      e.addColorStop(0.6, `rgba(196,190,172,${p.white * 0.5})`);
      e.addColorStop(1, "rgba(196,190,172,0)");
      ctx.fillStyle = e;
      ctx.fillRect(Math.min(x0, p.end), p.y - p.ww / 2, Math.abs(p.end - x0), p.ww);
      if (p.white > 0.3) fillBlob(ctx, x0, p.y, 12, 9, "216,212,198", p.white * 0.8);
    }));
  };

  // スパンの継ぎ目。角が欠け、所々を化粧モルタルで埋めてある
  for (let s = 0; s < 4; s++) {
    const y = Y(s * SPAN);
    const chips = Array.from({ length: 46 }, () => [rand() * W, (rand() - 0.5) * 5, 3 + rand() * 16, 2 + rand() * 4]);
    const patches = Array.from({ length: 4 }, () => [rand() * W, 30 + rand() * 150, 5 + rand() * 7, rand()]);
    wrapped(() => {
      patches.forEach(([x, len, t, k]) => {
        ctx.fillStyle = k < 0.5 ? "rgba(142,138,126,0.55)" : "rgba(92,90,84,0.55)";
        ctx.fillRect(x, y - t / 2, len, t);
      });
      ctx.fillStyle = "rgba(20,18,15,0.88)";
      ctx.fillRect(0, y - 1.3, W, 2.6);
      hctx.fillStyle = "#303030";
      hctx.fillRect(0, y - 1.6, W, 3.2);
      chips.forEach(([x, dy, len, t]) => {
        ctx.fillStyle = "rgba(34,31,27,0.7)";
        ctx.fillRect(x, y + dy - t / 2, len, t);
        hctx.fillStyle = "#505050";
        hctx.fillRect(x, y + dy - t / 2, len, t);
      });
    });
  }

  // 側壁とアーチの境の、横に走る継ぎ目。打ち足した化粧モルタルの帯が所々で剥げている
  [-1, 1].forEach((side) => {
    const base = side < 0 ? springline : perimeter - springline;
    let wobble = 0;
    for (let y = 0; y < H; y += 8) {
      wobble = wobble * 0.9 + (rand() - 0.5) * 1.1;
      // 一回りした所で段が付かないように、両端では振れを0に寄せる
      const x = X(base) + wobble * Math.min(1, Math.min(y, H - y) / 80);
      const mortar = Math.sin((y / H) * Math.PI * 14 + side) + Math.sin((y / H) * Math.PI * 34) * 0.6;
      if (mortar > -0.3) {
        ctx.fillStyle = "rgba(146,141,128,0.42)";
        ctx.fillRect(x - 5, y, 10, 8);
      }
      ctx.fillStyle = "rgba(18,16,13,0.9)";
      ctx.fillRect(x - 1.3, y, 2.6, 8);
      hctx.fillStyle = "#2c2c2c";
      hctx.fillRect(x / 2 - 1, y / 2, 2, 4);
      if (rand() < 0.10) fillBlob(ctx, x - side * -6, y, 14, 5 + rand() * 12, "204,199,184", 0.34);
    }
  });

  // ひび。天井の肩を奥へ走るものと、斜めのもの。古いものは白く析出している
  const crack = (m0, depth0, len, drift, white) => {
    const pts = [];
    let x = X(m0);
    for (let d = 0; d <= len; d += 0.25) {
      x += drift + (rand() - 0.5) * 5;
      pts.push([x, Y(depth0 + d)]);
    }
    const stroke = (k, style, lw) => {
      k.strokeStyle = style;
      k.lineWidth = lw;
      k.beginPath();
      pts.forEach(([px, py], i) => (i ? k.lineTo(px, py) : k.moveTo(px, py)));
      k.stroke();
    };
    wrapped(() => {
      if (white) stroke(ctx, "rgba(198,193,178,0.5)", 5);
      stroke(ctx, "rgba(18,16,13,0.85)", 1.3);
      stroke(hctx, "#585858", 2);
    });
  };
  crack(perimeter * 0.43, 2.2, 7.4, 0.1, true);
  crack(perimeter * 0.58, 12.0, 8.6, -0.1, false);
  crack(perimeter * 0.40, 24.5, 5.0, 0.9, true);
  crack(perimeter * 0.63, 33.0, 7.2, -0.3, true);
  crack(perimeter * 0.27, 15.0, 3.2, 2.0, false);

  seep(-1, 2.4, 0.1, 0.9, 0.5);
  seep(1, 1.2, SPAN, 0.7, 0.6);
  seep(-1, 4.3, SPAN + 0.1, 0.35, 0.3);
  seep(1, 3.1, SPAN * 2, 1.3, 0.65);
  seep(-1, 1.6, SPAN * 3, 0.8, 0.5);
  seep(-1, 1.3, 5.2, 0.4, 0.45);
  seep(1, 2.2, 36.5, 0.5, 0.5);
  seep(1, 5.0, 26.6, 0.3, 0.25);
  seep(1, 3.4, 15.2, 0.6, 0.6);
  seep(-1, 3.7, 18.0, 0.5, 0.55);
  seep(-1, 3.2, 6.6, 0.5, 0.5);

  // 開通後に埋め直した跡
  [[0.36, 7.6, 1.1, 0.7], [0.66, 18.3, 0.7, 1.3], [0.22, 27.4, 0.9, 0.6], [0.55, 30.0, 1.4, 0.9], [0.74, 39.2, 0.6, 0.8]].forEach(([u, d, w, l], i) => {
    const [x, y, pw, pl] = [u * W, Y(d), X(w), Y(l)];
    ctx.fillStyle = i % 2 ? "rgba(132,128,116,0.62)" : "rgba(84,82,77,0.6)";
    ctx.fillRect(x, y, pw, pl);
    ctx.strokeStyle = "rgba(30,28,24,0.45)";
    ctx.lineWidth = 1.2;
    ctx.strokeRect(x, y, pw, pl);
    hctx.fillStyle = "rgba(160,160,160,0.8)";
    hctx.fillRect(x / 2, y / 2, pw / 2, pl / 2);
  });

  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapT = THREE.RepeatWrapping;
  map.anisotropy = 8;
  return { map, normalMap: heightCanvasToNormalTexture(hc, 1.5) };
}

/**
 * 導水樋。水のしみ出す継ぎ目にかぶせ、側壁の足元まで水を流す
 * @param {THREE.Vector2[]} archPts 坑内の断面（左の足元から右の足元まで）
 * @param {number} endDepth トンネルの奥の端
 */
export function buildDripChannels(archPts, endDepth) {
  const last = archPts.length - 1;
  // [継ぎ目の番号, 断面に沿った始まりと終わり]
  const runs = [[1, 0, 0.36], [2, 0.6, 1], [4, 0, 1], [7, 0.55, 1], [9, 0, 0.42], [13, 0, 1], [17, 0.58, 1], [21, 0, 0.4]];
  const W = 0.34;
  const T = 0.04;
  const pos = [];
  const idx = [];
  runs.forEach(([joint, from, to]) => {
    const depth = joint * SPAN;
    if (depth > endDepth) return;
    const pts = archPts.slice(Math.round(from * last), Math.round(to * last) + 1);
    const base = pos.length / 3;
    pts.forEach((p) => {
      // タイルの手前に出るよう、断面の中心へ寄せる
      const dir = new THREE.Vector2(-p.x, Math.max(0, p.y) > 2.3 ? 2.3 - p.y : 0).normalize();
      const at = (inset, z) => pos.push(p.x + dir.x * inset, p.y + dir.y * inset, -depth + z);
      at(0, W / 2); at(0.035 + T, W / 2 - 0.03); at(0.035 + T, -W / 2 + 0.03); at(0, -W / 2);
    });
    for (let i = 0; i < pts.length - 1; i++) {
      for (let k = 0; k < 3; k++) {
        const a = base + i * 4 + k;
        idx.push(a, a + 4, a + 1, a + 1, a + 4, a + 5);
      }
    }
  });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: 0x7f7b6d, roughness: 0.7, side: THREE.DoubleSide }));
  mesh.name = "Drip_Channels";
  return mesh;
}

/** 坑内のコンクリート舗装。横が路面の幅、縦が奥行き2版分 */
export function createConcretePavementMap(roadWidth) {
  const W = 512;
  const H = 1024;
  const c = canvasOf(W, H);
  const ctx = c.getContext("2d");
  const rand = makePrng(4521);
  const X = (m) => (0.5 + m / roadWidth) * W;

  ctx.fillStyle = "#8b887d";
  ctx.fillRect(0, 0, W, H);
  for (let i = 0; i < 16000; i++) {
    const v = 104 + rand() * 66;
    ctx.fillStyle = `rgba(${v | 0},${(v - 2) | 0},${(v - 10) | 0},0.4)`;
    ctx.fillRect(rand() * W, rand() * H, 1 + rand() * 2, 1 + rand() * 2);
  }
  // 仕上げのほうき目
  for (let y = 0; y < H; y += 3) {
    ctx.fillStyle = `rgba(60,57,50,${0.03 + rand() * 0.06})`;
    ctx.fillRect(0, y, W, 1);
  }
  // 版ごとの色の差
  ctx.fillStyle = "rgba(60,58,52,0.10)";
  ctx.fillRect(0, 0, W / 2, H / 2);
  ctx.fillStyle = "rgba(176,172,158,0.10)";
  ctx.fillRect(W / 2, H / 2, W / 2, H / 2);

  // タイヤの通る所の黒い跡と、車の真下に落ちた油の帯
  [-1.75, 1.75].forEach((lane) => {
    [-0.74, 0.74].forEach((t) => fillBand(ctx, X(lane + t), (1.05 / roadWidth) * W, 0, H, "30,29,27", 0.40));
    fillBand(ctx, X(lane), (0.8 / roadWidth) * W, 0, H, "40,35,28", 0.22);
  });
  // 端に寄った泥と煤
  [-1, 1].forEach((s) => fillBand(ctx, X(s * 3.75), (0.8 / roadWidth) * W, 0, H, "38,34,28", 0.5));

  // 横の目地（版の端）と中央の縦の目地。角の欠けと、盛り直した目地材
  const joint = (y) => {
    ctx.fillStyle = "rgba(20,19,18,0.92)";
    ctx.fillRect(0, y - 1.5, W, 3);
    for (let i = 0; i < 26; i++) {
      ctx.fillStyle = `rgba(28,26,23,${0.35 + rand() * 0.45})`;
      ctx.fillRect(rand() * W, y - 2 - rand() * 3, 3 + rand() * 14, 3 + rand() * 4);
    }
  };
  [2, H / 2].forEach(joint);
  ctx.fillStyle = "rgba(22,21,19,0.85)";
  ctx.fillRect(W / 2 - 1, 0, 2, H);

  // ひび割れ
  [[0.18, 120, 0.42, 210], [0.72, 700, 0.95, 640], [0.56, 300, 0.7, 440]].forEach(([u0, y0, u1, y1]) => {
    ctx.strokeStyle = "rgba(24,22,19,0.7)";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    for (let i = 0; i <= 12; i++) {
      const k = i / 12;
      const x = (u0 + (u1 - u0) * k) * W + (rand() - 0.5) * 9;
      const y = y0 + (y1 - y0) * k + (rand() - 0.5) * 9;
      if (i) ctx.lineTo(x, y);
      else ctx.moveTo(x, y);
    }
    ctx.stroke();
  });

  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapT = THREE.RepeatWrapping;
  map.anisotropy = 8;
  return map;
}
