/**
 * 坑口から見えるトンネルの奥。設備まで作り込んだ手前の区間の先へ、同じ路面と壁、灯の続く空間を延ばす
 *
 * 壁、タイル、路面は手前の区間と同じ材質を続きの位置で貼るので、継ぎ目が出ない。明るさは tunnel-light.js が奥まで同じ式で決める。
 */

import * as THREE from "three";
import { TUNNEL_DEPTH, TUNNEL_LEN } from "../layout.js";
import { LAMP_PITCH, LAMP_X, LAMP_Y } from "./tunnel-light.js";

const JOINT_PITCH = 10.5; // 覆工の打継目（セントル1スパン）
const JOINT_W = 0.05;

/**
 * @param {THREE.Vector2[]} archPts 坑内の断面（左の足元から右の足元まで）
 * @param {{ lamp: THREE.Material, joint: THREE.Material }} mats
 */
export function buildTunnelDepth(archPts, mats) {
  const group = new THREE.Group();
  group.name = "Tunnel_Depth";
  const endZ = TUNNEL_LEN + TUNNEL_DEPTH;

  // 打継目。遠くて厚みは見えないので、壁のすぐ内側に細い帯を張る
  const pos = [];
  const idx = [];
  for (let z = Math.ceil(TUNNEL_LEN / JOINT_PITCH) * JOINT_PITCH; z < endZ; z += JOINT_PITCH) {
    const base = pos.length / 3;
    archPts.forEach((p) => pos.push(p.x * 0.994, p.y * 0.996, -z, p.x * 0.994, p.y * 0.996, -z - JOINT_W));
    for (let i = 0; i < archPts.length - 1; i++) {
      const a = base + i * 2;
      idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
  }
  const jointGeo = new THREE.BufferGeometry();
  jointGeo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  jointGeo.setIndex(idx);
  jointGeo.computeVertexNormals();
  group.add(new THREE.Mesh(jointGeo, mats.joint));

  // 突き当たり。まっすぐ続いて見えなくなる先は、灯りがにじんで暗いだいだい色に見える
  const end = new THREE.Mesh(new THREE.PlaneGeometry(10, 8), new THREE.MeshBasicMaterial({ color: 0x1c0b02, fog: false }));
  end.position.set(0, 3.4, -endZ);
  group.add(end);

  const lampGeo = new THREE.BoxGeometry(0.2, 0.08, 1.28);
  for (let z = (Math.ceil(TUNNEL_LEN / LAMP_PITCH - 0.5) + 0.5) * LAMP_PITCH; z < endZ; z += LAMP_PITCH) {
    [-LAMP_X, LAMP_X].forEach((x) => {
      const lamp = new THREE.Mesh(lampGeo, mats.lamp);
      lamp.position.set(x, LAMP_Y, -z);
      group.add(lamp);
    });
  }

  return group;
}
