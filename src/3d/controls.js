/**
 * 3Dビューア カメラ・マウス操作コントローラ
 *
 * 改善ポイント:
 * - 地上高5.08mの表示板を下から見上げられるよう maxPolarAngle 制限を撤廃し、
 *   代わりに物理的な地面高さクランプ（y >= 0.45m）で地中潜り込みを防止
 * - zoomToCursor 有効化により、マウスカーソル位置へ向かって直感的にズーム
 * - 右ドラッグ・中ドラッグ・Shift+左ドラッグのすべてで画面平行パン操作に対応
 * - ダブルクリックした3D部位へスムーズに注視＆接近（空をダブルクリックで初期視点へ復帰）
 * - フレームレート非依存ダンピング、ドラッグ種別に応じたカーソル変化、キーボード操作対応
 */

import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

const GROUND_MIN_Y = 0.45;
const TARGET_BOUNDS = {
  minX: -18,
  maxX: 18,
  minY: 0.35,
  maxY: 12.5,
  minZ: -26,
  maxZ: 20,
};
const MAX_CAMERA_RADIUS = 65;

/**
 * 3Dカメラ操作を初期化してコントローラAPIを返す
 */
export function createCameraController({
  camera,
  domElement,
  container,
  presets,
  initialPreset = "threeQuarter",
  onDirty,
  onPresetChange,
}) {
  const controls = new OrbitControls(camera, domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.11;
  controls.rotateSpeed = 0.85;
  controls.panSpeed = 0.9;
  controls.zoomSpeed = 1.05;
  controls.screenSpacePanning = true;
  controls.zoomToCursor = true;
  controls.minDistance = 0.28;
  controls.maxDistance = 28.0;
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

  const initP = presets[initialPreset] || Object.values(presets)[0];
  camera.position.set(...initP.pos);
  controls.target.set(...initP.target);
  controls.update();

  let camAnim = null;
  let focusObjects = [];
  const raycaster = new THREE.Raycaster();
  const pointerNdc = new THREE.Vector2();

  const notifyDirty = () => {
    if (onDirty) onDirty();
  };

  function startTransition(endPos, endTarget, duration = 0.55) {
    camAnim = {
      startPos: camera.position.clone(),
      endPos: endPos.clone(),
      startTarget: controls.target.clone(),
      endTarget: endTarget.clone(),
      t: 0,
      duration,
    };
    notifyDirty();
  }

  function moveToPreset(presetKey, instant = false) {
    const p = presets[presetKey];
    if (!p) return;
    if (onPresetChange) onPresetChange(presetKey);
    if (instant) {
      camAnim = null;
      camera.position.set(...p.pos);
      controls.target.set(...p.target);
      controls.update();
      notifyDirty();
      return;
    }
    startTransition(
      new THREE.Vector3(...p.pos),
      new THREE.Vector3(...p.target),
      0.58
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
    notifyDirty();
  });
  controls.addEventListener("change", notifyDirty);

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
    const validHit = hits.find((h) => h.distance < 45 && h.object.visible);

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
      startTransition(nextPos, hitPoint, 0.48);
    } else {
      moveToPreset(initialPreset, false);
    }
  });

  // キーボード操作（R/Homeで視点リセット、1-8でプリセット切替、WASD/矢印で水平移動）
  const heldKeys = new Set();
  const presetKeys = Object.keys(presets);
  const moveKeys = new Set(["KeyW", "KeyA", "KeyS", "KeyD", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "KeyQ", "KeyE"]);

  const isTypingTarget = (el) => {
    if (!el) return false;
    const tag = el.tagName;
    return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || el.isContentEditable;
  };

  window.addEventListener("keydown", (e) => {
    if (isTypingTarget(document.activeElement)) return;
    if (e.metaKey || e.ctrlKey || e.altKey) return;

    if (e.code === "KeyR" || e.code === "Home") {
      e.preventDefault();
      moveToPreset(initialPreset, false);
      return;
    }

    if (e.key >= "1" && e.key <= "9") {
      const idx = Number(e.key) - 1;
      if (idx < presetKeys.length) {
        e.preventDefault();
        moveToPreset(presetKeys[idx], false);
        return;
      }
    }

    if (moveKeys.has(e.code)) {
      e.preventDefault();
      camAnim = null;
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
      if (u >= 1) camAnim = null;
      changed = true;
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
    setFocusObjects(objs) {
      focusObjects = objs || [];
    },
    update,
  };
}
