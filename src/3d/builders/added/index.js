/**
 * 30年のあいだに足された設備を、1枚の絵と1つの形にまとめて作る（描く回数は、これ全部で1回と電線の1回）
 */

import * as THREE from "three";
import { createKit } from "../../utils/atlas.js";
import { createAddedAtlas } from "./added-atlas.js";
import { addPortalConduits, addPowerHouse } from "./power-house.js";
import { addRoadsideAdded } from "./roadside-added.js";
import { addUtilityPoles } from "./utility-poles.js";

/** @param {(x: number, z: number) => number} sampleH 地形の高さ */
export function buildAddedWorks(sampleH) {
  const g = new THREE.Group();
  g.name = "Added_Works";
  const { mat, uv } = createAddedAtlas();
  const kit = createKit(uv);
  addPowerHouse(kit);
  addPortalConduits(kit);
  addRoadsideAdded(kit);
  const wires = addUtilityPoles(kit, sampleH);
  const works = kit.build(mat, "Added_Works_Mesh");
  works.castShadow = true;
  works.receiveShadow = true;
  g.add(works, wires);
  return g;
}
