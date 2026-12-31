/**
 * 各機種の箱を同じ縮尺で並べる図（幅と高さはCSSの --w / --h に mm で渡す）
 */
export function createSizeChart(boards, onSelect) {
  const items = boards.filter((b) => b.meta.size).map(({ id, meta: { size, tabTitle } }) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "size-item";
    btn.dataset.gen = id;
    btn.style.setProperty("--w", size.w);
    btn.style.setProperty("--h", size.h);
    const box = document.createElement("span");
    box.className = "size-box";
    box.style.background = size.color;
    const name = document.createElement("span");
    name.className = "size-name";
    name.textContent = tabTitle;
    const dims = document.createElement("span");
    dims.className = "size-dims";
    dims.textContent = `${(size.w / 1000).toFixed(2)}×${(size.h / 1000).toFixed(2)}m${size.note ? `（${size.note}）` : ""}`;
    btn.append(box, name, dims);
    btn.addEventListener("click", () => onSelect(id));
    return btn;
  });
  document.getElementById("sizeChart").append(...items);
  return {
    setActive(id) {
      items.forEach((btn) => {
        const active = btn.dataset.gen === id;
        btn.classList.toggle("active", active);
        btn.setAttribute("aria-pressed", String(active));
      });
    },
  };
}
