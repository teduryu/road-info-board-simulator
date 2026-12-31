/**
 * 日本の道路情報板・トンネル警報表示板シミュレーター エントリポイント
 */

import { MODES } from "./core/modes.js";
import { createAlarmController, describeAlarmPhase } from "./core/alarm.js";
import { createCycle } from "./core/cycle.js";
import { applyNight, markUnlitParts } from "./core/night.js";
import { loadSpecLedFonts } from "./core/led-matrix.js";
import { mountSvgDefs, mountAllRigs } from "./rigs/index.js";
import { BOARD_LIST, BOARDS_BY_ID } from "./boards/index.js";

/** 交互表示の1画面の長さの既定値。仕様書は交互表示ができることだけを定め、秒数はない */
const DEFAULT_ALT_FRAME_PERIOD_MS = 1500;

const state = {
  gen: "gen3",
  modeId: "sagyo",
  frameIdx: 0,
  blinkMode: "on",
  lampPhase: true,
  timeMode: "day",
  paintMode: "brown",
};

function getCurrentBoard() {
  return BOARDS_BY_ID[state.gen] || BOARDS_BY_ID.gen3;
}

function getCurrentMode() {
  return MODES.find((m) => m.id === state.modeId) || MODES[0];
}

/** その機種で選べるシナリオか。自分の文面を持つ機種には、トンネル用のシナリオを出さない */
function isModeAvailable(board, mode) {
  return !(mode.tunnelOnly && board.meta.modeLabels);
}

/** 選んでいた機種にしかないシナリオのまま、ほかの機種へ移らないようにする */
function ensureModeAvailable() {
  if (!isModeAvailable(getCurrentBoard(), getCurrentMode())) state.modeId = "sagyo";
}

/** ボタンや状態表示に出す言葉。機種ごとの言葉があれば、板に出る内容に合わせたそちらを使う */
function getModeLabel(board, mode) {
  const { modeLabels } = board.meta;
  const labels = typeof modeLabels === "function" ? modeLabels(state) : modeLabels;
  return (labels && labels[mode.id]) || mode.label;
}

function getStatusText(board, mode) {
  const alarmText = board.meta.hasAlarmFlow && describeAlarmPhase(alarm.getPhase(), mode);
  if (alarmText) return alarmText;
  return board.meta.modeLabels ? getModeLabel(board, mode) : mode.status;
}

/**
 * URLハッシュ（#<gen>/<modeId>/<paintMode>/<timeMode>）から状態を復元する
 */
function applyStateFromHash() {
  const raw = window.location.hash.replace(/^#/, "").trim();
  if (!raw) return;
  const [gen, modeId, paintMode, timeMode] = raw.split("/");
  if (gen && BOARDS_BY_ID[gen]) state.gen = gen;
  if (modeId && MODES.some((m) => m.id === modeId)) {
    state.modeId = modeId;
    state.frameIdx = 0;
  }
  if (paintMode === "brown" || paintMode === "gray") state.paintMode = paintMode;
  if (timeMode === "day" || timeMode === "night") state.timeMode = timeMode;
}

function syncUrlHash() {
  const target = `#${state.gen}/${state.modeId}/${state.paintMode}/${state.timeMode}`;
  if (window.location.hash !== target) {
    try {
      window.history.replaceState(null, "", target);
    } catch {
      // file:// 等で history.replaceState が制限される環境は無視
    }
  }
  const open3d = document.getElementById("open3dLink");
  if (open3d) {
    open3d.href = `./3d/#${state.modeId}/${state.paintMode}/${state.timeMode}`;
  }
}

function syncSegControlUI(id, activeVal) {
  const wrap = document.getElementById(id);
  if (!wrap) return;
  wrap.querySelectorAll(".seg-btn").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.val === activeVal);
  });
}

/**
 * ローカル実行環境でのみ任意配置の公団ゴシックサブセットを動的ロードする
 * （GitHub Pages 等の公開環境では非同梱のため 404 リクエスト自体を発行しない）
 */
async function loadOptionalLocalFonts() {
  const host = window.location.hostname;
  const isLocal = host === "localhost" || host === "127.0.0.1" || host === "::1";
  if (!isLocal || typeof FontFace === "undefined") return;
  try {
    const face = new FontFace("KodanGothic", "url('./fonts/kodan_geom_clean.woff2') format('woff2')", {
      weight: "400 900",
      style: "normal",
      display: "swap",
    });
    const loaded = await face.load();
    document.fonts.add(loaded);
  } catch {
    // 任意配置のローカルフォントが未配置の場合はシステムゴシックへフォールバック
  }
}

function updateThemeAndPaint(board) {
  const isNight = state.timeMode === "night";
  const isGray = state.paintMode === "gray";
  document.getElementById("stageCard").classList.toggle("night", isNight);
  document.getElementById("svgBg").setAttribute("fill", isNight ? "url(#bgGradNight)" : "url(#bgGradDay)");

  if (typeof board.updatePaint === "function") {
    board.updatePaint(isGray);
  }
  applyNight(board.id, isNight);
}

function updateLamps() {
  const board = getCurrentBoard();
  const mode = getCurrentMode();
  if (typeof board.updateLamps === "function") {
    board.updateLamps(mode, state);
  }
}

function renderAll() {
  const mode = getCurrentMode();
  const board = getCurrentBoard();
  const { meta } = board;

  BOARD_LIST.forEach((b) => {
    const rig = document.getElementById(`rig-${b.id}`);
    if (rig) rig.style.display = b.id === state.gen ? "" : "none";
  });

  document.getElementById("genSubtitle").textContent = meta.subtitle;
  document.getElementById("alarmSectionLabel").textContent = meta.alarmLabel;
  document.getElementById("auxSectionLabel").textContent = meta.auxLabel;
  document.getElementById("blinkOptionTitle").textContent = meta.blinkTitle;
  document.getElementById("paintOptionTitle").textContent = meta.paintTitle || "筐体塗装仕様";
  document.getElementById("paintBrownBtn").textContent = meta.paintBrown;
  document.getElementById("paintGrayBtn").textContent = meta.paintGray;

  const svgTitle = document.getElementById("svgTitle");
  if (svgTitle) {
    svgTitle.textContent = `${meta.shortName}（${getStatusText(board, mode)}）`;
  }

  const hasBlink = meta.hasBlinkLamp !== false;
  const blinkWrap = document.getElementById("blinkToggle");
  blinkWrap.classList.toggle("disabled", !hasBlink);
  blinkWrap.setAttribute("aria-disabled", hasBlink ? "false" : "true");
  blinkWrap.querySelectorAll(".seg-btn").forEach((btn) => {
    btn.disabled = !hasBlink;
  });

  syncSegControlUI("timeToggle", state.timeMode);
  syncSegControlUI("paintToggle", state.paintMode);

  document.querySelectorAll("#genSelector .gen-btn").forEach((btn) => {
    const active = btn.dataset.gen === state.gen;
    btn.classList.toggle("active", active);
    btn.setAttribute("aria-selected", active ? "true" : "false");
    btn.tabIndex = active ? 0 : -1;
  });

  updateThemeAndPaint(board);
  board.render(mode, state);
  updateLamps();

  const dot = document.getElementById("statusDot");
  dot.className = "status-dot" + (mode.color === "red" ? " red" : mode.color === "off" ? " off" : "");
  document.getElementById("statusText").textContent = `${meta.shortName}｜${getStatusText(board, mode)}`;

  document.getElementById("alarmFlow").hidden = !meta.hasAlarmFlow;
  document.getElementById("soundRow").hidden = !meta.hasAlarmFlow;
  document.querySelectorAll(".size-item").forEach((n) => {
    n.classList.toggle("active", n.dataset.gen === state.gen);
    n.setAttribute("aria-pressed", n.dataset.gen === state.gen ? "true" : "false");
  });

  document.querySelectorAll(".mode-btn[data-id]").forEach((btn) => {
    const btnMode = MODES.find((m) => m.id === btn.dataset.id);
    btn.textContent = getModeLabel(board, btnMode);
    btn.hidden = !isModeAvailable(board, btnMode);
    btn.classList.remove("active-amber", "active-red", "active-off");
    if (btn.dataset.id === state.modeId) {
      btn.classList.add(mode.color === "red" ? "active-red" : mode.color === "off" ? "active-off" : "active-amber");
    }
  });

  syncUrlHash();
}

function showToast(msg, duration = 2200) {
  const t = document.getElementById("toast");
  if (!t) return;
  t.textContent = msg;
  t.classList.add("show");
  clearTimeout(showToast._tid);
  showToast._tid = setTimeout(() => t.classList.remove("show"), duration);
}

/** スマホでは機種の切り替えが横に流れる帯になる。選んだ機種が帯の外に隠れないよう中央へ寄せる */
function revealActiveBoardTab() {
  const bar = document.getElementById("genSelector");
  const btn = bar.querySelector(".gen-btn.active");
  if (!btn || bar.scrollWidth <= bar.clientWidth) return;
  bar.scrollTo({ left: btn.offsetLeft - (bar.clientWidth - btn.offsetWidth) / 2, behavior: "smooth" });
}

function selectBoard(boardId) {
  if (boardId !== state.gen) alarm.clear();
  state.gen = boardId;
  ensureModeAvailable();
  restartCycles();
  renderAll();
  revealActiveBoardTab();
}

/**
 * BOARD_LIST のメタデータから機種切替タブを動的生成し、WAI-ARIA キーボード操作を配線する
 */
function buildGenSelector() {
  const bar = document.getElementById("genSelector");
  bar.innerHTML = "";
  const buttons = [];

  BOARD_LIST.forEach((b) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "gen-btn";
    btn.dataset.gen = b.id;
    btn.setAttribute("role", "tab");
    btn.setAttribute("aria-selected", "false");
    btn.tabIndex = -1;

    const titleSpan = document.createElement("span");
    titleSpan.className = "gen-btn-title";
    const tagSpan = document.createElement("span");
    tagSpan.className = "gen-tag";
    tagSpan.textContent = b.meta.tabTag || b.meta.shortName;
    titleSpan.appendChild(tagSpan);
    titleSpan.appendChild(document.createTextNode(b.meta.tabTitle || b.meta.shortName));

    const subSpan = document.createElement("span");
    subSpan.className = "gen-btn-sub";
    subSpan.textContent = b.meta.tabSub || b.meta.subtitle;

    btn.appendChild(titleSpan);
    btn.appendChild(subSpan);

    btn.addEventListener("click", () => selectBoard(b.id));

    btn.addEventListener("keydown", (e) => {
      const idx = buttons.indexOf(btn);
      let nextIdx = -1;
      if (e.key === "ArrowRight" || e.key === "ArrowDown") {
        nextIdx = (idx + 1) % buttons.length;
      } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
        nextIdx = (idx - 1 + buttons.length) % buttons.length;
      } else if (e.key === "Home") {
        nextIdx = 0;
      } else if (e.key === "End") {
        nextIdx = buttons.length - 1;
      }
      if (nextIdx !== -1) {
        e.preventDefault();
        const targetBtn = buttons[nextIdx];
        selectBoard(targetBtn.dataset.gen);
        targetBtn.focus({ preventScroll: true });
      }
    });

    bar.appendChild(btn);
    buttons.push(btn);
  });
}

function buildButtons() {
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
    btn.addEventListener("click", () => {
      state.modeId = m.id;
      restartCycles();
      if (getCurrentBoard().meta.hasAlarmFlow && m.color === "red") alarm.raise();
      else alarm.clear();
      renderAll();
    });
    groups[m.group].appendChild(btn);
  });
}

function wireSegControl(id, onChange) {
  const wrap = document.getElementById(id);
  wrap.querySelectorAll(".seg-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (btn.disabled) return;
      wrap.querySelectorAll(".seg-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      onChange(btn.dataset.val);
    });
  });
}

function wireSvgExport() {
  document.getElementById("downloadSvgBtn").addEventListener("click", () => {
    const svgClone = document.getElementById("tibSvg").cloneNode(true);
    BOARD_LIST.forEach((b) => {
      if (b.id !== state.gen) {
        const node = svgClone.querySelector(`#rig-${b.id}`);
        if (node) node.remove();
      }
    });
    const serializer = new XMLSerializer();
    const src = '<?xml version="1.0" encoding="UTF-8"?>\n' + serializer.serializeToString(svgClone);
    const blob = new Blob([src], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    const mode = getCurrentMode();
    const board = getCurrentBoard();
    a.href = url;
    a.download = `road_info_board_${state.gen}_${mode.id}_${state.paintMode}.svg`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast(`SVGを書き出しました（${board.meta.shortName}・${getModeLabel(board, mode)}）`);
  });
}

const blinkCycle = createCycle(() => {
  const { meta } = getCurrentBoard();
  return state.blinkMode === "on" && meta.hasBlinkLamp !== false ? meta.blinkHalfPeriodMs ?? 375 : 0;
}, (step) => {
  state.lampPhase = step % 2 === 0;
  updateLamps();
});

/** いまの機種が交互表示で切り替える画面の数。交互表示のない機種は1 */
function getFrameCount(board, mode) {
  if (typeof board.frameCount === "function") return board.frameCount(mode);
  return board.meta.supportsAltFrames ? mode.frames.length : 1;
}

const frameCycle = createCycle(() => {
  const board = getCurrentBoard();
  return getFrameCount(board, getCurrentMode()) > 1 ? board.meta.altFramePeriodMs ?? DEFAULT_ALT_FRAME_PERIOD_MS : 0;
}, (step) => {
  const board = getCurrentBoard();
  const mode = getCurrentMode();
  state.frameIdx = step % getFrameCount(board, mode);
  board.renderFrame(mode, state);
});

/** 機種、表示、点滅の設定を切り替えた瞬間を起点に、点滅と交互表示を数え直す */
function restartCycles() {
  state.lampPhase = true;
  state.frameIdx = 0;
  blinkCycle.restart();
  frameCycle.restart();
}

/** 警報の一連の動き（トンネル用の表示板だけ）。坑内の表示灯は2Dには描かれないため、状態の文字で伝える */
const SPEAKER_DISTANCE_M = 10;
let alarmTimer = null;
const alarm = createAlarmController({
  showMode: (modeId) => {
    state.modeId = modeId;
    restartCycles();
  },
  setTunnelLamps: () => {},
  onPhase: (phase) => {
    clearInterval(alarmTimer);
    if (phase === "reported" || phase === "alarming") {
      let last = performance.now();
      alarmTimer = setInterval(() => {
        const now = performance.now();
        const dt = (now - last) / 1000;
        last = now;
        if (!document.hidden) alarm.update(Math.min(1.5, dt), SPEAKER_DISTANCE_M);
      }, 100);
    }
    renderAll();
  },
});

function wireAlarmFlow() {
  document.getElementById("reportBtn").addEventListener("click", () => {
    // すでに警報が出ていたら、消してから通報をやり直す
    if (getCurrentMode().color === "red") {
      state.modeId = "off";
      restartCycles();
    }
    alarm.report();
  });
  wireSegControl("soundToggle", (v) => alarm.setSound(v === "on"));
  document.addEventListener("visibilitychange", () => alarm.setSuspended(document.hidden));
}

/** 各機種の箱を同じ縮尺で並べる（幅と高さはCSSの --w / --h に mm で渡す） */
function buildSizeChart() {
  const row = document.getElementById("sizeChart");
  BOARD_LIST.forEach((b) => {
    const { size, tabTitle, tabTag } = b.meta;
    if (!size) return;
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "size-item";
    btn.dataset.gen = b.id;
    btn.title = tabTitle;
    btn.style.setProperty("--w", size.w);
    btn.style.setProperty("--h", size.h);
    const box = document.createElement("span");
    box.className = "size-box";
    box.style.background = size.color;
    const name = document.createElement("span");
    name.className = "size-name";
    name.textContent = tabTag;
    const dims = document.createElement("span");
    dims.className = "size-dims";
    dims.textContent = `${(size.w / 1000).toFixed(2)}×${(size.h / 1000).toFixed(2)}m${size.note ? `（${size.note}）` : ""}`;
    btn.append(box, name, dims);
    btn.addEventListener("click", () => selectBoard(b.id));
    row.appendChild(btn);
  });
}

async function boot() {
  mountSvgDefs(document.getElementById("svgDefsMount"));
  mountAllRigs(document.getElementById("rigsMount"));
  BOARD_LIST.forEach((b) => {
    if (typeof b.init === "function") b.init();
    markUnlitParts(b.id);
  });

  applyStateFromHash();
  ensureModeAvailable();
  buildGenSelector();
  buildButtons();
  buildSizeChart();

  wireSegControl("blinkToggle", (v) => { state.blinkMode = v; restartCycles(); updateLamps(); });
  wireSegControl("timeToggle", (v) => { state.timeMode = v; renderAll(); });
  wireSegControl("paintToggle", (v) => { state.paintMode = v; renderAll(); });
  wireSvgExport();
  wireAlarmFlow();

  window.addEventListener("hashchange", () => {
    alarm.clear();
    applyStateFromHash();
    ensureModeAvailable();
    restartCycles();
    renderAll();
    revealActiveBoardTab();
  });

  await Promise.all([loadSpecLedFonts(), loadOptionalLocalFonts()]);
  restartCycles();
  renderAll();
  revealActiveBoardTab();
}

boot().catch((err) => {
  console.error("Failed to initialize road-info-board-simulator:", err);
  const dot = document.getElementById("statusDot");
  const statusText = document.getElementById("statusText");
  if (dot) dot.className = "status-dot red";
  if (statusText) statusText.textContent = "初期化エラー：再読み込みしてください";
  showToast("初期化に失敗しました。ページを再読み込みしてください。", 5000);
});
