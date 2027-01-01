/**
 * 使い始める前に掛けておく「試験中」の幕
 *
 * 上段の「トンネル内」を白い布で隠し、下段の表示を試していても、本当の警報と読まれないようにする。
 * 2021年の仕様書には試験の決まりがあるが、2000年の幕の形は分からないため推定
 */

import * as THREE from "three";
import { NAARU_800 } from "../../data/sign-outlines-3d.js";
import { fillSignText } from "../canvas-text.js";
import { DIM } from "../constants.js";
import { makePrng } from "../utils/random.js";

const W = 1.2;
const H = 0.375;

function createCoverTexture() {
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 302;
  const ctx = c.getContext("2d");
  const { width: w, height: h } = c;
  ctx.fillStyle = "#e4e3dc";
  ctx.fillRect(0, 0, w, h);
  const rand = makePrng(320);
  for (let i = 0; i < 16; i++) { // 布のたるみ
    const x = rand() * w;
    const s = 20 + rand() * 70;
    const g = ctx.createLinearGradient(x - s, 0, x + s, 0);
    const v = rand() < 0.5 ? "70,72,78" : "255,255,255";
    g.addColorStop(0, `rgba(${v},0)`);
    g.addColorStop(0.5, `rgba(${v},${0.06 + rand() * 0.12})`);
    g.addColorStop(1, `rgba(${v},0)`);
    ctx.fillStyle = g;
    ctx.fillRect(x - s, 0, s * 2, h);
  }
  ctx.strokeStyle = "rgba(120,120,116,0.7)"; // 縫い目
  ctx.lineWidth = 2;
  ctx.setLineDash([7, 5]);
  ctx.strokeRect(16, 16, w - 32, h - 32);
  ctx.setLineDash([]);
  ctx.fillStyle = "#c22a22";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  Array.from("試験中").forEach((ch, i) => fillSignText(ctx, NAARU_800, 218, ch, w / 2 + (i - 1) * 290, h / 2));
  [[30, 30], [w - 30, 30], [30, h - 30], [w - 30, h - 30], [w / 2, 24], [w / 2, h - 24]].forEach(([x, y]) => { // はとめ
    ctx.fillStyle = "#9b9170";
    ctx.beginPath(); ctx.arc(x, y, 11, 0, 7); ctx.fill();
    ctx.fillStyle = "#26241f";
    ctx.beginPath(); ctx.arc(x, y, 5, 0, 7); ctx.fill();
  });
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

export function buildTestCover(mats) {
  const group = new THREE.Group();
  group.name = "Test_Cover";
  const { upperBoxCenterX: cx, upperBoxCenterY: cy, upperBoxDepth, housingTopY } = DIM;
  const geo = new THREE.PlaneGeometry(W, H, 48, 14);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const [x, y] = [pos.getX(i), pos.getY(i)];
    const edge = Math.min(1, (H / 2 - Math.abs(y)) / 0.05, (W / 2 - Math.abs(x)) / 0.05);
    const fold = Math.sin(x * 21 + y * 5) * 0.0035 + Math.sin(x * 9.3 - y * 11) * 0.005;
    pos.setZ(i, 0.040 + edge * (0.016 + fold)); // 箱と取っ手の厚みの分だけ前へふくらむ
    pos.setY(i, y + (1 - Math.abs(x) / (W / 2)) * (y < 0 ? -0.006 : -0.003)); // 中央が少し垂れる
  }
  geo.computeVertexNormals();
  const cloth = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: createCoverTexture(), roughness: 0.9, side: THREE.DoubleSide }));
  cloth.position.set(cx, cy, upperBoxDepth);
  cloth.receiveShadow = true;
  group.add(cloth);
  // 四隅のひも。上は庇の吊り環へ、下は下段の枠へ結ぶ
  const cord = (a, b) => {
    const [p, q] = [new THREE.Vector3(...a), new THREE.Vector3(...b)];
    const dir = q.clone().sub(p);
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.0035, 0.0035, dir.length(), 6), mats.speakerGrey);
    m.position.copy(p).add(q).multiplyScalar(0.5);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    group.add(m);
  };
  const z = upperBoxDepth + 0.046;
  [-1, 1].forEach((s) => {
    cord([cx + s * (W / 2 - 0.035), cy + H / 2 - 0.035, z], [cx + s * (W / 2 + 0.03), housingTopY - 0.006, 0.10]);
    cord([cx + s * (W / 2 - 0.035), cy - H / 2 + 0.035, z], [cx + s * (W / 2 + 0.06), cy - H / 2 - 0.045, 0.012]);
  });
  group.visible = false;
  return { group, setVisible: (v) => { group.visible = v; } };
}
