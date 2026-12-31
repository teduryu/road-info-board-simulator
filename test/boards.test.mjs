import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { before, describe, test } from "node:test";

import { installFakeDom, parseSvg } from "./fake-dom.mjs";
import { BOARD_LIST } from "../src/boards/index.js";
import { ATYPE_PRESETS, layoutUnitText } from "../src/boards/gen1-atype.js";
import { setSpecLedFonts } from "../src/core/led-matrix.js";
import { MODES } from "../src/core/modes.js";
import { RIG_PARTS, applyNight, markUnlitParts } from "../src/core/night.js";
import { SVG_DEFS } from "../src/rigs/defs.js";
import { RIG_SVGS } from "../src/rigs/index.js";

const modesFor = (board) => MODES.filter((m) => !(m.tunnelOnly && board.meta.modeLabels));

let root;
before(() => {
  root = installFakeDom();
  setSpecLedFonts(JSON.parse(readFileSync("src/data/spec-led-fonts.json", "utf8")));
});

/** 字形がないときなどに出る警告を集める */
function collectWarnings(fn) {
  const { warn } = console;
  const seen = [];
  console.warn = (...args) => seen.push(args.join(" "));
  try {
    fn();
  } finally {
    console.warn = warn;
  }
  return seen;
}

test("機種IDが重ならず、どの機種にもリグと夜の設定がある", () => {
  const ids = BOARD_LIST.map((b) => b.id);
  assert.equal(new Set(ids).size, ids.length);
  assert.deepEqual(Object.keys(RIG_SVGS).sort(), [...ids].sort());
  assert.deepEqual(Object.keys(RIG_PARTS).sort(), [...ids].sort());
});

for (const board of BOARD_LIST) {
  describe(board.id, () => {
    const { meta } = board;

    test("画面に出す説明がそろっている", () => {
      for (const key of ["shortName", "tabTag", "tabTitle", "tabSub", "summary", "alarmLabel", "auxLabel", "blinkTitle"]) {
        assert.ok(meta[key], `meta.${key} がない`);
      }
      assert.ok(existsSync(meta.docPath), `${meta.docPath} がない`);
      assert.ok(meta.specs.length > 0 && meta.specs.every((row) => row.length === 2 && row.every(Boolean)));
      assert.ok(meta.sources.length > 0);
      meta.sources.filter((s) => s.url).forEach((s) => assert.match(s.url, /^https:\/\//));
      assert.equal(Boolean(meta.paintBrown), Boolean(meta.paintGray));
      if (meta.paintBrown) assert.ok(["brown", "gray"].includes(meta.defaultPaint));
    });

    test("ボタンの言葉が、出せる表示のすべてにある", () => {
      if (!meta.modeLabels) return;
      (meta.variants ?? [{}]).forEach(({ id }) => {
        const labels = typeof meta.modeLabels === "function" ? meta.modeLabels({ variant: id }) : meta.modeLabels;
        modesFor(board).filter((m) => m.color !== "off").forEach((m) => assert.ok(labels[m.id], `${m.id} の言葉がない`));
      });
    });

    test("すべての表示を、昼夜・塗装・点滅の組み合わせで描ける", () => {
      root.replaceChildren(...parseSvg(RIG_SVGS[board.id]).childNodes.slice());
      assert.equal(root.childNodes.length, 1);
      assert.equal(root.childNodes[0].id, `rig-${board.id}`);
      const warnings = collectWarnings(() => {
        board.init?.();
        markUnlitParts(board.id);
        for (const timeMode of ["day", "night"]) {
          for (const paintMode of ["brown", "gray"]) {
            for (const variant of meta.variants?.map((v) => v.id) ?? [undefined]) {
              for (const mode of modesFor(board)) {
                const frames = board.frameCount?.(mode) ?? (meta.supportsAltFrames ? mode.frames.length : 1);
                for (let frameIdx = 0; frameIdx < frames; frameIdx++) {
                  for (const lampPhase of [true, false]) {
                    const state = { gen: board.id, modeId: mode.id, frameIdx, lampPhase, blinkMode: "on", timeMode, paintMode, variant };
                    board.updatePaint?.(paintMode === "gray");
                    applyNight(board.id, timeMode === "night");
                    board.render(mode, state);
                    board.updateLamps?.(mode, state);
                    if (frames > 1) board.renderFrame(mode, state);
                    assert.ok(board.describe(mode, state).length > 0);
                  }
                }
              }
            }
          }
        }
      });
      assert.deepEqual([...new Set(warnings)], []);
      for (const node of root.walk()) {
        for (const [k, v] of Object.entries(node.attrs)) {
          assert.ok(!/NaN|undefined|null/.test(v), `<${node.tagName}> の ${k} が ${v}`);
        }
      }
    });

    test("使っているグラデーションや模様が、すべて定義されている", () => {
      const defined = new Set([...`${SVG_DEFS}${RIG_SVGS[board.id]}`.matchAll(/\bid="([\w-]+)"/g)].map((m) => m[1]));
      for (const node of root.walk()) {
        for (const v of Object.values(node.attrs)) {
          for (const [, id] of v.matchAll(/url\(#([\w-]+)\)/g)) assert.ok(defined.has(id), `#${id} の定義がない`);
        }
      }
    });
  });
}

test("A型の文字は、決めた字間と余白で窓に収まる", () => {
  Object.values(ATYPE_PRESETS).flat().filter(Boolean).forEach((text) => {
    layoutUnitText(text).forEach(({ cx, h, scaleX }) => {
      assert.ok(Math.abs(cx) + (h * scaleX) / 2 <= 1150 + 1e-6, `「${text}」がはみ出す`);
    });
  });
});
