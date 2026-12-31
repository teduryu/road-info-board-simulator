/**
 * 日本の道路情報板・トンネル警報表示板シミュレーター エントリポイント
 */

import { createAlarmController, describeAlarmPhase } from "./core/alarm.js";
import { createCycle } from "./core/cycle.js";
import { isLedFontReady, loadSpecLedFonts } from "./core/led-matrix.js";
import { MODES } from "./core/modes.js";
import { applyNight, markUnlitParts } from "./core/night.js";
import { detectKodanFont, withOutlinesOnly } from "./core/sign-text.js";
import { formatBoardHash, formatViewerHash, parseBoardHash, replaceHash } from "./core/url-state.js";
import { mountRig, mountSvgDefs } from "./rigs/index.js";
import { BOARD_LIST, BOARDS_BY_ID } from "./boards/index.js";
import { createBoardTabs } from "./ui/board-tabs.js";
import { downloadText, serializeBoardSvg } from "./ui/export-svg.js";
import { showBoardInfo } from "./ui/info-panel.js";
import { onReducedMotionChange, prefersReducedMotion } from "./ui/motion.js";
import { createSegControl, setText } from "./ui/seg-control.js";
import { createSizeChart } from "./ui/size-chart.js";

/** 交互表示の1画面の長さの既定値。仕様書は交互表示ができることだけを定め、秒数はない */
const DEFAULT_ALT_FRAME_PERIOD_MS = 1500;
/** 警報音の大きさを決める、スピーカーまでの距離 */
const SPEAKER_DISTANCE_M = 10;

const $ = (id) => document.getElementById(id);
const MODE_IDS = MODES.map((m) => m.id);

/** 塗装と板の種類は機種ごとに選ぶ。ほかの機種へ移っても引き継がない */
const looks = Object.fromEntries(
  BOARD_LIST.map(({ id, meta }) => [id, { paintMode: meta.defaultPaint ?? "brown", variant: meta.variants?.[0].id }])
);

const state = {
  gen: "gen3",
  modeId: "sagyo",
  frameIdx: 0,
  // 動きを減らす設定の端末では、点滅させずに始める（ボタンで点滅にできる）
  blinkMode: prefersReducedMotion() ? "solid" : "on",
  lampPhase: true,
  timeMode: "day",
  get paintMode() { return looks[this.gen].paintMode; },
  get variant() { return looks[this.gen].variant; },
};

const currentBoard = () => BOARDS_BY_ID[state.gen];
const currentMode = () => MODES.find((m) => m.id === state.modeId);

/** その機種で選べるシナリオか。自分の文面を持つ機種には、トンネル用のシナリオを出さない */
const isModeAvailable = (board, mode) => !(mode.tunnelOnly && board.meta.modeLabels);

/** 選んでいた機種にしかないシナリオのまま、ほかの機種へ移らないようにする */
function ensureModeAvailable() {
  if (!isModeAvailable(currentBoard(), currentMode())) state.modeId = "sagyo";
}

/** ボタンや状態表示に出す言葉。機種ごとの言葉があれば、板に出る内容に合わせたそちらを使う */
function getModeLabel(board, mode) {
  const { modeLabels } = board.meta;
  const labels = typeof modeLabels === "function" ? modeLabels(state) : modeLabels;
  return labels?.[mode.id] || mode.label;
}

function getStatusText(board, mode) {
  const alarmText = board.meta.hasAlarmFlow && describeAlarmPhase(alarm.getPhase(), mode);
  if (alarmText) return alarmText;
  return board.meta.modeLabels ? getModeLabel(board, mode) : mode.status;
}

// ---------------------------------------------------------------------------
// URL

function applyHash() {
  const next = parseBoardHash(window.location.hash, { boards: BOARDS_BY_ID, modeIds: MODE_IDS });
  if (next.gen) state.gen = next.gen;
  if (next.modeId) state.modeId = next.modeId;
  if (next.timeMode) state.timeMode = next.timeMode;
  if (next.blinkMode) state.blinkMode = next.blinkMode;
  else if (next.gen && !prefersReducedMotion()) state.blinkMode = "on";
  if (next.paintMode) looks[state.gen].paintMode = next.paintMode;
  if (next.variant) looks[state.gen].variant = next.variant;
  ensureModeAvailable();
}

function syncUrl() {
  replaceHash(formatBoardHash(state));
  // 3Dは横型トンネル警報表示板だけ。その機種で選んだ塗装を渡す
  $("open3dLink").href = `./3d/${formatViewerHash({ ...state, paintMode: looks.gen3.paintMode })}`;
}

// ---------------------------------------------------------------------------
// 板の描画

const mounted = new Set();

function ensureMounted(board) {
  if (mounted.has(board.id)) return;
  mountRig($("rigsMount"), board.id);
  board.init?.();
  markUnlitParts(board.id);
  mounted.add(board.id);
}

function showStageNotice(text, { retry } = {}) {
  const box = $("stageNotice");
  box.hidden = !text;
  if (!text) return;
  setText($("stageNoticeText"), text);
  $("stageNoticeRetry").onclick = retry ?? (() => window.location.reload());
}

/** LEDの字形は、使う機種を開いたときに読む。読めなくても、ほかの機種はそのまま使える */
function requestLedFonts(board) {
  if (!board.meta.needsLedFonts || isLedFontReady()) {
    showStageNotice(null);
    return;
  }
  loadSpecLedFonts().then(
    () => renderAll(),
    (err) => {
      console.error("LEDの字形を読み込めませんでした:", err);
      if (currentBoard() !== board) return;
      showStageNotice("LEDの文字を読み込めませんでした。通信の状態を確かめてください。", { retry: () => { showStageNotice(null); requestLedFonts(board); } });
    }
  );
}

function updateLamps() {
  currentBoard().updateLamps?.(currentMode(), state);
}

function renderBoard() {
  const board = currentBoard();
  const mode = currentMode();
  const isNight = state.timeMode === "night";
  ensureMounted(board);
  Array.from($("rigsMount").children).forEach((rig) => {
    rig.style.display = rig.id === `rig-${board.id}` ? "" : "none";
  });
  $("stageCard").classList.toggle("night", isNight);
  $("svgBg").setAttribute("fill", isNight ? "url(#bgGradNight)" : "url(#bgGradDay)");
  board.updatePaint?.(state.paintMode === "gray");
  applyNight(board.id, isNight);
  board.render(mode, state);
  updateLamps();
}

function renderControls() {
  const board = currentBoard();
  const mode = currentMode();
  const { meta } = board;
  const status = getStatusText(board, mode);

  setText($("genSubtitle"), meta.summary);
  setText($("alarmSectionLabel"), meta.alarmLabel);
  setText($("auxSectionLabel"), meta.auxLabel);
  setText($("svgTitle"), `${meta.shortName}（${status}）`);
  setText($("svgDesc"), `${state.timeMode === "night" ? "夜" : "昼"}の様子。${board.describe(mode, state)}`);
  setText($("statusText"), `${meta.shortName}｜${status}`);
  $("statusDot").className = `status-dot${{ red: " red", off: " off" }[mode.color] ?? ""}`;

  const hasBlink = meta.hasBlinkLamp !== false;
  setText($("blinkOptionTitle"), meta.blinkTitle);
  blinkSeg.setDisabled(!hasBlink);
  blinkSeg.set(hasBlink ? state.blinkMode : null);
  timeSeg.set(state.timeMode);

  $("paintRow").hidden = !meta.paintBrown;
  if (meta.paintBrown) {
    setText($("paintOptionTitle"), meta.paintTitle);
    paintSeg.setLabels({ brown: meta.paintBrown, gray: meta.paintGray });
    paintSeg.set(state.paintMode);
  }
  $("variantRow").hidden = !meta.variants;
  if (meta.variants) {
    setText($("variantOptionTitle"), meta.variantTitle);
    $("variantToggle").querySelectorAll(".seg-btn").forEach((btn, i) => {
      btn.dataset.val = meta.variants[i].id;
      btn.textContent = meta.variants[i].label;
    });
    variantSeg.set(state.variant);
  }
  $("alarmFlow").hidden = !meta.hasAlarmFlow;
  $("soundRow").hidden = !meta.hasAlarmFlow;

  tabs.setActive(board.id);
  sizeChart.setActive(board.id);

  const activeClass = { red: "active-red", off: "active-off" }[mode.color] ?? "active-amber";
  modeButtons.forEach((btn, m) => {
    const active = m === mode;
    setText(btn, getModeLabel(board, m));
    btn.hidden = !isModeAvailable(board, m);
    btn.classList.remove("active-amber", "active-red", "active-off");
    if (active) btn.classList.add(activeClass);
    btn.setAttribute("aria-pressed", String(active));
  });
}

let shownInfo = null;

function renderAll() {
  const board = currentBoard();
  renderControls();
  if (shownInfo !== board) {
    showBoardInfo(board.meta);
    shownInfo = board;
  }
  try {
    renderBoard();
    requestLedFonts(board);
  } catch (err) {
    // 1つの機種で問題が起きても、ほかの機種は選べるようにしておく
    console.error(`${board.id} を表示できませんでした:`, err);
    showStageNotice("この板を表示できませんでした。ほかの板は、上のボタンから選べます。");
  }
  syncUrl();
}

// ---------------------------------------------------------------------------
// 点滅と交互表示

const blinkCycle = createCycle(() => {
  const { meta } = currentBoard();
  return state.blinkMode === "on" && meta.hasBlinkLamp !== false ? meta.blinkHalfPeriodMs ?? 375 : 0;
}, (step) => {
  state.lampPhase = step % 2 === 0;
  updateLamps();
});

/** いまの機種が交互表示で切り替える画面の数。交互表示のない機種は1 */
function getFrameCount(board, mode) {
  if (board.frameCount) return board.frameCount(mode);
  return board.meta.supportsAltFrames ? mode.frames.length : 1;
}

const frameCycle = createCycle(() => {
  const board = currentBoard();
  return getFrameCount(board, currentMode()) > 1 ? board.meta.altFramePeriodMs ?? DEFAULT_ALT_FRAME_PERIOD_MS : 0;
}, (step) => {
  const board = currentBoard();
  const mode = currentMode();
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

// ---------------------------------------------------------------------------
// 警報の一連の動き（トンネル用の表示板だけ）。坑内の表示灯は2Dには描かれないため、状態の文字で伝える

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

// ---------------------------------------------------------------------------
// 操作

function selectBoard(boardId) {
  if (boardId !== state.gen) alarm.clear();
  state.gen = boardId;
  ensureModeAvailable();
  restartCycles();
  renderAll();
  tabs.revealActive();
}

function selectMode(mode) {
  state.modeId = mode.id;
  restartCycles();
  if (currentBoard().meta.hasAlarmFlow && mode.color === "red") alarm.raise();
  else alarm.clear();
  renderAll();
}

function startReport() {
  // すでに警報が出ていたら、消してから通報をやり直す
  if (currentMode().color === "red") {
    state.modeId = "off";
    restartCycles();
  }
  alarm.report();
}

function setSound(on) {
  alarm.setSound(on);
  soundSeg.set(on ? "on" : "off");
}

let toastTimer = null;
function showToast(msg, duration = 2600) {
  const t = $("toast");
  t.textContent = msg;
  t.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove("show"), duration);
}

/** 灯が消えた瞬間でも、灯の点いた形で書き出す。文字は端末の書体に頼らない輪郭にする */
function exportSvg() {
  const board = currentBoard();
  const mode = currentMode();
  const lit = { gen: state.gen, frameIdx: state.frameIdx, blinkMode: state.blinkMode, lampPhase: true, timeMode: state.timeMode, paintMode: state.paintMode, variant: state.variant };
  const svg = withOutlinesOnly(() => {
    board.render(mode, lit);
    board.updateLamps?.(mode, lit);
    return serializeBoardSvg($("tibSvg"), `rig-${board.id}`);
  });
  board.render(mode, state);
  updateLamps();
  const look = state.variant ?? (board.meta.paintBrown ? state.paintMode : null);
  const name = ["road-info-board", board.id, mode.id, look, state.timeMode].filter(Boolean).join("_");
  downloadText(svg, `${name}.svg`, "image/svg+xml;charset=utf-8");
  showToast(`${name}.svg を書き出しました`);
}

const tabs = createBoardTabs(BOARD_LIST, selectBoard);
const sizeChart = createSizeChart(BOARD_LIST, selectBoard);
const blinkSeg = createSegControl("blinkToggle", (v) => { state.blinkMode = v; restartCycles(); renderAll(); });
const timeSeg = createSegControl("timeToggle", (v) => { state.timeMode = v; renderAll(); });
const paintSeg = createSegControl("paintToggle", (v) => { looks[state.gen].paintMode = v; renderAll(); });
const variantSeg = createSegControl("variantToggle", (v) => { looks[state.gen].variant = v; renderAll(); });
const soundSeg = createSegControl("soundToggle", (v) => setSound(v === "on"));

const modeButtons = new Map(MODES.map((m) => {
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "mode-btn";
  btn.dataset.id = m.id;
  btn.addEventListener("click", () => selectMode(m));
  $({ alarm: "alarmBtns", aux: "auxBtns", off: "offBtns" }[m.group]).appendChild(btn);
  return [m, btn];
}));

function boot() {
  mountSvgDefs($("svgDefsMount"));
  applyHash();
  setSound(false);
  $("reportBtn").addEventListener("click", startReport);
  $("downloadSvgBtn").addEventListener("click", exportSvg);
  document.addEventListener("visibilitychange", () => alarm.setSuspended(document.hidden));
  window.addEventListener("hashchange", () => {
    // 警報を止めるとURLも書き直されるので、先に新しいURLを読む
    applyHash();
    alarm.clear();
    restartCycles();
    renderAll();
    tabs.revealActive();
  });
  onReducedMotionChange((reduce) => {
    state.blinkMode = reduce ? "solid" : "on";
    restartCycles();
    renderAll();
  });

  restartCycles();
  renderAll();
  tabs.revealActive();
  detectKodanFont().then((found) => { if (found) renderAll(); });
}

try {
  boot();
} catch (err) {
  console.error("Failed to initialize road-info-board-simulator:", err);
  setText($("statusText"), "表示の準備に失敗しました");
  showStageNotice("表示の準備に失敗しました。読み込み直してください。");
}
