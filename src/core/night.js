/**
 * 夜の場面で、光っていない部分（筐体・支柱・銘板・反射板）を暗くする
 *
 * リグの部品を「光る部分」とそれ以外に分け、それ以外だけに暗くするフィルターを掛ける。
 * 光る部分は各機種の描画が昼夜の明るさを決める。
 * 暗さは仕様値ではなく見え方の調整値。反射板と反射シートの銘板・標識は、車の灯りを返すぶん明るめにする。
 */

const FILTERS = { paint: "url(#nightPaint)", reflective: "url(#nightReflective)" };

/** 機種ごとの、光る部分（unlit の対象から外す）と、反射する部分 */
export const RIG_PARTS = {
  gen1: { lit: "#gen1-lamp-left, #gen1-lamp-right, #gen1HeaderBg, #gen1HeaderText, #gen1FilmWindows" },
  // 照明のない板。夜は車の灯りを返す表示板だけを、少し明るく見せる
  gen1c: { lit: "", reflective: "#gen1cPlates" },
  gen1a: { lit: "#gen1aWindows, #gen1aLampsL, #gen1aLampsR" },
  gen1t: { lit: "#gen1tWindows" },
  gen1meishin: { lit: "#gen1m-lamp-left, #gen1m-lamp-right, #gen1mHeaderBg, #gen1mHeaderText, #gen1mFilmWindows" },
  gen2: { lit: "#gen2LampBlocks" },
  gen3: { lit: "#lamp-yellow, #lamp-red, #upperLedDots, #lowerWindowsContainer" },
  "gen3-nhl": { lit: "#nhlLedLayer" },
  "gen3-sib": { lit: "#sib-lamp-red, #sib-lamp-yellow, #sibMatrixLayer", reflective: "#sibReflector" },
  "gen3-geom": { lit: "#geomBoardRoot" },
  "gen3-bl": { lit: "#blLampRed, #blLampYellow, #blLedLayer", reflective: "#blPlaque" },
};

function wrapRuns(parent, isSpecial) {
  let run = null;
  Array.from(parent.children).forEach((node) => {
    if (isSpecial(node)) {
      run = null;
      if (!node.matches("[data-lit], [data-night]")) wrapRuns(node, isSpecial);
      return;
    }
    if (!run) {
      run = document.createElementNS("http://www.w3.org/2000/svg", "g");
      run.dataset.night = "paint";
      parent.insertBefore(run, node);
    }
    run.appendChild(node);
  });
}

/** リグを組み込んだ直後に1度だけ呼ぶ。光らない部品の連なりを <g data-night="paint"> でくるむ（重なり順は変えない） */
export function markUnlitParts(boardId) {
  const rig = document.getElementById(`rig-${boardId}`);
  const parts = RIG_PARTS[boardId];
  if (!rig || !parts) return;
  if (parts.lit) rig.querySelectorAll(parts.lit).forEach((n) => { n.dataset.lit = ""; });
  if (parts.reflective) rig.querySelectorAll(parts.reflective).forEach((n) => { n.dataset.night = "reflective"; });
  const isSpecial = (n) => n.matches("[data-lit], [data-night]") || n.querySelector("[data-lit], [data-night]") !== null;
  wrapRuns(rig, isSpecial);
}

/** 表示中のリグの光らない部分を、昼夜に合わせる */
export function applyNight(boardId, isNight) {
  document.querySelectorAll(`#rig-${boardId} [data-night]`).forEach((n) => {
    if (isNight) n.setAttribute("filter", FILTERS[n.dataset.night]);
    else n.removeAttribute("filter");
  });
}

/** 点滅灯: 消えている間は、夜はレンズも暗くする */
export function dimUnlitLamp(id, isNight, isLit) {
  const n = document.getElementById(id);
  if (isNight && !isLit) n.setAttribute("filter", FILTERS.paint);
  else n.removeAttribute("filter");
}

/** 描くたびに作り直す板（図形情報板）用。反射シートの板面 body の上に、光る部分 lit を重ねる */
export function createNightLayers(mount, isNight) {
  const layer = () => mount.appendChild(document.createElementNS("http://www.w3.org/2000/svg", "g"));
  const body = layer();
  body.dataset.night = "reflective";
  if (isNight) body.setAttribute("filter", FILTERS.reflective);
  return { body, lit: layer() };
}
