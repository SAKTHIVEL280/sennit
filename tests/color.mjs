// Every Space color keeps text readable. Run with: node tests/color.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { BLENDS, colorAt, placeOf, PAINTS } from "../sennit/modules/Paint.sys.mjs";
import { palette, ratio, rgb, tint } from "../sennit/modules/Color.sys.mjs";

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

// Every color and every pair of colors, light and dark, weak and strong, with and without a pattern: what the window
// really uses stays readable on its ground, halfway through a blend, on a line of the pattern and on a card.
const tokens = readFileSync(new URL("../design/tokens.css", import.meta.url), "utf8");
const token = (name, n) => rgb([...tokens.matchAll(new RegExp(`--sennit-color-${name}: (#[0-9a-f]{6})`, "g"))][n][1]);
const values = css => css.match(/[\d.]+/g).slice(0, 3).map(Number);
const between = (a, b, part) => a.map((v, i) => v + (b[i] - v) * part);
const offered = Object.values(PAINTS);
let looks = 0;
for (const [n, base] of ["surface", "frame"].entries()) {
  const signs = { danger: token("danger", n), warning: token("warning", n) };
  for (const set of [...offered.map(c => [c]), ...offered.flatMap(a => offered.map(b => [a, b])), ...Object.values(BLENDS)]) {
    for (const strength of [0.16, 0.6, 1]) {
      for (const ink of [0, 0.16]) {
        looks += 1;
        const { ends, text, tokens: used } = palette(token(base, n), set.map(rgb), strength, ink, signs);
        const spots = ends.flatMap((end, i) => [end, ...(ends[i + 1] ? [0.25, 0.5, 0.75].map(part => between(end, ends[i + 1], part)) : [])]);
        const grounds = [...spots, ...spots.map(spot => between(spot, text, ink)), ...["surface", "hover", "surface-home"].map(name => values(used[name]))];
        for (const [name, least] of [["text", 4.5], ["text-muted", 4.5], ["danger", 4.5], ["warning", 4.5], ["control-border", 3]]) {
          const lowest = Math.min(...grounds.map(ground => ratio(values(used[name]), ground)));
          assert.ok(lowest >= least, `${name} on ${set} at ${strength}, pattern ${ink}, ${n ? "dark" : "light"}: ${lowest.toFixed(2)}`);
        }
      }
    }
  }
}
console.log(`PASS Every color of the window stays readable in ${looks} looks`);

// Buttons, switches and what is chosen have the color of the Space, not the color of the text. Words on them, and words
// in that color, stay readable at every look.
let calls = 0;
for (const [n, base] of ["surface", "frame"].entries()) {
  const signs = { danger: token("danger", n), warning: token("warning", n) };
  for (const set of [...offered.map(c => [c]), ...offered.flatMap(a => offered.map(b => [a, b])), ...Object.values(BLENDS)]) {
    for (const strength of [0, 0.16, 0.6, 1]) {
      const { all, text, tokens: used } = palette(token(base, n), set.map(rgb), strength, 0, signs);
      const [action, on, soft, raised, surface] = ["action", "on-action", "action-soft", "raised", "surface"].map(name => values(used[name]));
      const where = `${set} at ${strength} on ${base}`;
      calls += 1;
      assert.ok(ratio(on, action) >= 4.5, `words on a button, ${where}`);
      assert.ok(ratio(action, surface) >= 4.5, `a button on a card, ${where}`);
      assert.ok(all.every(f => ratio(action, f) >= 3), `a button on the ground, ${where}`);
      assert.ok(ratio(text, soft) >= 4.5 && ratio(action, soft) >= 3, `a chosen picture, ${where}`);
      assert.ok(ratio(text, raised) >= 4.5, `the chosen one of a row, ${where}`);
    }
  }
}
const violet = values(palette(rgb("#ffffff"), [rgb("#7a3e9d")], 0.16, 0, { danger: token("danger", 0), warning: token("warning", 0) }).tokens.action);
assert.ok(violet[2] > violet[1] + 60 && violet[0] > violet[1] + 30, `a violet Space has violet buttons, not ${violet}`);
console.log(`PASS Buttons and choices: the color of the Space, readable on ${calls} looks`);
