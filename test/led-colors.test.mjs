import assert from "node:assert/strict";
import { test } from "node:test";

import { LED_ELEMENTS } from "../src/core/led-luminance.js";

test("LEDの粒の色を平均すると、離れて見たときの色になる", () => {
  for (const [key, { mixed, dot, cluster }] of Object.entries(LED_ELEMENTS)) {
    for (const colors of [dot, cluster]) {
      mixed.forEach((want, ch) => {
        const mean = colors.reduce((sum, c) => sum + c[ch], 0) / colors.length;
        assert.ok(Math.abs(mean - want) < 0.01, `${key}: ${mean.toFixed(3)} と ${want}`);
      });
    }
  }
});
