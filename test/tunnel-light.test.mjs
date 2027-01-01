import assert from "node:assert/strict";
import { test } from "node:test";

import * as THREE from "../vendor/three@0.170.0/build/three.module.min.js";
import { createTunnelLight } from "../src/3d/builders/tunnel-light.js";
import { PORTAL_Z } from "../src/3d/layout.js";

const meshAt = (z) => {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial());
  mesh.position.set(2.78, 1, z);
  return mesh;
};

test("坑内の光は、坑内に掛かる材質だけに付く", () => {
  const inside = meshAt(PORTAL_Z - 10);
  const outside = meshAt(PORTAL_Z + 10);
  const root = new THREE.Group().add(inside, outside);
  createTunnelLight(THREE).apply(root);
  assert.ok(Object.hasOwn(inside.material, "onBeforeCompile"));
  assert.ok(!Object.hasOwn(outside.material, "onBeforeCompile"));
});

test("three.js のシェーダーに、坑内の光を差し込む場所が残っている", () => {
  const mesh = meshAt(PORTAL_Z - 10);
  const light = createTunnelLight(THREE);
  light.apply(mesh);
  const shader = { uniforms: {}, vertexShader: THREE.ShaderLib.physical.vertexShader, fragmentShader: THREE.ShaderLib.physical.fragmentShader };
  mesh.material.onBeforeCompile(shader);
  for (const name of ["boreSun(", "boreSky()", "boreLamps(", "hazeDepth"]) assert.ok(shader.fragmentShader.includes(name), name);
  assert.ok(shader.vertexShader.includes("vBoreWorld ="));
  const day = shader.uniforms.uTunnelGain.value;
  light.setTimeMode(true);
  assert.notEqual(shader.uniforms.uTunnelGain.value, day);
});
