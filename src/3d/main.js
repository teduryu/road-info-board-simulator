/**
 * 第3世代 横型トンネル警報表示板（TIB）Three.js 3Dビューア エントリポイント
 */

import * as THREE from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { ShaderPass } from "three/addons/postprocessing/ShaderPass.js";

import { MODES } from "../core/modes.js";
import { CAMERA_PRESETS, DIM, DRIVER } from "./constants.js";
import { createAlarmController } from "./alarm.js";
import { createCameraController } from "./controls.js";
import { createMaterialLibrary } from "./materials.js";
import { buildEnvironment } from "./environment.js";
import { bloomPureRedByRedChannel } from "./led-optics.js";
import { buildHousing } from "./builders/housing.js";
import { buildLamps } from "./builders/lamps.js";
import { buildUpperDisplay } from "./builders/upper-display.js";
import { buildLowerDisplay } from "./builders/lower-display.js";
import { buildMastAndConduits } from "./builders/mast.js";
import { buildAccessories } from "./builders/accessories.js";
import { buildSurroundings } from "./builders/surroundings.js";
import { mergeStaticMeshes, freezeStaticTransforms } from "./utils/optimize.js";

const BLINK_HALF_PERIOD_MS = 375; // 80回/分（国交省仕様書 R3.3）
const ALT_FRAME_PERIOD_MS = 1500; // 1.5秒交互表示

const state = {
  modeId: "sagyo",
  frameIdx: 0,
  blinkMode: "on",
  lampPhase: true,
  timeMode: "day",
  paintMode: "gray",
  weathering: "clean",
  doorsOpen: false,
  autoRotate: false,
  sound: "off",
  activePreset: "threeQuarter",
};

function getCurrentMode() {
  return MODES.find((m) => m.id === state.modeId) || MODES[0];
}

function applyStateFromHash() {
  const raw = window.location.hash.replace(/^#/, "").trim();
  if (!raw) return;
  const parts = raw.split("/");
  // 2D側(#gen3/sagyo/brown/day)と3D側(#sagyo/brown/day)の両方を受け付ける
  const offset = parts[0] === "gen3" ? 1 : 0;
  const modeId = parts[offset];
  const paintMode = parts[offset + 1];
  const timeMode = parts[offset + 2];
  if (modeId && MODES.some((m) => m.id === modeId)) {
    state.modeId = modeId;
    state.frameIdx = 0;
  }
  if (paintMode === "brown" || paintMode === "gray") state.paintMode = paintMode;
  if (timeMode === "day" || timeMode === "night") state.timeMode = timeMode;
}

function syncUrlHash() {
  const target = `#${state.modeId}/${state.paintMode}/${state.timeMode}`;
  if (window.location.hash !== target) {
    try {
      window.history.replaceState(null, "", target);
    } catch {
      // ignore
    }
  }
  const backLink = document.getElementById("backTo2dLink");
  if (backLink) {
    backLink.href = `../#gen3/${state.modeId}/${state.paintMode}/${state.timeMode}`;
  }
}

async function preloadCanvasFonts() {
  if (typeof document === "undefined" || !document.fonts || !document.fonts.load) return;
  const loads = [
    document.fonts.load('700 48px "M PLUS Rounded 1c"', "ここからトンネル内点灯出口非常電話消火栓押ボタン火災事故通報緊急時の手順"),
    document.fonts.load('800 48px "M PLUS Rounded 1c"', "50EXIT22mSOS非常電話出口消火栓押"),
    document.fonts.load('700 48px "Zen Kaku Gothic New"', "延長1240m平成12年3月設置建設省関東地方建設局国見国道工事事務所管理設備警報表示板機側操作盤"),
    document.fonts.load('900 48px "Zen Kaku Gothic New"', "新国見トンネル"),
    document.fonts.load('400 48px "Yusei Magic"', "速度落せ50"),
  ];
  await Promise.race([
    Promise.allSettled(loads),
    new Promise((resolve) => setTimeout(resolve, 2500)),
  ]);
}

async function boot() {
  await preloadCanvasFonts();
  applyStateFromHash();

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
    initialPreset: "threeQuarter",
    onDirty: markDirty,
    onPresetChange: (presetKey) => {
      state.activePreset = presetKey;
      document.querySelectorAll("#cameraPresets .preset-btn").forEach((b) => {
        const isAct = b.dataset.preset === presetKey;
        b.classList.toggle("active", isAct);
        if (isAct && b.scrollIntoView) {
          b.scrollIntoView({ inline: "center", block: "nearest", behavior: "smooth" });
        }
      });
    },
  });

  // 3. Post-processing (WebGL2 4x MSAA HDR RenderTarget + Selective UnrealBloomPass)
  // ※ GTAOPass は透明ハロー・雨だれ・発光LEDを遮蔽して表示面を黒潰れさせるため使用せず、
  //    高解像度シャドウマップ＋接地コンタクトシャドウでクリーンに陰影を表現する。
  const isWebGL2 = renderer.capabilities.isWebGL2;
  const supportsHalfFloat =
    isWebGL2 &&
    (renderer.extensions.has("EXT_color_buffer_half_float") ||
      renderer.extensions.has("EXT_color_buffer_float"));
  const renderTarget = new THREE.WebGLRenderTarget(width, height, {
    type: supportsHalfFloat ? THREE.HalfFloatType : THREE.UnsignedByteType,
    samples: isWebGL2 ? 4 : 0,
  });
  const composer = new EffectComposer(renderer, renderTarget);
  composer.setPixelRatio(renderer.getPixelRatio());
  composer.setSize(width, height);
  composer.addPass(new RenderPass(scene, camera));

  // ブルームは柔らかい低周波発光のため半解像度で計算し、見た目を維持しつつフラグメント負荷を1/4化
  const bloomPass = new UnrealBloomPass(
    new THREE.Vector2(Math.max(1, Math.floor(width / 2)), Math.max(1, Math.floor(height / 2))),
    0.22, // strength（昼間は控えめ）
    0.26, // radius
    1.25  // threshold（1.25超の高輝度LED・白熱灯コアのみ選択発光、空は発光させない）
  );
  bloomPureRedByRedChannel(bloomPass);
  composer.addPass(bloomPass);
  composer.addPass(new OutputPass());

  // カメラ光学仕上げパス（極微な周辺減光・画面端色収差・実写CMOSグレイン・穏やかなS字コントラスト）
  const photoFinishPass = new ShaderPass({
    uniforms: {
      tDiffuse: { value: null },
      uVignette: { value: 0.15 },
      uGrain: { value: 0.008 },
      uChroma: { value: 0.00055 },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform sampler2D tDiffuse;
      uniform float uVignette;
      uniform float uGrain;
      uniform float uChroma;
      varying vec2 vUv;

      float hash12(vec2 p) {
        vec3 p3 = fract(vec3(p.xyx) * 0.1031);
        p3 += dot(p3, p3.yzx + 33.33);
        return fract((p3.x + p3.y) * p3.z);
      }

      void main() {
        vec2 centered = vUv - 0.5;
        float r2 = dot(centered, centered);

        // 画面端のみに極微細な横方向色収差（中央はゼロで文字・LEDの鮮鋭度を維持）
        vec2 shift = centered * r2 * uChroma;
        float cr = texture2D(tDiffuse, vUv + shift).r;
        float cg = texture2D(tDiffuse, vUv).g;
        float cb = texture2D(tDiffuse, vUv - shift).b;
        vec3 col = vec3(cr, cg, cb);

        // 穏やかな写真調S字マイクロコントラスト（暗部を引き締めハイライトを自然にロールオフ）
        vec3 sCurve = col * col * (3.0 - 2.0 * col);
        col = mix(col, sCurve, 0.07);

        // 自然なレンズ周辺減光（ヴィネット）
        float vig = 1.0 - smoothstep(0.32, 1.18, r2 * 2.4) * uVignette;
        col *= vig;

        // 微細な実写CMOSセンサーグレイン（中間調に軽く乗り、白飛び部では抑える）
        float luma = dot(col, vec3(0.299, 0.587, 0.114));
        float g = (hash12(gl_FragCoord.xy) - 0.5) * uGrain * (1.0 - luma * 0.45);
        col = clamp(col + g, 0.0, 1.0);

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  composer.addPass(photoFinishPass);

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
  const surroundings = buildSurroundings(mats);

  tibRoot.add(housing.group, lamps.group, upperDisplay.group, lowerDisplay.group, mast.group, accessories.group);
  scene.add(tibRoot, surroundings.group);

  // 静的メッシュを同一マテリアル・シャドウ設定ごとに自動バッチ統合し、行列更新を凍結
  const dynamicRoots = new Set([...housing.doorPivots, housing.interior, lamps.group]);
  mergeStaticMeshes(surroundings.group, { label: "Surroundings_Batch" });
  mergeStaticMeshes(env.groundGroup, { label: "Ground_Batch" });
  mergeStaticMeshes(tibRoot, { skipObjects: dynamicRoots, label: "TIB_Static_Batch" });
  mergeStaticMeshes(housing.interior, { label: "Housing_Interior_Batch" });
  housing.doorPivots.forEach((pivot, idx) => {
    mergeStaticMeshes(pivot, { label: `Housing_Door_${idx}_Batch` });
  });
  freezeStaticTransforms(scene, dynamicRoots);

  // ダブルクリック注視の対象オブジェクトを登録（スカイドーム除外）
  camController.setFocusObjects([tibRoot, surroundings.group]);

  // 警報の一連の動き
  const alarm = createAlarmController({
    showMode: (modeId) => {
      setMode(modeId);
      // 坑口で通報を見ていたら、表示板が見える位置へ移る
      if (state.activePreset === "approach" && !camController.getDrive()) camController.moveToPreset("threeQuarter");
    },
    setTunnelLamps: (on) => surroundings.setAlarmLamps(on),
    onPhase: () => refreshVisuals(),
  });
  const speakerPos = new THREE.Vector3(DIM.housingRightX + 0.19, DIM.housingCenterY + 0.14, 0);

  /** 点滅と交互表示は、切り替えた瞬間を起点に数え直す */
  function setMode(modeId) {
    state.modeId = modeId;
    state.frameIdx = 0;
    state.lampPhase = true;
    lastBlinkTs = lastFrameTs = performance.now();
  }

  function getStatusText(mode) {
    const phase = alarm.getPhase();
    if (phase === "reported") return "通報：坑内の赤色表示灯が点滅";
    const short = mode.status.replace("警報表示：トンネル内 ", "");
    if (phase === "alarming") return `警報：${short}（警報音 鳴動中）`;
    if (phase === "held") return `警報：${short}（消滅まで保持）`;
    return mode.status;
  }

  // 5. State Synchronization
  function refreshVisuals() {
    const mode = getCurrentMode();
    const isNight = state.timeMode === "night";

    applyPaint(state.paintMode);
    const isWeathered = state.weathering === "weathered";
    setWeathering(isWeathered);
    lowerDisplay.setWeathering(isWeathered);
    env.setTimeMode(isNight);
    surroundings.setTimeMode(isNight);
    bloomPass.strength = isNight ? 0.48 : 0.22;
    bloomPass.radius = isNight ? 0.34 : 0.26;
    bloomPass.threshold = isNight ? 1.05 : 1.25;
    photoFinishPass.uniforms.uVignette.value = isNight ? 0.22 : 0.15;
    photoFinishPass.uniforms.uGrain.value = isNight ? 0.014 : 0.008;

    const frameText = mode.frames[state.frameIdx % mode.frames.length];
    upperDisplay.setState(mode.color, isNight);
    lowerDisplay.setFrame(frameText, mode.color, isNight);
    housing.setDoorsOpen(state.doorsOpen);

    // UI Status Pill & Active Buttons
    const dot = document.getElementById("statusDot");
    const statusText = document.getElementById("statusText");
    if (dot) dot.className = "status-dot" + (mode.color === "red" ? " red" : mode.color === "off" ? " off" : "");
    if (statusText) statusText.textContent = getStatusText(mode);

    document.querySelectorAll(".mode-btn").forEach((btn) => {
      btn.classList.remove("active-amber", "active-red", "active-off");
      if (btn.dataset.id === state.modeId) {
        btn.classList.add(mode.color === "red" ? "active-red" : mode.color === "off" ? "active-off" : "active-amber");
      }
    });

    const syncSeg = (id, val) => {
      const el = document.getElementById(id);
      if (!el) return;
      el.querySelectorAll(".seg-btn").forEach((b) => b.classList.toggle("active", b.dataset.val === val));
    };
    syncSeg("blinkToggle", state.blinkMode);
    syncSeg("timeToggle", state.timeMode);
    syncSeg("paintToggle", state.paintMode);
    syncSeg("weatherToggle", state.weathering);
    syncSeg("doorToggle", state.doorsOpen ? "open" : "closed");
    syncSeg("soundToggle", state.sound);
    const driving = Boolean(camController.getDrive());
    const driveBtn = document.getElementById("driveBtn");
    if (driveBtn) {
      driveBtn.textContent = driving ? "走行を止める" : `${DRIVER.speedKmh}km/hで近づく`;
      driveBtn.classList.toggle("active-off", driving);
    }

    syncUrlHash();
    markDirty();
  }

  // 6. Build UI Controls
  function buildUI() {
    // Camera Presets
    const presetBar = document.getElementById("cameraPresets");
    Object.entries(CAMERA_PRESETS).forEach(([key, preset]) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "preset-btn" + (key === state.activePreset ? " active" : "");
      btn.dataset.preset = key;
      btn.textContent = preset.label;
      btn.addEventListener("click", () => camController.moveToPreset(key));
      presetBar.appendChild(btn);
    });

    // Scenario Mode Buttons
    const groups = {
      alarm: document.getElementById("alarmBtns"),
      aux: document.getElementById("auxBtns"),
      off: document.getElementById("offBtns"),
    };
    MODES.forEach((m) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "mode-btn";
      btn.dataset.id = m.id;
      btn.textContent = m.label;
      btn.addEventListener("click", () => {
        setMode(m.id);
        if (m.color === "red") alarm.raise();
        else alarm.clear();
        refreshVisuals();
      });
      groups[m.group].appendChild(btn);
    });

    // 警報の流れと運転者の目線（狭い画面では、操作パネルを畳んで場面を見せる）
    const revealScene = () => {
      const panel = document.getElementById("controlPanel");
      if (window.innerWidth <= 768 && !panel.classList.contains("collapsed")) {
        document.getElementById("panelToggleBtn").click();
      }
    };
    document.getElementById("reportBtn").addEventListener("click", () => {
      // すでに警報が出ていたら、消してから通報をやり直す
      if (getCurrentMode().color === "red") setMode("off");
      if (!camController.getDrive() && state.activePreset !== "driver") camController.moveToPreset("approach");
      alarm.report();
      revealScene();
    });
    document.getElementById("driveBtn").addEventListener("click", () => {
      if (camController.getDrive()) {
        camController.stopDrive();
        return;
      }
      state.activePreset = "driver";
      camController.startDrive({
        ...DRIVER,
        shouldStop: () => getCurrentMode().color === "red",
        onEnd: () => refreshVisuals(),
      });
      refreshVisuals();
      revealScene();
    });

    const wireSeg = (id, cb) => {
      const wrap = document.getElementById(id);
      wrap.querySelectorAll(".seg-btn").forEach((btn) => {
        btn.addEventListener("click", () => cb(btn.dataset.val));
      });
    };
    wireSeg("blinkToggle", (v) => { state.blinkMode = v; state.lampPhase = true; refreshVisuals(); });
    wireSeg("soundToggle", (v) => { state.sound = v; alarm.setSound(v === "on"); refreshVisuals(); });
    wireSeg("timeToggle", (v) => { state.timeMode = v; refreshVisuals(); });
    wireSeg("paintToggle", (v) => { state.paintMode = v; refreshVisuals(); });
    wireSeg("weatherToggle", (v) => { state.weathering = v; refreshVisuals(); });
    wireSeg("doorToggle", (v) => {
      state.doorsOpen = v === "open";
      if (state.doorsOpen) camController.moveToPreset("rear");
      refreshVisuals();
    });

    // Panel Collapse Toggle（ヘッダー全体タップ対応＆モバイル初期折りたたみ）
    const panelHeader = document.getElementById("panelHeader");
    const toggleBtn = document.getElementById("panelToggleBtn");
    const panel = document.getElementById("controlPanel");
    if (toggleBtn && panel) {
      const setCollapsed = (collapsed) => {
        panel.classList.toggle("collapsed", collapsed);
        const expanded = collapsed ? "false" : "true";
        toggleBtn.setAttribute("aria-expanded", expanded);
        if (panelHeader) panelHeader.setAttribute("aria-expanded", expanded);
        toggleBtn.textContent = collapsed ? "操作" : "閉じる";
      };
      if (window.innerWidth <= 768) {
        setCollapsed(true);
      }
      const onToggle = (e) => {
        e.stopPropagation();
        setCollapsed(!panel.classList.contains("collapsed"));
      };
      toggleBtn.addEventListener("click", onToggle);
      if (panelHeader) {
        panelHeader.addEventListener("click", onToggle);
        panelHeader.addEventListener("keydown", (e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            setCollapsed(!panel.classList.contains("collapsed"));
          }
        });
      }
    }
  }

  // アニメーションの時計（buildUI からも参照するため先に用意する）
  let lastTime = performance.now();
  let lastBlinkTs = lastTime;
  let lastFrameTs = lastTime;

  buildUI();
  refreshVisuals();

  // 7. Resize & Visibility Handlers
  window.addEventListener("resize", () => {
    const w = container.clientWidth || window.innerWidth;
    const h = container.clientHeight || window.innerHeight;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    camController.handleResize();
    renderer.setSize(w, h);
    composer.setSize(w, h);
    bloomPass.setSize(Math.max(1, Math.floor(w / 2)), Math.max(1, Math.floor(h / 2)));
    markDirty();
  });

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
    if (env.updateShadowFocus(camera.position.z)) {
      renderer.shadowMap.needsUpdate = true;
      needsRender = true;
    }
  }

  // 8. Animation Loop
  function animate(now) {
    requestAnimationFrame(animate);
    if (document.hidden) return;

    const elapsed = Math.max(0, (now - lastTime) / 1000);
    const dt = Math.min(0.1, elapsed);
    lastTime = now;

    // 80回/分点滅タイマー
    // 描画の間隔で周期が延びないよう、経過した半周期の数だけ進める
    if (state.blinkMode === "on" && now - lastBlinkTs >= BLINK_HALF_PERIOD_MS) {
      const steps = Math.floor((now - lastBlinkTs) / BLINK_HALF_PERIOD_MS);
      lastBlinkTs += steps * BLINK_HALF_PERIOD_MS;
      if (steps % 2 === 1) state.lampPhase = !state.lampPhase;
    }

    // 警報の段階（通報 → 表示と警報音 → 自動停止）。音とずれないよう実時間で進める
    if (alarm.update(Math.min(1.5, elapsed), camera.position.distanceTo(speakerPos))) needsRender = true;

    // 1.5秒交互表示タイマー
    const mode = getCurrentMode();
    if (mode.frames.length > 1 && now - lastFrameTs >= ALT_FRAME_PERIOD_MS) {
      const steps = Math.floor((now - lastFrameTs) / ALT_FRAME_PERIOD_MS);
      lastFrameTs += steps * ALT_FRAME_PERIOD_MS;
      state.frameIdx = (state.frameIdx + steps) % mode.frames.length;
      lowerDisplay.setFrame(mode.frames[state.frameIdx], mode.color, state.timeMode === "night");
      needsRender = true;
    }

    // 白熱電球の熱慣性更新（輝度変化中のみ再描画）
    const activeOn = state.blinkMode === "solid" ? true : state.lampPhase;
    if (
      lamps.update(dt, {
        yellowTarget: mode.color === "amber" && activeOn,
        redTarget: mode.color === "red" && activeOn,
        isNight: state.timeMode === "night",
      })
    ) {
      needsRender = true;
    }

    // 背面保守扉の開閉アニメーション（動作中のみシャドウマップと画面を更新）
    if (housing.updateDoors(dt)) {
      renderer.shadowMap.needsUpdate = true;
      needsRender = true;
    }

    // カメラ・マウス・キーボード更新
    if (camController.update(dt)) {
      needsRender = true;
    }
    syncCameraDependents();

    if (needsRender) {
      composer.render();
      needsRender = false;
    }
  }
  requestAnimationFrame(animate);

  // テスト・撮影・診断用フック
  window.__TIB_3D__ = {
    setPreset: (key) => camController.moveToPreset(key, true),
    setMode: (modeId) => { state.modeId = modeId; state.frameIdx = 0; state.lampPhase = true; refreshVisuals(); },
    setTime: (t) => { state.timeMode = t; refreshVisuals(); },
    setPaint: (p) => { state.paintMode = p; refreshVisuals(); },
    getPhase: () => alarm.getPhase(),
    getDrive: () => camController.getDrive(),
    getState: () => ({ ...state }),
    setDoors: (open) => {
      state.doorsOpen = open;
      housing.setDoorsOpen(open);
      for (let i = 0; i < 40; i++) housing.updateDoors(0.05);
      renderer.shadowMap.needsUpdate = true;
      refreshVisuals();
    },
    setBlinkSolid: () => {
      state.blinkMode = "solid";
      state.lampPhase = true;
      lamps.update(1.0, {
        yellowTarget: getCurrentMode().color === "amber",
        redTarget: getCurrentMode().color === "red",
        isNight: state.timeMode === "night",
      });
      refreshVisuals();
    },
    getCamera: () => ({
      pos: camera.position.toArray(),
      target: camController.controls.target.toArray(),
    }),
    setCamera: (pos, target) => {
      camera.position.set(pos[0], pos[1], pos[2]);
      camController.controls.target.set(target[0], target[1], target[2]);
      camController.controls.update();
    },
    getStats: () => ({
      render: {
        calls: renderer.info.render.calls,
        triangles: renderer.info.render.triangles,
        points: renderer.info.render.points,
        lines: renderer.info.render.lines,
      },
      memory: {
        geometries: renderer.info.memory.geometries,
        textures: renderer.info.memory.textures,
      },
      programs: renderer.info.programs ? renderer.info.programs.length : 0,
    }),
  };
}

boot().catch((err) => {
  console.error("3Dモデルの準備に失敗しました:", err);
  window.showFallback("3Dモデルの準備中に問題が起きました。読み込み直しても出ないときは、2Dの表示をご覧ください。");
});
