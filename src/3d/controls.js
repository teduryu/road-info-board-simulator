/**
 * 3Dビューア カメラ・マウス操作コントローラ
 *
 * 操作の決めごと:
 * - 地上高約5mの表示板を下から見上げられるよう maxPolarAngle 制限を撤廃し、
 *   代わりに物理的な地面高さクランプ（y >= 0.45m）で地中潜り込みを防止
 * - zoomToCursor 有効化により、マウスカーソル位置へ向かって直感的にズーム
 * - 右ドラッグ・中ドラッグ・Shift+左ドラッグのすべてで画面平行パン操作に対応
 * - ダブルクリックした3D部位へスムーズに注視＆接近（空をダブルクリックで初期視点へ復帰）
 * - フレームレート非依存ダンピング、ドラッグ種別に応じたカーソル変化、キーボード操作対応
 */

import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { onReducedMotionChange, prefersReducedMotion } from "../ui/motion.js";

const GROUND_MIN_Y = 0.45;
const TARGET_BOUNDS = {
  minX: -18,
  maxX: 18,
  minY: 0.35,
  maxY: 12.5,
  minZ: -130,
  maxZ: 120,
};
const MAX_CAMERA_RADIUS = 175;
const DEFAULT_FOV = 40;

/**
 * 3Dカメラ操作を初期化してコントローラAPIを返す
 */
export function createCameraController({
  camera,
  domElement,
  container,
  presets,
  presetKeys,
  initialPreset,
  onDirty,
  onPresetChange,
  onSettle,
}) {
  const controls = new OrbitControls(camera, domElement);
  // 動きを減らす設定の端末では、手を離したあとの滑りをなくす
  controls.enableDamping = !prefersReducedMotion();
  onReducedMotionChange((reduce) => { controls.enableDamping = !reduce; });
  controls.dampingFactor = 0.11;
  controls.rotateSpeed = 0.85;
  controls.panSpeed = 0.9;
  controls.zoomSpeed = 1.05;
  controls.screenSpacePanning = true;
  controls.zoomToCursor = true;
  controls.minDistance = 0.28;
  controls.maxDistance = 60.0;
  controls.minPolarAngle = 0.06;
  // 5m上空の表示板を路面レベルから自由に見上げられるよう、ほぼ真下まで許可
  controls.maxPolarAngle = Math.PI * 0.92;
  controls.mouseButtons = {
    LEFT: THREE.MOUSE.ROTATE,
    MIDDLE: THREE.MOUSE.PAN,
    RIGHT: THREE.MOUSE.PAN,
  };
  controls.touches = {
    ONE: THREE.TOUCH.ROTATE,
    TWO: THREE.TOUCH.DOLLY_PAN,
  };

  /** 横の画角が minHfov を下回らない縦の画角 */
  function widenFov(fov, minHfov = 0) {
    const need = Math.atan(Math.tan(THREE.MathUtils.degToRad(minHfov / 2)) / camera.aspect) * 2;
    return Math.max(fov, THREE.MathUtils.radToDeg(need));
  }

  /** いまの画面の縦横比に合わせた、視点の位置・注視点・画角 */
  function framePreset(p) {
    const fov = widenFov(p.fov || DEFAULT_FOV, p.minHfov);
    const pos = new THREE.Vector3(...p.pos);
    const target = new THREE.Vector3(...p.target);
    if (p.fit) {
      const offset = pos.clone().sub(target);
      const visibleW = 2 * offset.length() * Math.tan(THREE.MathUtils.degToRad(fov / 2)) * camera.aspect;
      const scale = p.fit.width / visibleW;
      if (scale > 1) {
        target.x = p.fit.x;
        pos.copy(target).addScaledVector(offset, scale);
      }
    }
    return { pos, target, fov };
  }

  const initP = framePreset(presets[initialPreset] || Object.values(presets)[0]);
  camera.position.copy(initP.pos);
  controls.target.copy(initP.target);
  camera.fov = initP.fov;
  camera.updateProjectionMatrix();
  controls.update();

  // 選んだ視点のまま動かしていない間だけ、その名前を持つ（画面の向きが変わったときに合わせ直すため）
  let heldPreset = initialPreset;

  const setFov = (fov) => {
    if (Math.abs(camera.fov - fov) < 1e-3) return;
    camera.fov = fov;
    camera.updateProjectionMatrix();
  };

  let camAnim = null;
  let drive = null;
  const stopDrive = () => {
    if (!drive) return;
    const { onEnd } = drive;
    drive = null;
    if (onEnd) onEnd();
    onSettle();
  };
  let focusObjects = [];
  const raycaster = new THREE.Raycaster();
  const pointerNdc = new THREE.Vector2();

  const notifyDirty = () => {
    onDirty();
  };

  const releasePreset = () => {
    if (!heldPreset) return;
    heldPreset = null;
    onPresetChange(null);
  };

  function jumpTo(pos, target, fov) {
    camAnim = null;
    setFov(fov);
    camera.position.copy(pos);
    controls.target.copy(target);
    controls.update();
    notifyDirty();
    onSettle();
  }

  function startTransition(endPos, endTarget, duration = 0.55, endFov = camera.fov) {
    stopDrive();
    if (prefersReducedMotion()) {
      jumpTo(endPos, endTarget, endFov);
      return;
    }
    camAnim = {
      startPos: camera.position.clone(),
      endPos: endPos.clone(),
      startTarget: controls.target.clone(),
      endTarget: endTarget.clone(),
      startFov: camera.fov,
      endFov,
      t: 0,
      duration,
    };
    notifyDirty();
  }

  function moveToPreset(presetKey, instant = false) {
    const p = presets[presetKey];
    if (!p) return;
    stopDrive();
    heldPreset = presetKey;
    onPresetChange(presetKey);
    const framed = framePreset(p);
    if (instant) {
      jumpTo(framed.pos, framed.target, framed.fov);
      return;
    }
    startTransition(
      framed.pos,
      framed.target,
      // 坑口と表示板のように離れた視点どうしは、少し長くかけて移る
      THREE.MathUtils.clamp(camera.position.distanceTo(framed.pos) / 55, 0.58, 1.6),
      framed.fov
    );
  }

  // カーソル状態（grab / grabbing / move）を操作種別に連動
  let dragMode = null;
  function setCursorMode(mode) {
    dragMode = mode;
    domElement.classList.toggle("is-orbiting", mode === "orbit");
    domElement.classList.toggle("is-panning", mode === "pan");
  }

  // 中ボタン押下時のブラウザ標準オートスクロールを抑止し、中ドラッグパンを確実化
  domElement.addEventListener("mousedown", (e) => {
    if (e.button === 1) e.preventDefault();
  });
  domElement.addEventListener("auxclick", (e) => {
    if (e.button === 1) e.preventDefault();
  });

  domElement.addEventListener("pointerdown", (e) => {
    camAnim = null;
    stopDrive();
    if (e.pointerType === "mouse") {
      const isPan = e.button === 1 || e.button === 2 || (e.button === 0 && (e.shiftKey || e.ctrlKey || e.metaKey));
      setCursorMode(isPan ? "pan" : "orbit");
    }
    notifyDirty();
  });

  const endDrag = () => {
    if (dragMode !== null) setCursorMode(null);
  };
  window.addEventListener("pointerup", endDrag);
  window.addEventListener("pointercancel", endDrag);
  window.addEventListener("blur", endDrag);

  controls.addEventListener("start", () => {
    camAnim = null;
    releasePreset();
    stopDrive();
    notifyDirty();
  });
  controls.addEventListener("change", () => {
    notifyDirty();
    onSettle();
  });

  // ダブルクリック注視時の視覚リップル表示
  function spawnFocusRipple(clientX, clientY) {
    if (!container) return;
    const ripple = document.createElement("span");
    ripple.className = "focus-ripple";
    ripple.style.left = `${clientX}px`;
    ripple.style.top = `${clientY}px`;
    container.appendChild(ripple);
    window.setTimeout(() => ripple.remove(), 460);
  }

  // ダブルクリックで任意部位へスムーズに注視・接近（空なら初期視点へリセット）
  domElement.addEventListener("dblclick", (e) => {
    if (e.button !== 0) return;
    const rect = domElement.getBoundingClientRect();
    pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointerNdc, camera);

    const hits = focusObjects.length > 0 ? raycaster.intersectObjects(focusObjects, true) : [];
    const validHit = hits.find((h) => h.distance < 150 && h.object.visible);

    if (validHit) {
      const hitPoint = validHit.point.clone();
      hitPoint.x = THREE.MathUtils.clamp(hitPoint.x, TARGET_BOUNDS.minX, TARGET_BOUNDS.maxX);
      hitPoint.y = THREE.MathUtils.clamp(hitPoint.y, TARGET_BOUNDS.minY, TARGET_BOUNDS.maxY);
      hitPoint.z = THREE.MathUtils.clamp(hitPoint.z, TARGET_BOUNDS.minZ, TARGET_BOUNDS.maxZ);

      const viewDir = camera.position.clone().sub(hitPoint);
      const curDist = viewDir.length();
      if (curDist > 1e-4) {
        viewDir.normalize();
      } else {
        viewDir.set(0, 0, 1);
      }
      // 遠距離からは見やすい距離まで一気に接近、近距離では微調整
      const nextDist = THREE.MathUtils.clamp(curDist * 0.52, 0.72, 10.0);
      const nextPos = hitPoint.clone().addScaledVector(viewDir, nextDist);
      nextPos.y = Math.max(GROUND_MIN_Y, nextPos.y);

      spawnFocusRipple(e.clientX, e.clientY);
      releasePreset();
      startTransition(nextPos, hitPoint, 0.48);
    } else {
      moveToPreset(initialPreset, false);
    }
  });

  // キーボード操作（R/Homeで初めの視点、数字で視点切替、WASD/矢印で水平移動、E/Qで上下）
  const heldKeys = new Set();
  const moveKeys = new Set(["KeyW", "KeyA", "KeyS", "KeyD", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "KeyQ", "KeyE"]);

  const isTypingTarget = (el) => {
    if (!el) return false;
    const tag = el.tagName;
    return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || el.isContentEditable;
  };

  window.addEventListener("keydown", (e) => {
    if (isTypingTarget(document.activeElement)) return;
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    // 操作パネルの中を矢印やHomeで送っているときは、視点を動かさない
    if (document.activeElement?.closest(".panel-body") && !e.code.startsWith("Key") && !e.code.startsWith("Digit")) return;

    if (e.code === "KeyR" || e.code === "Home") {
      e.preventDefault();
      moveToPreset(initialPreset, false);
      return;
    }

    if (Object.hasOwn(presetKeys, e.key)) {
      e.preventDefault();
      moveToPreset(presetKeys[e.key], false);
      return;
    }

    if (moveKeys.has(e.code)) {
      e.preventDefault();
      camAnim = null;
      stopDrive();
      releasePreset();
      heldKeys.add(e.code);
      notifyDirty();
    }
  });

  window.addEventListener("keyup", (e) => {
    heldKeys.delete(e.code);
  });
  window.addEventListener("blur", () => {
    heldKeys.clear();
  });

  const tmpForward = new THREE.Vector3();
  const tmpRight = new THREE.Vector3();
  const tmpDelta = new THREE.Vector3();

  function placeDriver(z) {
    camera.position.set(drive.x, drive.eyeY, z);
    // 遠くの路面の先を見る。見上げずに視野へ入る範囲で表示板が見える
    controls.target.set(drive.x, drive.eyeY + 0.55, z - 30);
  }

  /** 運転者の目線で startZ から走る。shouldStop() が真になれば stopZ、ならなければ endZ で止まる */
  function startDrive({ x, eyeY, startZ, stopZ, endZ, speedKmh, decel, fov, minHfov, shouldStop, onEnd }) {
    camAnim = null;
    stopDrive();
    releasePreset();
    const cruise = speedKmh / 3.6;
    drive = { x, eyeY, z: startZ, stopZ, endZ, cruise, speed: cruise, decel, fov: fov || DEFAULT_FOV, minHfov, shouldStop, mustStop: false, onEnd };
    setFov(widenFov(drive.fov, minHfov));
    placeDriver(startZ);
    controls.update();
    notifyDirty();
  }

  /**
   * 毎フレーム更新。カメラ位置・注視点が変化した場合に true を返す
   */
  function update(dt) {
    let changed = false;

    // 1. プリセット・ダブルクリック注視の滑らかな補間
    if (camAnim) {
      camAnim.t += dt / camAnim.duration;
      const u = Math.min(1, camAnim.t);
      const ease = 1 - Math.pow(1 - u, 3);
      camera.position.lerpVectors(camAnim.startPos, camAnim.endPos, ease);
      controls.target.lerpVectors(camAnim.startTarget, camAnim.endTarget, ease);
      setFov(THREE.MathUtils.lerp(camAnim.startFov, camAnim.endFov, ease));
      if (u >= 1) {
        camAnim = null;
        onSettle();
      }
      changed = true;
    }

    // 1b. 運転者の目線で走る（一定の速さ → 止まる位置の手前から一定の減速度で止まる）
    if (drive) {
      const brakeDist = (drive.cruise * drive.cruise) / (2 * drive.decel);
      // 警報が出たら手前で止まる。もう止まりきれない所まで来ていたら、そのまま進む
      if (!drive.mustStop && drive.shouldStop() && drive.z - drive.stopZ >= brakeDist) drive.mustStop = true;
      const goalZ = drive.mustStop ? drive.stopZ : drive.endZ;
      const remain = drive.z - goalZ;
      if (remain <= brakeDist) drive.speed = Math.sqrt(Math.max(0, 2 * drive.decel * remain));
      drive.z -= Math.max(drive.speed, 0.15) * dt;
      if (drive.z <= goalZ) drive.z = goalZ;
      placeDriver(drive.z);
      changed = true;
      if (drive.z <= goalZ) stopDrive();
    }

    // 2. キーボードによるカメラ並行移動（距離に応じた適応速度）
    if (heldKeys.size > 0) {
      const dist = camera.position.distanceTo(controls.target);
      const speed = THREE.MathUtils.clamp(dist * 0.9, 1.2, 9.0) * dt;
      camera.getWorldDirection(tmpForward);
      tmpForward.y = 0;
      if (tmpForward.lengthSq() > 1e-6) tmpForward.normalize();
      tmpRight.crossVectors(tmpForward, camera.up).normalize();
      tmpDelta.set(0, 0, 0);

      if (heldKeys.has("KeyW") || heldKeys.has("ArrowUp")) tmpDelta.addScaledVector(tmpForward, speed);
      if (heldKeys.has("KeyS") || heldKeys.has("ArrowDown")) tmpDelta.addScaledVector(tmpForward, -speed);
      if (heldKeys.has("KeyD") || heldKeys.has("ArrowRight")) tmpDelta.addScaledVector(tmpRight, speed);
      if (heldKeys.has("KeyA") || heldKeys.has("ArrowLeft")) tmpDelta.addScaledVector(tmpRight, -speed);
      if (heldKeys.has("KeyE")) tmpDelta.y += speed * 0.7;
      if (heldKeys.has("KeyQ")) tmpDelta.y -= speed * 0.7;

      if (tmpDelta.lengthSq() > 0) {
        camera.position.add(tmpDelta);
        controls.target.add(tmpDelta);
        changed = true;
        onSettle();
      }
    }

    // 3. OrbitControls のフレームレート非依存ダンピング更新
    if (controls.update(dt)) {
      changed = true;
    }

    // 4. 注視点およびカメラの物理境界クランプ（地面潜り込み・遠方迷子防止）
    const tx = THREE.MathUtils.clamp(controls.target.x, TARGET_BOUNDS.minX, TARGET_BOUNDS.maxX);
    const ty = THREE.MathUtils.clamp(controls.target.y, TARGET_BOUNDS.minY, TARGET_BOUNDS.maxY);
    const tz = THREE.MathUtils.clamp(controls.target.z, TARGET_BOUNDS.minZ, TARGET_BOUNDS.maxZ);
    if (tx !== controls.target.x || ty !== controls.target.y || tz !== controls.target.z) {
      controls.target.set(tx, ty, tz);
      changed = true;
    }

    if (camera.position.y < GROUND_MIN_Y) {
      camera.position.y = GROUND_MIN_Y;
      camera.lookAt(controls.target);
      changed = true;
    }

    const lenSq = camera.position.lengthSq();
    if (lenSq > MAX_CAMERA_RADIUS * MAX_CAMERA_RADIUS) {
      camera.position.setLength(MAX_CAMERA_RADIUS);
      camera.lookAt(controls.target);
      changed = true;
    }

    return changed;
  }

  return {
    controls,
    moveToPreset,
    startDrive,
    stopDrive,
    getDrive: () => (drive ? { z: drive.z, speed: drive.speed } : null),
    /** URLに残す視点。選んだ視点のままならその名前、動かしたなら位置と注視点（初めの視点なら空） */
    getView() {
      if (heldPreset) return heldPreset === initialPreset ? {} : { preset: heldPreset };
      return { camera: [...camera.position.toArray(), ...controls.target.toArray(), camera.fov] };
    },
    /** @param {number[]} view 位置と注視点の6つの値。7つ目は画角（省くと標準） */
    setCamera(view) {
      stopDrive();
      releasePreset();
      const fov = THREE.MathUtils.clamp(view[6] ?? DEFAULT_FOV, 15, 90);
      jumpTo(new THREE.Vector3(...view.slice(0, 3)), new THREE.Vector3(...view.slice(3, 6)), fov);
    },
    /** 画面の大きさや向きが変わったとき、縦横比に合わせ直す */
    handleResize() {
      if (drive) setFov(widenFov(drive.fov, drive.minHfov));
      else if (heldPreset) moveToPreset(heldPreset, true);
    },
    setFocusObjects(objs) {
      focusObjects = objs || [];
    },
    update,
  };
}
