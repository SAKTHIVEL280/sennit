// Every Space color keeps text readable. Run with: node tests/color.mjs
import assert from "node:assert/strict";
import { colorAt, placeOf, PAINTS } from "../sennit/modules/Paint.sys.mjs";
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
// Known numbers, worked out by hand: 16 % of the way from the frame to violet, and a dark blue that stays as it is.
const soft = tint(rgb("#e6eae8"), [rgb("#7a3e9d")], 0.16);
assert.deepEqual(soft.frame.map(Math.round), [213, 206, 220]);
assert.deepEqual(soft.text, [25, 33, 31]);
const full = tint(rgb("#e6eae8"), [rgb("#1d3a6b")], 1);
assert.deepEqual([full.frame, full.text], [[29, 58, 107], [255, 255, 255]]);
// No text is readable on this gray, so less of it is used, and only as much less as needed.
const gray = tint(rgb("#e6eae8"), [rgb("#808080")], 1);
assert.ok(gray.frame[0] > 128 && gray.frame[0] < 170, `gray became ${gray.frame}`);
console.log("PASS Space colors: text and borders stay readable on 512 blends");

// The field of colors: a point stays where it was put, and a color from elsewhere finds its hue.
for (let x = 0; x <= 1; x += 0.05) {
  const back = placeOf(colorAt(x));
  assert.ok(Math.min(Math.abs(back - x), 1 - Math.abs(back - x)) < 0.02, `${x} came back as ${back}`);
}
assert.ok(placeOf(PAINTS.teal) > 0.4 && placeOf(PAINTS.teal) < 0.6);
assert.match(colorAt(7), /^#[0-9a-f]{6}$/);
