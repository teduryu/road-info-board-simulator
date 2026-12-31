/**
 * 機種を切り替えるタブ（矢印キー・Home・End でも移れる）
 */
import { scrollBehavior } from "./motion.js";

const tabId = (id) => `tab-${id}`;

export function createBoardTabs(boards, onSelect) {
  const bar = document.getElementById("genSelector");
  const panel = document.getElementById("stageCard");

  const buttons = boards.map(({ id, meta }) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "gen-btn";
    btn.id = tabId(id);
    btn.dataset.gen = id;
    btn.setAttribute("role", "tab");
    btn.setAttribute("aria-controls", panel.id);
    const title = document.createElement("span");
    title.className = "gen-btn-title";
    const tag = document.createElement("span");
    tag.className = "gen-tag";
    tag.textContent = meta.tabTag;
    title.append(tag, meta.tabTitle);
    const sub = document.createElement("span");
    sub.className = "gen-btn-sub";
    sub.textContent = meta.tabSub;
    btn.append(title, sub);
    btn.addEventListener("click", () => onSelect(id));
    return btn;
  });
  bar.replaceChildren(...buttons);

  bar.addEventListener("keydown", (e) => {
    const idx = buttons.indexOf(e.target.closest(".gen-btn"));
    if (idx < 0) return;
    const last = buttons.length - 1;
    const next = {
      ArrowRight: idx === last ? 0 : idx + 1,
      ArrowDown: idx === last ? 0 : idx + 1,
      ArrowLeft: idx === 0 ? last : idx - 1,
      ArrowUp: idx === 0 ? last : idx - 1,
      Home: 0,
      End: last,
    }[e.key];
    if (next === undefined) return;
    e.preventDefault();
    onSelect(buttons[next].dataset.gen);
    buttons[next].focus({ preventScroll: true });
  });

  return {
    setActive(id) {
      buttons.forEach((btn) => {
        const active = btn.dataset.gen === id;
        btn.classList.toggle("active", active);
        btn.setAttribute("aria-selected", String(active));
        btn.tabIndex = active ? 0 : -1;
      });
      panel.setAttribute("aria-labelledby", tabId(id));
    },
    /** スマホでは横に流れる帯になる。選んだ機種が帯の外に隠れないよう中央へ寄せる */
    revealActive() {
      const btn = bar.querySelector(".gen-btn.active");
      if (!btn || bar.scrollWidth <= bar.clientWidth) return;
      bar.scrollTo({ left: btn.offsetLeft - (bar.clientWidth - btn.offsetWidth) / 2, behavior: scrollBehavior() });
    },
  };
}
