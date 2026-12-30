/**
 * 日本の道路情報板・トンネル警報表示板シミュレーター エントリポイント
 */

import { MODES } from "./core/modes.js";
import { loadSpecLedFonts } from "./core/led-matrix.js";
import { mountAllRigs } from "./rigs/index.js";
import { BOARD_LIST, BOARDS_BY_ID } from "./boards/index.js";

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
      weight: "400",
      style: "normal",
      display: "swap",
    });
    const loaded = await face.load();
    document.fonts.add(loaded);
  } catch {
    // 任意配置のローカルフォントが未配置の場合はシステムゴシックへフォールバック
  }
}

function updateThemeAndPaint() {
  const isNight = state.timeMode === "night";
  const isGray = state.paintMode === "gray";
  document.getElementById("stageCard").classList.toggle("night", isNight);
  document.getElementById("svgBg").setAttribute("fill", isNight ? "url(#bgGradNight)" : "url(#bgGradDay)");

  BOARD_LIST.forEach((board) => {
    if (typeof board.updatePaint === "function") {
      board.updatePaint(isGray);
    }
  });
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
    svgTitle.textContent = `${meta.shortName}（${mode.status}）`;
  }

  const hasBlink = meta.hasBlinkLamp !== false;
  const blinkWrap = document.getElementById("blinkToggle");
  blinkWrap.classList.toggle("disabled", !hasBlink);
  blinkWrap.setAttribute("aria-disabled", hasBlink ? "false" : "true");
  blinkWrap.querySelectorAll(".seg-btn").forEach((btn) => {
    btn.disabled = !hasBlink;
  });

  document.querySelectorAll(".gen-btn").forEach((btn) => {
    const active = btn.dataset.gen === state.gen;
    btn.classList.toggle("active", active);
    btn.setAttribute("aria-selected", active ? "true" : "false");
  });

  updateThemeAndPaint();
  board.render(mode, state);
  updateLamps();

  const dot = document.getElementById("statusDot");
  dot.className = "status-dot" + (mode.color === "red" ? " red" : mode.color === "off" ? " off" : "");
  document.getElementById("statusText").textContent = `${meta.shortName}｜${mode.status}`;

  document.querySelectorAll(".mode-btn").forEach((btn) => {
    btn.classList.remove("active-amber", "active-red", "active-off");
    if (btn.dataset.id === state.modeId) {
      btn.classList.add(mode.color === "red" ? "active-red" : mode.color === "off" ? "active-off" : "active-amber");
    }
  });
}

function showToast(msg, duration = 2200) {
  const t = document.getElementById("toast");
  if (!t) return;
  t.textContent = msg;
  t.classList.add("show");
  clearTimeout(showToast._tid);
  showToast._tid = setTimeout(() => t.classList.remove("show"), duration);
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
    btn.textContent = m.label;
    btn.addEventListener("click", () => {
      state.modeId = m.id;
      state.frameIdx = 0;
      state.lampPhase = true;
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
    showToast(`SVGを書き出しました（${board.meta.shortName}・${mode.label}）`);
  });
}

function startTimers() {
  let lastBlinkTs = performance.now();
  setInterval(() => {
    if (state.blinkMode !== "on") return;
    const board = getCurrentBoard();
    if (board.meta.hasBlinkLamp === false) return;
    const now = performance.now();
    const halfPeriod = board.meta.blinkHalfPeriodMs ?? 375;
    if (now - lastBlinkTs >= halfPeriod) {
      lastBlinkTs = now;
      state.lampPhase = !state.lampPhase;
      updateLamps();
    }
  }, 60);

  setInterval(() => {
    const board = getCurrentBoard();
    if (!board.meta.supportsAltFrames || typeof board.renderFrame !== "function") return;
    const mode = getCurrentMode();
    if (mode.frames.length > 1) {
      state.frameIdx = (state.frameIdx + 1) % mode.frames.length;
      board.renderFrame(mode, state);
    }
  }, 1500);
}

async function boot() {
  mountAllRigs(document.getElementById("rigsMount"));
  BOARD_LIST.forEach((b) => {
    if (typeof b.init === "function") b.init();
  });
  buildButtons();

  document.querySelectorAll("#genSelector .gen-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.gen = btn.dataset.gen;
      renderAll();
    });
  });

  wireSegControl("blinkToggle", (v) => { state.blinkMode = v; state.lampPhase = true; updateLamps(); });
  wireSegControl("timeToggle", (v) => { state.timeMode = v; renderAll(); });
  wireSegControl("paintToggle", (v) => { state.paintMode = v; renderAll(); });
  wireSvgExport();

  await Promise.all([loadSpecLedFonts(), loadOptionalLocalFonts()]);
  renderAll();
  startTimers();
}

boot().catch((err) => {
  console.error("Failed to initialize road-info-board-simulator:", err);
  const dot = document.getElementById("statusDot");
  const statusText = document.getElementById("statusText");
  if (dot) dot.className = "status-dot red";
  if (statusText) statusText.textContent = "初期化エラー：再読み込みしてください";
  showToast("初期化に失敗しました。ページを再読み込みしてください。", 5000);
});
