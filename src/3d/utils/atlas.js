/**
 * 1枚の絵にいろいろな面をまとめて描き、場所を指して貼る。材質が1つで済むので、部品が増えても描く回数は増えない
 */

import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

/** 単色の見本の一辺。隣の色がにじまないよう、中央だけを使う */
const SWATCH = 32;

/**
 * @param {number} w 絵の幅
 * @param {number} h 絵の高さ
 * @param {Record<string, { at: [number, number, number, number], draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void }>} cells
 * @param {Record<string, string>} colors 単色の見本。絵の下の端に並べる
 */
export function createAtlas(w, h, cells, colors) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d");
  /** 名前 → [u0, v0, u1, v1] */
  const uv = {};
  Object.entries(cells).forEach(([name, { at: [x, y, cw, ch], draw }]) => {
    // ほかの面の絵を壊さないよう、自分の場所に切り取って描く
    const own = document.createElement("canvas");
    own.width = cw;
    own.height = ch;
    draw(own.getContext("2d"), cw, ch);
    ctx.drawImage(own, x, y);
    uv[name] = [(x + 1) / w, 1 - (y + ch - 1) / h, (x + cw - 1) / w, 1 - (y + 1) / h];
  });
  Object.entries(colors).forEach(([name, color], i) => {
    if (uv[name]) throw new Error(`絵の名前「${name}」が重なっています`);
    const x = i * SWATCH;
    ctx.fillStyle = color;
    ctx.fillRect(x, h - SWATCH, SWATCH, SWATCH);
    uv[name] = [(x + 14) / w, 14 / h, (x + 18) / w, 18 / h];
  });
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return { tex, uv };
}

const UP = new THREE.Vector3(0, 1, 0);

/** 絵の場所を指しながら形を足していき、最後に1つのメッシュにまとめる */
export function createKit(uv) {
  const parts = [];
  const matrix = new THREE.Matrix4();

  function paint(geo, name, from = 0, count = geo.attributes.uv.count) {
    if (!uv[name]) throw new Error(`絵に「${name}」がありません`);
    const [u0, v0, u1, v1] = uv[name];
    const a = geo.attributes.uv;
    for (let i = from; i < from + count; i++) a.setXY(i, u0 + a.getX(i) * (u1 - u0), v0 + a.getY(i) * (v1 - v0));
    return geo;
  }

  const kit = {
    /** 自分で作った形。場所は焼き込んでおく */
    add(geo, name) {
      paint(geo, name);
      Object.keys(geo.attributes).forEach((k) => { if (!["position", "normal", "uv"].includes(k)) geo.deleteAttribute(k); });
      parts.push(geo.index ? geo.toNonIndexed() : geo);
    },
    /** 箱。faces で面ごとに絵を替える（px は +X の面、nz は -Z の面） */
    box(w, h, d, x, y, z, name, faces = {}, turn = 0) {
      const geo = new THREE.BoxGeometry(w, h, d);
      ["px", "nx", "py", "ny", "pz", "nz"].forEach((f, i) => paint(geo, faces[f] ?? name, i * 4, 4));
      geo.applyMatrix4(matrix.makeRotationY(turn).setPosition(x, y, z));
      parts.push(geo.toNonIndexed());
    },
    /** 立てた円柱 */
    post(rTop, rBottom, h, x, y, z, name, sides = 10) {
      const geo = paint(new THREE.CylinderGeometry(rTop, rBottom, h, sides), name);
      geo.translate(x, y + h / 2, z);
      parts.push(geo.toNonIndexed());
    },
    /** 2点を結ぶ円柱 */
    rod(a, b, r, name, sides = 8) {
      const va = new THREE.Vector3(...a);
      const vb = new THREE.Vector3(...b);
      const dir = vb.clone().sub(va);
      const geo = paint(new THREE.CylinderGeometry(r, r, dir.length(), sides), name);
      const q = new THREE.Quaternion().setFromUnitVectors(UP, dir.normalize());
      geo.applyMatrix4(matrix.compose(va.add(vb).multiplyScalar(0.5), q, new THREE.Vector3(1, 1, 1)));
      parts.push(geo.toNonIndexed());
    },
    /** 曲がった管 */
    tube(points, r, name, segs = 16, sides = 6) {
      const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
      parts.push(paint(new THREE.TubeGeometry(curve, segs, r, sides), name).toNonIndexed());
    },
    /** 板。turn は上から見た向き（0 で +Z を向く）、tilt は横に傾ける角度 */
    sheet(w, h, x, y, z, name, turn = 0, tilt = 0) {
      const geo = paint(new THREE.PlaneGeometry(w, h), name);
      geo.applyMatrix4(matrix.makeRotationFromEuler(new THREE.Euler(0, turn, tilt, "YXZ")).setPosition(x, y, z));
      parts.push(geo.toNonIndexed());
    },
    /** 地面に置いた板 */
    lid(w, d, x, y, z, name) {
      const geo = paint(new THREE.PlaneGeometry(w, d), name).rotateX(-Math.PI / 2);
      geo.translate(x, y, z);
      parts.push(geo.toNonIndexed());
    },
    build(mat, name) {
      const mesh = new THREE.Mesh(mergeGeometries(parts), mat);
      parts.forEach((p) => p.dispose());
      parts.length = 0;
      mesh.name = name;
      return mesh;
    },
  };
  return kit;
}
