/**
 * 2〜3択の切り替えボタン（.seg-group）。選ばれているほうを、見た目と読み上げの両方で伝える
 * @param {string} id
 * @param {(value: string) => void} onChange
 */
export function createSegControl(id, onChange) {
  const buttons = Array.from(document.querySelectorAll(`#${id} .seg-btn`));
  buttons.forEach((btn) => btn.addEventListener("click", () => onChange(btn.dataset.val)));
  return {
    set(value) {
      buttons.forEach((btn) => {
        const active = btn.dataset.val === value;
        btn.classList.toggle("active", active);
        btn.setAttribute("aria-pressed", String(active));
      });
    },
    setLabels(labels) {
      buttons.forEach((btn) => { btn.textContent = labels[btn.dataset.val]; });
    },
    setDisabled(disabled) {
      buttons.forEach((btn) => { btn.disabled = disabled; });
    },
  };
}

/** 読み上げが重ならないよう、変わったときだけ書き換える */
export function setText(node, text) {
  if (node.textContent !== text) node.textContent = text;
}
