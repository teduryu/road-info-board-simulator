/**
 * 表示の状態と URL ハッシュの行き来（2D・3D共用）
 *
 * 2D: #<機種>/<表示>/<塗装または板の種類>/<昼夜>[/blink=solid]
 * 3D: #<表示>/<塗装>/<昼夜>[/blink=solid][/age=weathered][/door=open][/cover=test][/view=<視点>｜/cam=<位置と注視点と画角>]
 *
 * 後ろの「名前=値」は、初期の設定と違うものだけを書く。知らない名前や値は読み飛ばす。
 */

const PAINTS = ["brown", "gray"];
const TIMES = ["day", "night"];
const oneOf = (list, v) => (list.includes(v) ? v : undefined);

function split(hash) {
  const path = [];
  const extras = {};
  hash.replace(/^#/, "").trim().split("/").filter(Boolean).forEach((part) => {
    const eq = part.indexOf("=");
    if (eq > 0) extras[part.slice(0, eq)] = part.slice(eq + 1);
    else path.push(part);
  });
  return { path, extras };
}

function join(path, extras) {
  const tail = Object.entries(extras).filter(([, v]) => v !== undefined).map(([k, v]) => `${k}=${v}`);
  return `#${[...path, ...tail].join("/")}`;
}

/**
 * 2DのURLを読む。書かれていない項目は undefined
 * @param {string} hash
 * @param {{ boards: Record<string, any>, modeIds: string[] }} known
 */
export function parseBoardHash(hash, { boards, modeIds }) {
  const { path: [gen, mode, look, time], extras } = split(hash);
  const board = Object.hasOwn(boards, gen ?? "") ? boards[gen] : undefined;
  // 板の種類は、以前は塗装の名前で書いていた。配られたURLが開けるよう読み替える
  const variant = board?.meta.variants?.find((v) => v.id === look || v.legacyPaint === look)?.id;
  return {
    gen: board?.id,
    modeId: oneOf(modeIds, mode),
    variant,
    paintMode: variant ? undefined : oneOf(PAINTS, look),
    timeMode: oneOf(TIMES, time),
    blinkMode: oneOf(["on", "solid"], extras.blink),
  };
}

export function formatBoardHash({ gen, modeId, paintMode, variant, timeMode, blinkMode }) {
  return join([gen, modeId, variant ?? paintMode, timeMode], { blink: blinkMode === "solid" ? "solid" : undefined });
}

/**
 * 3DのURLを読む。2Dの #gen3/… も受け付ける
 * @param {string} hash
 * @param {{ modeIds: string[], presets: string[] }} known
 */
export function parseViewerHash(hash, { modeIds, presets }) {
  const { path, extras } = split(hash);
  if (path[0] === "gen3") path.shift();
  const [mode, paint, time] = path;
  const cam = extras.cam?.split(",").map(Number);
  return {
    modeId: oneOf(modeIds, mode),
    paintMode: oneOf(PAINTS, paint),
    timeMode: oneOf(TIMES, time),
    blinkMode: oneOf(["on", "solid"], extras.blink),
    weathering: oneOf(["weathered", "clean"], extras.age),
    doorsOpen: extras.door === undefined ? undefined : extras.door === "open",
    cover: oneOf(["none", "test"], extras.cover),
    preset: oneOf(presets, extras.view),
    camera: (cam?.length === 6 || cam?.length === 7) && cam.every(Number.isFinite) ? cam : undefined,
  };
}

/** @param {{ preset?: string, camera?: number[] }} view 初期の視点なら両方とも省く */
export function formatViewerHash({ modeId, paintMode, timeMode, blinkMode, weathering, doorsOpen, cover }, { preset, camera } = {}) {
  return join([modeId, paintMode, timeMode], {
    blink: blinkMode === "solid" ? "solid" : undefined,
    age: weathering === "weathered" ? "weathered" : undefined,
    door: doorsOpen ? "open" : undefined,
    cover: cover === "test" ? "test" : undefined,
    view: camera ? undefined : preset,
    cam: camera?.map((v) => +v.toFixed(2)).join(","),
  });
}

/** 履歴を増やさずに URL を書き換える */
export function replaceHash(hash) {
  if (window.location.hash === hash) return;
  try {
    window.history.replaceState(null, "", hash);
  } catch {
    // file:// などで書き換えられない環境では、URLに残さないまま動かす
  }
}
