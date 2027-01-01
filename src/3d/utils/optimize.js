/**
 * 3Dシーン最適化ユーティリティ
 * - 同一マテリアル・シャドウ設定を持つ静的メッシュを自動バッチ統合（ドローコール大幅削減・ジオメトリ完全維持）
 * - 静的ノードの行列自動更新（matrixAutoUpdate）を凍結して毎フレームのCPU行列計算を削減
 */

import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

const CORE_ATTRS = ["position", "normal", "uv", "color"];

/**
 * ジオメトリの属性セットを揃えてクローン・ワールド変換を焼き込む
 */
function prepareGeometryForMerge(mesh, invRootMatrix, targetAttrs, forceNonIndexed) {
  let geo = mesh.geometry;
  if (!geo || !geo.attributes || !geo.attributes.position) return null;

  geo = geo.clone();
  if (forceNonIndexed && geo.index) {
    const nonIdx = geo.toNonIndexed();
    geo.dispose();
    geo = nonIdx;
  }

  // 不要属性（uv1等）を除去し、バケット内の属性構成を完全一致させる
  for (const attrName of Object.keys(geo.attributes)) {
    if (!targetAttrs.includes(attrName)) {
      geo.deleteAttribute(attrName);
    }
  }

  // 欠落した normal を補完
  if (targetAttrs.includes("normal") && !geo.attributes.normal) {
    geo.computeVertexNormals();
  }

  const relMatrix = new THREE.Matrix4().multiplyMatrices(invRootMatrix, mesh.matrixWorld);
  geo.applyMatrix4(relMatrix);

  // 負のスケール（反転）を持つメッシュは三角形ワインディングを反転して法線裏返りを防止
  if (relMatrix.determinant() < 0) {
    if (geo.index) {
      const idx = geo.index.array;
      for (let i = 0; i < idx.length; i += 3) {
        const tmp = idx[i + 1];
        idx[i + 1] = idx[i + 2];
        idx[i + 2] = tmp;
      }
      geo.index.needsUpdate = true;
    } else {
      const pos = geo.attributes.position;
      const count = pos.count;
      for (const name of Object.keys(geo.attributes)) {
        const attr = geo.attributes[name];
        const itemSize = attr.itemSize;
        const arr = attr.array;
        for (let i = 0; i < count; i += 3) {
          for (let k = 0; k < itemSize; k++) {
            const b = (i + 1) * itemSize + k;
            const c = (i + 2) * itemSize + k;
            const tmp = arr[b];
            arr[b] = arr[c];
            arr[c] = tmp;
          }
        }
        attr.needsUpdate = true;
      }
    }
  }

  return geo;
}

/**
 * 指定ルート配下の静的メッシュを（material, castShadow, receiveShadow, 属性構成）ごとに統合する
 * @param {THREE.Object3D} root
 * @param {object} [options]
 * @param {Set<THREE.Object3D>} [options.skipObjects] サブツリーごと統合対象外にするオブジェクト群
 * @param {string} [options.label] 統合メッシュ名の接頭辞
 * @param {number} [options.chunkZ] 奥行き方向にこの長さ[m]ごとに分けて統合する（視界の外の区間を描かずに済ませるため）
 * @param {number} [options.chunkEndZ] これより奥は1つの区間として扱う
 */
export function mergeStaticMeshes(root, { skipObjects = new Set(), label = "MergedStatic", chunkZ = Infinity, chunkEndZ = -Infinity } = {}) {
  root.updateWorldMatrix(true, true);
  const invRootMatrix = root.matrixWorld.clone().invert();

  // 全メッシュのジオメトリ参照数をカウント（未統合メッシュと共有されているジオメトリを誤破棄しないため）
  const geoRefCount = new Map();
  root.traverse((obj) => {
    if (obj.isMesh && obj.geometry) {
      geoRefCount.set(obj.geometry, (geoRefCount.get(obj.geometry) || 0) + 1);
    }
  });

  const buckets = new Map();
  const center = new THREE.Vector3();
  const chunkOf = (mesh) => {
    if (chunkZ === Infinity) return 0;
    mesh.geometry.computeBoundingSphere();
    return Math.floor(Math.max(chunkEndZ, center.copy(mesh.geometry.boundingSphere.center).applyMatrix4(mesh.matrixWorld).z) / chunkZ);
  };

  function collect(obj) {
    if (skipObjects.has(obj)) return;
    if (obj.isMesh && !obj.isInstancedMesh && !obj.isSkinnedMesh) {
      const mat = obj.material;
      if (mat && !Array.isArray(mat) && obj.geometry && obj.geometry.attributes?.position) {
        const attrs = CORE_ATTRS.filter((a) => Boolean(obj.geometry.attributes[a]));
        const key = `${mat.uuid}|${obj.castShadow ? 1 : 0}|${obj.receiveShadow ? 1 : 0}|${attrs.join(",")}|${chunkOf(obj)}`;
        let bucket = buckets.get(key);
        if (!bucket) {
          bucket = {
            material: mat,
            castShadow: obj.castShadow,
            receiveShadow: obj.receiveShadow,
            attrs,
            meshes: [],
          };
          buckets.set(key, bucket);
        }
        bucket.meshes.push(obj);
      }
      // 子メッシュがある場合は再帰
    }
    const children = obj.children;
    for (let i = 0; i < children.length; i++) {
      collect(children[i]);
    }
  }

  collect(root);

  let mergedMeshCount = 0;
  let mergedBucketCount = 0;
  const removedParents = new Set();

  for (const bucket of buckets.values()) {
    if (bucket.meshes.length < 2) continue;

    // バケット内に indexed / non-indexed が混在していれば non-indexed に統一
    const anyNonIndexed = bucket.meshes.some((m) => !m.geometry.index);
    const prepared = [];
    const validMeshes = [];

    for (const m of bucket.meshes) {
      const g = prepareGeometryForMerge(m, invRootMatrix, bucket.attrs, anyNonIndexed);
      if (g) {
        prepared.push(g);
        validMeshes.push(m);
      }
    }

    if (prepared.length < 2) {
      prepared.forEach((g) => g.dispose());
      continue;
    }

    const mergedGeo = mergeGeometries(prepared, false);
    prepared.forEach((g) => g.dispose());
    if (!mergedGeo) continue;

    mergedGeo.computeBoundingBox();
    mergedGeo.computeBoundingSphere();

    const mergedMesh = new THREE.Mesh(mergedGeo, bucket.material);
    mergedMesh.name = `${label}_${mergedBucketCount}`;
    mergedMesh.castShadow = bucket.castShadow;
    mergedMesh.receiveShadow = bucket.receiveShadow;
    mergedMesh.matrixAutoUpdate = false;
    mergedMesh.updateMatrix();
    root.add(mergedMesh);

    // 統合元の個別メッシュをシーンから外し、参照が0になった元ジオメトリを解放
    for (const m of validMeshes) {
      if (m.parent) {
        removedParents.add(m.parent);
        m.parent.remove(m);
      }
      const origGeo = m.geometry;
      const rem = (geoRefCount.get(origGeo) || 1) - 1;
      geoRefCount.set(origGeo, rem);
      if (rem <= 0) {
        origGeo.dispose();
      }
    }

    mergedMeshCount += validMeshes.length;
    mergedBucketCount++;
  }

  // 空になった中間Groupを掃除（rootとskip対象は保持）
  const pruneEmpty = (node) => {
    for (let i = node.children.length - 1; i >= 0; i--) {
      const ch = node.children[i];
      if (skipObjects.has(ch)) continue;
      if (ch.isGroup && ch.children.length > 0) pruneEmpty(ch);
      if (ch.isGroup && ch.children.length === 0 && !ch.name) {
        node.remove(ch);
      }
    }
  };
  pruneEmpty(root);

  return { mergedMeshCount, mergedBucketCount };
}

/**
 * 道沿いに並ぶ InstancedMesh（木、草、道路鋲など）を、奥行き方向に chunkZ[m] ごとに分ける。chunkEndZ より奥は1つの区間として扱う
 *
 * 1つにまとめたままだと、1本でも視界に入れば全部を描くことになる
 */
export function splitInstancedMeshes(root, chunkZ, chunkEndZ = -Infinity) {
  root.updateWorldMatrix(true, true);
  const meshes = [];
  root.traverse((obj) => { if (obj.isInstancedMesh) meshes.push(obj); });
  const matrix = new THREE.Matrix4();
  const color = new THREE.Color();
  const worldPos = new THREE.Vector3();

  meshes.forEach((mesh) => {
    // 素子ごとの属性をジオメトリに持つものは分けられない
    if (Object.values(mesh.geometry.attributes).some((a) => a.isInstancedBufferAttribute)) return;
    const chunks = new Map();
    for (let i = 0; i < mesh.count; i++) {
      mesh.getMatrixAt(i, matrix);
      worldPos.setFromMatrixPosition(matrix).applyMatrix4(mesh.matrixWorld);
      const key = Math.floor(Math.max(chunkEndZ, worldPos.z) / chunkZ);
      if (!chunks.has(key)) chunks.set(key, []);
      chunks.get(key).push(i);
    }
    if (chunks.size < 2) return;
    chunks.forEach((indices) => {
      const part = new THREE.InstancedMesh(mesh.geometry, mesh.material, indices.length);
      part.name = mesh.name;
      part.castShadow = mesh.castShadow;
      part.receiveShadow = mesh.receiveShadow;
      part.renderOrder = mesh.renderOrder;
      part.customDepthMaterial = mesh.customDepthMaterial;
      part.position.copy(mesh.position);
      part.quaternion.copy(mesh.quaternion);
      part.scale.copy(mesh.scale);
      indices.forEach((src, i) => {
        mesh.getMatrixAt(src, matrix);
        part.setMatrixAt(i, matrix);
        if (mesh.instanceColor) {
          mesh.getColorAt(src, color);
          part.setColorAt(i, color);
        }
      });
      part.computeBoundingSphere();
      mesh.parent.add(part);
    });
    mesh.parent.remove(mesh);
    mesh.dispose();
  });
}

/** これより離れると、LED1粒は画面で数ピクセルになる */
const LED_DETAIL_DISTANCE = 2.4;

/**
 * 砲弾型LEDの粒。近くでは丸いドーム、離れたら面の少ない形で描く
 * @param {THREE.InstancedMesh} inst nearGeo で作ったもの
 * @param {number} radius 粒の半径
 * @param {THREE.Vector3} center 表示面の中心
 */
export function createLedDetail(inst, radius, center) {
  const near = inst.geometry;
  const far = new THREE.SphereGeometry(radius, 6, 2, 0, Math.PI * 2, 0, Math.PI * 0.65).rotateX(Math.PI / 2);
  Object.entries(near.attributes).forEach(([name, attr]) => {
    if (attr.isInstancedBufferAttribute) far.setAttribute(name, attr);
  });
  /** @returns {boolean} 形が変わったか */
  return (cameraPosition) => {
    const next = cameraPosition.distanceTo(center) < LED_DETAIL_DISTANCE ? near : far;
    if (inst.geometry === next) return false;
    inst.geometry = next;
    return true;
  };
}

/**
 * 静的オブジェクトの行列更新を凍結（動的サブツリーは除外）
 * @param {THREE.Object3D} root
 * @param {Set<THREE.Object3D>} [dynamicRoots]
 */
export function freezeStaticTransforms(root, dynamicRoots = new Set()) {
  root.updateWorldMatrix(true, true);
  function visit(obj) {
    if (dynamicRoots.has(obj)) return;
    obj.updateMatrix();
    obj.matrixAutoUpdate = false;
    for (let i = 0; i < obj.children.length; i++) {
      visit(obj.children[i]);
    }
  }
  visit(root);
}
