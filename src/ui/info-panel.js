/**
 * 「この板の仕様と出典」の欄
 */
const DOCS_BASE = "https://github.com/teduryu/road-info-board-simulator/blob/main/";

function externalLink(url, text) {
  const a = document.createElement("a");
  a.href = url;
  a.textContent = text;
  a.target = "_blank";
  a.rel = "noopener";
  return a;
}

export function showBoardInfo({ specs, sources, docPath }) {
  document.getElementById("specList").replaceChildren(
    ...specs.flatMap(([name, value]) => {
      const dt = document.createElement("dt");
      dt.textContent = name;
      const dd = document.createElement("dd");
      dd.textContent = value;
      return [dt, dd];
    })
  );
  document.getElementById("sourceList").replaceChildren(
    ...sources.map(({ label, url }) => {
      const li = document.createElement("li");
      li.append(url ? externalLink(url, label) : label);
      return li;
    })
  );
  document.getElementById("docLink").href = DOCS_BASE + docPath;
}
