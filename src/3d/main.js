/**
 * 第3世代 横型トンネル警報表示板（TIB）Three.js 3Dビューア エントリポイント
 */

import * as THREE from "three";

import { createAlarmController, describeAlarmPhase } from "../core/alarm.js";
import { createCycle } from "../core/cycle.js";
import { MODES } from "../core/modes.js";
import { formatBoardHash, formatViewerHash, parseViewerHash, replaceHash } from "../core/url-state.js";
import { onReducedMotionChange, prefersReducedMotion } from "../ui/motion.js";
import { createSegControl, setText } from "../ui/seg-control.js";
import { CAMERA_PRESETS, DIM, DRIVER } from "./constants.js";
import { PORTAL_Z, TUNNEL_LEN } from "./layout.js";
import { createCameraController } from "./controls.js";
import { createMaterialLibrary } from "./materials.js";
import { buildEnvironment } from "./environment.js";
import { createPostProcessing } from "./post-processing.js";
import { PRESET_KEYS, createModeButtons, createPanel, createPresetBar, showDriving, showStatus } from "./ui.js";
import { buildHousing } from "./builders/housing.js";
import { buildLamps } from "./builders/lamps.js";
import { buildUpperDisplay } from "./builders/upper-display.js";
import { buildLowerDisplay } from "./builders/lower-display.js";
import { buildMastAndConduits } from "./builders/mast.js";
import { buildAccessories } from "./builders/accessories.js";
import { buildTestCover } from "./builders/test-cover.js";
import { buildSurroundings } from "./builders/surroundings.js";
import { freezeStaticTransforms, mergeStaticMeshes, splitInstancedMeshes } from "./utils/optimize.js";

const BLINK_HALF_PERIOD_MS = 375; // 80回/分（国交省仕様書 R3.3）
const ALT_FRAME_PERIOD_MS = 1500; // 1.5秒交互表示
const INITIAL_PRESET = "threeQuarter";
/** 道沿いのものを分ける区間の長さ */
const ROAD_CHUNK_M = 30;
/** トンネルの奥は、見えるときは全部まとめて見えるので、分けない */
const CHUNK_END_Z = PORTAL_Z - TUNNEL_LEN;
/** 点滅灯の明るさの変化だけを描くときの間隔。電球の移り変わりは、これで滑らかに見える */
const LAMP_REDRAW_MS = 1000 / 30;
/** 視点を動かし終えてから、URLに書き込むまでの間 */
const CAMERA_URL_DELAY_MS = 400;

const $ = (id) => document.getElementById(id);

// 開いたときは、ふだんの姿（何も出していない）にする
const initialState = () => ({
  modeId: "off",
  blinkMode: prefersReducedMotion() ? "solid" : "on",
  timeMode: "day",
  paintMode: "gray",
  weathering: "clean",
  doorsOpen: false,
  cover: "none",
});

const state = { ...initialState(), frameIdx: 0, lampPhase: true, activePreset: INITIAL_PRESET };

const getCurrentMode = () => MODES.find((m) => m.id === state.modeId);

/**
 * URLの内容を state に写す。書かれていない項目は初めの設定に戻す
 * @returns {{ preset?: string, camera?: number[] }} URLにある視点
 */
function applyHash() {
  const { preset, camera, ...parsed } = parseViewerHash(window.location.hash, {
    modeIds: MODES.map((m) => m.id),
    presets: Object.keys(CAMERA_PRESETS),
  });
  Object.assign(state, initialState(), Object.fromEntries(Object.entries(parsed).filter(([, v]) => v !== undefined)));
  return { preset, camera };
}

function boot() {
  const initialView = applyHash();

  const container = document.getElementById("viewport");
  const width = container.clientWidth || window.innerWidth;
  const height = container.clientHeight || window.innerHeight;

  // 1. Renderer & Scene
  // EffectComposer 側の WebGL2 4x MSAA RenderTarget でアンチエイリアスを行うため、
  // バックバッファ側の重複 MSAA 確保を省いて VRAM とブリット負荷を削減する。
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      antialias: false,
      powerPreference: "high-performance",
    });
  } catch (err) {
    console.error(err);
    window.showFallback("お使いのブラウザか端末で、3D表示（WebGL）が使えないようです。ブラウザの設定を確かめるか、別の端末でお試しください。");
    return;
  }
  // 端末の都合で描画が打ち切られたとき。戻ってくれば続きから描けるので、案内を消す
  renderer.domElement.addEventListener("webglcontextlost", () => {
    window.showFallback("端末の負荷などで3Dの描画が止まりました。戻らないときは、読み込み直してください。");
  });
  renderer.domElement.addEventListener("webglcontextrestored", () => {
    document.getElementById("fallback").hidden = true;
    document.body.classList.remove("no-3d");
    renderer.shadowMap.needsUpdate = true;
    markDirty();
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(width, height);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  // 太陽光および主要構造物は静的のため、4Kシャドウマップは初期ベイク＋扉開閉時のみ更新
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.02;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();

  // オンデマンド描画フラグ（静止時の無駄なフルフレーム再描画を抑制）
  let needsRender = true;
  const markDirty = () => {
    needsRender = true;
  };

  // 2. Camera & Intuitive Mouse/Touch/Keyboard Controller
  const camera = new THREE.PerspectiveCamera(40, width / height, 0.05, 900);
  const camController = createCameraController({
    camera,
    domElement: renderer.domElement,
    container,
    presets: CAMERA_PRESETS,
    presetKeys: PRESET_KEYS,
    initialPreset: INITIAL_PRESET,
    onDirty: markDirty,
    onPresetChange: (presetKey) => {
      if (presetKey) state.activePreset = presetKey;
      presetBar.setActive(presetKey);
    },
    onSettle: scheduleCameraUrl,
  });
  const presetBar = createPresetBar((key) => camController.moveToPreset(key));

  // 3. Post-processing
  const post = createPostProcessing({ renderer, scene, camera, width, height });

  // 4. Environment & 3D TIB Assembly
  const env = buildEnvironment(scene, renderer);
  const { mats, applyPaint, setWeathering } = createMaterialLibrary();

  const tibRoot = new THREE.Group();
  tibRoot.name = "Gen3_Horizontal_TIB_Assembly";

  const housing = buildHousing(mats);
  const lamps = buildLamps(mats);
  const upperDisplay = buildUpperDisplay(mats);
  const lowerDisplay = buildLowerDisplay(mats);
  const mast = buildMastAndConduits(mats);
  const accessories = buildAccessories(mats);
  const testCover = buildTestCover(mats);
  const surroundings = buildSurroundings(mats);

  tibRoot.add(housing.group, lamps.group, upperDisplay.group, lowerDisplay.group, mast.group, accessories.group, testCover.group);
  scene.add(tibRoot, surroundings.group);

  // 静的メッシュを同一マテリアル・シャドウ設定ごとに自動バッチ統合し、行列更新を凍結
  const dynamicRoots = new Set([...housing.doorPivots, housing.interior, lamps.group, testCover.group]);
  // 道沿いのものは区間に分け、視界の外を描かない
  mergeStaticMeshes(surroundings.group, { label: "Surroundings_Batch", chunkZ: ROAD_CHUNK_M, chunkEndZ: CHUNK_END_Z });
  splitInstancedMeshes(surroundings.group, ROAD_CHUNK_M, CHUNK_END_Z);
  mergeStaticMeshes(env.groundGroup, { label: "Ground_Batch" });
  mergeStaticMeshes(tibRoot, { skipObjects: dynamicRoots, label: "TIB_Static_Batch" });
  housing.doorPivots.forEach((pivot, idx) => {
    mergeStaticMeshes(pivot, { label: `Housing_Door_${idx}_Batch` });
  });
  freezeStaticTransforms(scene, dynamicRoots);

  // ダブルクリック注視の対象オブジェクトを登録（スカイドーム除外）
  camController.setFocusObjects([tibRoot, surroundings.group]);

  // 5. 警報の一連の動き
  const alarm = createAlarmController({
    showMode: (modeId) => {
      setMode(modeId);
      // 坑口で通報を見ていたら、表示板が見える位置へ移る
      if (state.activePreset === "approach" && !camController.getDrive()) camController.moveToPreset(INITIAL_PRESET);
    },
    setTunnelLamps: (on) => surroundings.setAlarmLamps(on),
    onPhase: () => refreshVisuals(),
  });
  const speakerPos = new THREE.Vector3(DIM.housingRightX + 0.19, DIM.housingCenterY + 0.14, 0);

  // 6. 点滅と交互表示（切り替えた瞬間を起点に数え直す）
  const blinkCycle = createCycle(
    () => (state.blinkMode === "on" && getCurrentMode().color !== "off" ? BLINK_HALF_PERIOD_MS : 0),
    (step) => { state.lampPhase = step % 2 === 0; }
  );
  const frameCycle = createCycle(
    () => (getCurrentMode().frames.length > 1 ? ALT_FRAME_PERIOD_MS : 0),
    (step) => {
      state.frameIdx = step % getCurrentMode().frames.length;
      showFrame();
      markDirty();
    }
  );

  function restartCycles() {
    state.frameIdx = 0;
    state.lampPhase = true;
    blinkCycle.restart();
    frameCycle.restart();
  }

  function setMode(modeId) {
    state.modeId = modeId;
    restartCycles();
  }

  function showFrame() {
    const mode = getCurrentMode();
    lowerDisplay.setFrame(mode.frames[state.frameIdx], mode.color, state.timeMode === "night");
  }

  // 7. URL。視点は、動かし終えてからまとめて書く
  let cameraUrlTimer = null;
  function scheduleCameraUrl() {
    clearTimeout(cameraUrlTimer);
    cameraUrlTimer = setTimeout(syncUrl, CAMERA_URL_DELAY_MS);
  }

  function syncUrl() {
    const { modeId, paintMode, timeMode, blinkMode } = state;
    replaceHash(formatViewerHash(state, camController.getView()));
    $("backTo2dLink").href = `../${formatBoardHash({ gen: "gen3", modeId, paintMode, timeMode, blinkMode })}`;
  }

  // 8. 画面の部品と3Dを、いまの state に合わせる
  const setBlink = (v) => { state.blinkMode = v; restartCycles(); refreshVisuals(); };
  const blinkSeg = createSegControl("blinkToggle", setBlink);
  const timeSeg = createSegControl("timeToggle", (v) => { state.timeMode = v; refreshVisuals(); });
  const paintSeg = createSegControl("paintToggle", (v) => { state.paintMode = v; refreshVisuals(); });
  const weatherSeg = createSegControl("weatherToggle", (v) => { state.weathering = v; refreshVisuals(); });
  const doorSeg = createSegControl("doorToggle", (v) => {
    state.doorsOpen = v === "open";
    if (state.doorsOpen) camController.moveToPreset("rear");
    refreshVisuals();
  });
  const coverSeg = createSegControl("coverToggle", (v) => { state.cover = v; refreshVisuals(); });
  const soundSeg = createSegControl("soundToggle", (v) => { alarm.setSound(v === "on"); soundSeg.set(v); });
  soundSeg.set("off");
  const modeButtons = createModeButtons((mode) => {
    setMode(mode.id);
    if (mode.color === "red") alarm.raise();
    else alarm.clear();
    refreshVisuals();
  });
  const panel = createPanel();

  function refreshVisuals() {
    const mode = getCurrentMode();
    const isNight = state.timeMode === "night";
    const isWeathered = state.weathering === "weathered";
    const isTesting = state.cover === "test";
    const status = (isTesting ? "試験中・" : "") + (describeAlarmPhase(alarm.getPhase(), mode) || mode.status);

    applyPaint(state.paintMode);
    setWeathering(isWeathered);
    lowerDisplay.setWeathering(isWeathered);
    env.setTimeMode(isNight);
    surroundings.setTimeMode(isNight);
    post.setTimeMode(isNight);
    upperDisplay.setState(mode.color, isNight);
    showFrame();
    housing.setDoorsOpen(state.doorsOpen);
    testCover.setVisible(isTesting);

    showStatus(mode, status);
    setText($("sceneDesc"), `${isNight ? "夜" : "昼"}の山あいの道路とトンネルの入口。手前の警報表示板は「${status}」。`);
    modeButtons.setActive(mode);
    blinkSeg.set(state.blinkMode);
    timeSeg.set(state.timeMode);
    paintSeg.set(state.paintMode);
    weatherSeg.set(state.weathering);
    doorSeg.set(state.doorsOpen ? "open" : "closed");
    coverSeg.set(state.cover);
    showDriving(Boolean(camController.getDrive()));

    syncUrl();
    markDirty();
  }

  $("reportBtn").addEventListener("click", () => {
    // すでに警報が出ていたら、消してから通報をやり直す
    if (getCurrentMode().color === "red") setMode("off");
    if (!camController.getDrive() && state.activePreset !== "driver") camController.moveToPreset("approach");
    alarm.report();
    panel.revealScene();
  });
  $("driveBtn").addEventListener("click", () => {
    if (camController.getDrive()) {
      camController.stopDrive();
      return;
    }
    camController.startDrive({
      ...DRIVER,
      shouldStop: () => getCurrentMode().color === "red",
      onEnd: () => refreshVisuals(),
    });
    state.activePreset = "driver";
    refreshVisuals();
    panel.revealScene();
  });

  // 番外の姿を選んだURLで開いたら、どこで選んでいるか見えるように開いておく
  function revealExtras() {
    const base = initialState();
    if (state.paintMode !== base.paintMode || state.weathering !== base.weathering) $("extras").open = true;
  }

  function showView({ preset, camera: view }, instant) {
    if (view) camController.setCamera(view);
    else camController.moveToPreset(preset ?? INITIAL_PRESET, instant);
  }

  restartCycles();
  showView(initialView, true);
  refreshVisuals();
  revealExtras();

  // 開いたままURLを書き換えたとき、別の共有URLへ移ったとき
  window.addEventListener("hashchange", () => {
    clearTimeout(cameraUrlTimer);
    const view = applyHash();
    restartCycles();
    showView(view, false);
    alarm.clear();
    refreshVisuals();
    revealExtras();
  });
  onReducedMotionChange((reduce) => setBlink(reduce ? "solid" : "on"));

  // 9. Resize & Visibility Handlers
  window.addEventListener("resize", () => {
    const w = container.clientWidth || window.innerWidth;
    const h = container.clientHeight || window.innerHeight;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    camController.handleResize();
    renderer.setSize(w, h);
    post.setSize(w, h);
    markDirty();
  });

  let lastTime = performance.now();
  document.addEventListener("visibilitychange", () => {
    alarm.setSuspended(document.hidden);
    if (!document.hidden) {
      lastTime = performance.now();
      markDirty();
    }
  });

  // カメラ位置に応じた追従: 離れて見るほど手前のクリップ面を遠ざけ（遠景のちらつき防止）、影の焼き付け場所を移す
  function syncCameraDependents() {
    const near = THREE.MathUtils.clamp(camera.position.distanceTo(camController.controls.target) * 0.03, 0.05, 0.6);
    if (Math.abs(near - camera.near) > camera.near * 0.1) {
      camera.near = near;
      camera.updateProjectionMatrix();
      needsRender = true;
    }
    if ([lowerDisplay, upperDisplay].map((d) => d.updateDetail(camera.position)).some(Boolean)) needsRender = true;
    if (env.updateShadowFocus(camera.position.z)) {
      renderer.shadowMap.needsUpdate = true;
      needsRender = true;
    }
  }

  const boardBounds = new THREE.Sphere(new THREE.Vector3(0, DIM.housingCenterY, 0), 4);
  const frustum = new THREE.Frustum();
  const viewProjection = new THREE.Matrix4();
  function areLampsInView() {
    viewProjection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    return frustum.setFromProjectionMatrix(viewProjection).intersectsSphere(boardBounds);
  }

  // 10. Animation Loop
  let lampsChanged = false;
  let lastLampDraw = 0;
  function animate(now) {
    requestAnimationFrame(animate);
    if (document.hidden) return;

    const elapsed = Math.max(0, (now - lastTime) / 1000);
    const dt = Math.min(0.1, elapsed);
    lastTime = now;

    // 警報の段階（通報 → 表示と警報音 → 自動停止）。音とずれないよう実時間で進める
    if (alarm.update(Math.min(1.5, elapsed), camera.position.distanceTo(speakerPos))) needsRender = true;

    // 白熱電球の熱慣性更新（輝度変化中のみ再描画）
    // 点滅のたびに全画面を描き直すので、灯が視界の外なら描かず、描くときも間引く
    if (updateLamps(dt)) lampsChanged = true;
    if (lampsChanged && now - lastLampDraw >= LAMP_REDRAW_MS && areLampsInView()) {
      lastLampDraw = now;
      needsRender = true;
    }

    // 背面保守扉の開閉アニメーション（動作中のみシャドウマップと画面を更新）
    if (housing.updateDoors(prefersReducedMotion() ? Infinity : dt)) {
      renderer.shadowMap.needsUpdate = true;
      needsRender = true;
    }

    // カメラ・マウス・キーボード更新
    if (camController.update(dt)) needsRender = true;
    syncCameraDependents();

    if (needsRender) {
      post.render();
      needsRender = false;
      lampsChanged = false;
    }
  }
  requestAnimationFrame(animate);

  function updateLamps(dt) {
    const { color } = getCurrentMode();
    const on = state.blinkMode === "solid" || state.lampPhase;
    return lamps.update(dt, {
      yellowTarget: color === "amber" && on,
      redTarget: color === "red" && on,
      isNight: state.timeMode === "night",
    });
  }

  // テスト・撮影・診断用フック
  window.__TIB_3D__ = {
    setPreset: (key) => camController.moveToPreset(key, true),
    setMode: (modeId) => { setMode(modeId); refreshVisuals(); },
    setTime: (t) => { state.timeMode = t; refreshVisuals(); },
    setPaint: (p) => { state.paintMode = p; refreshVisuals(); },
    setWeathering: (w) => { state.weathering = w; refreshVisuals(); },
    setDoors: (open) => {
      state.doorsOpen = open;
      housing.setDoorsOpen(open);
      housing.updateDoors(Infinity);
      renderer.shadowMap.needsUpdate = true;
      refreshVisuals();
    },
    setBlinkSolid: () => {
      setBlink("solid");
      updateLamps(1.0);
    },
    setCamera: (pos, target) => camController.setCamera([...pos, ...target]),
    getPhase: () => alarm.getPhase(),
    getDrive: () => camController.getDrive(),
    getState: () => ({ ...state }),
    getCamera: () => ({ pos: camera.position.toArray(), target: camController.controls.target.toArray() }),
    getStats: () => {
      // 仕上げの各段でも数え直されるため、場面そのものを1回描いて数える
      renderer.render(scene, camera);
      const { calls, triangles } = renderer.info.render;
      const { geometries, textures } = renderer.info.memory;
      return { render: { calls, triangles }, memory: { geometries, textures } };
    },
  };
}

try {
  boot();
} catch (err) {
  console.error("3Dモデルの準備に失敗しました:", err);
  window.showFallback("3Dモデルの準備中に問題が起きました。読み込み直しても出ないときは、2Dの表示をご覧ください。");
}
