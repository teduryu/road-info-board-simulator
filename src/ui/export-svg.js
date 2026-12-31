/**
 * いま見えている板を、1枚のSVGファイルに書き出す
 */

/** 使っていない <defs> を除く（グラデーションどうしの参照もたどる） */
function pruneDefs(svg) {
  const defs = svg.querySelector("defs");
  const byId = new Map(Array.from(defs.children).filter((n) => n.id).map((n) => [n.id, n]));
  const refsIn = (node) => {
    const text = new XMLSerializer().serializeToString(node);
    return [...text.matchAll(/url\(#([\w-]+)\)|href="#([\w-]+)"/g)].map((m) => m[1] || m[2]);
  };
  const body = svg.cloneNode(true);
  body.querySelector("defs").remove();
  const used = new Set();
  const queue = refsIn(body);
  while (queue.length) {
    const id = queue.pop();
    if (used.has(id) || !byId.has(id)) continue;
    used.add(id);
    queue.push(...refsIn(byId.get(id)));
  }
  byId.forEach((node, id) => { if (!used.has(id)) node.remove(); });
}

/**
 * @param {SVGSVGElement} source
 * @param {string} rigId 残す機種
 * @returns {string} SVGファイルの中身
 */
export function serializeBoardSvg(source, rigId) {
  const svg = source.cloneNode(true);
  Array.from(svg.querySelector("#rigsMount").children).forEach((rig) => { if (rig.id !== rigId) rig.remove(); });
  pruneDefs(svg);
  return `<?xml version="1.0" encoding="UTF-8"?>\n${new XMLSerializer().serializeToString(svg)}`;
}

export function downloadText(text, filename, type) {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
