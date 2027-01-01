/**
 * 坑口から見えるトンネルの奥。設備まで作り込んだ手前の区間の先へ、同じ路面と壁、灯の続く空間を延ばす
 *
 * 壁、タイル、路面は手前の区間と同じ材質を続きの位置で貼るので、継ぎ目が出ない。明るさは tunnel-light.js が奥まで同じ式で決める。
 */

import * as THREE from "three";
import { TUNNEL_DEPTH, TUNNEL_LEN } from "../layout.js";
import { LAMP_PITCH, LAMP_X, LAMP_Y } from "./tunnel-light.js";

/** @param {THREE.Material} lampMat 坑内の灯 */
export function buildTunnelDepth(lampMat) {
  const group = new THREE.Group();
  group.name = "Tunnel_Depth";
  const endZ = TUNNEL_LEN + TUNNEL_DEPTH;

  // 突き当たり。まっすぐ続いて見えなくなる先は、灯りがにじんで暗いだいだい色に見える
  const end = new THREE.Mesh(new THREE.PlaneGeometry(10, 8), new THREE.MeshBasicMaterial({ color: 0x1c0b02, fog: false }));
  end.position.set(0, 3.4, -endZ);
  group.add(end);

  const lampGeo = new THREE.BoxGeometry(0.2, 0.08, 1.28);
  for (let z = (Math.ceil(TUNNEL_LEN / LAMP_PITCH - 0.5) + 0.5) * LAMP_PITCH; z < endZ; z += LAMP_PITCH) {
    [-LAMP_X, LAMP_X].forEach((x) => {
      const lamp = new THREE.Mesh(lampGeo, lampMat);
      lamp.position.set(x, LAMP_Y, -z);
      group.add(lamp);
    });
  }

  return group;
}
