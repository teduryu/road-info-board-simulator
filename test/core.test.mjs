import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

import { findStalePages, findUnusedModules } from "../scripts/stamp.mjs";
import { BOARDS_BY_ID } from "../src/boards/index.js";
import { createAlarmController, describeAlarmPhase } from "../src/core/alarm.js";
import { createCycle } from "../src/core/cycle.js";
import { LED_LUMINANCE, ledTone } from "../src/core/led-luminance.js";
import { MODES } from "../src/core/modes.js";
import { formatBoardHash, formatViewerHash, parseBoardHash, parseViewerHash } from "../src/core/url-state.js";

const modeIds = MODES.map((m) => m.id);
const parse2d = (hash) => parseBoardHash(hash, { boards: BOARDS_BY_ID, modeIds });
const parse3d = (hash) => parseViewerHash(hash, { modeIds, presets: ["threeQuarter", "driver"] });
const defined = (o) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined));

test("2DのURLは、書いて読むと元に戻る", () => {
  for (const state of [
    { gen: "gen3", modeId: "jiko", paintMode: "gray", timeMode: "night", blinkMode: "solid" },
    { gen: "gen1meishin", modeId: "off", paintMode: "brown", timeMode: "day" },
    { gen: "gen3-geom", modeId: "sagyo", variant: "shutoko", timeMode: "day" },
  ]) {
    assert.deepEqual(defined(parse2d(formatBoardHash(state))), state);
  }
});

test("2Dの古いURLと、おかしなURLを読める", () => {
  assert.equal(parse2d("#gen3-geom/jiko/gray/night").variant, "shutoko");
  assert.equal(parse2d("#gen3-geom/jiko/brown/night").variant, "toyota");
  assert.deepEqual(defined(parse2d("#constructor/xx/__proto__/noon/blink=no")), {});
  assert.deepEqual(defined(parse2d("")), {});
});

test("3DのURLは、書いて読むと元に戻る", () => {
  const state = { modeId: "kasai", paintMode: "brown", timeMode: "night", blinkMode: "solid", weathering: "weathered", doorsOpen: true };
  assert.deepEqual(defined(parse3d(formatViewerHash(state, { preset: "driver" }))), { ...state, preset: "driver" });
  assert.deepEqual(parse3d(formatViewerHash(state, { camera: [1, 2.5, -3, 0, 5, 0.25, 40] })).camera, [1, 2.5, -3, 0, 5, 0.25, 40]);
  assert.equal(formatViewerHash({ modeId: "sagyo", paintMode: "gray", timeMode: "day" }), "#sagyo/gray/day");
});

test("3Dは、2DのURLと欠けた視点を受け付ける", () => {
  assert.deepEqual(defined(parse3d("#gen3/jiko/gray/night")), { modeId: "jiko", paintMode: "gray", timeMode: "night" });
  assert.equal(parse3d("#jiko/gray/day/cam=1,2,x,4,5,6").camera, undefined);
  assert.equal(parse3d("#jiko/gray/day/view=nowhere").preset, undefined);
});

test("点滅は、起きるのが遅れても回数がずれない", (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  let now = 0;
  t.mock.method(performance, "now", () => now);
  const steps = [];
  createCycle(() => 375, (step) => steps.push(step)).restart();
  const advance = (ms) => { now += ms; t.mock.timers.tick(ms); };
  for (let i = 0; i < 150; i++) advance(400); // 60秒。毎回25ms遅れて起きる
  assert.equal(steps.at(-1), 160); // 毎分80回 = 半周期が160回
});

test("警報は、通報から消えるまで順に進む", (t) => {
  t.mock.method(performance, "now", () => 0);
  const phases = [];
  const shown = [];
  const alarm = createAlarmController({ showMode: (id) => shown.push(id), setTunnelLamps: () => {}, onPhase: (p) => phases.push(p) });
  alarm.report();
  for (let i = 0; i < 30; i++) alarm.update(1, 10);
  alarm.clear();
  assert.deepEqual(phases, ["reported", "alarming", "held", "idle"]);
  assert.deepEqual(shown, ["jiko"]);
  assert.equal(describeAlarmPhase("idle", MODES[0]), null);
});

test("LEDは、夜のほうが暗い", () => {
  const sum = (css) => css.match(/\d+/g).map(Number).reduce((a, b) => a + b, 0);
  Object.entries(LED_LUMINANCE).forEach(([key, { day, night }]) => {
    assert.ok(night < day);
    assert.ok(sum(ledTone(key, true).main) < sum(ledTone(key, false).main));
  });
});

test("HTMLの目印が、いまのファイルと合っている（合わなければ node scripts/stamp.mjs）", () => {
  assert.deepEqual(findStalePages(), []);
});

test("どこからも読み込まれないファイルがない", () => {
  assert.deepEqual(findUnusedModules(), []);
});

test("外部のサイトからファイルを読み込まない", () => {
  for (const page of ["index.html", "3d/index.html"]) {
    const html = readFileSync(page, "utf8");
    const loaded = [...html.matchAll(/<(?:script|link|img)\b[^>]*?(?:src|href)="([^"]+)"/g)].map((m) => m[1]);
    assert.ok(loaded.length > 0);
    loaded.forEach((url) => assert.ok(!/^(https?:)?\/\//.test(url), `${page} が ${url} を読み込む`));
  }
});
