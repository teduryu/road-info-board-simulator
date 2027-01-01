import assert from "node:assert/strict";
import { test } from "node:test";

import { inTerrace, inVillage, inYard, landCover } from "../src/3d/builders/nature/land-cover.js";
import { BORE, PORTAL_Z, ROAD_START_Z, TERRACES, UTILITY_POLES, YARD } from "../src/3d/layout.js";

test("道路と路肩の上には、木を植えない", () => {
  for (let z = PORTAL_Z; z <= ROAD_START_Z; z += 1) {
    for (let d = -11; d <= 13.5; d += 0.5) {
      assert.equal(landCover(BORE.cx + d, z), "grass", `x=${BORE.cx + d}, z=${z}`);
    }
  }
});

test("電線の下と、電気室の敷地、集落には、木を植えない", () => {
  for (const [x, z] of UTILITY_POLES) {
    if (z > ROAD_START_Z) continue;
    for (const dx of [-2, 0, 2]) assert.equal(landCover(x + dx, z), "grass");
  }
  assert.equal(landCover((YARD.x0 + YARD.x1) / 2, (YARD.z0 + YARD.z1) / 2), "grass");
  for (const t of Object.values(TERRACES)) {
    for (const [x, z] of [[t.x0, t.z0], [t.x1, t.z0], [t.x0, t.z1], [t.x1, t.z1]]) {
      assert.ok(inVillage(x, z));
      assert.equal(landCover(x, z), "grass");
      assert.ok(!inYard(x, z, 0), "集落の段が、電気室の敷地と重なっている");
    }
    assert.ok(inTerrace((t.x0 + t.x1) / 2, (t.z0 + t.z1) / 2));
  }
});

test("集落の段は、たがいに重ならない", () => {
  const all = Object.values(TERRACES);
  all.forEach((a, i) => all.slice(i + 1).forEach((b) => {
    assert.ok(a.x1 <= b.x0 || b.x1 <= a.x0 || a.z1 <= b.z0 || b.z1 <= a.z0);
  }));
});

test("運転者の目線から、杉の植林と雑木林の両方が見える", () => {
  const left = new Set();
  for (let z = PORTAL_Z + 40; z < 120; z += 2) left.add(landCover(BORE.cx - 15, z));
  assert.deepEqual([...left].sort(), ["cedar", "wood"]);
});
