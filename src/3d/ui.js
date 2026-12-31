/**
 * 3Dビューアの操作パネルと視点のボタン
 */

import { MODES } from "../core/modes.js";
import { setText } from "../ui/seg-control.js";
import { scrollBehavior } from "../ui/motion.js";
import { CAMERA_PRESETS, DRIVER } from "./constants.js";

const $ = (id) => document.getElementById(id);
const isNarrow = () => window.innerWidth <= 768;

/** 視点を選ぶキー。10番目は 0 */
export const PRESET_KEYS = Object.fromEntries(Object.keys(CAMERA_PRESETS).slice(0, 10).map((key, i) => [String((i + 1) % 10), key]));

export function createPresetBar(onSelect) {
  const keyOf = Object.fromEntries(Object.entries(PRESET_KEYS).map(([k, preset]) => [preset, k]));
  const buttons = Object.entries(CAMERA_PRESETS).map(([key, { label }]) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "preset-btn";
    btn.dataset.preset = key;
    const kbd = document.createElement("kbd");
    kbd.textContent = keyOf[key];
    kbd.setAttribute("aria-hidden", "true");
    btn.setAttribute("aria-keyshortcuts", keyOf[key]);
    btn.append(kbd, label);
    btn.addEventListener("click", () => onSelect(key));
    return btn;
  });
  $("cameraPresets").append(...buttons);
  return {
    /** @param {string | null} key 動かして視点から外れたら null */
    setActive(key) {
      buttons.forEach((btn) => {
        const active = btn.dataset.preset === key;
        btn.classList.toggle("active", active);
        btn.setAttribute("aria-pressed", String(active));
        if (active) btn.scrollIntoView({ inline: "center", block: "nearest", behavior: scrollBehavior() });
      });
    },
  };
}

export function createModeButtons(onSelect) {
  const buttons = MODES.map((mode) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "mode-btn";
    btn.textContent = mode.label;
    btn.addEventListener("click", () => onSelect(mode));
    $({ alarm: "alarmBtns", aux: "auxBtns", off: "offBtns" }[mode.group]).appendChild(btn);
    return [mode, btn];
  });
  return {
    setActive(current) {
      const activeClass = { red: "active-red", off: "active-off" }[current.color] ?? "active-amber";
      buttons.forEach(([mode, btn]) => {
        btn.classList.remove("active-amber", "active-red", "active-off");
        if (mode === current) btn.classList.add(activeClass);
        btn.setAttribute("aria-pressed", String(mode === current));
      });
    },
  };
}

export function showStatus(mode, text) {
  $("statusDot").className = `status-dot${{ red: " red", off: " off" }[mode.color] ?? ""}`;
  setText($("statusText"), text);
}

export function showDriving(driving) {
  const btn = $("driveBtn");
  setText(btn, driving ? "走行を止める" : `${DRIVER.speedKmh}km/hで近づく`);
  btn.classList.toggle("active-off", driving);
}

/** 操作パネルの開け閉め。狭い画面では畳んだ状態で始める */
export function createPanel() {
  const panel = $("controlPanel");
  const toggleBtn = $("panelToggleBtn");
  const isCollapsed = () => panel.classList.contains("collapsed");
  const setCollapsed = (collapsed) => {
    panel.classList.toggle("collapsed", collapsed);
    toggleBtn.setAttribute("aria-expanded", String(!collapsed));
    toggleBtn.textContent = collapsed ? "操作" : "閉じる";
  };
  // 見出しのどこを押しても開閉できる。キーボードと読み上げでは、右端のボタンだけを使う
  $("panelHeader").addEventListener("click", () => setCollapsed(!isCollapsed()));
  setCollapsed(isNarrow());
  return {
    /** 狭い画面では、操作パネルを畳んで場面を見せる */
    revealScene() {
      if (isNarrow()) setCollapsed(true);
    },
  };
}
