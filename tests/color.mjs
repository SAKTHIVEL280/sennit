// Every Space color keeps text readable. Run with: node tests/color.mjs
import assert from "node:assert/strict";
import { ratio, rgb, tint } from "../sennit/modules/Color.sys.mjs";

assert.equal(ratio(rgb("#ffffff"), rgb("#000000")), 21);
const paints = ["#7a3e9d", "#e0a100", "#d9c52e", "#1d3a6b", "#58b794", "#ffffff", "#000000", "#808080"];
for (const frame of ["#e6eae8", "#161a19"]) {
  for (const a of paints) {
    for (const b of paints) {
      for (const strength of [0, 0.16, 0.6, 1]) {
        const mixed = tint(rgb(frame), [rgb(a), rgb(b)], strength);
        for (const behind of mixed.all) {
          assert.ok(ratio(mixed.text, behind) >= 4.5, `text on ${a} and ${b} at ${strength}`);
          assert.ok(ratio(mixed.muted, behind) >= 4.5, `quiet text on ${a} and ${b} at ${strength}`);
          assert.ok(ratio(mixed["control-border"], behind) >= 3, `borders on ${a} and ${b} at ${strength}`);
        }
        assert.ok(ratio(mixed.text, mixed.hover) >= 4.5, `a pointed-at row on ${a} and ${b}`);
      }
    }
  }
}
console.log("PASS Space colors: text and borders stay readable on 512 blends");
