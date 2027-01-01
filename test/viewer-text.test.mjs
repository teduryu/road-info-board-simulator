import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { test } from "node:test";

import * as faces from "../src/data/sign-outlines-3d.js";

test("3Dの標識や銘板の文字が、すべて字形データにある", () => {
  const files = readdirSync("src/3d", { recursive: true }).filter((f) => f.endsWith(".js")).map((f) => `src/3d/${f}`);
  let checked = 0;
  for (const file of files) {
    const code = readFileSync(file, "utf8");
    for (const [, face, text] of code.matchAll(/((?:NAARU|GONA)_\d+),\s*\d+,\s*"([^"]+)"/g)) {
      checked++;
      for (const ch of text) assert.ok(faces[face][ch], `${file}: ${face} に「${ch}」がない（「${text}」）`);
    }
  }
  assert.ok(checked > 20);
  // 銘板の表は、項目名と値の組で書かれている
  for (const [, name, value] of readFileSync("src/3d/materials.js", "utf8").matchAll(/\["([^"]+)", "([^"]+)"\]/g)) {
    for (const ch of name + value) assert.ok(faces.GONA_700[ch], `GONA_700 に「${ch}」がない`);
  }
});

test("足された設備、扉の中、試験中の幕の文字が、すべて字形データにある", () => {
  const known = new Set(["GONA_700", "NAARU_700", "NAARU_800"].flatMap((face) => Object.keys(faces[face])));
  let checked = 0;
  for (const file of ["added/added-atlas.js", "interior.js", "test-cover.js"]) {
    const code = readFileSync(`src/3d/builders/${file}`, "utf8").replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, "");
    for (const [, text] of code.matchAll(/"([^"\n]*[ぁ-ん゠-ヿ一-龠][^"\n]*)"/g)) {
      checked++;
      for (const ch of text) assert.ok(known.has(ch), `${file}: 「${ch}」がない（「${text}」）`);
    }
  }
  assert.ok(checked > 20);
});

test("1970年の坑口の板の文字が、すべて筆文字の字形データにある", () => {
  const code = readFileSync("src/3d/builders/portal-plates.js", "utf8");
  const texts = [...code.matchAll(/(?:drawCarved|carve)\([^"\n]*"([^"]+)"/g), ...code.matchAll(/\["([^"]+)", "([^"]+)"\]/g)].flatMap((m) => m.slice(1));
  assert.ok(texts.length > 12);
  for (const ch of texts.join("")) assert.ok(faces.FUDE[ch], `FUDE に「${ch}」がない`);
});

test("1999年の点検の印の文字が、すべて筆文字の字形データにある", () => {
  const code = readFileSync("src/3d/builders/inspection-marks.js", "utf8");
  const texts = [...code.matchAll(/\btext\(\d+, ["`]([^"`]+)["`]/g)].map((m) => m[1].replace(/\$\{[^}]*\}/g, "12345678"));
  assert.ok(texts.length >= 9);
  for (const ch of texts.join("")) assert.ok(faces.FUDE[ch], `FUDE に「${ch}」がない`);
});

test("古びさせる材質の種類が、すべて weathering.js にある", () => {
  const code = readFileSync("src/3d/builders/weathering.js", "utf8");
  const kinds = new Set([...code.matchAll(/^  (\w+): (?:\/\* glsl \*\/|SOOT_FILM)/gm)].map((m) => m[1]));
  let checked = 0;
  for (const file of readdirSync("src/3d/builders", { recursive: true }).filter((f) => f.endsWith(".js"))) {
    const src = readFileSync(`src/3d/builders/${file}`, "utf8");
    if (!/\bweather\(|\bold\(/.test(src)) continue;
    for (const [, kind] of src.matchAll(/(?:\}\)|clone\(\)|mats\.\w+), "(\w+)"\)/g)) {
      checked++;
      assert.ok(kinds.has(kind), `${file}: 「${kind}」という汚れはない`);
    }
  }
  assert.ok(checked > 15);
});

test("手書きの看板の文字が、すべて手書きの字形データにある", () => {
  const code = readFileSync("src/3d/builders/nature/village-atlas.js", "utf8");
  const texts = [...code.matchAll(/\{ text: "([^"]+)"/g)].map((m) => m[1]);
  assert.ok(texts.length >= 6);
  for (const ch of texts.join("")) assert.ok(faces.TEGAKI[ch], `TEGAKI に「${ch}」がない`);
});
